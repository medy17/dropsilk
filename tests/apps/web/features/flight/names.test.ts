import { MAX_NAME_LENGTH } from "@dropsilk/backend/protocol"
import { describe, expect, it, vi } from "vitest"
import { randomName } from "@/features/flight/names"

describe("randomName", () => {
    it.each([0, 0.5, 1 - Number.EPSILON])("is well formed when Math.random() is %d", (value) => {
        vi.spyOn(Math, "random").mockReturnValue(value)
        const name = randomName()
        expect(name).toMatch(/^[A-Z][a-z]+[A-Z][a-z]+[1-9]\d\d$/)
        // The backend refuses to start a session with a longer one.
        expect(name.length).toBeLessThanOrEqual(MAX_NAME_LENGTH)
    })
})
