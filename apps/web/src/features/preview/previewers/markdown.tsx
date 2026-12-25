import { useTranslation } from "react-i18next"
import { formatBytes } from "@/lib/format"
import type { PreviewerProps } from "../preview-dialog"
import { PreviewLoading, PreviewNotice } from "../preview-status"
import { readText } from "../read-text"
import { usePrepared } from "../use-prepared"
import { runWorker } from "../worker-task"
import { DocumentContent } from "./document-content"

const MAX_BYTES = 512 * 1024

export default function MarkdownPreview({ blob }: PreviewerProps) {
    const { t } = useTranslation()
    const markdown = usePrepared(blob, parse)
    if (!markdown) return <PreviewLoading />

    return (
        <>
            {markdown.isTruncated && (
                <PreviewNotice>
                    {t("previewTextTruncated", { size: formatBytes(MAX_BYTES) })}
                </PreviewNotice>
            )}
            <DocumentContent html={markdown.html} />
        </>
    )
}

async function parse(blob: Blob, signal: AbortSignal) {
    const { text, isTruncated } = await readText(blob, MAX_BYTES)
    signal.throwIfAborted()
    const worker = new Worker(new URL("./markdown.worker.ts", import.meta.url), { type: "module" })
    return { html: await runWorker<string, string>(worker, text, signal), isTruncated }
}
