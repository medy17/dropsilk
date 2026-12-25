import type { PDFDocumentProxy } from "pdfjs-dist"
import { memo, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import type { PreviewerProps } from "../preview-dialog"
import { PreviewLoading, PreviewNotice } from "../preview-status"
import { usePrepared } from "../use-prepared"
import { openPdf } from "./pdf-document"

/** Sharper than this makes no visible difference and fills the memory of phones. */
const MAX_PIXEL_RATIO = 2

export default function PdfPreview({ blob }: PreviewerProps) {
    const { t } = useTranslation()
    const opened = usePrepared(blob, openPdf)
    const [scroller, setScroller] = useState<HTMLDivElement | null>(null)
    const [currentPage, setCurrentPage] = useState(1)
    if (!opened) return <PreviewLoading />

    const { pdf, firstPageRatio } = opened
    return (
        <>
            <PreviewNotice>
                {t("previewPagePosition", { page: currentPage, total: pdf.numPages })}
            </PreviewNotice>
            <div
                ref={setScroller}
                // biome-ignore lint/a11y/noNoninteractiveTabindex: the keyboard has to be able to scroll it.
                tabIndex={0}
                className="min-h-0 flex-1 overflow-auto bg-muted p-2 outline-none sm:p-4"
            >
                {scroller && (
                    <div className="mx-auto flex max-w-4xl flex-col gap-4">
                        {Array.from({ length: pdf.numPages }, (_, index) => (
                            <PdfPage
                                key={index}
                                pdf={pdf}
                                pageNumber={index + 1}
                                expectedRatio={firstPageRatio}
                                scroller={scroller}
                                onCurrent={setCurrentPage}
                            />
                        ))}
                    </div>
                )}
            </div>
        </>
    )
}

type PageStatus = "loading" | "ready" | "failed"

/** Draws itself when it comes near the visible part, and frees its canvas when it leaves. */
const PdfPage = memo(function PdfPage({
    pdf,
    pageNumber,
    expectedRatio,
    scroller,
    onCurrent
}: {
    pdf: PDFDocumentProxy
    pageNumber: number
    /** Keeps the place of a page that hasn't been read yet. */
    expectedRatio: number
    scroller: HTMLElement
    onCurrent(pageNumber: number): void
}) {
    const { t } = useTranslation()
    const pageRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [isNear, setIsNear] = useState(false)
    const [ratio, setRatio] = useState(expectedRatio)
    const [status, setStatus] = useState<PageStatus>("loading")

    useEffect(() => {
        const page = pageRef.current
        if (!page) return
        const nearby = new IntersectionObserver(([entry]) => setIsNear(entry.isIntersecting), {
            root: scroller,
            rootMargin: "100% 0px"
        })
        // Only the page that crosses the middle of the visible part intersects this line.
        const middle = new IntersectionObserver(
            ([entry]) => entry.isIntersecting && onCurrent(pageNumber),
            { root: scroller, rootMargin: "-50% 0px" }
        )
        nearby.observe(page)
        middle.observe(page)
        return () => {
            nearby.disconnect()
            middle.disconnect()
        }
    }, [scroller, pageNumber, onCurrent])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!isNear || !canvas) return
        const controller = new AbortController()
        drawPage(pdf, pageNumber, canvas, controller.signal, setRatio).then(
            () => {
                if (!controller.signal.aborted) setStatus("ready")
            },
            (error) => {
                if (controller.signal.aborted) return
                console.warn(`[preview] Could not draw page ${pageNumber}`, error)
                setStatus("failed")
            }
        )
        return () => {
            controller.abort()
            canvas.width = 0
            canvas.height = 0
            setStatus("loading")
        }
    }, [pdf, pageNumber, isNear])

    return (
        <div
            ref={pageRef}
            style={{ aspectRatio: ratio }}
            className="relative flex w-full bg-white text-zinc-600"
        >
            <canvas
                ref={canvasRef}
                role="img"
                aria-label={t("previewPageLabel", { page: pageNumber })}
                className="absolute inset-0 size-full"
            />
            {isNear && status === "loading" && <PreviewLoading />}
            {status === "failed" && (
                <p className="m-auto p-4 text-center text-sm">{t("previewPageFailed")}</p>
            )}
        </div>
    )
})

async function drawPage(
    pdf: PDFDocumentProxy,
    pageNumber: number,
    canvas: HTMLCanvasElement,
    signal: AbortSignal,
    onRatio: (ratio: number) => void
) {
    const page = await pdf.getPage(pageNumber)
    if (signal.aborted) return
    const size = page.getViewport({ scale: 1 })
    onRatio(size.width / size.height)

    const pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO)
    const viewport = page.getViewport({ scale: (canvas.clientWidth * pixelRatio) / size.width })
    canvas.width = Math.round(viewport.width)
    canvas.height = Math.round(viewport.height)

    const task = page.render({ canvas, viewport })
    signal.addEventListener("abort", () => task.cancel())
    await task.promise
}
