const SAMPLE_INTERVAL_MS = 500
const MAX_SAMPLES = 10

/** Average speed over the last five seconds, which keeps time estimates from jumping around. */
export class RateMeter {
    #samples: { at: number; bytes: number }[] = []

    record(bytes: number, now = performance.now()) {
        const last = this.#samples.at(-1)
        if (last && now - last.at < SAMPLE_INTERVAL_MS) return
        this.#samples.push({ at: now, bytes })
        if (this.#samples.length > MAX_SAMPLES) this.#samples.shift()
    }

    /** Null until there is enough to go on. */
    remainingSeconds(remainingBytes: number) {
        const first = this.#samples[0]
        const last = this.#samples.at(-1)
        if (!first || !last || last.bytes <= first.bytes) return null
        const bytesPerSecond = ((last.bytes - first.bytes) / (last.at - first.at)) * 1000
        return remainingBytes / bytesPerSecond
    }
}
