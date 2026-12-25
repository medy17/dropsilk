import type { PreviewerProps } from "../preview-dialog"
import { PreviewLoading } from "../preview-status"
import { usePrepared } from "../use-prepared"
import { runWorker } from "../worker-task"
import { DocumentContent } from "./document-content"

export default function DocxPreview({ blob }: PreviewerProps) {
    const html = usePrepared(blob, convert)
    return html === null ? <PreviewLoading /> : <DocumentContent html={html} />
}

function convert(blob: Blob, signal: AbortSignal) {
    const worker = new Worker(new URL("./docx.worker.ts", import.meta.url), { type: "module" })
    return runWorker<Blob, string>(worker, blob, signal)
}
