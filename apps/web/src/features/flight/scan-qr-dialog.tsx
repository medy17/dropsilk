import { ROOM_CODE_LENGTH } from "@dropsilk/backend/protocol"
import { Loader2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { HostedDialog } from "@/features/dialogs/hosted-dialog"
import { i18n } from "@/i18n"
import { joinFlight, sanitizeCode } from "./flight"

/** Boards the flight that a scanned link leads to, or explains what is wrong with it. */
async function boardFromLink(text: string) {
    if (!URL.canParse(text)) {
        toast.error(i18n.t("invalidQrCode"), { description: i18n.t("notDropSilkLink") })
        return
    }
    const code = new URL(text).searchParams.get("code") ?? ""
    if (code.length !== ROOM_CODE_LENGTH || sanitizeCode(code) !== code.toUpperCase()) {
        toast.error(i18n.t("invalidQrCode"), { description: i18n.t("invalidQrCodeDescription") })
        return
    }
    await joinFlight(code)
}

/** Reads the first QR code that the camera sees. Returns a function that turns the camera off. */
function startScanner(
    video: HTMLVideoElement,
    on: { start(): void; read(text: string): void; error(): void }
) {
    let isStopped = false
    let turnOff = () => {}
    const stop = () => {
        isStopped = true
        turnOff()
    }

    const start = async () => {
        const { default: QrScanner } = await import("qr-scanner")
        if (isStopped) return
        const scanner = new QrScanner(
            video,
            ({ data }) => {
                // A second frame can arrive before the camera is off.
                if (isStopped) return
                stop()
                on.read(data)
            },
            { highlightScanRegion: true, highlightCodeOutline: true }
        )
        // In dark mode, DropSilk's own codes are light on dark.
        scanner.setInversionMode("both")
        turnOff = () => scanner.destroy()
        await scanner.start()
        if (!isStopped) on.start()
    }

    start().catch((error) => {
        if (isStopped) return
        console.error("[scan]", error)
        stop()
        on.error()
    })
    return stop
}

export default function ScanQrDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    const videoRef = useRef<HTMLVideoElement>(null)
    const [isBusy, setIsBusy] = useState(true)

    useEffect(() => {
        if (!videoRef.current) return
        return startScanner(videoRef.current, {
            start: () => setIsBusy(false),
            read: (text) => {
                setIsBusy(true)
                void boardFromLink(text).finally(onClose)
            },
            error: () => {
                onClose()
                toast.error(i18n.t("cameraError"), {
                    description: i18n.t("cameraErrorDescription"),
                    duration: 8000
                })
            }
        })
    }, [onClose])

    return (
        <HostedDialog onClose={onClose} className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <DialogHeader>
                <DialogTitle>{t("scanQrCodeInvite")}</DialogTitle>
                <DialogDescription>{t("scanQrCodeHint")}</DialogDescription>
            </DialogHeader>
            {/* The scanner adds its own outlines next to the video, in yellow. */}
            <div className="relative aspect-square overflow-hidden rounded-lg border border-brand bg-black [&_.code-outline-highlight]:stroke-primary! [&_.scan-region-highlight-svg]:stroke-primary!">
                {/* biome-ignore lint/a11y/useMediaCaption: this is the visitor's own camera */}
                <video ref={videoRef} className="size-full object-cover" />
                {isBusy && (
                    <Loader2 className="absolute inset-0 m-auto size-8 animate-spin text-white" />
                )}
            </div>
        </HostedDialog>
    )
}
