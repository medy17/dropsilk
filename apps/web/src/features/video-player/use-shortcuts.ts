import { useEffect, useEffectEvent } from "react"
import { KEY_STEP_SECONDS } from "./playback"

type Actions = {
    togglePlay(): void
    toggleFullscreen(): void
    toggleMute(): void
    seekBy(seconds: number): void
}

/** Escape is missing here, because the dialog around the player handles it. */
export function useShortcuts({ togglePlay, toggleFullscreen, toggleMute, seekBy }: Actions) {
    const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
        // Sliders and menus mark the keys that they have used.
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
        const target = event.target instanceof Element ? event.target : null
        if (target?.closest("[role=menu]")) return

        switch (event.key.toLowerCase()) {
            case " ":
                if (target?.closest("button")) return
                event.preventDefault()
                return togglePlay()
            case "f":
                return toggleFullscreen()
            case "m":
                return toggleMute()
            case "arrowleft":
                return seekBy(-KEY_STEP_SECONDS)
            case "arrowright":
                return seekBy(KEY_STEP_SECONDS)
        }
    })

    useEffect(() => {
        const listener = (event: KeyboardEvent) => onKeyDown(event)
        document.addEventListener("keydown", listener)
        return () => document.removeEventListener("keydown", listener)
    }, [])
}
