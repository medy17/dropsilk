import { describe, expect, it } from "vitest"
import { formatBytes, formatClock } from "@/lib/format"

describe("formatBytes", () => {
    it.each([
        [0, "0 Bytes"],
        [1023, "1023 Bytes"],
        [1024, "1 KB"],
        [1536, "1.5 KB"],
        [5 * 1024 ** 2 + 123_456, "5.12 MB"],
        [1024 ** 4, "1 TB"],
        [5000 * 1024 ** 4, "5000 TB"]
    ])("formats %d as %s", (bytes, expected) => {
        expect(formatBytes(bytes)).toBe(expected)
    })

    it("rounds to the requested number of decimals", () => {
        expect(formatBytes(1_234_567, 1)).toBe("1.2 MB")
        expect(formatBytes(1_234_567, 0)).toBe("1 MB")
    })
})

describe("formatClock", () => {
    it.each([
        [0, "0:00"],
        [59.9, "0:59"],
        [61, "1:01"],
        [3600, "1:00:00"],
        [3725, "1:02:05"],
        // What a media element reports for a live stream, or before its metadata has loaded.
        [Number.POSITIVE_INFINITY, "0:00"],
        [Number.NaN, "0:00"]
    ])("formats %d seconds as %s", (seconds, expected) => {
        expect(formatClock(seconds)).toBe(expected)
    })
})
