import { create } from "zustand"

export type StreamQuality = "quality" | "clarity" | "smoothness" | "performance"

type ScreenShareState = {
    /** Your own screen, while you are sharing it. */
    localStream: MediaStream | null
    /** The peer's screen, while they are sharing it. */
    remoteStream: MediaStream | null
    quality: StreamQuality
}

export const DEFAULT_QUALITY: StreamQuality = "smoothness"

export const useScreenShare = create<ScreenShareState>()(() => ({
    localStream: null,
    remoteStream: null,
    quality: DEFAULT_QUALITY
}))
