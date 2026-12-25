import { type Infer, v } from "convex/values"
import { mutation, query } from "./_generated/server"
import { appError } from "./lib/errors"
import { enforceLimit } from "./lib/rateLimits"
import { requireRoom } from "./lib/rooms"
import { findSession, requireSession } from "./lib/sessions"
import { MAX_CANDIDATES_PER_SIGNAL, MAX_SDP_LENGTH } from "./protocol"
import { channelValidator, signalPayloadValidator } from "./schema"

const INBOX_LIMIT = 100
const MAX_CANDIDATE_LENGTH = 1024
const MAX_CONNECTION_ID_LENGTH = 64

function isWithinLimits(payload: Infer<typeof signalPayloadValidator>) {
    switch (payload.kind) {
        case "description":
            return payload.sdp.length <= MAX_SDP_LENGTH
        case "candidates":
            return (
                payload.candidates.length <= MAX_CANDIDATES_PER_SIGNAL &&
                payload.candidates.every((c) => c.candidate.length <= MAX_CANDIDATE_LENGTH)
            )
        case "restart":
            return true
    }
}

export const send = mutation({
    args: {
        token: v.string(),
        channel: channelValidator,
        connectionId: v.string(),
        payload: signalPayloadValidator
    },
    handler: async (ctx, { token, channel, connectionId, payload }) => {
        if (connectionId.length > MAX_CONNECTION_ID_LENGTH || !isWithinLimits(payload)) {
            throw appError("INVALID_INPUT")
        }
        const session = await requireSession(ctx, token)
        const { room, peer } = await requireRoom(ctx, session)
        // The peer may have left a moment ago, in which case there is nobody to tell.
        if (!peer) return null

        await enforceLimit(ctx, "sendSignal", session._id)
        await ctx.db.insert("signals", {
            roomId: room._id,
            to: peer.sessionId,
            channel,
            connectionId,
            payload
        })
        return null
    }
})

/** Pending messages, oldest first. */
export const inbox = query({
    args: { token: v.string() },
    handler: async (ctx, { token }) => {
        const session = await findSession(ctx, token)
        if (!session) return []

        const signals = await ctx.db
            .query("signals")
            .withIndex("by_recipient", (q) => q.eq("to", session._id))
            .take(INBOX_LIMIT)
        return signals.map(({ _id, channel, connectionId, payload }) => ({
            id: _id,
            channel,
            connectionId,
            payload
        }))
    }
})

export const acknowledge = mutation({
    args: { token: v.string(), ids: v.array(v.id("signals")) },
    handler: async (ctx, { token, ids }) => {
        const session = await findSession(ctx, token)
        if (!session) return null

        for (const id of ids.slice(0, INBOX_LIMIT)) {
            const signal = await ctx.db.get("signals", id)
            if (signal?.to === session._id) await ctx.db.delete("signals", id)
        }
        return null
    }
})
