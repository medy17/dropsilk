import { Upload } from "lucide-react"
import { createPortal } from "react-dom"
import { useTranslation } from "react-i18next"
import { useFlight } from "@/features/flight/flight-store"

/** Covers the page while files are dragged over it, since they can be dropped anywhere. */
export function DropOverlay() {
    const { t } = useTranslation()
    const peerName = useFlight(({ room }) => room?.peer?.name)
    return createPortal(
        <div className="fade-in-0 pointer-events-none fixed inset-0 z-[100] flex animate-in flex-col items-center justify-center gap-4 bg-background/80 p-6 text-center backdrop-blur-sm duration-200">
            <div className="tint-primary flex size-20 items-center justify-center rounded-xl border-2 border-brand border-dashed">
                <Upload className="size-10 animate-bob text-brand" />
            </div>
            <p className="font-semibold text-2xl">{t("dropToSend")}</p>
            <p className="text-muted-foreground">{t("dropToSendDescription", { peerName })}</p>
        </div>,
        document.body
    )
}
