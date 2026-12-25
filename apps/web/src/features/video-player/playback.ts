/** How far an arrow key moves. */
export const KEY_STEP_SECONDS = 5

/** What the controls show about a `<video>`. */
export type Playback = {
    isReady: boolean
    isPaused: boolean
    currentTime: number
    /** Zero while it is unknown, as for some live recordings. */
    duration: number
    /** Where the part around the current time that is ready to play ends. */
    bufferedUntil: number
    /** Zero when muted. */
    volume: number
    rate: number
    width: number
    height: number
}

export const INITIAL_PLAYBACK: Playback = {
    isReady: false,
    isPaused: true,
    currentTime: 0,
    duration: 0,
    bufferedUntil: 0,
    volume: 1,
    rate: 1,
    width: 0,
    height: 0
}

/** The next video starts as loud as the last one was. */
let savedVolume = 1

export function readPlayback(video: HTMLVideoElement): Playback {
    return {
        isReady: video.readyState >= video.HAVE_METADATA,
        isPaused: video.paused,
        currentTime: video.currentTime,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        bufferedUntil: bufferedUntil(video),
        volume: video.muted ? 0 : video.volume,
        rate: video.playbackRate,
        width: video.videoWidth,
        height: video.videoHeight
    }
}

function bufferedUntil({ buffered, currentTime }: HTMLVideoElement) {
    for (let index = 0; index < buffered.length; index++) {
        if (buffered.start(index) <= currentTime && currentTime <= buffered.end(index)) {
            return buffered.end(index)
        }
    }
    return 0
}

export function togglePlay(video: HTMLVideoElement) {
    if (!video.paused) return video.pause()
    // Rejects when a pause interrupts it, or when the browser wants a click first.
    video.play().catch(() => {})
}

export function seekBy(video: HTMLVideoElement, seconds: number) {
    const end = Number.isFinite(video.duration) ? video.duration : Number.POSITIVE_INFINITY
    video.currentTime = Math.min(end, Math.max(0, video.currentTime + seconds))
}

export function restoreVolume(video: HTMLVideoElement) {
    video.volume = savedVolume
}

export function changeVolume(video: HTMLVideoElement, volume: number) {
    video.volume = volume
    video.muted = volume === 0
    if (volume > 0) savedVolume = volume
}

export function toggleMute(video: HTMLVideoElement) {
    if (video.muted || video.volume === 0) changeVolume(video, savedVolume)
    else video.muted = true
}
