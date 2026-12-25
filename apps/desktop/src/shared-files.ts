import { randomUUID } from "node:crypto"
import { type FileHandle, open, readdir, stat } from "node:fs/promises"
import path from "node:path"
import type { DesktopFile } from "../../web/src/lib/desktop"

/** Well above what the web app asks for at a time, and low enough to always fit in memory. */
const MAX_READ = 64 * 1024 * 1024

type SharedFile = { path: string; size: number; handle: Promise<FileHandle> | null }

/**
 * The files that one window may read. Only paths that the user picked in a native dialog get in,
 * and the page never sees them: it refers to a file by a random id.
 */
export class SharedFiles {
    readonly #files = new Map<string, SharedFile>()

    /** Skips anything that has disappeared or can't be accessed. */
    async add(paths: string[]): Promise<DesktopFile[]> {
        const added = await Promise.all(
            paths.map(async (filePath) => {
                const stats = await stat(filePath).catch(() => null)
                if (!stats?.isFile()) return null
                const id = randomUUID()
                this.#files.set(id, { path: filePath, size: stats.size, handle: null })
                return { id, name: path.basename(filePath), size: stats.size }
            })
        )
        return added.filter((file) => file !== null)
    }

    /** Resolves to fewer bytes than requested if the file has shrunk since it was picked. */
    async read(id: string, start: number, end: number): Promise<ArrayBuffer> {
        const file = this.#files.get(id)
        if (!file) throw new Error("Unknown file")
        const isValid =
            Number.isSafeInteger(start) &&
            Number.isSafeInteger(end) &&
            0 <= start &&
            start <= end &&
            end <= file.size &&
            end - start <= MAX_READ
        if (!isValid) throw new RangeError("Invalid range")

        // Opening a file for every read would be slow, so the handle stays open until `release`.
        file.handle ??= open(file.path, "r")
        const handle = await file.handle
        const bytes = new Uint8Array(end - start)
        let filled = 0
        while (filled < bytes.length) {
            const { bytesRead } = await handle.read(
                bytes,
                filled,
                bytes.length - filled,
                start + filled
            )
            if (bytesRead === 0) break
            filled += bytesRead
        }
        return filled === bytes.length ? bytes.buffer : bytes.buffer.slice(0, filled)
    }

    async release(id: string) {
        const file = this.#files.get(id)
        if (!file) return
        this.#files.delete(id)
        // Closing waits for reads that are still running. If opening failed, nothing is open.
        await file.handle?.then((handle) => handle.close()).catch(() => {})
    }

    async releaseAll() {
        await Promise.all([...this.#files.keys()].map((id) => this.release(id)))
    }
}

/**
 * Every file below a folder. Folders that can't be read are left out, and so are links, which
 * could lead out of the folder or back into it.
 */
export async function filesBelow(folder: string): Promise<string[]> {
    const entries = await readdir(folder, { withFileTypes: true }).catch(() => [])
    const nested = await Promise.all(
        entries.map((entry) => {
            const entryPath = path.join(folder, entry.name)
            if (entry.isDirectory()) return filesBelow(entryPath)
            return entry.isFile() ? [entryPath] : []
        })
    )
    return nested.flat()
}
