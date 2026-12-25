import type { Doc, Id } from "../_generated/dataModel"
import type { MutationCtx, QueryCtx } from "../_generated/server"
import { type ParticipantRole, type ParticipantView, ROOM_TTL_MS, type RoomView } from "../protocol"
import type { Participant } from "../schema"
import { bumpCounters } from "./counters"
import { appError } from "./errors"
import { logEvent } from "./log"

type Room = Doc<"rooms">
type Session = Doc<"sessions">

export function newParticipant(session: Session): Participant {
    return {
        sessionId: session._id,
        publicId: session.publicId,
        name: session.name,
        ready: false,
        fileCount: 0,
        totalBytes: 0,
        isSharingScreen: false,
        isChatActive: false
    }
}

export function roleOf(room: Room, sessionId: Id<"sessions">): ParticipantRole | null {
    if (room.host.sessionId === sessionId) return "host"
    if (room.guest?.sessionId === sessionId) return "guest"
    return null
}

export async function requireRoom(ctx: QueryCtx, session: Session) {
    const room = session.roomId && (await ctx.db.get("rooms", session.roomId))
    const role = room && roleOf(room, session._id)
    if (!room || !role) throw appError("NOT_IN_FLIGHT")

    const [self, peer] = role === "host" ? [room.host, room.guest] : [room.guest!, room.host]
    return { room, role, self, peer }
}

function toParticipantView(participant: Participant, role: ParticipantRole): ParticipantView {
    const { sessionId: _, publicId, ...rest } = participant
    return { id: publicId, role, ...rest }
}

export function toRoomView(room: Room, role: ParticipantRole): RoomView {
    const host = toParticipantView(room.host, "host")
    const guest = room.guest && toParticipantView(room.guest, "guest")
    const shouldConnect = guest !== null && (host.ready || guest.ready)

    return {
        code: room.code,
        status: !guest ? "waiting" : shouldConnect ? "ready" : "paired",
        shouldConnect,
        connectionType: room.connectionType,
        self: role === "host" ? host : guest!,
        peer: role === "host" ? guest : host
    }
}

/** Updates the calling participant and keeps the room alive. */
export async function patchSelf(
    ctx: MutationCtx,
    room: Room,
    role: ParticipantRole,
    changes: Partial<Participant>
) {
    const expiresAt = Date.now() + ROOM_TTL_MS
    await ctx.db.patch(
        "rooms",
        room._id,
        role === "host"
            ? { host: { ...room.host, ...changes }, expiresAt }
            : { guest: { ...room.guest!, ...changes }, expiresAt }
    )
}

export async function clearInvitations(ctx: MutationCtx, roomId: Id<"rooms">) {
    const invitations = await ctx.db
        .query("invitations")
        .withIndex("by_room", (q) => q.eq("roomId", roomId))
        .collect()
    for (const invitation of invitations) await ctx.db.delete("invitations", invitation._id)
}

async function clearSignals(ctx: MutationCtx, roomId: Id<"rooms">) {
    const signals = await ctx.db
        .query("signals")
        .withIndex("by_room", (q) => q.eq("roomId", roomId))
        .collect()
    for (const signal of signals) await ctx.db.delete("signals", signal._id)
}

export async function deleteRoom(ctx: MutationCtx, room: Room, reason: "left" | "expired") {
    await clearInvitations(ctx, room._id)
    await clearSignals(ctx, room._id)
    await ctx.db.delete("rooms", room._id)
    await bumpCounters(ctx, { activeRooms: -1 })
    logEvent("flight:ended", {
        code: room.code,
        reason,
        durationMs: Date.now() - room._creationTime
    })
}

/** The remaining participant keeps the room, its code and its queued files, as host. */
export async function removeFromRoom(ctx: MutationCtx, session: Session) {
    if (!session.roomId) return

    const room = await ctx.db.get("rooms", session.roomId)
    await ctx.db.patch("sessions", session._id, { roomId: undefined, discoverable: true })
    if (!room) return

    const remaining = room.host.sessionId === session._id ? room.guest : room.host
    if (!remaining) {
        await deleteRoom(ctx, room, "left")
        return
    }

    await clearSignals(ctx, room._id)
    await ctx.db.patch("rooms", room._id, {
        host: { ...remaining, isSharingScreen: false, isChatActive: false },
        guest: null,
        connectionType: null,
        pairedAt: null,
        expiresAt: Date.now() + ROOM_TTL_MS
    })
    await ctx.db.patch("sessions", remaining.sessionId, { discoverable: true })
    logEvent("flight:left", { code: room.code, session: session.publicId })
}
