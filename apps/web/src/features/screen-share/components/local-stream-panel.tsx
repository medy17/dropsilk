import { Settings2 } from "lucide-react"
import { useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import { Panel } from "@/features/flight/dashboard/panel"
import { useReveal } from "@/features/flight/dashboard/use-reveal"
import { setStreamQuality } from "../screen-share"
import { type StreamQuality, useScreenShare } from "../screen-share-store"

const QUALITIES: StreamQuality[] = ["quality", "clarity", "smoothness", "performance"]

export function LocalStreamPanel() {
    const stream = useScreenShare((state) => state.localStream)
    return stream && <LocalStream stream={stream} />
}

function LocalStream({ stream }: { stream: MediaStream }) {
    const { t } = useTranslation()
    const panel = useRef<HTMLElement>(null)
    const video = useRef<HTMLVideoElement>(null)
    useReveal(panel, true, "start")

    useEffect(() => {
        if (video.current) video.current.srcObject = stream
    }, [stream])

    return (
        <Panel ref={panel} title={t("yourStreamPreview")} action={<QualityMenu />}>
            <video
                ref={video}
                autoPlay
                playsInline
                muted
                className="aspect-video w-full rounded-lg bg-black object-contain"
            />
        </Panel>
    )
}

function QualityMenu() {
    const { t } = useTranslation()
    const quality = useScreenShare((state) => state.quality)
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                    <Settings2 />
                    {t("streamQuality")}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuLabel>{t("streamQuality")}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                    value={quality}
                    onValueChange={(value) => setStreamQuality(value as StreamQuality)}
                >
                    {QUALITIES.map((option) => (
                        <DropdownMenuRadioItem key={option} value={option}>
                            {t(option)}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
