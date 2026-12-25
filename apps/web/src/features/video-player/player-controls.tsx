import {
    AudioLines,
    Captions,
    Download,
    Gauge,
    Maximize,
    Minimize,
    Pause,
    PictureInPicture2,
    Play
} from "lucide-react"
import type { RefObject } from "react"
import { useTranslation } from "react-i18next"
import { formatClock } from "@/lib/format"
import { changeVolume, type Playback, seekBy, toggleMute, togglePlay } from "./playback"
import { PlayerButton } from "./player-button"
import { PlayerMenu } from "./player-menu"
import { Timeline } from "./timeline"
import { useTracks } from "./use-tracks"
import { VolumeControl } from "./volume-control"

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
const SPEED_OPTIONS = SPEEDS.map((value) => ({ value, label: `${value}×` }))

async function togglePictureInPicture(video: HTMLVideoElement) {
    try {
        if (document.pictureInPictureElement) await document.exitPictureInPicture()
        else await video.requestPictureInPicture()
    } catch (error) {
        console.warn("[video-player] Could not toggle picture in picture", error)
    }
}

/** The bar at the bottom of the player. */
export function PlayerControls({
    containerRef,
    videoRef,
    playback,
    isFullscreen,
    control,
    onToggleFullscreen,
    onDownload,
    onMenuOpenChange
}: {
    containerRef: RefObject<HTMLElement | null>
    videoRef: RefObject<HTMLVideoElement | null>
    playback: Playback
    isFullscreen: boolean
    /** Runs an action on the video, once there is one. */
    control(action: (video: HTMLVideoElement) => void): void
    onToggleFullscreen(): void
    onDownload(): void
    onMenuOpenChange(isOpen: boolean): void
}) {
    const { t } = useTranslation()
    const { isPaused, currentTime, duration, volume, rate } = playback
    const tracks = useTracks(videoRef)

    const trackOptions = (list: { label: string; language: string }[]) =>
        list.map(({ label, language }, index) => ({
            value: index,
            label: label || language || t("videoTrackName", { number: index + 1 })
        }))

    return (
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent pt-8 pb-1.5 transition-opacity duration-300 group-data-[controls=hidden]/player:pointer-events-none group-data-[controls=hidden]/player:opacity-0">
            <Timeline
                playback={playback}
                onSeek={(time) =>
                    control((video) => {
                        video.currentTime = time
                    })
                }
                onSeekBy={(seconds) => control((video) => seekBy(video, seconds))}
            />
            <div className="flex items-center px-1.5">
                <PlayerButton
                    label={t(isPaused ? "previewPlay" : "previewPause")}
                    onClick={() => control(togglePlay)}
                >
                    {isPaused ? (
                        <Play className="fill-current" />
                    ) : (
                        <Pause className="fill-current" />
                    )}
                </PlayerButton>
                <VolumeControl
                    volume={volume}
                    onToggleMute={() => control(toggleMute)}
                    onChange={(next) => control((video) => changeVolume(video, next))}
                />
                <span className="mr-auto whitespace-nowrap px-1 font-mono text-xs @lg:text-sm">
                    {formatClock(currentTime)} / {formatClock(duration)}
                </span>
                {tracks.audio.length > 1 && (
                    <PlayerMenu
                        containerRef={containerRef}
                        label={t("videoAudioTracks")}
                        icon={<AudioLines />}
                        options={trackOptions(tracks.audio)}
                        value={tracks.activeAudio}
                        onChange={tracks.selectAudio}
                        onOpenChange={onMenuOpenChange}
                    />
                )}
                {tracks.subtitles.length > 0 && (
                    <PlayerMenu
                        containerRef={containerRef}
                        label={t("videoSubtitles")}
                        icon={<Captions />}
                        options={[
                            { value: -1, label: t("off") },
                            ...trackOptions(tracks.subtitles)
                        ]}
                        value={tracks.activeSubtitles}
                        onChange={tracks.selectSubtitles}
                        onOpenChange={onMenuOpenChange}
                    />
                )}
                <PlayerMenu
                    containerRef={containerRef}
                    label={t("videoSpeed")}
                    icon={<Gauge />}
                    options={SPEED_OPTIONS}
                    value={rate}
                    onChange={(next) =>
                        control((video) => {
                            video.playbackRate = next
                        })
                    }
                    onOpenChange={onMenuOpenChange}
                />
                <PlayerButton label={t("videoDownload")} onClick={onDownload}>
                    <Download />
                </PlayerButton>
                {document.pictureInPictureEnabled && (
                    <PlayerButton
                        label={t("videoPictureInPicture")}
                        onClick={() => control(togglePictureInPicture)}
                    >
                        <PictureInPicture2 />
                    </PlayerButton>
                )}
                <PlayerButton
                    label={t(isFullscreen ? "videoExitFullscreen" : "videoEnterFullscreen")}
                    onClick={onToggleFullscreen}
                >
                    {isFullscreen ? <Minimize /> : <Maximize />}
                </PlayerButton>
            </div>
        </div>
    )
}
