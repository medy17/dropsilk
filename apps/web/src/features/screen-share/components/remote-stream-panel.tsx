import { Maximize, Minimize, Volume2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Panel } from "@/features/flight/dashboard/panel"
import { useReveal } from "@/features/flight/dashboard/use-reveal"
import { cn } from "@/lib/utils"
import { useScreenShare } from "../screen-share-store"
import { useFullscreen } from "./use-fullscreen"

export function RemoteStreamPanel() {
    const stream = useScreenShare((state) => state.remoteStream)
    return stream && <RemoteStream stream={stream} />
}

function RemoteStream({ stream }: { stream: MediaStream }) {
    const { t } = useTranslation()
    const panel = useRef<HTMLElement>(null)
    const screen = useRef<HTMLDivElement>(null)
    const video = useRef<HTMLVideoElement>(null)
    const [isMuted, setIsMuted] = useState(false)
    const [isFullscreen, toggleFullscreen] = useFullscreen(screen, video)
    const Icon = isFullscreen ? Minimize : Maximize
    useReveal(panel, true, "start")

    useEffect(() => {
        const element = video.current
        if (!element) return
        element.srcObject = stream
        element.muted = isMuted
        element.play().catch((error: DOMException) => {
            // Browsers block sound on pages that nobody has touched yet, for example right
            // after joining through a link. Play without it until the viewer asks.
            if (error.name === "NotAllowedError") setIsMuted(true)
        })
    }, [stream, isMuted])

    return (
        <Panel
            ref={panel}
            title={t("screenShare")}
            action={
                isMuted && (
                    <Button size="sm" onClick={() => setIsMuted(false)}>
                        <Volume2 />
                        {t("turnOnSound")}
                    </Button>
                )
            }
        >
            <div ref={screen} className="relative bg-black">
                {/* biome-ignore lint/a11y/useMediaCaption: a live screen has no captions. */}
                <video
                    ref={video}
                    playsInline
                    onDoubleClick={toggleFullscreen}
                    className={cn(
                        "w-full bg-black object-contain",
                        isFullscreen ? "h-full" : "aspect-video rounded-lg"
                    )}
                />
                <Button
                    variant="secondary"
                    size="icon"
                    className="absolute right-3 bottom-3"
                    title={t("toggleFullscreen")}
                    aria-label={t("toggleFullscreen")}
                    onClick={toggleFullscreen}
                >
                    <Icon />
                </Button>
            </div>
        </Panel>
    )
}
