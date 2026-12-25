import { type RefObject, useEffect, useReducer } from "react"

/** Only Safari has these. Other browsers play the first audio track of a file. */
type AudioTrack = { label: string; language: string; enabled: boolean }
type AudioTrackList = EventTarget & ArrayLike<AudioTrack>
type VideoWithAudioTracks = HTMLVideoElement & { audioTracks?: AudioTrackList }

const TRACK_EVENTS = ["addtrack", "removetrack", "change"]

const audioTracks = (video: VideoWithAudioTracks | null) => Array.from(video?.audioTracks ?? [])
const subtitleTracks = (video: HTMLVideoElement | null) =>
    Array.from(video?.textTracks ?? []).filter(
        ({ kind }) => kind === "subtitles" || kind === "captions"
    )

/** The audio and subtitle tracks inside a video file, as far as the browser exposes them. */
export function useTracks(videoRef: RefObject<HTMLVideoElement | null>) {
    const [, refresh] = useReducer((count: number) => count + 1, 0)

    useEffect(() => {
        const video: VideoWithAudioTracks | null = videoRef.current
        if (!video) return
        const lists = [video.textTracks, video.audioTracks].filter((list) => !!list)
        for (const list of lists) {
            for (const event of TRACK_EVENTS) list.addEventListener(event, refresh)
        }
        return () => {
            for (const list of lists) {
                for (const event of TRACK_EVENTS) list.removeEventListener(event, refresh)
            }
        }
    }, [videoRef])

    const audio = audioTracks(videoRef.current)
    const subtitles = subtitleTracks(videoRef.current)

    return {
        audio,
        activeAudio: audio.findIndex(({ enabled }) => enabled),
        selectAudio(selected: number) {
            audioTracks(videoRef.current).forEach((track, index) => {
                track.enabled = index === selected
            })
        },
        subtitles,
        /** -1 when they are off. */
        activeSubtitles: subtitles.findIndex(({ mode }) => mode === "showing"),
        selectSubtitles(selected: number) {
            subtitleTracks(videoRef.current).forEach((track, index) => {
                track.mode = index === selected ? "showing" : "disabled"
            })
        }
    }
}
