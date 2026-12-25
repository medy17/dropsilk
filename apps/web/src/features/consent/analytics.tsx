import { type ComponentType, lazy, Suspense, useEffect } from "react"
import { toast } from "sonner"
import { usePreferences } from "@/features/settings/preferences"
import { i18n } from "@/i18n"
import { desktopBridge } from "@/lib/platform"

/** Ad blockers may refuse this file, which must not take the page down with it. */
const AnalyticsScripts = lazy<ComponentType>(() =>
    import("./analytics-scripts").catch(() => ({ default: () => null }))
)

/** Loads nothing until the visitor agrees, and nothing at all in the desktop app. */
export function Analytics() {
    const isAllowed = usePreferences((state) => state.isLoaded && state.analytics)

    useEffect(
        () =>
            usePreferences.subscribe((state, previous) => {
                if (previous.isLoaded && previous.analytics && !state.analytics) offerReload()
            }),
        []
    )

    if (!isAllowed || desktopBridge()) return null
    return (
        <Suspense fallback={null}>
            <AnalyticsScripts />
        </Suspense>
    )
}

/** Withdrawing silences the scripts at once, but only a reload unloads them. */
function offerReload() {
    toast(i18n.t("analyticsDisabled"), {
        description: i18n.t("analyticsDisabledDescription"),
        action: { label: i18n.t("reloadNow"), onClick: () => window.location.reload() }
    })
}
