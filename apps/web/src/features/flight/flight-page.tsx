import { useEffect } from "react"
import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"
import { completeOnboardingStep } from "@/features/onboarding/onboarding-store"
import { BoardingView } from "./boarding-view"
import { Dashboard } from "./dashboard"
import { startFlightService } from "./flight"
import { useFlight } from "./flight-store"
import { HomeView } from "./home/home-view"
import { watchForOutages } from "./outage"

export function FlightPage() {
    const isInFlight = useFlight((state) => state.room !== null)
    const hasPeer = useFlight((state) => !!state.room?.peer)
    const boardingCode = useFlight((state) => state.boardingCode)

    useEffect(() => {
        const stopService = startFlightService()
        const stopWatching = watchForOutages()
        return () => {
            stopWatching()
            stopService()
        }
    }, [])

    useEffect(() => {
        if (!isInFlight) return
        window.scrollTo({ top: 0 })
        // Someone who has made it into a flight needs no introduction.
        completeOnboardingStep("welcome")
    }, [isInFlight])

    useEffect(() => {
        if (!hasPeer) return
        window.scrollTo({ top: 0 })
        completeOnboardingStep("invitePulse")
    }, [hasPeer])

    return (
        <div className="flex min-h-dvh flex-col overflow-x-clip">
            <SiteHeader />
            <main className="flex flex-1 flex-col">
                {isInFlight ? (
                    <Dashboard />
                ) : boardingCode ? (
                    <BoardingView code={boardingCode} />
                ) : (
                    <HomeView />
                )}
            </main>
            <SiteFooter />
        </div>
    )
}
