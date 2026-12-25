import { useTranslation } from "react-i18next"
import { InfoDialog } from "./info-dialog"
import { Prose, ProseSections, type SectionKeys } from "./prose"

const SECTIONS: SectionKeys = [
    ["endToEndEncryption", "endToEndEncryptionDescription"],
    ["noCloudStorageRisk", "noCloudStorageInfo"],
    ["ephemeralSessions", "ephemeralSessionsInfo"],
    ["yourResponsibility", "yourResponsibilityDescription"]
]

export default function SecurityDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    return (
        <InfoDialog title={t("securityByDesign")} onClose={onClose}>
            <Prose>
                <ProseSections sections={SECTIONS} />
            </Prose>
        </InfoDialog>
    )
}
