import {
    GlobalWorkerOptions,
    getDocument,
    PasswordException,
    PDFDataRangeTransport,
    type PDFDocumentLoadingTask
} from "pdfjs-dist"
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"
import { PreviewError } from "../preview-error"

GlobalWorkerOptions.workerSrc = workerUrl

const CHUNK_BYTES = 1024 ** 2

/** Fonts, character maps and image decoders that PDF files can count on. */
const DATA_FILES = Object.entries(
    import.meta.glob<string>(
        [
            "../../../../node_modules/pdfjs-dist/cmaps/*.bcmap",
            "../../../../node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}",
            "../../../../node_modules/pdfjs-dist/wasm/{jbig2,openjpeg,qcms_bg}.wasm"
        ],
        { eager: true, query: "?url&no-inline", import: "default" }
    )
)
const DATA_URLS = new Map(DATA_FILES.map(([path, url]) => [path.split("/").at(-1), url]))

/** Finds those files under the names that the build gave them. */
class BundledDataFactory {
    async fetch({ filename }: { filename: string }) {
        const url = DATA_URLS.get(filename)
        if (!url) throw new Error(`${filename} is not part of the app`)
        const response = await fetch(url)
        if (!response.ok) throw new Error(`${filename} could not be loaded`)
        return new Uint8Array(await response.arrayBuffer())
    }
}

/** Reads only the parts of the file that the visible pages need. */
class BlobTransport extends PDFDataRangeTransport {
    constructor(readonly blob: Blob) {
        super(blob.size, null)
    }

    override async requestDataRange(begin: number, end: number) {
        const chunk = await this.blob.slice(begin, end).arrayBuffer()
        this.onDataRange(begin, new Uint8Array(chunk))
    }
}

/** Opens a PDF until the signal aborts, which also stops its worker. */
export async function openPdf(blob: Blob, signal: AbortSignal) {
    const task: PDFDocumentLoadingTask = getDocument({
        range: new BlobTransport(blob),
        rangeChunkSize: CHUNK_BYTES,
        disableAutoFetch: true,
        disableStream: true,
        BinaryDataFactory: BundledDataFactory
    })
    signal.addEventListener("abort", () => task.destroy())
    try {
        const pdf = await task.promise
        const firstPage = await pdf.getPage(1)
        const { width, height } = firstPage.getViewport({ scale: 1 })
        return { pdf, firstPageRatio: width / height }
    } catch (error) {
        if (error instanceof PasswordException)
            throw new PreviewError((t) => t("previewPdfPassword"))
        throw error
    }
}
