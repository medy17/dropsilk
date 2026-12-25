import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { appError } from "./lib/errors"
import { logEvent } from "./lib/log"
import { enforceLimit } from "./lib/rateLimits"
import { requireRoom } from "./lib/rooms"
import { findSession, requireSession } from "./lib/sessions"

const NEARBY_LIMIT = 50

/** Other people on the same network who are free to join a flight. */
export const nearby = query({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await findSession(ctx, token)
        if (!session?.discoverable) return []

        const sessions = await ctx.db
            .query("sessions")
            .withIndex("by_network", (q) =>
                q.eq("networkKey", session.networkKey).eq("discoverable", true)
            )
            .take(NEARBY_LIMIT + 1)
        return sessions
            .filter((other) => other._id !== session._id)
            .slice(0, NEARBY_LIMIT)
            .map(({ publicId, name }) => ({ id: publicId, name }))
    }
})

export const invite = mutation({
    args: { token: v.string(), inviteeId: v.string() },
    handler: async (ctx, { token, inviteeId }) => {
        const session = await requireSession(ctx, token)
        const { room, peer } = await requireRoom(ctx, session)
        if (peer) throw appError("ROOM_FULL")
        await enforceLimit(ctx, "sendInvitation", session._id)

        const invitee = await ctx.db
            .query("sessions")
            .withIndex("by_public_id", (q) => q.eq("publicId", inviteeId))
            .unique()
        if (!invitee?.discoverable || invitee.networkKey !== session.networkKey) {
            throw appError("INVITEE_UNAVAILABLE")
        }

        const pending = await ctx.db
            .query("invitations")
            .withIndex("by_room", (q) => q.eq("roomId", room._id))
            .collect()
        for (const invitation of pending) {
            if (invitation.to === invitee._id) await ctx.db.delete("invitations", invitation._id)
        }
        await ctx.db.insert("invitations", {
            roomId: room._id,
            code: room.code,
            to: invitee._id,
            fromName: session.name
        })
        logEvent("flight:invitation", {
            code: room.code,
            from: session.publicId,
            to: invitee.publicId
        })
        return null
    }
})

export const invitations = query({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await findSession(ctx, token)
        if (!session) return []

        const invitations = await ctx.db
            .query("invitations")
            .withIndex("by_recipient", (q) => q.eq("to", session._id))
            .take(20)
        return invitations.map(({ _id, code, fromName }) => ({ id: _id, code, fromName }))
    }
})

export const dismissInvitation = mutation({
    args: { token: v.string(), id: v.id("invitations") },
    handler: async (ctx, { token, id }) => {
        const session = await findSession(ctx, token)
        const invitation = await ctx.db.get("invitations", id)
        if (session && invitation?.to === session._id) await ctx.db.delete("invitations", id)
        return null
    }
})
