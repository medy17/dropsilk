export type TextExcerpt = { text: string; isTruncated: boolean }

export async function readText(blob: Blob, maxBytes: number): Promise<TextExcerpt> {
    return {
        text: await blob.slice(0, maxBytes).text(),
        isTruncated: blob.size > maxBytes
    }
}
