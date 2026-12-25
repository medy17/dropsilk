import { createSink, type FileSink } from "./file-sink"
import type { ControlMessage } from "./protocol"
import { RateMeter } from "./rate-meter"
import { type IncomingFile, patchIncoming, useTransfer } from "./transfer-store"

const PROGRESS_STEP = 1024 * 1024

type ReceiverEvents = {
    onFileComplete(file: IncomingFile & { blob: Blob }): void
    onFileRejected(isDiskFull: boolean): void
}

type Current = { id: string; size: number; bytes: number; sink: FileSink; meter: RateMeter }

/** Path separators would let a sender choose where a file ends up. */
function safeName(name: string) {
    return name.replace(/[/\\]/g, "_").slice(0, 255) || "file"
}

export class Receiver {
    readonly #events: ReceiverEvents
    #channel: RTCDataChannel | null = null
    #current: Current | null = null
    #stored = 0
    #reported = 0
    /** Storing a chunk is asynchronous, so everything goes through one queue to stay in order. */
    #queue: Promise<void> = Promise.resolve()

    totalBytes = 0

    constructor(events: ReceiverEvents) {
        this.#events = events
    }

    attach(channel: RTCDataChannel) {
        this.#channel = channel
        this.#stored = 0
        this.#reported = 0
        channel.addEventListener("close", () => this.detach(channel))
    }

    detach(channel = this.#channel) {
        if (!channel || channel !== this.#channel) return
        this.#channel = null
        this.#enqueue(null, () => this.#interrupt())
    }

    clear() {
        this.detach()
        this.totalBytes = 0
    }

    handle(message: ControlMessage) {
        switch (message.type) {
            case "file":
                this.#enqueue(this.#channel, () => this.#start(message))
                return
            case "end":
                this.#enqueue(this.#channel, () => this.#finish(message.id))
                return
            case "cancel":
                this.#enqueue(this.#channel, () => this.#cancel(message.id))
        }
    }

    handleChunk(chunk: ArrayBuffer) {
        this.#enqueue(this.#channel, () => this.#store(chunk))
    }

    publishProgress() {
        if (!this.#current) return
        const { id, size, bytes, meter } = this.#current
        meter.record(bytes)
        patchIncoming(id, { bytes, remainingSeconds: meter.remainingSeconds(size - bytes) })
    }

    /** Messages from a channel that has since closed are dropped. */
    #enqueue(channel: RTCDataChannel | null, task: () => Promise<void>) {
        this.#queue = this.#queue.then(async () => {
            if (channel !== null && channel !== this.#channel) return
            try {
                await task()
            } catch (error) {
                console.error("[transfer] Could not store an incoming file", error)
                await this.#reject(error)
            }
        })
    }

    #send(message: ControlMessage) {
        if (this.#channel?.readyState === "open") this.#channel.send(JSON.stringify(message))
    }

    async #start({ id, name, size, mime }: Extract<ControlMessage, { type: "file" }>) {
        await this.#interrupt()
        const known = useTransfer.getState().incoming.find((file) => file.id === id)
        if (known?.status === "complete") {
            // The connection dropped before the sender heard that this file had arrived.
            this.#send({ type: "received", id })
            return
        }

        const channel = this.#channel
        const sink = await createSink(id, size, mime)
        if (channel !== this.#channel) return sink.abort()
        this.#current = { id, size, bytes: 0, sink, meter: new RateMeter() }

        const file: IncomingFile = {
            id,
            name: safeName(name),
            size,
            status: "receiving",
            bytes: 0,
            remainingSeconds: null,
            blob: null
        }
        useTransfer.setState(({ incoming }) => ({
            incoming: known
                ? incoming.map((other) => (other.id === id ? file : other))
                : [...incoming, file]
        }))
    }

    async #store(chunk: ArrayBuffer) {
        this.#stored += chunk.byteLength
        this.totalBytes += chunk.byteLength
        if (this.#current) {
            if (this.#current.bytes + chunk.byteLength > this.#current.size) {
                throw new Error("Received more data than announced")
            }
            await this.#current.sink.write(chunk)
            this.#current.bytes += chunk.byteLength
        }
        if (this.#stored - this.#reported >= PROGRESS_STEP) {
            this.#reported = this.#stored
            this.#send({ type: "progress", bytes: this.#stored })
        }
    }

    async #finish(id: string) {
        const current = this.#current
        if (current?.id !== id) return
        if (current.bytes !== current.size) throw new Error("The file is incomplete")

        const blob = await current.sink.finish()
        this.#current = null
        patchIncoming(id, { status: "complete", bytes: current.size, remainingSeconds: null, blob })
        this.#send({ type: "received", id })
        const file = useTransfer.getState().incoming.find((other) => other.id === id)
        if (file) this.#events.onFileComplete({ ...file, blob })
    }

    async #cancel(id: string) {
        if (this.#current?.id === id) {
            await this.#current.sink.abort()
            this.#current = null
        }
        useTransfer.setState(({ incoming }) => ({
            incoming: incoming.filter((file) => file.id !== id || file.status === "complete")
        }))
    }

    /** Later chunks of the rejected file still arrive and are counted, but not kept. */
    async #reject(error: unknown) {
        const current = this.#current
        if (!current) return
        this.#current = null
        await current.sink.abort()
        patchIncoming(current.id, { status: "failed", remainingSeconds: null })
        this.#send({ type: "rejected", id: current.id })
        this.#events.onFileRejected(
            error instanceof DOMException && error.name === "QuotaExceededError"
        )
    }

    async #interrupt() {
        const current = this.#current
        if (!current) return
        this.#current = null
        await current.sink.abort()
        patchIncoming(current.id, { status: "interrupted", remainingSeconds: null })
    }
}
