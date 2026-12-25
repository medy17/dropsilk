import { Analytics as VercelAnalytics } from "@vercel/analytics/react"
import { SpeedInsights } from "@vercel/speed-insights/react"
import { useEffect } from "react"
import { usePreferences } from "@/features/settings/preferences"

const GOOGLE_TAG_ID = "AW-17553503582"

declare global {
    interface Window {
        dataLayer?: unknown[]
    }
}

function gtag(..._command: unknown[]) {
    window.dataLayer ??= []
    // biome-ignore lint/complexity/noArguments: Google's tag ignores commands sent as arrays.
    window.dataLayer.push(arguments)
}

function setGoogleConsent(state: "granted" | "denied") {
    gtag("consent", "update", {
        ad_storage: state,
        ad_user_data: state,
        ad_personalization: state,
        analytics_storage: state
    })
}

let isGoogleTagConfigured = false

function configureGoogleTag() {
    if (isGoogleTagConfigured) return
    isGoogleTagConfigured = true
    gtag("js", new Date())
    gtag("config", GOOGLE_TAG_ID, { anonymize_ip: true })
}

/** Vercel's scripts stay on the page until it reloads, so their events are dropped instead. */
function dropWithoutConsent<Event>(event: Event) {
    return usePreferences.getState().analytics ? event : null
}

/** Mounted while the visitor agrees to analytics. */
export default function AnalyticsScripts() {
    useEffect(() => {
        setGoogleConsent("granted")
        configureGoogleTag()
        return () => setGoogleConsent("denied")
    }, [])

    return (
        <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`} />
            <VercelAnalytics beforeSend={dropWithoutConsent} />
            <SpeedInsights beforeSend={dropWithoutConsent} />
        </>
    )
}
