import { v } from "convex/values"
import {
    internalMutation,
    internalQuery,
    type MutationCtx,
    mutation,
    query
} from "./_generated/server"
import { bumpCounters } from "./lib/counters"
import { appError } from "./lib/errors"
import { logEvent } from "./lib/log"
import { enforceLimit } from "./lib/rateLimits"
import {
    clearInvitations,
    deleteRoom,
    newParticipant,
    patchSelf,
    removeFromRoom,
    requireRoom,
    roleOf,
    toRoomView
} from "./lib/rooms"
import { findSession, requireSession } from "./lib/sessions"
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, ROOM_TTL_MS } from "./protocol"

const CODE_ATTEMPTS = 10
const SWEEP_BATCH = 100

function findByCode(ctx: MutationCtx, code: string) {
    return ctx.db
        .query("rooms")
        .withIndex("by_code", (q) => q.eq("code", code))
        .unique()
}

async function allocateCode(ctx: MutationCtx) {
    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
        const code = Array.from(
            { length: ROOM_CODE_LENGTH },
            () => ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)]
        ).join("")
        if (!(await findByCode(ctx, code))) return code
    }
    throw new Error("Could not allocate a unique flight code")
}

function toCount(value: number) {
    return Number.isFinite(value) ? Math.max(0, value) : 0
}

export const current = query({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await findSession(ctx, token)
        const room = session?.roomId ? await ctx.db.get("rooms", session.roomId) : null
        const role = session && room && roleOf(room, session._id)
        return role ? toRoomView(room, role) : null
    }
})

export const create = mutation({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await requireSession(ctx, token)
        if (session.roomId) throw appError("ALREADY_IN_FLIGHT")
        await enforceLimit(ctx, "createRoom", session._id)

        const code = await allocateCode(ctx)
        const roomId = await ctx.db.insert("rooms", {
            code,
            host: newParticipant(session),
            guest: null,
            connectionType: null,
            pairedAt: null,
            expiresAt: Date.now() + ROOM_TTL_MS
        })
        await ctx.db.patch("sessions", session._id, { roomId })
        await bumpCounters(ctx, { activeRooms: 1, totalFlightsCreated: 1 })
        logEvent("flight:created", { code, session: session.publicId })
        return code
    }
})

export const join = mutation({
    args: { token: v.string(), code: v.string() },
    handler: async (ctx, args) => {
        const session = await requireSession(ctx, args.token)
        await enforceLimit(ctx, "joinRoom", session.networkKey)

        const code = args.code.trim().toUpperCase()
        const room = await findByCode(ctx, code)
        if (!room || room.expiresAt <= Date.now()) throw appError("ROOM_NOT_FOUND")
        if (roleOf(room, session._id)) throw appError("ALREADY_IN_FLIGHT")
        if (room.guest) throw appError("ROOM_FULL")

        // Accepting an invitation from your own empty lobby closes that lobby.
        if (session.roomId) {
            const { peer } = await requireRoom(ctx, session)
            if (peer) throw appError("ALREADY_IN_FLIGHT")
            await removeFromRoom(ctx, session)
        }

        const host = await ctx.db.get("sessions", room.host.sessionId)
        if (!host) throw appError("ROOM_NOT_FOUND")

        const now = Date.now()
        const connectionType = host.networkKey === session.networkKey ? "lan" : "wan"
        await ctx.db.patch("rooms", room._id, {
            guest: newParticipant(session),
            connectionType,
            pairedAt: now,
            expiresAt: now + ROOM_TTL_MS
        })
        await ctx.db.patch("sessions", session._id, { roomId: room._id, discoverable: false })
        await ctx.db.patch("sessions", host._id, { discoverable: false })
        await clearInvitations(ctx, room._id)
        await bumpCounters(ctx, { totalFlightsJoined: 1 })
        logEvent("flight:joined", { code, session: session.publicId, connectionType })
        return code
    }
})

export const leave = mutation({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await findSession(ctx, token)
        if (session) await removeFromRoom(ctx, session)
        return null
    }
})

export const setReady = mutation({
    args: { token: v.string(), fileCount: v.number(), totalBytes: v.number() },
    handler: async (ctx, { token, fileCount, totalBytes }) => {
        const { room, role } = await requireRoom(ctx, await requireSession(ctx, token))
        await patchSelf(ctx, room, role, {
            ready: true,
            fileCount: Math.trunc(toCount(fileCount)),
            totalBytes: toCount(totalBytes)
        })
        return null
    }
})

export const setScreenShare = mutation({
    args: { token: v.string(), active: v.boolean() },
    handler: async (ctx, { token, active }) => {
        const { room, role, peer } = await requireRoom(ctx, await requireSession(ctx, token))
        if (active && !peer) throw appError("NOT_IN_FLIGHT")
        if (active && peer?.isSharingScreen) throw appError("PEER_ALREADY_SHARING")
        await patchSelf(ctx, room, role, { isSharingScreen: active })
        return null
    }
})

export const setChatActive = mutation({
    args: { token: v.string(), active: v.boolean() },
    handler: async (ctx, { token, active }) => {
        const { room, role } = await requireRoom(ctx, await requireSession(ctx, token))
        await patchSelf(ctx, room, role, { isChatActive: active })
        return null
    }
})

/** The caller's public id if they are paired, for actions that must not serve anyone else. */
export const pairedSession = internalQuery({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await requireSession(ctx, token)
        const { peer } = await requireRoom(ctx, session)
        return peer ? session.publicId : null
    }
})

export const sweepExpired = internalMutation({
    args: {},
    handler: async (ctx) => {
        const expired = await ctx.db
            .query("rooms")
            .withIndex("by_expiry", (q) => q.lte("expiresAt", Date.now()))
            .take(SWEEP_BATCH)

        for (const room of expired) {
            for (const participant of [room.host, room.guest]) {
                const session = participant && (await ctx.db.get("sessions", participant.sessionId))
                if (session) await ctx.db.patch("sessions", session._id, { roomId: undefined })
            }
            await deleteRoom(ctx, room, "expired")
        }
        return null
    }
})
