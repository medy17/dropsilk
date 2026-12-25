import { Check, Clipboard, Copy, type LucideIcon, Share2 } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { HostedDialog } from "@/features/dialogs/hosted-dialog"
import { flightLink, vibrate } from "@/lib/platform"
import { copyToClipboard } from "@/lib/utils"
import { FlightQrCode } from "./flight-qr-code"
import { useFlight } from "./flight-store"

const COPIED_FEEDBACK_MS = 2000

export default function InviteDialog({ onClose }: { onClose(): void }) {
    const { t } = useTranslation()
    const code = useFlight((state) => state.room?.code)
    if (!code) return null

    const link = flightLink(code)
    const share = () =>
        navigator
            .share({
                title: t("joinMyFlight"),
                text: t("joinMyFlightDescription", { code }),
                url: link
            })
            .catch((error: Error) => {
                if (error.name !== "AbortError") toast.error(t("shareFailed"))
            })

    return (
        <HostedDialog
            onClose={onClose}
            className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[400px]"
        >
            <DialogHeader>
                <DialogTitle>{t("inviteOthers")}</DialogTitle>
            </DialogHeader>
            <div className="tint-primary rounded-lg border border-brand p-4 text-center">
                <p className="select-all font-bold font-mono text-2xl text-brand tracking-[0.2em]">
                    {code}
                </p>
                <p className="text-muted-foreground text-sm">{t("flightCode")}</p>
            </div>
            <div className="tint-subtle flex justify-center rounded-xl border border-brand/20 p-6">
                <FlightQrCode link={link} />
            </div>
            <DialogDescription className="-mt-1 text-balance text-center">
                {t("scanQrCodeToJoin")}
            </DialogDescription>
            <div className="flex flex-col gap-4">
                <CopyButton
                    text={link}
                    icon={Clipboard}
                    label={t("copyLink")}
                    copiedLabel={t("linkCopied")}
                />
                {"share" in navigator && (
                    <Button variant="secondary" size="lg" onClick={share}>
                        <Share2 />
                        {t("share")}
                    </Button>
                )}
                <CopyButton
                    text={code}
                    icon={Copy}
                    label={t("copyCodeOnly")}
                    copiedLabel={t("codeCopied")}
                    variant="secondary"
                />
            </div>
        </HostedDialog>
    )
}

function CopyButton({
    text,
    icon: Icon,
    label,
    copiedLabel,
    variant
}: {
    text: string
    icon: LucideIcon
    label: string
    copiedLabel: string
    variant?: "secondary"
}) {
    const { t } = useTranslation()
    const [copiedAt, setCopiedAt] = useState(0)

    useEffect(() => {
        if (!copiedAt) return
        const timer = setTimeout(() => setCopiedAt(0), COPIED_FEEDBACK_MS)
        return () => clearTimeout(timer)
    }, [copiedAt])

    const copy = async () => {
        if (await copyToClipboard(text)) {
            vibrate([50, 40, 15])
            setCopiedAt(Date.now())
        } else {
            toast.error(t("copyFailed"))
        }
    }

    return (
        <Button
            variant={variant}
            size="lg"
            className={copiedAt ? "border-success text-success" : undefined}
            onClick={copy}
        >
            {copiedAt ? <Check /> : <Icon />}
            <span aria-live="polite">{copiedAt ? copiedLabel : label}</span>
        </Button>
    )
}
