import type { RoomView } from "@dropsilk/backend/protocol"
import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import type { LinkState } from "@/features/link/peer-link"
import { cn } from "@/lib/utils"
import { useFlight } from "../flight-store"

const NEUTRAL = "border-brand bg-card text-brand-secondary"
const GOOD = "border-green-200 bg-green-50 text-green-700"
const BAD = "border-amber-200 bg-amber-50 text-amber-700"

const STATUSES = {
    waiting: { text: "statusWaiting", tone: NEUTRAL },
    paired: { text: "statusPaired", tone: NEUTRAL },
    connecting: { text: "statusConnecting", tone: NEUTRAL },
    lan: { text: "statusConnectedLan", tone: GOOD },
    wan: { text: "statusConnectedWan", tone: GOOD },
    reconnecting: { text: "statusReconnecting", tone: BAD },
    trouble: { text: "statusTrouble", tone: BAD }
} as const

/** Files open the connection, so two people can be paired without having one yet. */
function statusOf(room: RoomView | null, linkState: LinkState | null) {
    if (!room?.peer) return "waiting"
    if (!linkState) return "paired"
    if (linkState !== "connected") return linkState
    return room.connectionType === "lan" ? "lan" : "wan"
}

export function FlightStatus() {
    const { t } = useTranslation()
    const status = useFlight(({ room, linkState }) => statusOf(room, linkState))
    const { text, tone } = STATUSES[status]
    return (
        <Badge
            role="status"
            variant="outline"
            className={cn(
                "shrink whitespace-normal rounded-full px-4 py-1.5 font-semibold text-sm",
                tone
            )}
        >
            {t(text)}
        </Badge>
    )
}
