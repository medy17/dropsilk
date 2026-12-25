import { Trans, useTranslation } from "react-i18next"
import { toast } from "sonner"
import { THEMES } from "@/features/theme/themes"
import { isDiskBufferSupported } from "@/features/transfer/file-sink"
import { isLanguage, LANGUAGES, type Language, setLanguage } from "@/i18n"
import { desktopBridge } from "@/lib/platform"
import { AUTO_DOWNLOAD_RANGE, CHUNK_SIZE_RANGE, usePreferences } from "./preferences"
import { ChoiceSetting, NumberSetting, SelectSetting, ToggleSetting } from "./setting-controls"

const LANGUAGE_OPTIONS = Object.entries(LANGUAGES) as [Language, string][]

function ThemeName({ name, colors }: { name: string; colors: readonly string[] }) {
    return (
        <span className="flex items-center gap-2">
            <span aria-hidden="true" className="flex overflow-hidden rounded-full border">
                {colors.map((color) => (
                    <span key={color} className="h-3.5 w-2" style={{ backgroundColor: color }} />
                ))}
            </span>
            {name}
        </span>
    )
}

export function GeneralSettings() {
    const { t, i18n } = useTranslation()
    const preferences = usePreferences()
    const { set } = preferences

    return (
        <>
            <ToggleSetting
                label={t("sounds")}
                description={t("soundsDescription")}
                checked={preferences.sounds}
                onChange={(sounds) => set({ sounds })}
            />
            {!desktopBridge() && (
                <ToggleSetting
                    label={t("analytics")}
                    description={t("analyticsDescription")}
                    checked={preferences.analytics}
                    onChange={(analytics) => set({ analytics })}
                />
            )}
            <ToggleSetting
                label={t("darkMode")}
                description={t("darkModeDescription")}
                checked={preferences.mode === "dark"}
                onChange={(isDark) => set({ mode: isDark ? "dark" : "light" })}
            />
            <SelectSetting
                label={t("theme")}
                description={t("themeDescription")}
                value={preferences.theme}
                options={THEMES.map(({ id, name, primary, secondary }) => [
                    id,
                    <ThemeName
                        key={id}
                        name={id === "default" ? t("default") : name}
                        colors={[primary, secondary]}
                    />
                ])}
                onChange={(theme) => set({ theme })}
            />
            <ChoiceSetting
                label={t("animationQuality")}
                description={t("animationQualityDescription")}
                value={preferences.animation}
                options={[
                    ["quality", t("best")],
                    ["performance", t("basic")],
                    ["off", t("off")]
                ]}
                onChange={(animation) => set({ animation })}
            />
            <SelectSetting
                label={t("language")}
                description={t("languageDescription")}
                value={isLanguage(i18n.language) ? i18n.language : "en"}
                options={LANGUAGE_OPTIONS}
                onChange={setLanguage}
            />
            <ToggleSetting
                label={t("preferSystemFont")}
                description={t("preferSystemFontDescription")}
                checked={preferences.systemFont}
                onChange={(systemFont) => set({ systemFont })}
            />
            <ToggleSetting
                label={t("autoDownload")}
                description={t("autoDownloadDescription")}
                checked={preferences.autoDownload}
                onChange={(autoDownload) => set({ autoDownload })}
            />
            {preferences.autoDownload && (
                <NumberSetting
                    label={t("autoDownloadMaxSize")}
                    description={t("autoDownloadMaxSizeDescription")}
                    value={preferences.autoDownloadMaxMb}
                    range={AUTO_DOWNLOAD_RANGE}
                    step="any"
                    onChange={(autoDownloadMaxMb) => set({ autoDownloadMaxMb })}
                    onAdjusted={() =>
                        toast(t("autoDownloadSizeAdjusted"), {
                            description: t("autoDownloadSizeAdjustedDescription")
                        })
                    }
                />
            )}
            <ChoiceSetting
                label={t("pptxPreview")}
                description={t("pptxPreviewDescription")}
                value={preferences.pptxConsent}
                options={[
                    ["ask", t("ask")],
                    ["allow", t("allow")],
                    ["deny", t("deny")]
                ]}
                onChange={(pptxConsent) => set({ pptxConsent })}
            />
        </>
    )
}

export function AdvancedSettings() {
    const { t } = useTranslation()
    const safeMode = usePreferences((state) => state.safeMode)
    const chunkSize = usePreferences((state) => state.chunkSize)
    const set = usePreferences((state) => state.set)
    const isSafeModeSupported = isDiskBufferSupported()

    return (
        <>
            <ToggleSetting
                label={t("safeMode")}
                description={t(isSafeModeSupported ? "safeModeInfo" : "safeModeUnsupported")}
                checked={safeMode && isSafeModeSupported}
                disabled={!isSafeModeSupported}
                onChange={(checked) => set({ safeMode: checked })}
            />
            <NumberSetting
                label={t("transferChunkSize")}
                description={<Trans i18nKey="transferChunkSizeDescription" />}
                value={chunkSize}
                range={CHUNK_SIZE_RANGE}
                step={CHUNK_SIZE_RANGE.min}
                onChange={(size) => set({ chunkSize: Math.round(size) })}
                onAdjusted={() =>
                    toast(t("chunkSizeAdjusted"), {
                        description: t("chunkSizeAdjustedDescription", CHUNK_SIZE_RANGE)
                    })
                }
            />
        </>
    )
}
