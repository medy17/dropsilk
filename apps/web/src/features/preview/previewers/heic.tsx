import heic2any from "heic2any"
import type { PreviewerProps } from "../preview-dialog"
import { useObjectUrl } from "../use-object-url"
import { usePrepared } from "../use-prepared"
import { ImageView } from "./image-view"

export default function HeicPreview({ name, blob }: PreviewerProps) {
    return <ImageView src={useObjectUrl(usePrepared(blob, convertToJpeg))} name={name} />
}

async function convertToJpeg(blob: Blob) {
    const converted = await heic2any({ blob, toType: "image/jpeg", quality: 0.8 })
    return Array.isArray(converted) ? converted[0] : converted
}
