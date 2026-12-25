import { toast } from "sonner"
import { usePreferences } from "@/features/settings/preferences"
import { i18n } from "@/i18n"

const DISK_THRESHOLD = 256 * 1024 * 1024
/** Merging chunks into blobs as they come lets the browser move them out of memory. */
const MERGE_THRESHOLD = 32 * 1024 * 1024

/** Collects the chunks of one incoming file. */
export type FileSink = {
    write(chunk: ArrayBuffer): Promise<void>
    finish(): Promise<Blob>
    abort(): Promise<void>
}

function memorySink(mime: string): FileSink {
    let merged: Blob[] = []
    let chunks: ArrayBuffer[] = []
    let pending = 0
    const merge = () => {
        merged.push(new Blob(chunks))
        chunks = []
        pending = 0
    }

    return {
        async write(chunk) {
            chunks.push(chunk)
            pending += chunk.byteLength
            if (pending >= MERGE_THRESHOLD) merge()
        },
        async finish() {
            merge()
            return new Blob(merged, { type: mime })
        },
        async abort() {
            merged = []
            chunks = []
        }
    }
}

/** Every tab has a folder of its own, so that none can delete the files of another. */
const folderName = crypto.randomUUID()
let folderLock: Promise<void> | undefined

/** Held until the tab closes, which tells other tabs that the folder is in use. */
function lockFolder() {
    folderLock ??= new Promise((resolve, reject) => {
        navigator.locks
            .request(folderName, () => {
                resolve()
                return new Promise(() => {})
            })
            .catch(reject)
    })
    return folderLock
}

async function diskSink(id: string, mime: string): Promise<FileSink> {
    await lockFolder()
    const root = await navigator.storage.getDirectory()
    const folder = await root.getDirectoryHandle(folderName, { create: true })
    const handle = await folder.getFileHandle(id, { create: true })
    const stream = await handle.createWritable()

    return {
        write: (chunk) => stream.write(chunk),
        async finish() {
            await stream.close()
            const file = await handle.getFile()
            // Slicing sets the type without reading the file into memory.
            return file.slice(0, file.size, mime)
        },
        async abort() {
            await stream.abort().catch(() => {})
            await folder.removeEntry(id).catch(() => {})
        }
    }
}

export function isDiskBufferSupported() {
    return typeof navigator !== "undefined" && !!navigator.storage?.getDirectory
}

export async function createSink(id: string, size: number, mime: string): Promise<FileSink> {
    const { safeMode } = usePreferences.getState()
    if (safeMode && size > DISK_THRESHOLD && isDiskBufferSupported()) {
        try {
            return await diskSink(id, mime)
        } catch (error) {
            console.warn("[transfer] Safe Mode is unavailable", error)
            toast.error(i18n.t("opfsError"), { description: i18n.t("opfsErrorDescription") })
        }
    }
    return memorySink(mime)
}

/** Deletes the received files of this tab, and whatever closed tabs have left behind. */
export async function clearDiskBuffer() {
    if (!isDiskBufferSupported()) return
    try {
        const { held = [] } = await navigator.locks.query()
        const inUse = new Set(held.map(({ name }) => name))
        const root = await navigator.storage.getDirectory()
        for await (const name of root.keys()) {
            if (name !== folderName && inUse.has(name)) continue
            await root.removeEntry(name, { recursive: true }).catch(() => {})
        }
    } catch (error) {
        console.warn("[transfer] Could not clear the disk buffer", error)
    }
}
