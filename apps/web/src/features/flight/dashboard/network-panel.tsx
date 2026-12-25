import type { ParticipantView } from "@dropsilk/backend/protocol"
import { type ReactNode, useState } from "react"
import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InvitePulse } from "@/features/onboarding/pulse"
import { inviteUser } from "../flight"
import { type NearbyUser, useFlight } from "../flight-store"
import { EmptyState, Panel } from "./panel"
import { useTimedFlag } from "./use-timed-flag"

/** How long an invited person can't be invited again. */
const INVITED_MS = 3000

/** Who could join the flight, or who is on it once there are two. */
export function NetworkPanel() {
    const { t } = useTranslation()
    const hasPeer = useFlight(({ room }) => !!room?.peer)
    return (
        <Panel title={t(hasPeer ? "inFlightWith" : "usersOnYourNetwork")}>
            {hasPeer ? <Passengers /> : <NearbyUsers />}
        </Panel>
    )
}

function Passengers() {
    const { t } = useTranslation()
    const self = useFlight(({ room }) => room?.self)
    const peer = useFlight(({ room }) => room?.peer)
    return (
        <ul className="flex flex-col gap-2">
            {self && (
                <Passenger user={self}>
                    <Badge className="rounded-full font-bold text-white uppercase">
                        {t("you")}
                    </Badge>
                </Passenger>
            )}
            {peer && <Passenger user={peer} />}
        </ul>
    )
}

function Passenger({ user, children }: { user: ParticipantView; children?: ReactNode }) {
    const { t } = useTranslation()
    return (
        <li className="tint-subtle flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-lg p-3">
            <span className="flex min-w-0 items-center gap-3">
                <span className="truncate font-semibold">{user.name}</span>
                {children}
            </span>
            <UserId>{t("userId", { id: user.id })}</UserId>
        </li>
    )
}

function NearbyUsers() {
    const { t } = useTranslation()
    const nearby = useFlight((state) => state.nearby)
    if (nearby.length === 0) return <EmptyState>{t("noOtherUsersFoundOnNetwork")}</EmptyState>
    return (
        // The list reaches to the edges of the card, so that the pulse around a button has room.
        <ul className="-mx-6 -my-3 flex max-h-78 flex-col gap-2 overflow-y-auto overflow-x-hidden px-6 py-3">
            {nearby.map((user) => (
                <NearbyUserRow key={user.id} user={user} />
            ))}
        </ul>
    )
}

function NearbyUserRow({ user }: { user: NearbyUser }) {
    const { t } = useTranslation()
    const [isInviting, setIsInviting] = useState(false)
    const [isInvited, showInvited] = useTimedFlag(INVITED_MS)

    const invite = async () => {
        setIsInviting(true)
        if (await inviteUser(user.id)) showInvited()
        setIsInviting(false)
    }

    return (
        <li className="tint-subtle flex items-center justify-between gap-3 rounded-lg p-3">
            <span className="flex min-w-0 flex-col">
                <span className="truncate font-semibold leading-tight">{user.name}</span>
                <UserId>{t("userId", { id: user.id })}</UserId>
            </span>
            <InvitePulse>
                <Button
                    size="sm"
                    disabled={isInviting || isInvited}
                    aria-label={t(isInvited ? "invitedUser" : "inviteUser", { name: user.name })}
                    onClick={invite}
                >
                    {t(isInvited ? "invited" : "invite")}
                </Button>
            </InvitePulse>
        </li>
    )
}

function UserId({ children }: { children: string }) {
    return <span className="font-mono text-muted-foreground text-xs">{children}</span>
}
