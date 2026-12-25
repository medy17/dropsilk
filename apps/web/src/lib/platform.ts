import type { DesktopBridge } from "./desktop"

const SITE_ORIGIN = "https://dropsilk.xyz"

/** Set by the Electron preload script, and undefined in a browser. */
export function desktopBridge(): DesktopBridge | undefined {
    return typeof window === "undefined" ? undefined : window.dropsilkDesktop
}

/** Links must open on the other person's device, where the desktop app's own origin means nothing. */
export function shareOrigin() {
    return desktopBridge() ? SITE_ORIGIN : window.location.origin
}

export function flightLink(code: string) {
    return `${shareOrigin()}/?code=${code}`
}

export function isMobileDevice() {
    return (
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        // iPadOS reports itself as a Mac.
        (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1)
    )
}

export function vibrate(pattern: number | number[] = 50) {
    navigator.vibrate?.(pattern)
}
