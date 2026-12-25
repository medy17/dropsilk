import { describe, expect, it } from "vitest"
import { uniqueNames } from "@/features/zip/zip"

describe("uniqueNames", () => {
    it("numbers repeated names before the extension", () => {
        expect(uniqueNames(["a.txt", "a.txt", "b", "b", "a.txt"])).toEqual([
            "a.txt",
            "a (1).txt",
            "b",
            "b (1)",
            "a (2).txt"
        ])
    })

    it("skips numbers that are already in use", () => {
        expect(uniqueNames(["a (1).txt", "a.txt", "a.txt"])).toEqual([
            "a (1).txt",
            "a.txt",
            "a (2).txt"
        ])
    })

    it("treats a leading dot as part of the name", () => {
        expect(uniqueNames([".env", ".env"])).toEqual([".env", ".env (1)"])
    })
})
