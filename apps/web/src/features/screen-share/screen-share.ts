import { api } from "@dropsilk/backend/api"
import { toast } from "sonner"
import { useFlight } from "@/features/flight/flight-store"
import { call } from "@/features/flight/session"
import type { ChannelDriver } from "@/features/link/channel-driver"
import { i18n } from "@/i18n"
import { errorCode } from "@/lib/backend"
import { isMobileDevice } from "@/lib/platform"
import { DEFAULT_QUALITY, type StreamQuality, useScreenShare } from "./screen-share-store"

const QUALITY_CONSTRAINTS: Record<StreamQuality, MediaTrackConstraints> = {
    quality: { frameRate: 60, height: 1080 },
    clarity: { frameRate: 15, height: 1080 },
    smoothness: { frameRate: 30, height: 720 },
    performance: { frameRate: 15, height: 480 }
}

export type AudioSupport = "full" | "tab-only" | "none"

export function isScreenShareSupported() {
    return !isMobileDevice() && !!navigator.mediaDevices?.getDisplayMedia
}

/** What the browser can capture next to the picture. There is no feature test for this. */
export function screenAudioSupport(): AudioSupport {
    const { userAgent } = navigator
    if (userAgent.includes("Firefox/")) return "tab-only"
    if (!userAgent.includes("Chrome/")) return "none"
    return userAgent.includes("Macintosh") ? "tab-only" : "full"
}

function audioConstraints(): MediaTrackConstraints | boolean {
    if (screenAudioSupport() === "none") return false
    if (navigator.userAgent.includes("Firefox/")) return true
    return {
        // These are tuned for voices and ruin music.
        echoCancellation: false,
        noiseSuppression: false,
        suppressLocalAudioPlayback: true
    } as MediaTrackConstraints
}

function stopTracks(stream: MediaStream | null) {
    for (const track of stream?.getTracks() ?? []) track.stop()
}

export const screenShareDriver: ChannelDriver = {
    role(room) {
        if (!room.peer) return null
        if (room.self.isSharingScreen) return "offerer"
        return room.peer.isSharingScreen ? "answerer" : null
    },
    setup(connection, role) {
        if (role === "offerer") {
            const { localStream } = useScreenShare.getState()
            for (const track of localStream?.getTracks() ?? []) {
                connection.addTrack(track, localStream!)
            }
            return
        }
        connection.addEventListener("track", ({ streams }) => {
            useScreenShare.setState({ remoteStream: streams[0] ?? null })
        })
    },
    onClosed() {
        // The peer left while a share was running, or they stopped sharing.
        stopTracks(useScreenShare.getState().localStream)
        useScreenShare.setState({ localStream: null, remoteStream: null, quality: DEFAULT_QUALITY })
    }
}

/** Starting again before the room knows about the stop would end the new share as well. */
let stopping: Promise<unknown> = Promise.resolve()

export async function startScreenShare() {
    if (useScreenShare.getState().localStream) return
    await stopping
    if (!useFlight.getState().room?.peer) {
        toast(i18n.t("waitingForPeerTitle"), { description: i18n.t("waitingForPeerToShare") })
        return
    }

    let stream: MediaStream
    try {
        stream = await navigator.mediaDevices.getDisplayMedia({
            video: QUALITY_CONSTRAINTS[DEFAULT_QUALITY],
            audio: audioConstraints()
        })
    } catch (error) {
        // Closing the browser's picker is a choice, not a failure.
        if (error instanceof DOMException && error.name === "NotAllowedError") return
        toast.error(i18n.t("screenShareError"), {
            description: i18n.t("screenShareErrorDescription")
        })
        return
    }

    const [audio] = stream.getAudioTracks()
    if (audio) audio.contentHint = "music"
    // The browser's own "Stop sharing" button ends the track.
    stream.getVideoTracks()[0].addEventListener("ended", () => stopScreenShare())

    useScreenShare.setState({ localStream: stream })
    try {
        await call(api.rooms.setScreenShare, { active: true })
    } catch (error) {
        stopTracks(stream)
        useScreenShare.setState({ localStream: null })
        toast.error(i18n.t("screenShareError"), {
            description:
                errorCode(error) === "PEER_ALREADY_SHARING"
                    ? i18n.t("peerAlreadySharing")
                    : i18n.t("screenShareErrorDescription")
        })
    }
}

export function stopScreenShare() {
    const { localStream } = useScreenShare.getState()
    if (!localStream) return
    stopTracks(localStream)
    useScreenShare.setState({ localStream: null, quality: DEFAULT_QUALITY })
    stopping = call(api.rooms.setScreenShare, { active: false }).catch(() => {})
}

export async function setStreamQuality(quality: StreamQuality) {
    const [track] = useScreenShare.getState().localStream?.getVideoTracks() ?? []
    if (!track) return
    try {
        await track.applyConstraints(QUALITY_CONSTRAINTS[quality])
        useScreenShare.setState({ quality })
    } catch (error) {
        console.warn("[screen-share] Could not change the quality", error)
    }
}
