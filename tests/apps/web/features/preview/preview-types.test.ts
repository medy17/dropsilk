import { expect, it } from "vitest"
import { canPreview, previewKind } from "@/features/preview/preview-types"

it.each([
    ["photo.JPG", "image"],
    ["IMG_1.heic", "heic"],
    ["archive.tar.md", "markdown"],
    ["app.ts", "code"],
    ["clip.mkv", "video"],
    ["old.xls", "spreadsheet"],
    ["setup.exe", null],
    ["README", null],
    [".pdf", null]
])("recognises %s as %s", (name, kind) => {
    expect(previewKind(name)).toBe(kind)
    expect(canPreview(name)).toBe(kind !== null)
})
