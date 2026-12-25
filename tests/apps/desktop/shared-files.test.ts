import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { filesBelow, SharedFiles } from "../../../apps/desktop/src/shared-files"

let folder: string
let files: SharedFiles

beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "dropsilk-"))
    files = new SharedFiles()
})
afterEach(async () => {
    await files.releaseAll()
    await rm(folder, { recursive: true })
})

async function create(name: string, content: string) {
    const file = path.join(folder, name)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, content)
    return file
}

const text = (buffer: ArrayBuffer) => new TextDecoder().decode(buffer)

describe("SharedFiles", () => {
    it("hands out ids instead of paths", async () => {
        const [file] = await files.add([await create("notes.txt", "0123456789")])
        expect(file).toEqual({ id: expect.any(String), name: "notes.txt", size: 10 })
        expect(JSON.stringify(file)).not.toContain(path.basename(folder))
    })

    it("reads the requested range", async () => {
        const [{ id }] = await files.add([await create("notes.txt", "0123456789")])
        expect(text(await files.read(id, 0, 4))).toBe("0123")
        expect(text(await files.read(id, 4, 10))).toBe("456789")
        expect((await files.read(id, 10, 10)).byteLength).toBe(0)
    })

    it("keeps reading the same file after it was replaced", async () => {
        const original = await create("notes.txt", "original")
        const [{ id }] = await files.add([original])
        await files.read(id, 0, 1)
        await rename(original, path.join(folder, "moved.txt"))
        await writeFile(original, "replaced")
        expect(text(await files.read(id, 0, 8))).toBe("original")
    })

    it("returns what is left of a file that has shrunk", async () => {
        const file = await create("notes.txt", "0123456789")
        const [{ id }] = await files.add([file])
        await writeFile(file, "012")
        expect(text(await files.read(id, 0, 10))).toBe("012")
        expect((await files.read(id, 3, 10)).byteLength).toBe(0)
    })

    it.each([
        [-1, 4],
        [0, 11],
        [5, 4],
        [0.5, 4],
        [Number.NaN, 4],
        ["0", 4],
        [undefined, undefined]
    ])("rejects the range %s to %s", async (start, end) => {
        const [{ id }] = await files.add([await create("notes.txt", "0123456789")])
        await expect(files.read(id, start as number, end as number)).rejects.toThrow(
            "Invalid range"
        )
    })

    it("rejects paths, unknown ids and released ids", async () => {
        const file = await create("notes.txt", "0123456789")
        const [{ id }] = await files.add([file])
        await files.read(id, 0, 1)
        await files.release(id)
        await files.release(id)
        await expect(files.read(id, 0, 1)).rejects.toThrow("Unknown file")
        await expect(files.read(file, 0, 1)).rejects.toThrow("Unknown file")
    })

    it("leaves out what is not a readable file", async () => {
        const file = await create("notes.txt", "")
        expect(await files.add([folder, path.join(folder, "missing"), file])).toHaveLength(1)
    })
})

describe("filesBelow", () => {
    it("walks into subfolders", async () => {
        const expected = await Promise.all([
            create("a.txt", ""),
            create("sub/b.txt", ""),
            create("sub/deeper/c.txt", "")
        ])
        await mkdir(path.join(folder, "empty"))
        expect((await filesBelow(folder)).sort()).toEqual(expected.sort())
    })

    it("treats a folder that can't be read as empty", async () => {
        expect(await filesBelow(path.join(folder, "missing"))).toEqual([])
    })
})
