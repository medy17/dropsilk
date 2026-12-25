import { fileExtension } from "@/lib/files"

const EXTENSIONS = {
    image: "avif jpg jpeg png gif webp bmp svg",
    heic: "heic heif",
    audio: "mp3 wav ogg m4a flac opus",
    video: "mp4 m4v mov mkv webm avi ogv 3gp",
    code: "txt js jsx ts tsx css html json py java c cpp cs go rb php sh yml yaml rtf",
    markdown: "md markdown",
    pdf: "pdf",
    docx: "docx",
    pptx: "pptx",
    psd: "psd",
    spreadsheet: "xlsx xls csv"
}

export type PreviewKind = keyof typeof EXTENSIONS

const KINDS = new Map(
    (Object.keys(EXTENSIONS) as PreviewKind[]).flatMap((kind) =>
        EXTENSIONS[kind].split(" ").map((extension) => [extension, kind] as const)
    )
)

export function previewKind(name: string): PreviewKind | null {
    return KINDS.get(fileExtension(name)) ?? null
}

/** Whether the preview dialog can show this file, judging by its extension. */
export function canPreview(name: string): boolean {
    return previewKind(name) !== null
}
