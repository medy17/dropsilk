import { api } from "@dropsilk/backend/api"
import { PPTX_MIME_TYPE } from "@dropsilk/backend/protocol"
import { call } from "@/features/flight/session"
import { errorCode } from "@/lib/backend"
import { PreviewError } from "./preview-error"

/** Puts the file where Microsoft's viewer can download it, and resolves to its public URL. */
export async function uploadPresentation(blob: Blob, signal: AbortSignal) {
    const url = await upload(blob, signal).catch((error) => {
        if (signal.aborted) throw error
        console.warn("[preview] Could not upload the presentation", error)
        throw new PreviewError((t) =>
            t(
                errorCode(error) === "RATE_LIMITED"
                    ? "pptxPreviewRateLimited"
                    : "pptxPreviewUploadFailed"
            )
        )
    })
    if (!url) throw new PreviewError((t) => t("pptxPreviewRejected"))
    return url
}

async function upload(blob: Blob, signal: AbortSignal) {
    const uploadUrl = await call(api.previews.createUploadUrl, {})
    const response = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": PPTX_MIME_TYPE },
        body: blob,
        signal
    })
    if (!response.ok) throw new Error(`The upload failed with status ${response.status}`)
    const { storageId } = await response.json()
    return await call(api.previews.publish, { storageId })
}
