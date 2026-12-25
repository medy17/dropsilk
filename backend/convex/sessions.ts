import { v } from "convex/values"
import type { Doc } from "./_generated/dataModel"
import { internalMutation, type MutationCtx, mutation, query } from "./_generated/server"
import { bumpCounters } from "./lib/counters"
import { appError } from "./lib/errors"
import { logEvent } from "./lib/log"
import { networkKey } from "./lib/network"
import { enforceLimit } from "./lib/rateLimits"
import { endSession, findHeartbeat, findSession } from "./lib/sessions"
import { MAX_NAME_LENGTH, PAIRING_GRACE_MS, ROOM_TTL_MS, SESSION_OFFLINE_MS } from "./protocol"

const TOKEN_PATTERN = /^[0-9a-f]{64}$/
const PUBLIC_ID_ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz"
const SWEEP_BATCH = 200

function newPublicId() {
    return Array.from(
        { length: 10 },
        () => PUBLIC_ID_ALPHABET[Math.floor(Math.random() * PUBLIC_ID_ALPHABET.length)]
    ).join("")
}

async function currentNetworkKey(ctx: MutationCtx, fallback: string) {
    const { ip } = await ctx.meta.getRequestMetadata()
    return (await networkKey(ip)) ?? fallback
}

/** The client picks the token, so retrying after a dropped connection is harmless. */
export const start = mutation({
    args: { token: v.string(), name: v.string() },
    handler: async (ctx, args) => {
        const name = args.name.trim()
        if (!TOKEN_PATTERN.test(args.token) || !name || name.length > MAX_NAME_LENGTH) {
            throw appError("INVALID_INPUT")
        }
        if (await findSession(ctx, args.token)) return null

        const publicId = newPublicId()
        // An unknown network gets a key of its own, which matches nobody.
        const network = await currentNetworkKey(ctx, `unknown:${publicId}`)
        await enforceLimit(ctx, "startSession", network)

        const sessionId = await ctx.db.insert("sessions", {
            token: args.token,
            publicId,
            name,
            networkKey: network,
            discoverable: true
        })
        await ctx.db.insert("heartbeats", { sessionId, lastSeenAt: Date.now() })
        await bumpCounters(ctx, { activeSessions: 1, totalConnections: 1 })
        logEvent("session:started", { session: publicId })
        return null
    }
})

export const current = query({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await findSession(ctx, token)
        return session && { id: session.publicId, name: session.name }
    }
})

/** Returns false when the session is gone and the client has to start a new one. */
export const heartbeat = mutation({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await findSession(ctx, token)
        if (!session) return false

        const now = Date.now()
        const heartbeat = await findHeartbeat(ctx, session)
        if (heartbeat) await ctx.db.patch("heartbeats", heartbeat._id, { lastSeenAt: now })

        const room = session.roomId ? await ctx.db.get("rooms", session.roomId) : null
        // Extending on every beat would re-run both participants' room queries each time.
        if (room && room.expiresAt - now < ROOM_TTL_MS / 2) {
            await ctx.db.patch("rooms", room._id, { expiresAt: now + ROOM_TTL_MS })
        }

        const network = await currentNetworkKey(ctx, session.networkKey)
        const discoverable = !room?.guest
        if (network !== session.networkKey || discoverable !== session.discoverable) {
            await ctx.db.patch("sessions", session._id, { networkKey: network, discoverable })
        }
        return true
    }
})

/** Called through `navigator.sendBeacon` when the tab closes. */
export const end = internalMutation({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await findSession(ctx, token)
        if (session) await endSession(ctx, session, "left")
        return null
    }
})

async function sweepSession(
    ctx: MutationCtx,
    session: Doc<"sessions">,
    lastSeenAt: number,
    now: number
) {
    const room = session.roomId ? await ctx.db.get("rooms", session.roomId) : null

    // Phones suspend the tab while the host sends the code to someone. Keep the flight open,
    // and give the host a moment to come back once a guest has joined.
    if (room && !room.guest) {
        if (session.discoverable) {
            await ctx.db.patch("sessions", session._id, { discoverable: false })
        }
        return
    }
    if (room?.pairedAt && room.pairedAt > lastSeenAt && now - room.pairedAt < PAIRING_GRACE_MS) {
        return
    }
    await endSession(ctx, session, "offline")
}

export const sweepOffline = internalMutation({
    args: {},
    handler: async (ctx) => {
        const now = Date.now()
        const stale = await ctx.db
            .query("heartbeats")
            .withIndex("by_last_seen", (q) => q.lt("lastSeenAt", now - SESSION_OFFLINE_MS))
            .take(SWEEP_BATCH)

        for (const { _id, sessionId, lastSeenAt } of stale) {
            const session = await ctx.db.get("sessions", sessionId)
            if (session) await sweepSession(ctx, session, lastSeenAt, now)
            else await ctx.db.delete("heartbeats", _id)
        }
        return null
    }
})
