import type { ReactNode } from "react"
import { useFlight } from "@/features/flight/flight-store"
import { cn } from "@/lib/utils"
import { useIsStepPending } from "./onboarding-store"
import "./onboarding.css"

/** Draws attention to a control with rings that spread from its edges. */
function Pulse({
    isActive,
    className,
    children
}: {
    isActive: boolean
    className?: string
    children: ReactNode
}) {
    return (
        <div className={cn("relative", className)}>
            {children}
            {isActive && (
                <span aria-hidden="true">
                    <span className="pulse-ring" />
                    <span className="pulse-ring" />
                    <span className="pulse-ring" />
                </span>
            )}
        </div>
    )
}

type PulseProps = { className?: string; children: ReactNode }

/** Highlights its child until this visitor has created a flight. */
export function CreateFlightPulse(props: PulseProps) {
    return <Pulse isActive={useIsStepPending("createFlightPulse")} {...props} />
}

/** Highlights a way to invite someone, until this visitor's first peer has joined. */
export function InvitePulse(props: PulseProps) {
    const isPending = useIsStepPending("invitePulse")
    const isWaitingHost = useFlight(({ room }) => room?.self.role === "host" && !room.peer)
    return <Pulse isActive={isPending && isWaitingHost} {...props} />
}
