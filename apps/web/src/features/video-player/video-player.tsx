import { ChevronsLeft, ChevronsRight, LoaderCircle, X } from "lucide-react"
import { type CSSProperties, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useObjectUrl } from "@/features/preview/use-object-url"
import { useFullscreen } from "@/features/screen-share/components/use-fullscreen"
import { downloadBlob } from "@/lib/utils"
import {
    INITIAL_PLAYBACK,
    type Playback,
    readPlayback,
    restoreVolume,
    seekBy,
    toggleMute,
    togglePlay
} from "./playback"
import { PlayerButton } from "./player-button"
import { PlayerControls } from "./player-controls"
import { useIdle } from "./use-idle"
import { usePictureSurface } from "./use-picture-surface"
import { useShortcuts } from "./use-shortcuts"

const HIDE_CONTROLS_MS = 3000
const DOUBLE_TAP_SECONDS = 10

/** Plays a video file. The surrounding dialog closes it on Escape. */
export function VideoPlayer({
    name,
    blob,
    onClose,
    onError
}: {
    name: string
    blob: Blob
    onClose(): void
    /** The browser can't play this file. */
    onError(): void
}) {
    const { t } = useTranslation()
    const src = useObjectUrl(blob)
    const containerRef = useRef<HTMLDivElement>(null)
    const videoRef = useRef<HTMLVideoElement>(null)
    const [playback, setPlayback] = useState(INITIAL_PLAYBACK)
    const [isFullscreen, toggleFullscreen] = useFullscreen(containerRef, videoRef)
    const [isIdle, wake] = useIdle(HIDE_CONTROLS_MS)
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const areControlsHidden = isIdle && !playback.isPaused && !isMenuOpen

    const sync = () => {
        if (videoRef.current) setPlayback(readPlayback(videoRef.current))
    }
    const control = (action: (video: HTMLVideoElement) => void) => {
        wake()
        if (videoRef.current) action(videoRef.current)
        // The events come later, and until then a held key would start from the old state.
        sync()
    }

    useShortcuts({
        togglePlay: () => control(togglePlay),
        toggleMute: () => control(toggleMute),
        toggleFullscreen,
        seekBy: (seconds) => control((video) => seekBy(video, seconds))
    })
    const [tappedSide, surface] = usePictureSurface({
        onPress: (isTouch) => (isTouch && areControlsHidden ? wake() : control(togglePlay)),
        onDoublePress: toggleFullscreen,
        onDoubleTapSide: (side) =>
            control((video) =>
                seekBy(video, side === "left" ? -DOUBLE_TAP_SECONDS : DOUBLE_TAP_SECONDS)
            )
    })

    return (
        <div
            ref={containerRef}
            role="group"
            aria-label={name}
            data-controls={areControlsHidden ? "hidden" : "visible"}
            style={isFullscreen ? undefined : fitToScreen(playback)}
            className="group/player @container relative max-h-[85dvh] min-h-48 overflow-hidden bg-black text-white [--max-width:calc(100vw-1rem)] data-[controls=hidden]:cursor-none sm:[--max-width:90vw]"
            onPointerMove={(event) => event.pointerType === "mouse" && wake()}
            onFocus={wake}
        >
            <video
                ref={videoRef}
                src={src ?? undefined}
                autoPlay
                playsInline
                className="absolute inset-0 size-full touch-manipulation object-contain group-data-[controls=visible]/player:[&::-webkit-media-text-track-container]:-translate-y-16"
                {...surface}
                onError={onError}
                onLoadedMetadata={(event) => {
                    restoreVolume(event.currentTarget)
                    sync()
                }}
                onPlay={sync}
                onPause={sync}
                onTimeUpdate={sync}
                onSeeking={sync}
                onProgress={sync}
                onDurationChange={sync}
                onVolumeChange={sync}
                onRateChange={sync}
            />
            {!playback.isReady && (
                <LoaderCircle className="absolute inset-0 m-auto size-8 animate-spin" />
            )}
            {tappedSide && <SeekFeedback side={tappedSide} />}
            <PlayerButton
                label={t("previewClose")}
                onClick={onClose}
                className="absolute top-3 right-3 size-10 rounded-full bg-zinc-900/60 transition-opacity duration-300 group-data-[controls=hidden]/player:pointer-events-none group-data-[controls=hidden]/player:opacity-0"
            >
                <X />
            </PlayerButton>
            <PlayerControls
                containerRef={containerRef}
                videoRef={videoRef}
                playback={playback}
                isFullscreen={isFullscreen}
                control={control}
                onToggleFullscreen={toggleFullscreen}
                onDownload={() => downloadBlob(blob, name)}
                onMenuOpenChange={(isOpen) => {
                    setIsMenuOpen(isOpen)
                    wake()
                }}
            />
        </div>
    )
}

/** As large as the video itself, within the screen and the room that the controls need. */
function fitToScreen({ width, height }: Playback): CSSProperties {
    const ratio = width && height ? width / height : 16 / 9
    return {
        aspectRatio: ratio,
        width: `min(var(--max-width), max(20rem, min(85dvh * ${ratio}, ${Math.max(width, 640)}px)))`
    }
}

function SeekFeedback({ side }: { side: "left" | "right" }) {
    const Icon = side === "left" ? ChevronsLeft : ChevronsRight
    return (
        <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 m-auto flex h-fit items-center gap-1 rounded-full bg-zinc-900/60 px-4 py-2 font-mono text-sm data-[side=left]:left-[8%] data-[side=right]:right-[8%]"
            data-side={side}
        >
            <Icon className="size-5" />
            {DOUBLE_TAP_SECONDS}
        </span>
    )
}
