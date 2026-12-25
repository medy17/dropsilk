/**
 * What travels over the transfer channel. Binary messages are chunks of the file announced last;
 * everything else is one of these, as JSON.
 */
export type ControlMessage =
    | { type: "file"; id: string; name: string; size: number; mime: string }
    | { type: "end"; id: string }
    | { type: "cancel"; id: string }
    /** Bytes the receiver has stored since the channel opened. Paces the sender. */
    | { type: "progress"; bytes: number }
    | { type: "received"; id: string }
    | { type: "rejected"; id: string }

export function parseControlMessage(raw: string): ControlMessage | null {
    try {
        const message = JSON.parse(raw) as ControlMessage
        return typeof message?.type === "string" ? message : null
    } catch {
        return null
    }
}
