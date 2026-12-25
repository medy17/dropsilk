import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { completeOnboardingStep, useIsStepPending } from "./onboarding-store"
import { OnboardingTip } from "./onboarding-tip"
import { CreateFlightPulse } from "./pulse"

/** Wraps the button that creates a flight, and introduces it on the first visit. */
export function WelcomeTip({ children }: { children: ReactNode }) {
    const { t } = useTranslation()
    return (
        <OnboardingTip
            isOpen={useIsStepPending("welcome")}
            onDismiss={() => completeOnboardingStep("welcome")}
            title={t("welcomeToDropSilk")}
            description={t("welcomeToDropSilkDescription")}
            action={t("gotIt")}
        >
            <CreateFlightPulse>{children}</CreateFlightPulse>
        </OnboardingTip>
    )
}
