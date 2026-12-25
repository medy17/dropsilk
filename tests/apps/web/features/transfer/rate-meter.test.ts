import { describe, expect, it } from "vitest"
import { RateMeter } from "@/features/transfer/rate-meter"

/** Feeds the meter `bytesPerSecond` for some time, twice a second. Returns where it ended. */
function run(meter: RateMeter, from: { at: number; bytes: number }, rate: number, seconds: number) {
    const end = { ...from }
    for (let step = 0; step < seconds * 2; step++) {
        end.at += 500
        end.bytes += rate / 2
        meter.record(end.bytes, end.at)
    }
    return end
}

describe("RateMeter", () => {
    it("has no estimate before there are two samples", () => {
        const meter = new RateMeter()
        expect(meter.remainingSeconds(1000)).toBeNull()
        meter.record(0, 0)
        expect(meter.remainingSeconds(1000)).toBeNull()
        meter.record(100, 499)
        expect(meter.remainingSeconds(1000)).toBeNull()
        meter.record(100, 500)
        expect(meter.remainingSeconds(1000)).toBe(5)
    })

    it("follows a change of speed within five seconds", () => {
        const meter = new RateMeter()
        const slow = run(meter, { at: 0, bytes: 0 }, 1000, 20)
        expect(meter.remainingSeconds(10_000)).toBeCloseTo(10)
        run(meter, slow, 4000, 5)
        expect(meter.remainingSeconds(10_000)).toBeCloseTo(2.5)
    })

    it("has no estimate while nothing moves", () => {
        const meter = new RateMeter()
        const stalled = run(meter, { at: 0, bytes: 0 }, 1000, 5)
        run(meter, stalled, 0, 5)
        expect(meter.remainingSeconds(10_000)).toBeNull()
    })
})
