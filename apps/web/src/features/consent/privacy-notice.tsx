import { useLocation } from "@tanstack/react-router"
import { Trans, useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { openDialog } from "@/features/dialogs/dialog-store"
import { useOnboarding } from "@/features/onboarding/onboarding-store"
import { hasAnsweredPrivacyNotice, usePreferences } from "@/features/settings/preferences"
import { desktopBridge } from "@/lib/platform"

export function PrivacyNotice() {
    const { t } = useTranslation()
    const isUnanswered = usePreferences((state) => state.isLoaded && !hasAnsweredPrivacyNotice())
    const hasSeenWelcome = useOnboarding((state) => state.welcome)
    const isFlightPage = useLocation({ select: ({ pathname }) => pathname === "/" })

    // The desktop app has no analytics to agree to.
    if (!isUnanswered || desktopBridge() || (isFlightPage && !hasSeenWelcome)) return null

    const answer = (analytics: boolean) => usePreferences.getState().set({ analytics })
    return (
        <section
            aria-label={t("privacyNotice")}
            className="slide-in-from-bottom-full fixed inset-x-4 bottom-safe-offset-4 z-50 flex max-w-125 animate-in flex-col items-center gap-4 rounded-xl border-2 border-brand bg-card p-5 duration-500 sm:bottom-safe-offset-6 sm:flex-row sm:gap-6"
        >
            <p className="text-center text-muted-foreground text-sm leading-normal sm:text-left">
                <Trans
                    i18nKey="privacyConsent"
                    components={{
                        1: (
                            <button
                                type="button"
                                className="rounded-sm font-bold outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                onClick={() => openDialog({ id: "privacy" })}
                            />
                        )
                    }}
                />
            </p>
            <div className="flex shrink-0 gap-2 sm:flex-col">
                <Button onClick={() => answer(true)}>{t("accept")}</Button>
                <Button
                    variant="ghost"
                    className="text-muted-foreground sm:h-8"
                    onClick={() => answer(false)}
                >
                    {t("decline")}
                </Button>
            </div>
        </section>
    )
}
