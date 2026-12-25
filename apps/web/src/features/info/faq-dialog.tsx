import { useTranslation } from "react-i18next"
import { InfoDialog } from "./info-dialog"
import { Prose, ProseSections, type SectionKeys } from "./prose"

const QUESTIONS: SectionKeys = [
    ["fileSizeLimit", "fileSizeLimitDescription"],
    ["slowTransferSpeed", "slowTransferSpeedDescription"],
    ["isDropSilkFree", "isDropSilkFreeDescription"],
    ["supportedBrowsers", "supportedBrowsersDescription"],
    ["whatHappensIfDisconnected", "disconnectedAnswer"],
    ["howDoesScreenSharingWork", "howDoesScreenSharingWorkDescription"]
]

export default function FaqDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    return (
        <InfoDialog title={t("frequentlyAskedQuestions")} onClose={onClose}>
            <Prose>
                <ProseSections sections={QUESTIONS} />
            </Prose>
        </InfoDialog>
    )
}
