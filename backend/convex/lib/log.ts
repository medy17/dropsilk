type EventName =
    | "session:started"
    | "session:ended"
    | "flight:created"
    | "flight:joined"
    | "flight:left"
    | "flight:ended"
    | "flight:invitation"
    | "preview:uploaded"
    | "preview:rejected"
    | "preview:cleanup"
    | "turn:error"
    | "contact:error"

/**
 * One JSON line per event, searchable in the Convex dashboard and any log stream.
 * Never pass names, IP addresses or session tokens.
 */
export function logEvent(event: EventName, data: Record<string, unknown> = {}) {
    console.log(JSON.stringify({ event, ...data }))
}
