import { ExternalLink } from "lucide-react"
import { Trans, useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { InfoDialog } from "./info-dialog"
import { Prose } from "./prose"

const PARAGRAPHS = [
    "aboutMeDescription1",
    "aboutMeDescription2",
    "aboutMeDescription3",
    "aboutMeDescription4",
    "aboutMeDescription5",
    "aboutMeDescription6",
    "aboutMeDescription7",
    "aboutMeDescription8"
] as const

export default function AboutDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    return (
        <InfoDialog title={t("aboutMe")} onClose={onClose}>
            <Prose>
                {PARAGRAPHS.map((key) => (
                    <p key={key}>
                        <Trans i18nKey={key} />
                    </p>
                ))}
            </Prose>
            <Button asChild className="mt-6 w-full">
                <a
                    href="https://github.com/medy17/dropsilk"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <ExternalLink />
                    {t("githubProfile")}
                </a>
            </Button>
        </InfoDialog>
    )
}
