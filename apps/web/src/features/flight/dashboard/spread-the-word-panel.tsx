import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { openDialog } from "@/features/dialogs/dialog-store"
import { Panel } from "./panel"

export function SpreadTheWordPanel() {
    const { t } = useTranslation()
    return (
        <Panel title={t("loveDropSilk")}>
            <p className="mb-6 leading-tight">{t("loveDropSilkDescription")}</p>
            <Button
                variant="secondary"
                className="mt-auto w-fit"
                onClick={() => openDialog({ id: "invite" })}
            >
                {t("shareApp")}
            </Button>
        </Panel>
    )
}
