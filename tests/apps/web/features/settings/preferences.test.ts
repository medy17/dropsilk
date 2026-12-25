// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"
import {
    CHUNK_SIZE_RANGE,
    clearStoredData,
    DEFAULT_PREFERENCES,
    hasAnsweredPrivacyNotice,
    type Preferences,
    usePreferences
} from "@/features/settings/preferences"

function load(stored: Record<string, string> = {}) {
    for (const [key, value] of Object.entries(stored)) localStorage.setItem(key, value)
    usePreferences.getState().load()
    return usePreferences.getState()
}

beforeEach(() => {
    localStorage.clear()
    usePreferences.setState({ ...DEFAULT_PREFERENCES, isLoaded: false })
})

describe("loading", () => {
    it("starts with the defaults on a new device", () => {
        expect(load()).toMatchObject({ ...DEFAULT_PREFERENCES, isLoaded: true })
        expect(hasAnsweredPrivacyNotice()).toBe(false)
    })

    it("reads what DropSilk 3 stored", () => {
        const preferences = load({
            "dropsilk-sounds-enabled": "false",
            "dropsilk-privacy-consent": "true",
            "dropsilk-mode": "light",
            "dropsilk-color-theme": "sunset",
            "dropsilk-animation-quality": "off",
            "dropsilk-system-font": "true",
            "dropsilk-auto-download": "true",
            "dropsilk-auto-download-max-size": "0.5",
            "dropsilk-preview-consent": '{"pptx":"deny"}',
            "dropsilk-use-opfs-buffer": "true",
            "dropsilk-chunk-size": "65536"
        })
        expect(preferences).toMatchObject({
            sounds: false,
            analytics: true,
            mode: "light",
            theme: "sunset",
            animation: "off",
            systemFont: true,
            autoDownload: true,
            autoDownloadMaxMb: 0.5,
            pptxConsent: "deny",
            safeMode: true,
            chunkSize: 65_536
        } satisfies Preferences)
        expect(hasAnsweredPrivacyNotice()).toBe(true)
    })

    it("falls back to the defaults for values that make no sense", () => {
        const preferences = load({
            "dropsilk-mode": "sepia",
            "dropsilk-color-theme": "constructor",
            "dropsilk-animation-quality": "",
            "dropsilk-auto-download-max-size": "NaN",
            "dropsilk-preview-consent": "{",
            "dropsilk-chunk-size": ""
        })
        expect(preferences).toMatchObject(DEFAULT_PREFERENCES)
    })

    it("keeps numbers within their range", () => {
        expect(load({ "dropsilk-chunk-size": "1" }).chunkSize).toBe(CHUNK_SIZE_RANGE.min)
        expect(load({ "dropsilk-chunk-size": "99999999" }).chunkSize).toBe(CHUNK_SIZE_RANGE.max)
    })
})

describe("migrating settings from before palettes and modes were separate", () => {
    it("carries the palette and performance mode over, and cleans up", () => {
        const { theme, animation } = load({
            "dropsilk-theme": "midnight",
            "dropsilk-performance-mode": "true"
        })
        expect({ theme, animation }).toEqual({ theme: "midnight", animation: "performance" })
        expect(Object.keys(localStorage).sort()).toEqual([
            "dropsilk-animation-quality",
            "dropsilk-color-theme"
        ])
    })

    it("never overrides a newer choice", () => {
        const { theme, animation } = load({
            "dropsilk-theme": "midnight",
            "dropsilk-color-theme": "sunset",
            "dropsilk-performance-mode": "true",
            "dropsilk-animation-quality": "off"
        })
        expect({ theme, animation }).toEqual({ theme: "sunset", animation: "off" })
    })

    it("doesn't mistake the old light and dark themes for palettes", () => {
        expect(load({ "dropsilk-theme": "dark" }).theme).toBe("default")
        expect(localStorage).toHaveLength(0)
    })
})

describe("saving", () => {
    it("survives a reload", () => {
        const changes: Preferences = {
            sounds: false,
            analytics: true,
            mode: "light",
            theme: "midnight",
            animation: "performance",
            systemFont: true,
            autoDownload: true,
            autoDownloadMaxMb: 12.5,
            pptxConsent: "allow",
            safeMode: true,
            chunkSize: 131_072
        }
        usePreferences.getState().set(changes)
        usePreferences.setState({ ...DEFAULT_PREFERENCES, isLoaded: false })
        expect(load()).toMatchObject(changes)
    })

    it("clears its own keys and leaves the rest of the origin alone", () => {
        load({ hasSeenInvitePulse: "true", i18nextLng: "fr", unrelated: "1" })
        usePreferences.getState().set({ sounds: false })
        clearStoredData()
        expect(Object.keys(localStorage)).toEqual(["unrelated"])
    })
})
