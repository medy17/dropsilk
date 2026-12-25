import { type ReactNode, useEffect } from "react"
import { AuroraBackground } from "@/features/aurora/aurora-background"
import { Analytics } from "@/features/consent/analytics"
import { PrivacyNotice } from "@/features/consent/privacy-notice"
import { DialogHost } from "@/features/dialogs/dialog-host"
import { useOnboarding } from "@/features/onboarding/onboarding-store"
import { usePreferences } from "@/features/settings/preferences"
import { applyTheme } from "@/features/theme/theme"
import { restoreLanguage } from "@/i18n"
import { Toaster } from "./ui/sonner"
import { TooltipProvider } from "./ui/tooltip"

/** Everything that every page needs, once, below the router. */
export function AppProviders({ children }: { children: ReactNode }) {
    useEffect(() => {
        usePreferences.getState().load()
        useOnboarding.getState().load()
        const apply = () => applyTheme(usePreferences.getState())
        apply()
        void restoreLanguage()
        return usePreferences.subscribe(apply)
    }, [])

    return (
        <TooltipProvider>
            <AuroraBackground />
            {children}
            <DialogHost />
            <PrivacyNotice />
            <Toaster />
            <Analytics />
        </TooltipProvider>
    )
}
