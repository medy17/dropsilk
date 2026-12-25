/**
 * Constants and types shared by the Convex functions and the web client.
 * Keep this file free of server imports so that it stays safe to bundle.
 */

export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
export const ROOM_CODE_LENGTH = 6
export const MAX_NAME_LENGTH = 50

export const CHANNELS = ["transfer", "chat", "screen-share"] as const
export type Channel = (typeof CHANNELS)[number]

export const HEARTBEAT_INTERVAL_MS = 20_000
/** A session that misses this many milliseconds of heartbeats is considered gone. */
export const SESSION_OFFLINE_MS = 90_000
/** How long a freshly joined flight waits for a host whose tab was in the background. */
export const PAIRING_GRACE_MS = 3 * 60_000
export const ROOM_TTL_MS = 30 * 60_000

export const PREVIEW_MAX_BYTES = 64 * 1024 * 1024
export const PREVIEW_RETENTION_MS = 24 * 60 * 60_000
export const PPTX_MIME_TYPE =
    "application/vnd.openxmlformats-officedocument.presentationml.presentation"

export const MAX_SDP_LENGTH = 64 * 1024
export const MAX_CANDIDATES_PER_SIGNAL = 64

export type ErrorCode =
    | "INVALID_INPUT"
    | "SESSION_NOT_FOUND"
    | "ROOM_NOT_FOUND"
    | "ROOM_FULL"
    | "ALREADY_IN_FLIGHT"
    | "NOT_IN_FLIGHT"
    | "PEER_ALREADY_SHARING"
    | "INVITEE_UNAVAILABLE"
    | "RATE_LIMITED"
    | "RECAPTCHA_FAILED"
    | "NOT_CONFIGURED"
    | "UPLOAD_REJECTED"

export type ErrorData = { code: ErrorCode; retryAfterMs?: number }

export type ParticipantRole = "host" | "guest"
export type RoomStatus = "waiting" | "paired" | "ready"
export type ConnectionType = "lan" | "wan"

export type ParticipantView = {
    id: string
    name: string
    role: ParticipantRole
    ready: boolean
    fileCount: number
    totalBytes: number
    isSharingScreen: boolean
    isChatActive: boolean
}

/** A room as seen by one of its participants. */
export type RoomView = {
    code: string
    status: RoomStatus
    /** True once there is a peer and either side has files queued. */
    shouldConnect: boolean
    connectionType: ConnectionType | null
    self: ParticipantView
    peer: ParticipantView | null
}

export type SignalCandidate = {
    candidate: string
    sdpMid: string | null
    sdpMLineIndex: number | null
    usernameFragment: string | null
}

export type SignalPayload =
    | { kind: "description"; type: "offer" | "answer"; sdp: string }
    | { kind: "candidates"; candidates: SignalCandidate[] }
    /** Sent by the answering side when it needs the offering side to start over. */
    | { kind: "restart" }
