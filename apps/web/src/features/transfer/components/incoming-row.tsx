import type { TFunction } from "i18next"
import { Check, Download, Eye, TriangleAlert } from "lucide-react"
import { memo, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { openDialog } from "@/features/dialogs/dialog-store"
import { Hint } from "@/features/flight/dashboard/hint"
import { canPreview } from "@/features/preview/preview-types"
import { usePreferences } from "@/features/settings/preferences"
import { fileExtension, isExecutable } from "@/lib/files"
import { cn, downloadBlob } from "@/lib/utils"
import { type IncomingFile, useTransfer } from "../transfer-store"
import { PopIn } from "./pop-in"
import { QueueRow, toPercent } from "./queue-row"
import { formatRemainingTime } from "./remaining-time"

const CHECK_MARK_MS = 1200

export const IncomingRow = memo(function IncomingRow({ id }: { id: string }) {
    const file = useTransfer(({ incoming }) => incoming.find((other) => other.id === id))
    return file && <Row file={file} />
})

function Row({ file }: { file: IncomingFile }) {
    const { t } = useTranslation()
    const isComplete = file.status === "complete"
    const isSuspicious = isComplete && isExecutable(file.name)

    return (
        <QueueRow
            file={file}
            percent={isComplete ? 100 : toPercent(file)}
            data-suspicious={isSuspicious || undefined}
            className={cn(
                // Neighbouring warnings join into one block, rounded at its ends.
                isSuspicious &&
                    "rounded-l-lg border-l-3 border-l-destructive bg-linear-to-r from-destructive/6 pl-2 has-[+[data-suspicious]]:rounded-bl-none [[data-suspicious]+&]:rounded-tl-none"
            )}
            status={
                isSuspicious ? (
                    <span className="flex items-center gap-1.5 font-semibold text-destructive">
                        <TriangleAlert className="size-4" />
                        {t("executable")}
                    </span>
                ) : (
                    <span className={cn(isProblem(file) && "text-destructive")}>
                        {describe(file, t)}
                    </span>
                )
            }
            actions={<Actions file={file} />}
        />
    )
}

const isProblem = ({ status }: IncomingFile) => status === "interrupted" || status === "failed"

function describe({ status, remainingSeconds }: IncomingFile, t: TFunction) {
    switch (status) {
        case "receiving":
            return remainingSeconds === null
                ? t("receiving")
                : formatRemainingTime(remainingSeconds, t)
        case "complete":
            return t("completeStatus")
        case "interrupted":
            return t("fileInterrupted")
        case "failed":
            return t("fileFailed")
    }
}

/** A check mark for a moment, for files that completed while on screen, and then the buttons. */
function Actions({ file: { id, name, status, blob } }: { file: IncomingFile }) {
    const { t } = useTranslation()
    const [wasComplete] = useState(status === "complete")
    const [isSettled, setIsSettled] = useState(wasComplete)

    useEffect(() => {
        if (status !== "complete") return
        const timer = setTimeout(() => setIsSettled(true), CHECK_MARK_MS)
        return () => clearTimeout(timer)
    }, [status])

    if (!blob) return null

    const checkMark = (
        <span className="flex size-10 items-center justify-center rounded-lg border border-success bg-success/15 text-success">
            <Check className="size-5" />
        </span>
    )
    if (!isSettled) return <PopIn key="check">{checkMark}</PopIn>

    const saveLabel = t("saveFile", { name })
    const buttons = (
        <>
            {canPreview(name) && <PreviewButton id={id} name={name} />}
            <Button
                size="icon"
                title={saveLabel}
                aria-label={saveLabel}
                onClick={() => downloadBlob(blob, name)}
            >
                <Download />
            </Button>
        </>
    )
    if (wasComplete) return buttons
    return (
        <PopIn key="buttons" fallback={checkMark}>
            {buttons}
        </PopIn>
    )
}

function PreviewButton({ id, name }: { id: string; name: string }) {
    const { t } = useTranslation()
    const isDenied = usePreferences(
        ({ pptxConsent }) => pptxConsent === "deny" && fileExtension(name) === "pptx"
    )
    return (
        <Hint text={t(isDenied ? "pptxPreviewDisabledTooltip" : "previewFileTooltip")}>
            {/* Not `disabled`, which would keep the explanation from showing. */}
            <Button
                variant="secondary"
                size="icon"
                aria-label={t("previewNamedFile", { name })}
                aria-disabled={isDenied}
                className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                onClick={() => !isDenied && openDialog({ id: "preview", fileId: id })}
            >
                <Eye />
            </Button>
        </Hint>
    )
}
