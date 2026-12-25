import { useTranslation } from "react-i18next"
import { InfoDialog } from "./info-dialog"

export default function DonateDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    return (
        <InfoDialog title={t("supportDropSilk")} onClose={onClose} className="sm:max-w-[26.25rem]">
            {/* Ko-fi only comes in light colours. */}
            <iframe
                src="https://ko-fi.com/medy17/?hidefeed=true&widget=true&embed=true&preview=true"
                title="Ko-fi"
                loading="lazy"
                height={712}
                className="block w-full bg-[#f9f9f9] p-1"
            />
        </InfoDialog>
    )
}
