import { PREVIEW_MAX_BYTES } from "@dropsilk/backend/protocol"
import { CloudUpload, EyeOff } from "lucide-react"
import { useId, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { usePreferences } from "@/features/settings/preferences"
import { formatBytes } from "@/lib/format"
import type { PreviewerProps } from "../preview-dialog"
import { PreviewError } from "../preview-error"
import { PreviewLoading, PreviewMessage } from "../preview-status"
import { uploadPresentation } from "../upload-presentation"
import { usePrepared } from "../use-prepared"

const VIEWER_URL = "https://view.officeapps.live.com/op/embed.aspx"

/** Nothing leaves this device before the user has agreed, now or in the settings. */
export default function PptxPreview({ name, blob, onClose }: PreviewerProps) {
    const { t } = useTranslation()
    const consent = usePreferences((state) => state.pptxConsent)
    const setPreferences = usePreferences((state) => state.set)
    const [isAllowedOnce, setIsAllowedOnce] = useState(false)

    if (blob.size > PREVIEW_MAX_BYTES) {
        throw new PreviewError((t) =>
            t("pptxPreviewTooLarge", { limit: formatBytes(PREVIEW_MAX_BYTES) })
        )
    }
    if (consent === "allow" || isAllowedOnce) return <OfficeViewer name={name} blob={blob} />
    if (consent === "deny") {
        return (
            <PreviewMessage
                icon={<EyeOff />}
                title={t("previewUnavailable")}
                description={t("pptxPreviewDisabled")}
            />
        )
    }
    return (
        <UploadConsent
            onAllow={(remember) => {
                if (remember) setPreferences({ pptxConsent: "allow" })
                setIsAllowedOnce(true)
            }}
            onDecline={(remember) => {
                if (remember) setPreferences({ pptxConsent: "deny" })
                onClose()
            }}
        />
    )
}

function UploadConsent({
    onAllow,
    onDecline
}: {
    onAllow(remember: boolean): void
    onDecline(remember: boolean): void
}) {
    const { t } = useTranslation()
    const checkboxId = useId()
    const [remember, setRemember] = useState(false)

    return (
        <PreviewMessage
            icon={<CloudUpload />}
            title={t("pptxPreviewConsentTitle")}
            description={t("pptxPreviewConsentBody")}
        >
            <div className="flex items-center gap-2">
                <Checkbox
                    id={checkboxId}
                    checked={remember}
                    onCheckedChange={(checked) => setRemember(checked === true)}
                />
                <Label htmlFor={checkboxId}>{t("pptxConsentRemember")}</Label>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
                <Button variant="secondary" onClick={() => onDecline(remember)}>
                    {t("decline")}
                </Button>
                <Button onClick={() => onAllow(remember)}>{t("continue")}</Button>
            </div>
        </PreviewMessage>
    )
}

function OfficeViewer({ name, blob }: { name: string; blob: Blob }) {
    const { t } = useTranslation()
    const url = usePrepared(blob, uploadPresentation)
    const [isLoaded, setIsLoaded] = useState(false)

    return (
        <div className="relative flex min-h-0 flex-1 bg-muted">
            {!isLoaded && (
                <PreviewLoading label={t(url ? "preparingPreview" : "pptxPreviewUploading")} />
            )}
            {url && (
                <iframe
                    title={name}
                    src={`${VIEWER_URL}?src=${encodeURIComponent(url)}`}
                    // Enough for the viewer to work, but it can't navigate this page away.
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    allowFullScreen
                    onLoad={() => setIsLoaded(true)}
                    className="absolute inset-0 size-full"
                />
            )}
        </div>
    )
}
