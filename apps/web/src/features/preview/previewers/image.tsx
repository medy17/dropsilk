import { useMemo } from "react"
import { fileExtension } from "@/lib/files"
import type { PreviewerProps } from "../preview-dialog"
import { useObjectUrl } from "../use-object-url"
import { usePrepared } from "../use-prepared"
import { ImageView } from "./image-view"

export default function ImagePreview({ name, blob }: PreviewerProps) {
    const extension = fileExtension(name)
    return extension === "svg" ? (
        <SvgPreview name={name} blob={blob} />
    ) : (
        <RasterPreview name={name} blob={blob} type={`image/${extension}`} />
    )
}

/** The sender chose the blob's own type, which could be one that the browser runs scripts for. */
function RasterPreview({ name, blob, type }: { name: string; blob: Blob; type: string }) {
    const typed = useMemo(() => blob.slice(0, blob.size, type), [blob, type])
    return <ImageView src={useObjectUrl(typed)} name={name} />
}

/**
 * An `<img>` never runs an SVG's scripts, but opening its object URL in a new tab would, with
 * access to this site. A data URL has no such access.
 */
function SvgPreview({ name, blob }: { name: string; blob: Blob }) {
    return <ImageView src={usePrepared(blob, readAsSvgUrl)} name={name} />
}

function readAsSvgUrl(blob: Blob) {
    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob.slice(0, blob.size, "image/svg+xml"))
    })
}
