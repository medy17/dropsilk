import { Range, Root, Thumb, Track } from "@radix-ui/react-slider"
import { type PointerEvent, useState } from "react"
import { useTranslation } from "react-i18next"
import { formatClock } from "@/lib/format"
import { KEY_STEP_SECONDS, type Playback } from "./playback"

/** The slider's own steps are too fine for the keyboard. */
const KEY_DIRECTIONS: Record<string, number> = {
    ArrowLeft: -1,
    ArrowDown: -1,
    ArrowRight: 1,
    ArrowUp: 1
}

/** The seek bar, with the buffered part and the time under the pointer. */
export function Timeline({
    playback: { currentTime, duration, bufferedUntil },
    onSeek,
    onSeekBy
}: {
    playback: Playback
    onSeek(time: number): void
    onSeekBy(seconds: number): void
}) {
    const { t } = useTranslation()
    const [pointed, setPointed] = useState<number | null>(null)
    const percent = (fraction: number) => `${Math.min(1, fraction) * 100}%`

    const followPointer = (event: PointerEvent) => {
        const { left, width } = event.currentTarget.getBoundingClientRect()
        setPointed(Math.min(1, Math.max(0, (event.clientX - left) / width)))
    }

    return (
        <div className="px-3">
            <Root
                min={0}
                max={duration || 1}
                step={0.01}
                value={[Math.min(currentTime, duration)]}
                disabled={duration === 0}
                onValueChange={([time]) => onSeek(time)}
                onKeyDown={(event) => {
                    const direction = KEY_DIRECTIONS[event.key]
                    if (!direction) return
                    event.preventDefault()
                    onSeekBy(direction * KEY_STEP_SECONDS)
                }}
                onPointerMove={followPointer}
                onPointerDown={followPointer}
                onPointerLeave={() => setPointed(null)}
                className="group relative flex h-5 touch-none select-none items-center"
            >
                <Track className="relative h-1.5 grow overflow-hidden rounded-full bg-white/30">
                    {duration > 0 && (
                        <div
                            className="absolute inset-y-0 left-0 bg-white/40"
                            style={{ width: percent(bufferedUntil / duration) }}
                        />
                    )}
                    {pointed !== null && (
                        <div
                            className="absolute inset-y-0 left-0 bg-white/40"
                            style={{ width: percent(pointed) }}
                        />
                    )}
                    <Range className="absolute h-full bg-linear-to-r from-(--theme-primary) to-(--theme-secondary)" />
                </Track>
                <Thumb
                    aria-label={t("previewSeek")}
                    aria-valuetext={`${formatClock(currentTime)} / ${formatClock(duration)}`}
                    className="block size-3.5 rounded-full bg-white outline-none focus-visible:ring-3 focus-visible:ring-white/50"
                />
                {pointed !== null && duration > 0 && (
                    <span
                        className="pointer-events-none absolute bottom-full rounded-sm bg-zinc-900/95 px-1.5 py-0.5 font-mono text-white text-xs"
                        // Stops at the ends of the bar, where half of it would be cut off.
                        style={{
                            left: `clamp(1.25rem, ${percent(pointed)}, 100% - 1.25rem)`,
                            translate: "-50%"
                        }}
                    >
                        {formatClock(pointed * duration)}
                    </span>
                )}
            </Root>
        </div>
    )
}
