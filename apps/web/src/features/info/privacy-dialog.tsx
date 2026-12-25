import { useTranslation } from "react-i18next"
import { InfoDialog } from "./info-dialog"
import { LabelledItem, LastUpdated, Prose, ProseList, ProseParagraph, ProseSection } from "./prose"

const GOOGLE_PRIVACY = "https://policies.google.com/privacy"

const THIRD_PARTIES = [
    ["googleAnalytics", GOOGLE_PRIVACY],
    ["googleStunServers", GOOGLE_PRIVACY],
    ["googleRecaptcha", GOOGLE_PRIVACY],
    ["convexService", "https://www.convex.dev/legal/privacy"],
    ["vercelService", "https://vercel.com/legal/privacy-policy"],
    ["cloudflareService", "https://www.cloudflare.com/privacypolicy/"],
    ["microsoft", "https://www.microsoft.com/en-us/privacy/privacystatement"]
] as const

export default function PrivacyDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    return (
        <InfoDialog title={t("privacyAndCookiePolicy")} onClose={onClose}>
            <Prose>
                <LastUpdated date="2026-12-25T00:00:00Z" />
                <ProseParagraph>{t("privacyPolicyIntro")}</ProseParagraph>

                <ProseSection title={t("dataWeDoNotCollect")}>
                    <ProseParagraph>{t("dataWeDoNotCollectInfo")}</ProseParagraph>
                </ProseSection>

                <ProseSection title={t("dataWeProcess")}>
                    <ProseList>
                        <LabelledItem text={t("signalingDataInfo")} />
                        <LabelledItem text={t("previewUploadsInfo")} />
                    </ProseList>
                </ProseSection>

                <ProseSection title={t("cookiesAndLocalStorage")}>
                    <ProseParagraph>{t("cookiesAndLocalStorageDescription")}</ProseParagraph>
                    <ProseList>
                        <LabelledItem text={t("essentialStorageInfo")} />
                        <LabelledItem text={t("analyticsWithConsentInfo")} />
                    </ProseList>
                </ProseSection>

                <ProseSection title={t("yourRights")}>
                    <ProseParagraph>{t("yourRightsInfo")}</ProseParagraph>
                    <ProseList>
                        <LabelledItem text={t("rightToAccessAndErase")} />
                        <LabelledItem text={t("rightToWithdrawConsentInfo")} />
                        <LabelledItem text={t("rightToDoNotSell")} />
                    </ProseList>
                </ProseSection>

                <ProseSection title={t("thirdPartyServices")}>
                    <ProseParagraph>{t("thirdPartyServicesDescription")}</ProseParagraph>
                    <ProseList>
                        {THIRD_PARTIES.map(([key, href]) => (
                            <LabelledItem key={key} text={t(key)} href={href} />
                        ))}
                    </ProseList>
                    <ProseParagraph>{t("thirdPartyServicesReview")}</ProseParagraph>
                </ProseSection>
            </Prose>
        </InfoDialog>
    )
}
