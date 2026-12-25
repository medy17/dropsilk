import { downloadBlob } from "@/lib/utils"

export type ZipEntry = { name: string; blob: Blob }

/** Two files may share a name, but inside an archive the second would replace the first. */
export function uniqueNames(names: string[]) {
    const taken = new Set<string>()
    return names.map((name) => {
        const dot = name.lastIndexOf(".")
        const [stem, extension] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""]
        let candidate = name
        for (let copy = 1; taken.has(candidate); copy++) candidate = `${stem} (${copy})${extension}`
        taken.add(candidate)
        return candidate
    })
}

/** Compresses the files and saves the archive. Reports progress from 0 to 100. */
export async function downloadAsZip(entries: ZipEntry[], onProgress: (percent: number) => void) {
    const { default: JSZip } = await import("jszip")
    const zip = new JSZip()
    const names = uniqueNames(entries.map(({ name }) => name))
    for (const [index, { blob }] of entries.entries()) zip.file(names[index], blob)

    const archive = await zip.generateAsync(
        { type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } },
        ({ percent }) => onProgress(Math.round(percent))
    )
    downloadBlob(archive, `dropsilk-files-${new Date().toISOString().slice(0, 10)}.zip`)
}
