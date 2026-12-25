import { type KeyboardEvent, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import WaveSurfer from "wavesurfer.js"
import { formatClock } from "@/lib/format"

/** Drawing the waveform holds all of the decoded sound in memory, over 20 MB per minute. */
const MAX_DECODED_SECONDS = 30 * 60
const KEY_STEP_SECONDS = 5
const SILENCE = [[0, 0]]

/** The sound as bars, to click or drag along. Long recordings get a flat line instead. */
export function Waveform({
    audio,
    duration,
    currentTime
}: {
    audio: HTMLAudioElement
    duration: number
    currentTime: number
}) {
    const { t } = useTranslation()
    const containerRef = useRef<HTMLDivElement>(null)
    const [isFlat, setIsFlat] = useState(duration > MAX_DECODED_SECONDS)

    useEffect(() => {
        const container = containerRef.current
        if (!container) return
        const styles = getComputedStyle(container)
        const waveform = WaveSurfer.create({
            container,
            media: audio,
            ...(isFlat && { peaks: SILENCE, duration: audio.duration }),
            waveColor: styles.getPropertyValue("--theme-secondary"),
            progressColor: styles.getPropertyValue("--theme-primary"),
            cursorColor: styles.getPropertyValue("--theme-secondary"),
            barWidth: 3,
            barRadius: 3,
            barGap: 2,
            barMinHeight: 2,
            height: 120,
            dragToSeek: true
        })
        // The audio element reports what it can't play. This only means that there is no picture.
        const ignoreErrors = waveform.on("error", () => setIsFlat(true))
        return () => {
            ignoreErrors()
            waveform.destroy()
        }
    }, [audio, isFlat])

    const seekWithKeyboard = (event: KeyboardEvent) => {
        const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
        if (!direction) return
        event.preventDefault()
        audio.currentTime = Math.min(
            audio.duration,
            Math.max(0, audio.currentTime + direction * KEY_STEP_SECONDS)
        )
    }

    return (
        <div
            ref={containerRef}
            role="slider"
            tabIndex={0}
            aria-label={t("previewSeek")}
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            aria-valuetext={`${formatClock(currentTime)} / ${formatClock(duration)}`}
            onKeyDown={seekWithKeyboard}
            className="min-h-30 cursor-pointer rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
    )
}
