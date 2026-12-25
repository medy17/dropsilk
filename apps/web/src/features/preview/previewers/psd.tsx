import { useEffect, useRef } from "react"
import type { PreviewerProps } from "../preview-dialog"
import { PreviewError } from "../preview-error"
import { PreviewLoading } from "../preview-status"
import { usePrepared } from "../use-prepared"
import { runWorker } from "../worker-task"

export default function PsdPreview({ name, blob }: PreviewerProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const bitmap = usePrepared(blob, flatten)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!bitmap || !canvas) return
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        canvas.getContext("2d")?.drawImage(bitmap, 0, 0)
        return () => bitmap.close()
    }, [bitmap])

    if (!bitmap) return <PreviewLoading />
    return (
        <div className="relative min-h-0 flex-1 bg-muted">
            <canvas
                ref={canvasRef}
                role="img"
                aria-label={name}
                className="absolute inset-0 size-full object-scale-down p-2 sm:p-4"
            />
        </div>
    )
}

async function flatten(blob: Blob, signal: AbortSignal) {
    const worker = new Worker(new URL("./psd.worker.ts", import.meta.url), { type: "module" })
    const bitmap = await runWorker<Blob, ImageBitmap | null>(worker, blob, signal)
    if (!bitmap) throw new PreviewError((t) => t("previewPsdNoComposite"))
    return bitmap
}
