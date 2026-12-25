import { Loader2, ScanQrCode, Send } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { openDialog, useDialogs } from "@/features/dialogs/dialog-store"
import { completeOnboardingStep } from "@/features/onboarding/onboarding-store"
import { WelcomeTip } from "@/features/onboarding/welcome-tip"
import { createFlight } from "../flight"
import { useFlight } from "../flight-store"
import { CodeEntry } from "./code-entry"

export function FlightTicket() {
    const { t } = useTranslation()
    const name = useFlight((state) => state.name)
    return (
        // The strip of the second colour that shows below the ticket is its lower edge.
        <div className="w-full max-w-[380px] rounded-xl bg-brand-secondary pb-px lg:shrink-0">
            <Card className="gap-0 border border-brand p-7 pb-13 lg:p-8 lg:pb-14">
                {name ? (
                    <h2 className="truncate font-bold font-mono text-brand text-xl leading-8 tracking-[0.02em] lg:text-2xl">
                        {name}
                    </h2>
                ) : (
                    <Skeleton className="h-8 w-48" />
                )}
                <p className="mt-1 text-foreground/80">{t("yourFileTransferTicket")}</p>
                <div className="mt-6 flex flex-col gap-3">
                    <WelcomeTip>
                        <CreateFlightButton />
                    </WelcomeTip>
                    <ScanQrButton />
                </div>
                <div className="my-7.5 flex items-center gap-2 font-medium text-[0.95rem] text-brand leading-none opacity-60 before:flex-1 before:border-brand-secondary before:border-t-2 before:border-dashed after:flex-1 after:border-brand-secondary after:border-t-2 after:border-dashed">
                    {t("or")}
                </div>
                <CodeEntry />
            </Card>
        </div>
    )
}

function CreateFlightButton() {
    const { t } = useTranslation()
    const [isCreating, setIsCreating] = useState(false)

    const create = async () => {
        completeOnboardingStep("createFlightPulse")
        setIsCreating(true)
        await createFlight()
        setIsCreating(false)
    }

    return (
        <Button
            variant="outline"
            size="lg"
            className="w-full"
            disabled={isCreating}
            aria-busy={isCreating}
            onClick={create}
        >
            {isCreating ? <Loader2 className="animate-spin" /> : <Send strokeWidth={1.5} />}
            {t("createFlight")}
        </Button>
    )
}

function ScanQrButton() {
    const { t } = useTranslation()
    const isScanning = useDialogs((state) => state.current?.id === "scan-qr")
    return (
        <Button
            variant="outline"
            size="lg"
            className="w-full"
            aria-busy={isScanning}
            onClick={() => openDialog({ id: "scan-qr" })}
        >
            {isScanning ? <Loader2 className="animate-spin" /> : <ScanQrCode />}
            {t("scanQrCodeInvite")}
        </Button>
    )
}
