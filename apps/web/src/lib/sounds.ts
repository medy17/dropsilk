import { usePreferences } from "@/features/settings/preferences"

export type SoundName =
    | "connect"
    | "disconnect"
    | "error"
    | "invite"
    | "queue_start"
    | "receive_complete"
    | "send_complete"

const cache = new Map<SoundName, HTMLAudioElement>()

export function playSound(name: SoundName) {
    if (!usePreferences.getState().sounds) return

    let audio = cache.get(name)
    if (!audio) {
        audio = new Audio(`/sounds/${name}.mp3`)
        cache.set(name, audio)
    }
    audio.currentTime = 0
    // Browsers refuse to play audio before the first interaction, which is fine to ignore.
    audio.play().catch(() => {})
}
