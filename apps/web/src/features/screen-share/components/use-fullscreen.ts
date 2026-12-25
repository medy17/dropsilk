import { type RefObject, useEffect, useState } from "react"

type LockableOrientation = ScreenOrientation & { lock?(orientation: "landscape"): Promise<void> }
/** iPhones can only make a video fullscreen, through a method of their own. */
type AppleVideo = HTMLVideoElement & { webkitEnterFullscreen?(): void }

async function enterFullscreen(container: HTMLElement, video: AppleVideo) {
    if (!container.requestFullscreen) {
        video.webkitEnterFullscreen?.()
        return
    }
    await container.requestFullscreen()
    if (video.videoWidth > video.videoHeight) {
        // Desktops refuse. Phones release the lock by themselves on the way out.
        await (screen.orientation as LockableOrientation).lock?.("landscape").catch(() => {})
    }
}

/** Fullscreen for a container that shows a video, turned to fit it on phones. */
export function useFullscreen(
    container: RefObject<HTMLElement | null>,
    video: RefObject<HTMLVideoElement | null>
) {
    const [isFullscreen, setIsFullscreen] = useState(false)

    useEffect(() => {
        const update = () => setIsFullscreen(document.fullscreenElement === container.current)
        document.addEventListener("fullscreenchange", update)
        return () => document.removeEventListener("fullscreenchange", update)
    }, [container])

    const toggle = async () => {
        try {
            if (document.fullscreenElement) await document.exitFullscreen()
            else if (container.current && video.current) {
                await enterFullscreen(container.current, video.current)
            }
        } catch (error) {
            console.warn("[screen-share] Could not toggle fullscreen", error)
        }
    }

    return [isFullscreen, toggle] as const
}
