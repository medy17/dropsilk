import { describe, expect, it } from "vitest"
import { fileExtension, isExecutable } from "@/lib/files"

describe("fileExtension", () => {
    it.each([
        ["photo.JPG", "jpg"],
        ["archive.tar.gz", "gz"],
        ["README", ""],
        [".env", ""],
        ["trailing.", ""]
    ])("reads the extension of %s", (name, extension) => {
        expect(fileExtension(name)).toBe(extension)
    })
})

describe("isExecutable", () => {
    it("looks at the last extension only, whatever its case", () => {
        expect(isExecutable("invoice.pdf.EXE")).toBe(true)
        expect(isExecutable("setup.exe.pdf")).toBe(false)
        expect(isExecutable("exe")).toBe(false)
    })
})
