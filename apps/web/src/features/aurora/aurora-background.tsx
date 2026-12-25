import { useEffect, useRef, useSyncExternalStore } from "react"
import { usePreferences } from "@/features/settings/preferences"
import { THEMES } from "@/features/theme/themes"
import type { Aurora } from "./aurora-renderer"
import "./aurora.css"

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

function subscribeToReducedMotion(onChange: () => void) {
    const query = window.matchMedia(REDUCED_MOTION_QUERY)
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
}

const prefersReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches

/**
 * Stars, with flowing silk in the palette's colours behind them. The stars are plain CSS, which
 * also hides them in light mode. The silk needs the best animation quality.
 */
export function AuroraBackground() {
    const hasSilk = usePreferences(
        ({ isLoaded, mode, animation }) => isLoaded && mode === "dark" && animation === "quality"
    )
    const isStill = useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => true)
    return (
        <div aria-hidden="true" className="aurora">
            {hasSilk && !isStill && <Silk />}
            <div className="aurora-stars" />
        </div>
    )
}

function Silk() {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const auroraRef = useRef<Aurora | null>(null)
    const theme = usePreferences((state) => state.theme)

    useEffect(() => {
        let isCurrent = true
        void import("./aurora-renderer").then(({ createAurora }) => {
            if (!isCurrent || !canvasRef.current) return
            auroraRef.current = createAurora(canvasRef.current)
            auroraRef.current?.setColors(paletteOf(usePreferences.getState().theme))
        })
        return () => {
            isCurrent = false
            auroraRef.current?.destroy()
            auroraRef.current = null
        }
    }, [])

    useEffect(() => auroraRef.current?.setColors(paletteOf(theme)), [theme])

    return <canvas ref={canvasRef} className="aurora-silk" />
}

const paletteOf = (theme: string) => THEMES.find(({ id }) => id === theme) ?? THEMES[0]
