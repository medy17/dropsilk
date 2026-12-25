import { Check, Copy } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { useTimedFlag } from "@/features/flight/dashboard/use-timed-flag"
import { fileExtension } from "@/lib/files"
import { formatBytes } from "@/lib/format"
import { copyToClipboard } from "@/lib/utils"
import type { PreviewerProps } from "../preview-dialog"
import { PreviewLoading, PreviewNotice } from "../preview-status"
import { readText } from "../read-text"
import { usePrepared } from "../use-prepared"
import { runWorker } from "../worker-task"
import type { CodeLanguage, HighlightRequest } from "./code.worker"
import "./code.css"

const MAX_BYTES = 1024 ** 2
/** Colouring adds an element per token, and long before `MAX_BYTES` there are too many. */
const MAX_HIGHLIGHTED_LENGTH = 300_000

const LANGUAGES: Record<string, CodeLanguage> = {
    js: "javascript",
    jsx: "javascript",
    ts: "typescript",
    tsx: "typescript",
    css: "css",
    html: "xml",
    json: "json",
    py: "python",
    java: "java",
    c: "c",
    cpp: "cpp",
    cs: "csharp",
    go: "go",
    rb: "ruby",
    php: "php",
    sh: "bash",
    yml: "yaml",
    yaml: "yaml"
}

const readCode = (blob: Blob) => readText(blob, MAX_BYTES)

export default function CodePreview({ name, blob }: PreviewerProps) {
    const { t } = useTranslation()
    const excerpt = usePrepared(blob, readCode)
    const language = LANGUAGES[fileExtension(name)]
    if (!excerpt) return <PreviewLoading />

    return (
        <>
            {excerpt.isTruncated && (
                <PreviewNotice>
                    {t("previewTextTruncated", { size: formatBytes(MAX_BYTES) })}
                </PreviewNotice>
            )}
            <div className="relative flex min-h-0 flex-1 bg-muted">
                {/* biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard has to be able to scroll it. */}
                <div className="flex-1 overflow-auto p-4 pr-14 outline-none" tabIndex={0}>
                    {language ? (
                        <HighlightedCode code={excerpt.text} language={language} />
                    ) : (
                        <pre className="whitespace-pre-wrap font-mono text-sm wrap-anywhere">
                            {excerpt.text}
                        </pre>
                    )}
                </div>
                <CopyButton text={excerpt.text} />
            </div>
        </>
    )
}

function CopyButton({ text }: { text: string }) {
    const { t } = useTranslation()
    const [isCopied, showCopied] = useTimedFlag(1200)
    const label = t(isCopied ? "copied" : "previewCopy")

    return (
        <Button
            size="icon"
            className="absolute top-3 right-4 bg-card"
            title={label}
            aria-label={label}
            onClick={async () => {
                if (await copyToClipboard(text)) showCopied()
                else toast.error(t("previewCopyFailed"))
            }}
        >
            {isCopied ? <Check className="text-success" /> : <Copy />}
        </Button>
    )
}

/** Plain at first, and coloured as soon as the worker is done. */
function HighlightedCode({ code, language }: HighlightRequest) {
    const [html, setHtml] = useState<string | null>(null)

    useEffect(() => {
        if (code.length > MAX_HIGHLIGHTED_LENGTH) return
        const controller = new AbortController()
        const worker = new Worker(new URL("./code.worker.ts", import.meta.url), { type: "module" })
        runWorker<HighlightRequest, string>(worker, { code, language }, controller.signal).then(
            setHtml,
            (error) => {
                if (!controller.signal.aborted) console.warn("[preview] No highlighting", error)
            }
        )
        return () => controller.abort()
    }, [code, language])

    return (
        <pre className="code w-max min-w-full font-mono text-sm">
            {html === null ? (
                <code>{code}</code>
            ) : (
                // highlight.js has escaped everything that came from the file.
                <code dangerouslySetInnerHTML={{ __html: html }} />
            )}
        </pre>
    )
}
