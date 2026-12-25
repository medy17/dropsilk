import type { TFunction } from "i18next"
import { describe, expect, it } from "vitest"
import { formatRemainingTime } from "@/features/transfer/components/remaining-time"

const t = ((key: string) => key) as unknown as TFunction

describe("formatRemainingTime", () => {
    it.each([
        [0, "almostDone"],
        [4.9, "almostDone"],
        [12.4, "~12s"],
        [59.6, "~1m"],
        [184, "~3m 4s"],
        [3599.7, "~1h"],
        [3725, "~1h 2m"],
        [7200, "~2h"]
    ])("describes %d seconds as %s", (seconds, expected) => {
        expect(formatRemainingTime(seconds, t)).toBe(expected)
    })
})
