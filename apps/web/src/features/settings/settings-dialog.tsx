import { useTranslation } from "react-i18next"
import { InfoDialog } from "@/features/info/info-dialog"
import { ResetPreferences } from "./reset-preferences"
import { AdvancedSettings, GeneralSettings } from "./settings-list"
import { EnableAll, SettingsSummary } from "./settings-summary"

/** Every change applies at once and is stored on this device. */
export default function SettingsDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    return (
        <InfoDialog title={t("settings")} onClose={onClose}>
            <div className="max-h-90 overflow-y-auto overscroll-contain rounded-lg border-2 p-2">
                <GeneralSettings />
                <h3 className="mt-4 border-t px-3 pt-4 pb-1 font-semibold text-muted-foreground text-sm uppercase tracking-wider">
                    {t("advanced")}
                </h3>
                <AdvancedSettings />
                <div className="mt-4 flex justify-center border-t p-4 pb-2">
                    <ResetPreferences />
                </div>
            </div>
            <div className="mt-6 space-y-2 border-t-2 pt-4">
                <EnableAll />
                <SettingsSummary />
            </div>
        </InfoDialog>
    )
}
