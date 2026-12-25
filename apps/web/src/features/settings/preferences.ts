import { create } from "zustand"
import { isThemeId, type ThemeId } from "@/features/theme/themes"

export type ColorMode = "light" | "dark"
export type AnimationQuality = "quality" | "performance" | "off"
export type Consent = "ask" | "allow" | "deny"

export type Preferences = {
    sounds: boolean
    analytics: boolean
    mode: ColorMode
    theme: ThemeId
    animation: AnimationQuality
    systemFont: boolean
    autoDownload: boolean
    autoDownloadMaxMb: number
    pptxConsent: Consent
    /** Buffer large incoming files on disk (OPFS) instead of in memory. */
    safeMode: boolean
    chunkSize: number
}

export const AUTO_DOWNLOAD_RANGE = { min: 0.001, max: 3000 }
export const CHUNK_SIZE_RANGE = { min: 16_384, max: 1_048_576 }

export const DEFAULT_PREFERENCES: Preferences = {
    sounds: true,
    analytics: false,
    mode: "dark",
    theme: "default",
    animation: "quality",
    systemFont: false,
    autoDownload: false,
    autoDownloadMaxMb: 100,
    pptxConsent: "ask",
    safeMode: false,
    chunkSize: 262_144
}

type Codec<T> = { key: string; parse: (raw: string) => T | undefined; format: (value: T) => string }

function bool(key: string): Codec<boolean> {
    return { key, parse: (raw) => raw === "true", format: String }
}

function choice<T extends string>(key: string, options: readonly T[]): Codec<T> {
    return {
        key,
        parse: (raw) => options.find((option) => option === raw),
        format: (value) => value
    }
}

function number(key: string, { min, max }: { min: number; max: number }): Codec<number> {
    return {
        key,
        parse: (raw) => {
            const value = Number(raw)
            return raw && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : undefined
        },
        format: String
    }
}

// The storage keys and formats of earlier DropSilk versions, so that nobody loses their settings.
const CODECS: { [K in keyof Preferences]: Codec<Preferences[K]> } = {
    sounds: bool("dropsilk-sounds-enabled"),
    analytics: bool("dropsilk-privacy-consent"),
    mode: choice("dropsilk-mode", ["light", "dark"]),
    theme: {
        key: "dropsilk-color-theme",
        parse: (raw) => (isThemeId(raw) ? raw : undefined),
        format: (value) => value
    },
    animation: choice("dropsilk-animation-quality", ["quality", "performance", "off"]),
    systemFont: bool("dropsilk-system-font"),
    autoDownload: bool("dropsilk-auto-download"),
    autoDownloadMaxMb: number("dropsilk-auto-download-max-size", AUTO_DOWNLOAD_RANGE),
    pptxConsent: {
        key: "dropsilk-preview-consent",
        parse: (raw) => {
            try {
                const { pptx } = JSON.parse(raw) as { pptx?: string }
                return pptx === "allow" || pptx === "deny" ? pptx : undefined
            } catch {
                return undefined
            }
        },
        format: (value) => JSON.stringify({ pptx: value })
    },
    safeMode: bool("dropsilk-use-opfs-buffer"),
    chunkSize: number("dropsilk-chunk-size", CHUNK_SIZE_RANGE)
}

function migrateLegacyKeys() {
    // Before palettes and modes were separate settings, one key held either.
    const legacyTheme = localStorage.getItem("dropsilk-theme")
    if (legacyTheme === "midnight" || legacyTheme === "sunset") {
        if (!localStorage.getItem(CODECS.theme.key)) {
            localStorage.setItem(CODECS.theme.key, legacyTheme)
        }
    }
    if (
        localStorage.getItem("dropsilk-performance-mode") === "true" &&
        !localStorage.getItem(CODECS.animation.key)
    ) {
        localStorage.setItem(CODECS.animation.key, "performance")
    }
    for (const key of [
        "dropsilk-theme",
        "dropsilk-performance-mode",
        "dropsilk-defaults-migrated-v2"
    ]) {
        localStorage.removeItem(key)
    }
}

function read<K extends keyof Preferences>(name: K): Partial<Preferences> {
    const raw = localStorage.getItem(CODECS[name].key)
    const value = raw === null ? undefined : CODECS[name].parse(raw)
    return value === undefined ? {} : { [name]: value }
}

function write<K extends keyof Preferences>(name: K, value: Preferences[K]) {
    localStorage.setItem(CODECS[name].key, CODECS[name].format(value))
}

const NAMES = Object.keys(CODECS) as (keyof Preferences)[]

type PreferencesStore = Preferences & {
    /** False during prerendering and the first render, which use the defaults. */
    isLoaded: boolean
    load(): void
    set(changes: Partial<Preferences>): void
}

export const usePreferences = create<PreferencesStore>()((setState) => ({
    ...DEFAULT_PREFERENCES,
    isLoaded: false,
    load() {
        migrateLegacyKeys()
        const saved = Object.assign({}, ...NAMES.map(read)) as Partial<Preferences>
        setState({ ...saved, isLoaded: true })
    },
    set(changes) {
        for (const name of Object.keys(changes) as (keyof Preferences)[]) {
            write(name, changes[name] as never)
        }
        setState(changes)
    }
}))

/** Turning analytics on or off in the settings counts as an answer too. */
export function hasAnsweredPrivacyNotice() {
    return localStorage.getItem(CODECS.analytics.key) !== null
}

/** Clears everything DropSilk stores on this device, including onboarding progress. */
export function clearStoredData() {
    for (const key of Object.keys(localStorage)) {
        if (key.startsWith("dropsilk-") || key.startsWith("hasSeen") || key === "i18nextLng") {
            localStorage.removeItem(key)
        }
    }
}
