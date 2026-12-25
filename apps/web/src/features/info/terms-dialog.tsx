import { useTranslation } from "react-i18next"
import { InfoDialog } from "./info-dialog"
import {
    LastUpdated,
    Prose,
    ProseList,
    ProseParagraph,
    ProseSection,
    ProseSections,
    type SectionKeys
} from "./prose"

const FORBIDDEN_CONTENT = [
    "useOfServiceListItem1",
    "useOfServiceListItem2",
    "useOfServiceListItem3",
    "useOfServiceListItem4"
] as const

const REMAINING_SECTIONS: SectionKeys = [
    ["noWarranty", "noWarrantyDescription"],
    ["limitationOfLiability", "limitationOfLiabilityDescription"],
    ["privacyPolicy", "privacyTermsInfo"],
    ["userConduct", "userConductDescription"],
    ["changesToTerms", "changesToTermsDescription"],
    ["contactUs", "contactUsDescription"]
]

export default function TermsDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    return (
        <InfoDialog title={t("termsOfService")} onClose={onClose}>
            <Prose>
                <LastUpdated date="2026-12-25T00:00:00Z" />
                <ProseParagraph>{t("termsOfServiceIntro")}</ProseParagraph>
                <ProseSection title={t("useOfService")}>
                    <ProseParagraph>{t("useOfServiceDescription")}</ProseParagraph>
                    <ProseList>
                        {FORBIDDEN_CONTENT.map((key) => (
                            <li key={key}>{t(key)}</li>
                        ))}
                    </ProseList>
                </ProseSection>
                <ProseSections sections={REMAINING_SECTIONS} />
            </Prose>
        </InfoDialog>
    )
}
