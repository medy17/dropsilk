import { usePreferences } from "@/features/settings/preferences"
import type { FileSource } from "./file-source"
import type { ControlMessage } from "./protocol"
import { RateMeter } from "./rate-meter"
import { isPending, patchOutgoing, useTransfer } from "./transfer-store"

const HIGH_WATER_MARK = 1024 * 1024
/** Files are read in larger blocks than they are sent, since every read has a fixed cost. */
const READ_BLOCK = 4 * 1024 * 1024
/** How far to run ahead of what the receiver has stored, in case its disk is slow. */
const MAX_UNSTORED = 64 * 1024 * 1024

type SenderEvents = {
    onFileFailed(name: string): void
    onAllSent(): void
}

class Cancelled extends Error {}

/** Sends queued files one after another whenever a channel is attached. */
export class Sender {
    readonly #events: SenderEvents
    readonly #sources = new Map<string, FileSource>()
    #channel: RTCDataChannel | null = null
    #maxMessageSize = 0
    #isSending = false
    /** The file being read, with its progress. */
    #current: { id: string; bytes: number; meter: RateMeter } | null = null
    /** Bytes handed to, and stored by, the other side since the channel opened. */
    #sent = 0
    #stored = 0
    #wake: (() => void) | null = null

    totalBytes = 0

    constructor(events: SenderEvents) {
        this.#events = events
    }

    attach(channel: RTCDataChannel, maxMessageSize: number) {
        this.#channel = channel
        this.#maxMessageSize = maxMessageSize
        this.#sent = 0
        this.#stored = 0
        channel.bufferedAmountLowThreshold = HIGH_WATER_MARK / 2
        channel.addEventListener("bufferedamountlow", () => this.#wake?.())
        channel.addEventListener("close", () => this.detach(channel))
        void this.#pump()
    }

    /** Files the receiver has not confirmed go back into the queue and start over. */
    detach(channel = this.#channel) {
        if (!channel || channel !== this.#channel) return
        this.#channel = null
        useTransfer.setState(({ outgoing }) => ({
            outgoing: outgoing.map((file) =>
                file.status === "sending"
                    ? { ...file, status: "queued", bytes: 0, remainingSeconds: null }
                    : file
            )
        }))
        this.#wake?.()
    }

    add(sources: FileSource[]) {
        const files = sources.map((source) => {
            const id = crypto.randomUUID()
            this.#sources.set(id, source)
            return {
                id,
                name: source.name,
                size: source.size,
                status: "queued" as const,
                bytes: 0,
                remainingSeconds: null
            }
        })
        useTransfer.setState(({ outgoing }) => ({ outgoing: [...outgoing, ...files] }))
        void this.#pump()
    }

    /** Removes a file, telling the receiver if it has already heard about it. */
    remove(id: string) {
        const file = useTransfer.getState().outgoing.find((other) => other.id === id)
        if (file?.status === "sending") this.#control({ type: "cancel", id })
        this.#forget(id)
        useTransfer.setState(({ outgoing }) => ({
            outgoing: outgoing.filter((other) => other.id !== id)
        }))
        this.#wake?.()
    }

    clear() {
        this.detach()
        for (const id of [...this.#sources.keys()]) this.#forget(id)
        this.totalBytes = 0
    }

    handle(message: ControlMessage) {
        switch (message.type) {
            case "progress":
                this.#stored = message.bytes
                this.#wake?.()
                return
            case "received":
                this.#settle(message.id, "sent")
                return
            case "rejected":
                this.#settle(message.id, "failed")
        }
    }

    /** Copies progress into the store. Called on a timer, as chunks are far too frequent. */
    publishProgress() {
        if (!this.#current) return
        const { id, bytes, meter } = this.#current
        const size = this.#sources.get(id)?.size ?? 0
        const delivered = Math.max(0, bytes - (this.#channel?.bufferedAmount ?? 0))
        meter.record(delivered)
        patchOutgoing(id, {
            bytes: delivered,
            remainingSeconds: meter.remainingSeconds(size - delivered)
        })
    }

    #settle(id: string, status: "sent" | "failed") {
        const source = this.#sources.get(id)
        if (!source) return
        patchOutgoing(id, {
            status,
            remainingSeconds: null,
            ...(status === "sent" && { bytes: source.size })
        })
        this.#forget(id)
        this.#wake?.()
        if (status === "failed") this.#events.onFileFailed(source.name)
        else if (!useTransfer.getState().outgoing.some(isPending)) this.#events.onAllSent()
    }

    #forget(id: string) {
        this.#sources.get(id)?.release()
        this.#sources.delete(id)
    }

    #control(message: ControlMessage) {
        if (this.#channel?.readyState === "open") this.#channel.send(JSON.stringify(message))
    }

    async #pump() {
        if (this.#isSending) return
        this.#isSending = true
        try {
            while (this.#channel) {
                const next = useTransfer.getState().outgoing.find((f) => f.status === "queued")
                if (!next) break
                await this.#send(next.id, this.#channel)
            }
        } finally {
            this.#isSending = false
        }
    }

    async #send(id: string, channel: RTCDataChannel) {
        const source = this.#sources.get(id)!
        const { name, size, mime } = source
        const chunkSize = Math.min(usePreferences.getState().chunkSize, this.#maxMessageSize)
        const progress = { id, bytes: 0, meter: new RateMeter() }
        const assertActive = () => {
            if (this.#channel !== channel || !this.#sources.has(id)) throw new Cancelled()
        }

        this.#current = progress
        patchOutgoing(id, { status: "sending", bytes: 0 })
        this.#control({ type: "file", id, name, size, mime })
        try {
            // Read the next block while the current one is going out.
            const read = (start: number) =>
                start < size ? source.read(start, Math.min(start + READ_BLOCK, size)) : null
            let upcoming = read(0)
            while (upcoming) {
                const block = await upcoming
                if (block.byteLength === 0) throw new Error("The file is shorter than expected")
                assertActive()
                upcoming = read(progress.bytes + block.byteLength)
                // A failure is handled when the block's turn comes, or not at all if cancelled.
                upcoming?.catch(() => {})

                for (let offset = 0; offset < block.byteLength; offset += chunkSize) {
                    await this.#waitForRoom(channel)
                    assertActive()
                    const length = Math.min(chunkSize, block.byteLength - offset)
                    channel.send(new Uint8Array(block, offset, length))
                    progress.bytes += length
                    this.#sent += length
                    this.totalBytes += length
                }
            }
            this.#control({ type: "end", id })
        } catch (error) {
            // Cancelled files and lost channels are already accounted for.
            if (!(error instanceof Cancelled) && this.#channel === channel) {
                console.warn(`[transfer] Could not send ${name}`, error)
                this.#control({ type: "cancel", id })
                this.#settle(id, "failed")
            }
        } finally {
            if (this.#channel === channel) this.publishProgress()
            this.#current = null
        }
    }

    async #waitForRoom(channel: RTCDataChannel) {
        while (
            this.#channel === channel &&
            (channel.bufferedAmount > HIGH_WATER_MARK || this.#sent - this.#stored > MAX_UNSTORED)
        ) {
            await new Promise<void>((resolve) => {
                this.#wake = resolve
            })
            this.#wake = null
        }
    }
}
