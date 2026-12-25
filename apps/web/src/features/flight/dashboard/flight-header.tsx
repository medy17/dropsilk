import { LogOut, Share2 } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Card } from "@/components/ui/card"
import { openDialog } from "@/features/dialogs/dialog-store"
import { InviteTip } from "@/features/onboarding/invite-tip"
import { ShareScreenButton } from "@/features/screen-share/components/share-screen-button"
import { leaveFlight } from "../flight"
import { FlightCode } from "./flight-code"
import { FlightStatus } from "./flight-status"
import { HeaderButton } from "./header-button"

export function FlightHeader() {
    return (
        <Card className="flex-row flex-wrap items-center justify-between gap-4 border-b-brand px-5 py-5 sm:px-6 sm:py-6">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <FlightCode />
                <FlightStatus />
            </div>
            <div className="flex gap-3">
                <ShareScreenButton />
                <InviteButton />
                <LeaveButton />
            </div>
        </Card>
    )
}

function InviteButton() {
    const { t } = useTranslation()
    return (
        <InviteTip>
            <HeaderButton
                icon={Share2}
                label={t("invite")}
                onClick={() => openDialog({ id: "invite" })}
            />
        </InviteTip>
    )
}

function LeaveButton() {
    const { t } = useTranslation()
    const [isLeaving, setIsLeaving] = useState(false)

    const leave = async () => {
        setIsLeaving(true)
        await leaveFlight()
        setIsLeaving(false)
    }

    return (
        <HeaderButton
            variant="secondary"
            icon={LogOut}
            label={t("leave")}
            disabled={isLeaving}
            onClick={leave}
        />
    )
}
