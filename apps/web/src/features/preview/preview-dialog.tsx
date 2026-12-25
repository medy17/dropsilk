import { Download, FileWarning } from "lucide-react"
import { type ComponentType, lazy, Suspense, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { HostedDialog } from "@/features/dialogs/hosted-dialog"
import { type IncomingFile, useTransfer } from "@/features/transfer/transfer-store"
import { VideoPlayer } from "@/features/video-player/video-player"
import { formatBytes } from "@/lib/format"
import { cn, downloadBlob } from "@/lib/utils"
import { PreviewError } from "./preview-error"
import { PreviewErrorBoundary } from "./preview-error-boundary"
import { PreviewLoading, PreviewMessage } from "./preview-status"
import { type PreviewKind, previewKind } from "./preview-types"

export type PreviewerProps = { name: string; blob: Blob; onClose(): void }

const PREVIEWERS: Record<Exclude<PreviewKind, "video">, ComponentType<PreviewerProps>> = {
    image: lazy(() => import("./previewers/image")),
    heic: lazy(() => import("./previewers/heic")),
    audio: lazy(() => import("./previewers/audio")),
    code: lazy(() => import("./previewers/code")),
    markdown: lazy(() => import("./previewers/markdown")),
    pdf: lazy(() => import("./previewers/pdf")),
    docx: lazy(() => import("./previewers/docx")),
    pptx: lazy(() => import("./previewers/pptx")),
    psd: lazy(() => import("./previewers/psd")),
    spreadsheet: lazy(() => import("./previewers/spreadsheet"))
}

/** The dialog itself takes the focus, so that shortcuts don't reach the page below. */
const focusDialog = (event: Event) => (event.currentTarget as HTMLElement).focus()

export default function PreviewDialog({ fileId, onClose }: { fileId: string; onClose(): void }) {
    // Kept as it was on opening, since leaving the flight discards it while the dialog closes.
    const [file] = useState(() =>
        useTransfer.getState().incoming.find((other) => other.id === fileId)
    )
    const [isUnplayable, setIsUnplayable] = useState(false)
    const isVideo = !!file?.blob && previewKind(file.name) === "video" && !isUnplayable

    if (!isVideo) return <FileDialog file={file} onClose={onClose} />
    return (
        <HostedDialog
            onClose={onClose}
            showCloseButton={false}
            onOpenAutoFocus={focusDialog}
            aria-describedby={undefined}
            className="block w-fit max-w-none overflow-hidden bg-black p-0 outline-none sm:max-w-none"
        >
            <DialogTitle className="sr-only">{file.name}</DialogTitle>
            <VideoPlayer
                name={file.name}
                blob={file.blob!}
                onClose={onClose}
                onError={() => setIsUnplayable(true)}
            />
        </HostedDialog>
    )
}

function FileDialog({ file, onClose }: { file: IncomingFile | undefined; onClose(): void }) {
    const { t } = useTranslation()
    const blob = file?.blob
    const kind = file && previewKind(file.name)

    return (
        <HostedDialog
            onClose={onClose}
            onOpenAutoFocus={focusDialog}
            className={cn(
                "flex max-h-[90dvh] max-w-[calc(100%-1rem)] flex-col gap-4 p-4 outline-none sm:w-[80vw] sm:p-6",
                kind === "audio" ? "sm:max-w-3xl" : "h-[90dvh] sm:max-w-[1400px]"
            )}
        >
            <DialogHeader className="shrink-0 flex-row items-start gap-3 pr-10">
                <div className="min-w-0 flex-1">
                    <DialogTitle className="truncate">{file?.name ?? t("filePreview")}</DialogTitle>
                    <DialogDescription>
                        {file ? formatBytes(file.size) : t("previewUnavailable")}
                    </DialogDescription>
                </div>
                {file && blob && (
                    <Button
                        size="sm"
                        className="-mt-1 max-sm:px-2.5"
                        aria-label={t("previewDownload")}
                        onClick={() => downloadBlob(blob, file.name)}
                    >
                        <Download />
                        <span className="max-sm:hidden">{t("previewDownload")}</span>
                    </Button>
                )}
            </DialogHeader>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg">
                {file && blob && kind ? (
                    <PreviewErrorBoundary>
                        <Suspense fallback={<PreviewLoading />}>
                            <Previewer kind={kind} name={file.name} blob={blob} onClose={onClose} />
                        </Suspense>
                    </PreviewErrorBoundary>
                ) : (
                    <PreviewMessage
                        icon={<FileWarning />}
                        title={t("previewUnavailable")}
                        description={t("previewFileMissing")}
                    />
                )}
            </div>
        </HostedDialog>
    )
}

function Previewer({ kind, ...props }: PreviewerProps & { kind: PreviewKind }) {
    // The player has a frame of its own, so a video only gets here once it has failed to play.
    if (kind === "video") throw new PreviewError((t) => t("previewUnsupportedByBrowser"))
    const Component = PREVIEWERS[kind]
    return <Component {...props} />
}
