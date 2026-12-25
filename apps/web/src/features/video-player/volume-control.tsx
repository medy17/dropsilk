import { Range, Root, Thumb, Track } from "@radix-ui/react-slider"
import { Volume1, Volume2, VolumeX } from "lucide-react"
import { useTranslation } from "react-i18next"
import { PlayerButton } from "./player-button"

export function VolumeControl({
    volume,
    onToggleMute,
    onChange
}: {
    volume: number
    onToggleMute(): void
    onChange(volume: number): void
}) {
    const { t } = useTranslation()
    const Icon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2

    return (
        <>
            <PlayerButton
                label={t(volume === 0 ? "previewUnmute" : "previewMute")}
                onClick={onToggleMute}
            >
                <Icon />
            </PlayerButton>
            {/* Narrow players leave it out. Phones have buttons for the volume. */}
            <Root
                min={0}
                max={1}
                step={0.05}
                value={[volume]}
                onValueChange={([next]) => onChange(next)}
                className="relative mr-1 hidden h-5 w-20 touch-none select-none items-center @lg:flex"
            >
                <Track className="relative h-1.5 grow overflow-hidden rounded-full bg-white/30">
                    <Range className="absolute h-full bg-white" />
                </Track>
                <Thumb
                    aria-label={t("previewVolume")}
                    aria-valuetext={`${Math.round(volume * 100)}%`}
                    className="block size-3 rounded-full bg-white outline-none focus-visible:ring-3 focus-visible:ring-white/50"
                />
            </Root>
        </>
    )
}
