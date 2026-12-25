import { useId } from "react"
import { useTranslation } from "react-i18next"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { THEMES } from "@/features/theme/themes"
import { isDiskBufferSupported } from "@/features/transfer/file-sink"
import { desktopBridge } from "@/lib/platform"
import { usePreferences } from "./preferences"

/** Every on/off setting that this device offers, for "Enable All". */
function availableSwitches() {
    return [
        "sounds",
        "systemFont",
        "autoDownload",
        ...(desktopBridge() ? [] : (["analytics"] as const)),
        ...(isDiskBufferSupported() ? (["safeMode"] as const) : [])
    ] as const
}

export function EnableAll() {
    const { t } = useTranslation()
    const id = useId()
    const switches = availableSwitches()
    const isAllOn = usePreferences((state) => switches.every((name) => state[name]))
    const set = usePreferences((state) => state.set)

    return (
        <div className="flex items-center gap-3">
            <Checkbox
                id={id}
                className="size-5"
                checked={isAllOn}
                onCheckedChange={(checked) =>
                    set(Object.fromEntries(switches.map((name) => [name, checked === true])))
                }
            />
            <Label htmlFor={id} className="text-base">
                {t("enableAll")}
            </Label>
        </div>
    )
}

export function SettingsSummary() {
    const { t } = useTranslation()
    const preferences = usePreferences()
    const { mode, theme, animation, systemFont, pptxConsent } = preferences
    const animationLabels = { quality: t("best"), performance: t("basic"), off: false }
    const themeName = THEMES.find(({ id }) => id === theme)?.name

    const entries: [label: string, value: string | boolean][] = [
        [t("sounds"), preferences.sounds],
        ...(desktopBridge()
            ? []
            : [[t("analytics"), preferences.analytics] satisfies [string, boolean]]),
        [t("mode"), t(mode)],
        [t("theme"), theme === "default" || !themeName ? t("default") : themeName],
        [t("animation"), animationLabels[animation]],
        [t("font"), t(systemFont ? "system" : "default")],
        [t("autoDownload"), preferences.autoDownload],
        [t("pptxPreview"), t(pptxConsent)],
        [t("safeMode"), preferences.safeMode]
    ]

    return (
        <p className="font-mono text-muted-foreground text-sm">
            {entries.map(([label, value], index) => (
                <span key={label}>
                    {index > 0 && " • "}
                    {label}: <SummaryValue value={value} />
                </span>
            ))}
        </p>
    )
}

function SummaryValue({ value }: { value: string | boolean }) {
    const { t } = useTranslation()
    if (typeof value === "string") return value
    return (
        <strong className={value ? "text-success" : "text-destructive"}>
            {t(value ? "on" : "off")}
        </strong>
    )
}
