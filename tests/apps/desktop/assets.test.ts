import path from "node:path"
import { describe, expect, it } from "vitest"
import { byteRange, contentType, resolveAsset } from "../../../apps/desktop/src/assets"

const ROOT = path.resolve("web")

describe("resolveAsset", () => {
    it.each([
        ["/", "index.html"],
        ["/status", "status/index.html"],
        ["/status/", "status/index.html"],
        ["/assets/main-B3x.js", "assets/main-B3x.js"],
        ["/sounds/queue%5Fstart.mp3", "sounds/queue_start.mp3"]
    ])("maps %s to %s", (pathname, file) => {
        expect(resolveAsset(ROOT, pathname)).toBe(path.join(ROOT, file))
    })

    it.each([
        "/../secret.txt",
        "/%2e%2e/secret.txt",
        "/..%2f..%2fsecret.txt",
        "/assets/..%2f..%2f..%2fsecret.txt",
        "/%E0%A4%A",
        "/index.html%00.js"
    ])("never leaves the folder for %s", (pathname) => {
        const file = resolveAsset(ROOT, pathname)
        expect(file === null || file.startsWith(ROOT + path.sep)).toBe(true)
    })

    it.runIf(process.platform === "win32")("treats backslashes as separators on Windows", () => {
        expect(resolveAsset(ROOT, "/..%5c..%5csecret.txt")).toBeNull()
        expect(resolveAsset(ROOT, "/assets%5c..%5c..%5csecret.txt")).toBeNull()
    })
})

describe("contentType", () => {
    it("knows scripts, whatever the case, and falls back to plain bytes", () => {
        expect(contentType("main.js")).toBe("text/javascript; charset=utf-8")
        expect(contentType("LOGO.WEBP")).toBe("image/webp")
        expect(contentType("unknown.xyz")).toBe("application/octet-stream")
    })
})

describe("byteRange", () => {
    it("reads open and closed ranges", () => {
        expect(byteRange("bytes=0-", 100)).toEqual({ start: 0, end: 99 })
        expect(byteRange("bytes=10-19", 100)).toEqual({ start: 10, end: 19 })
        expect(byteRange("bytes=90-500", 100)).toEqual({ start: 90, end: 99 })
    })

    it("ignores what it can't satisfy", () => {
        for (const header of [null, "bytes=100-", "bytes=5-1", "bytes=-5", "bytes=0-1,4-5"]) {
            expect(byteRange(header, 100)).toBeNull()
        }
    })
})
