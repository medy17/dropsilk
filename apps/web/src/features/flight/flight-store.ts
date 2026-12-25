import type { RoomView } from "@dropsilk/backend/protocol"
import { create } from "zustand"
import type { LinkState } from "@/features/link/peer-link"

export type NearbyUser = { id: string; name: string }

type FlightState = {
    /** Random name, chosen once per visit. Null until the page has hydrated. */
    name: string | null
    id: string | null
    /** Code from the link that opened the page, while that flight is being joined. */
    boardingCode: string | null
    /** The current flight. The dashboard shows whenever this is set. */
    room: RoomView | null
    nearby: NearbyUser[]
    /** State of the file transfer connection, or null while there is no reason to have one. */
    linkState: LinkState | null
}

export const useFlight = create<FlightState>()(() => ({
    name: null,
    id: null,
    boardingCode: null,
    room: null,
    nearby: [],
    linkState: null
}))
