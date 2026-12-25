import { initializeCanvas, readPsd } from "ag-psd"
import { answerWith } from "../worker-task"

const MAX_DECODED_BYTES = 1024 ** 3
/** Larger canvases fail on phones. */
const MAX_SIDE = 4096

// The library would otherwise ask the document for these, and a worker has none.
initializeCanvas(
    (width, height) => new OffscreenCanvas(width, height) as unknown as HTMLCanvasElement,
    (width, height) => new ImageData(width, height)
)

/** Resolves to the flattened image, or null if the file was saved without one. */
answerWith<Blob, ImageBitmap | null>(async (blob) => {
    const { imageData, imageResources } = readPsd(await blob.arrayBuffer(), {
        skipLayerImageData: true,
        skipThumbnail: true,
        skipLinkedFilesData: true,
        useImageData: true,
        totalMemoryLimit: MAX_DECODED_BYTES
    })
    if (!imageData || imageResources?.versionInfo?.hasRealMergedData === false) return null

    const { width, height } = imageData
    const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
    return await createImageBitmap(
        new ImageData(new Uint8ClampedArray(imageData.data), width, height),
        {
            resizeWidth: Math.max(1, Math.round(width * scale)),
            resizeHeight: Math.max(1, Math.round(height * scale))
        }
    )
})
