import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { useFlight } from "@/features/flight/flight-store"
import { completeOnboardingStep, useIsStepPending } from "./onboarding-store"
import { OnboardingTip } from "./onboarding-tip"
import { InvitePulse } from "./pulse"

/** Wraps the Invite button, and introduces it in the first flight that this visitor creates. */
export function InviteTip({ children }: { children: ReactNode }) {
    const { t } = useTranslation()
    const isPending = useIsStepPending("invite")
    const isWaitingHost = useFlight(({ room }) => room?.self.role === "host" && !room.peer)
    return (
        <OnboardingTip
            isOpen={isPending && isWaitingHost}
            onDismiss={() => completeOnboardingStep("invite")}
            title={t("yourFlightIsReady")}
            description={t("yourFlightIsReadyDescription")}
            action={t("startSharing")}
        >
            <InvitePulse>{children}</InvitePulse>
        </OnboardingTip>
    )
}
