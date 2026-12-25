import { defineSchema, defineTable } from "convex/server"
import { type Infer, v } from "convex/values"

export const channelValidator = v.union(
    v.literal("transfer"),
    v.literal("chat"),
    v.literal("screen-share")
)

export const signalPayloadValidator = v.union(
    v.object({
        kind: v.literal("description"),
        type: v.union(v.literal("offer"), v.literal("answer")),
        sdp: v.string()
    }),
    v.object({
        kind: v.literal("candidates"),
        candidates: v.array(
            v.object({
                candidate: v.string(),
                sdpMid: v.union(v.string(), v.null()),
                sdpMLineIndex: v.union(v.number(), v.null()),
                usernameFragment: v.union(v.string(), v.null())
            })
        )
    }),
    v.object({ kind: v.literal("restart") })
)

const participantValidator = v.object({
    sessionId: v.id("sessions"),
    publicId: v.string(),
    name: v.string(),
    ready: v.boolean(),
    fileCount: v.number(),
    totalBytes: v.number(),
    isSharingScreen: v.boolean(),
    isChatActive: v.boolean()
})
export type Participant = Infer<typeof participantValidator>

export default defineSchema({
    /** One open tab. `token` is the credential and is never sent to anyone else. */
    sessions: defineTable({
        token: v.string(),
        publicId: v.string(),
        name: v.string(),
        networkKey: v.string(),
        /** Listed under "Users on Your Network". False while paired or offline. */
        discoverable: v.boolean(),
        roomId: v.optional(v.id("rooms"))
    })
        .index("by_token", ["token"])
        .index("by_public_id", ["publicId"])
        .index("by_network", ["networkKey", "discoverable"]),

    /** Kept apart from `sessions` so that liveness writes don't re-run every query. */
    heartbeats: defineTable({
        sessionId: v.id("sessions"),
        lastSeenAt: v.number()
    })
        .index("by_session", ["sessionId"])
        .index("by_last_seen", ["lastSeenAt"]),

    rooms: defineTable({
        code: v.string(),
        host: participantValidator,
        guest: v.union(participantValidator, v.null()),
        connectionType: v.union(v.literal("lan"), v.literal("wan"), v.null()),
        pairedAt: v.union(v.number(), v.null()),
        expiresAt: v.number()
    })
        .index("by_code", ["code"])
        .index("by_expiry", ["expiresAt"]),

    /** WebRTC handshake messages, deleted as soon as the recipient acknowledges them. */
    signals: defineTable({
        roomId: v.id("rooms"),
        to: v.id("sessions"),
        channel: channelValidator,
        connectionId: v.string(),
        payload: signalPayloadValidator
    })
        .index("by_recipient", ["to"])
        .index("by_room", ["roomId"]),

    invitations: defineTable({
        roomId: v.id("rooms"),
        code: v.string(),
        to: v.id("sessions"),
        fromName: v.string()
    })
        .index("by_recipient", ["to"])
        .index("by_room", ["roomId"]),

    /** A single document. */
    counters: defineTable({
        activeSessions: v.number(),
        activeRooms: v.number(),
        totalConnections: v.number(),
        totalDisconnections: v.number(),
        totalFlightsCreated: v.number(),
        totalFlightsJoined: v.number()
    })
})
