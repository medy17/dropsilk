import { Pause, Play, Volume2, VolumeX } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { formatClock } from "@/lib/format"
import type { PreviewerProps } from "../preview-dialog"
import { PreviewError } from "../preview-error"
import { PreviewLoading } from "../preview-status"
import { useObjectUrl } from "../use-object-url"
import { Waveform } from "./waveform"

export default function AudioPreview({ blob }: PreviewerProps) {
    const url = useObjectUrl(blob)
    return url ? <AudioPlayer url={url} /> : <PreviewLoading />
}

function AudioPlayer({ url }: { url: string }) {
    const { t } = useTranslation()
    const [audio, setAudio] = useState<HTMLAudioElement | null>(null)
    const [duration, setDuration] = useState<number | null>(null)
    const [currentTime, setCurrentTime] = useState(0)
    const [isPlaying, setIsPlaying] = useState(false)
    const [isMuted, setIsMuted] = useState(false)
    const [hasFailed, setHasFailed] = useState(false)
    if (hasFailed) throw new PreviewError((t) => t("previewUnsupportedByBrowser"))

    return (
        <div className="flex flex-1 flex-col justify-center gap-6 py-6 sm:px-6">
            {/* biome-ignore lint/a11y/useMediaCaption: there are no captions for received files. */}
            <audio
                ref={setAudio}
                src={url}
                preload="metadata"
                onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
                onDurationChange={(event) => setDuration(event.currentTarget.duration)}
                onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onVolumeChange={(event) => setIsMuted(event.currentTarget.muted)}
                onError={() => setHasFailed(true)}
            />
            {audio && duration !== null ? (
                <Waveform audio={audio} duration={duration} currentTime={currentTime} />
            ) : (
                <PreviewLoading />
            )}
            <div className="flex items-center justify-center gap-6">
                <Button
                    variant="secondary"
                    size="icon"
                    className="size-12 rounded-full"
                    aria-label={t(isPlaying ? "previewPause" : "previewPlay")}
                    onClick={() => (isPlaying ? audio?.pause() : audio?.play())}
                >
                    {isPlaying ? (
                        <Pause className="fill-current" />
                    ) : (
                        <Play className="fill-current" />
                    )}
                </Button>
                <span className="min-w-28 text-center font-mono text-muted-foreground">
                    {formatClock(currentTime)} / {formatClock(duration ?? 0)}
                </span>
                <Button
                    variant="secondary"
                    size="icon"
                    className="size-12 rounded-full"
                    aria-label={t(isMuted ? "previewUnmute" : "previewMute")}
                    onClick={() => {
                        if (audio) audio.muted = !audio.muted
                    }}
                >
                    {isMuted ? <VolumeX /> : <Volume2 />}
                </Button>
            </div>
        </div>
    )
}
