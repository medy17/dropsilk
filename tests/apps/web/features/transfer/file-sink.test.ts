import { toast } from "sonner"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { DEFAULT_PREFERENCES, usePreferences } from "@/features/settings/preferences"
import { clearDiskBuffer, createSink } from "@/features/transfer/file-sink"

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const LARGE = 300 * 1024 * 1024
const bytes = (text: string) => new TextEncoder().encode(text).buffer

type Folder = Map<string, Blob>

function fakeFolder(files: Folder) {
    return {
        async getFileHandle(id: string) {
            files.set(id, new Blob())
            const written: ArrayBuffer[] = []
            return {
                createWritable: async () => ({
                    write: async (chunk: ArrayBuffer) => void written.push(chunk),
                    // Nothing shows up in the file before it is closed.
                    close: async () => void files.set(id, new Blob(written)),
                    abort: async () => {}
                }),
                getFile: async () => files.get(id)
            }
        },
        removeEntry: async (id: string) => void files.delete(id)
    }
}

/** What DropSilk uses of the Origin Private File System and of the Web Locks API, in memory. */
function fakeBrowser({ lockedByOthers = [] as string[] } = {}) {
    const folders = new Map<string, Folder>()
    const root = {
        async getDirectoryHandle(name: string) {
            const files = folders.get(name) ?? new Map()
            folders.set(name, files)
            return fakeFolder(files)
        },
        keys: async function* () {
            yield* [...folders.keys()]
        },
        removeEntry: async (name: string) => void folders.delete(name)
    }
    const held = [...lockedByOthers]
    const locks = {
        request: (name: string, onGranted: () => Promise<void>) => {
            held.push(name)
            return onGranted()
        },
        query: async () => ({ held: held.map((name) => ({ name })) })
    }
    vi.stubGlobal("navigator", { storage: { getDirectory: async () => root }, locks })
    return { folders, files: () => [...folders.values()].flatMap((files) => [...files.keys()]) }
}

beforeEach(() => {
    vi.clearAllMocks()
    usePreferences.setState({ ...DEFAULT_PREFERENCES, safeMode: true })
})

describe("createSink", () => {
    it("writes large files to disk in Safe Mode", async () => {
        const { files } = fakeBrowser()
        const sink = await createSink("id", LARGE, "text/plain")
        await sink.write(bytes("he"))
        await sink.write(bytes("llo"))
        const blob = await sink.finish()
        expect(blob.type).toBe("text/plain")
        expect(await blob.text()).toBe("hello")
        expect(files()).toEqual(["id"])
    })

    it("leaves nothing on disk when a file is aborted", async () => {
        const { files } = fakeBrowser()
        const sink = await createSink("id", LARGE, "")
        expect(files()).toEqual(["id"])
        await sink.write(bytes("hello"))
        await sink.abort()
        expect(files()).toEqual([])
    })

    it.each([
        ["small files", true, 1000],
        ["everything without Safe Mode", false, LARGE]
    ])("keeps %s in memory", async (_, safeMode, size) => {
        const { files } = fakeBrowser()
        usePreferences.setState({ safeMode })
        const sink = await createSink("id", size, "text/plain")
        await sink.write(bytes("hello"))
        const blob = await sink.finish()
        expect(blob.type).toBe("text/plain")
        expect(await blob.text()).toBe("hello")
        expect(files()).toEqual([])
    })

    it("says so and falls back to memory when the disk is unavailable", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {})
        fakeBrowser()
        navigator.storage.getDirectory = () => Promise.reject(new DOMException("No"))
        const sink = await createSink("id", LARGE, "")
        await sink.write(bytes("hello"))
        expect(await (await sink.finish()).text()).toBe("hello")
        expect(toast.error).toHaveBeenCalledOnce()
    })
})

describe("clearDiskBuffer", () => {
    it("removes its own files and what closed tabs left, but nothing another tab uses", async () => {
        const { folders, files } = fakeBrowser({ lockedByOthers: ["open-tab"] })
        await createSink("own", LARGE, "")
        folders.set("open-tab", new Map([["theirs", new Blob()]]))
        folders.set("closed-tab", new Map([["leftover", new Blob()]]))
        await clearDiskBuffer()
        expect(files()).toEqual(["theirs"])
    })
})
