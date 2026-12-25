import type { RoomView } from "@dropsilk/backend/protocol"
import type { LinkState } from "./peer-link"

export type LinkRole = "offerer" | "answerer"

/** What a feature needs to tell the flight about the connection it uses. */
export type ChannelDriver = {
    /** Whether this room calls for a connection, and which side starts it. */
    role(room: RoomView): LinkRole | null
    setup(connection: RTCPeerConnection, role: LinkRole): void
    onStateChange?(state: LinkState): void
    /** The connection is gone for good: the peer left or the feature was switched off. */
    onClosed(): void
}

/** The host offers, so that both sides agree without having to negotiate. */
export function hostOffers(room: RoomView): LinkRole {
    return room.self.role === "host" ? "offerer" : "answerer"
}

/** Creates the data channel on the offering side and waits for it on the other. */
export function openDataChannel(
    connection: RTCPeerConnection,
    role: LinkRole,
    label: string,
    onOpen: (channel: RTCDataChannel) => void
) {
    const attach = (channel: RTCDataChannel) => {
        channel.binaryType = "arraybuffer"
        if (channel.readyState === "open") onOpen(channel)
        else channel.addEventListener("open", () => onOpen(channel), { once: true })
    }
    if (role === "offerer") attach(connection.createDataChannel(label))
    else connection.addEventListener("datachannel", ({ channel }) => attach(channel))
}
