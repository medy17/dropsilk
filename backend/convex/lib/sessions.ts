import type { Doc } from "../_generated/dataModel"
import type { MutationCtx, QueryCtx } from "../_generated/server"
import { bumpCounters } from "./counters"
import { appError } from "./errors"
import { logEvent } from "./log"
import { removeFromRoom } from "./rooms"

export function findSession(ctx: QueryCtx, token: string) {
    return ctx.db
        .query("sessions")
        .withIndex("by_token", (q) => q.eq("token", token))
        .unique()
}

export async function requireSession(ctx: QueryCtx, token: string) {
    const session = await findSession(ctx, token)
    if (!session) throw appError("SESSION_NOT_FOUND")
    return session
}

export function findHeartbeat(ctx: QueryCtx, session: Doc<"sessions">) {
    return ctx.db
        .query("heartbeats")
        .withIndex("by_session", (q) => q.eq("sessionId", session._id))
        .unique()
}

export async function endSession(
    ctx: MutationCtx,
    session: Doc<"sessions">,
    reason: "left" | "offline"
) {
    await removeFromRoom(ctx, session)

    const invitations = await ctx.db
        .query("invitations")
        .withIndex("by_recipient", (q) => q.eq("to", session._id))
        .take(100)
    for (const invitation of invitations) await ctx.db.delete("invitations", invitation._id)

    const heartbeat = await findHeartbeat(ctx, session)
    if (heartbeat) await ctx.db.delete("heartbeats", heartbeat._id)

    await ctx.db.delete("sessions", session._id)
    await bumpCounters(ctx, { activeSessions: -1, totalDisconnections: 1 })
    logEvent("session:ended", { session: session.publicId, reason })
}
