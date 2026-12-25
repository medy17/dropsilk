import { api } from "@dropsilk/backend/api"
import { Check, Copy, ExternalLink, Mail } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { backend, errorCode } from "@/lib/backend"
import { vibrate } from "@/lib/platform"
import { copyToClipboard } from "@/lib/utils"
import { InfoDialog } from "./info-dialog"
import { Recaptcha } from "./recaptcha"

const SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY
const ISSUES_URL = "https://github.com/medy17/dropsilk/issues"
const COPIED_MS = 2000

type Problem = "verificationFailed" | "verificationUnavailable" | "tooManyAttemptsDescription"
type Step =
    | { id: "intro" | "verify" | "unavailable" }
    | { id: "problem"; problem: Problem }
    | { id: "revealed"; email: string }

export default function ContactDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    return (
        <InfoDialog title={t("contact")} onClose={onClose}>
            {SITE_KEY ? <EmailReveal siteKey={SITE_KEY} /> : <Unavailable />}
        </InfoDialog>
    )
}

function EmailReveal({ siteKey }: { siteKey: string }) {
    const { t } = useTranslation()
    const [step, setStep] = useState<Step>({ id: "intro" })

    const reveal = async (recaptchaToken: string) => {
        try {
            const email = await backend().action(api.contact.revealEmail, { recaptchaToken })
            setStep({ id: "revealed", email })
        } catch (error) {
            const code = errorCode(error)
            if (code === "NOT_CONFIGURED") setStep({ id: "unavailable" })
            else if (code === "RATE_LIMITED")
                setStep({ id: "problem", problem: "tooManyAttemptsDescription" })
            else setStep({ id: "problem", problem: "verificationFailed" })
        }
    }

    if (step.id === "unavailable") return <Unavailable />
    if (step.id === "revealed") return <Email address={step.email} />
    return (
        <div className="space-y-4">
            <p className="text-muted-foreground leading-relaxed">{t("contactDescription")}</p>
            {step.id === "problem" && (
                <p role="alert" className="text-destructive">
                    {t(step.problem)}
                </p>
            )}
            {step.id === "verify" ? (
                <Recaptcha
                    siteKey={siteKey}
                    onSolved={reveal}
                    onError={() => setStep({ id: "problem", problem: "verificationUnavailable" })}
                />
            ) : (
                <Button size="lg" className="w-full" onClick={() => setStep({ id: "verify" })}>
                    <Mail />
                    {step.id === "problem" ? t("tryAgain") : t("viewEmail")}
                </Button>
            )}
        </div>
    )
}

function Email({ address }: { address: string }) {
    const { t } = useTranslation()
    const [isCopied, setIsCopied] = useState(false)

    const copy = async () => {
        if (!(await copyToClipboard(address))) {
            toast.error(t("emailCopyFailed"))
            return
        }
        vibrate([50, 40, 15])
        setIsCopied(true)
        setTimeout(() => setIsCopied(false), COPIED_MS)
    }

    return (
        <div className="space-y-4">
            <a
                href={`mailto:${address}`}
                className="block break-all rounded-lg border border-brand bg-secondary p-4 text-center font-bold font-mono text-brand text-lg outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
                {address}
            </a>
            <Button size="lg" className="w-full" onClick={copy}>
                {isCopied ? <Check /> : <Copy />}
                {isCopied ? t("emailCopied") : t("copyEmail")}
            </Button>
        </div>
    )
}

function Unavailable() {
    const { t } = useTranslation()
    return (
        <div className="space-y-4">
            <div className="space-y-1">
                <h3 className="font-semibold">{t("contactUnavailable")}</h3>
                <p className="text-muted-foreground">{t("contactUnavailableDescription")}</p>
            </div>
            <Button asChild size="lg" className="w-full">
                <a href={ISSUES_URL} target="_blank" rel="noopener noreferrer">
                    <ExternalLink />
                    {t("openGithubIssues")}
                </a>
            </Button>
        </div>
    )
}
