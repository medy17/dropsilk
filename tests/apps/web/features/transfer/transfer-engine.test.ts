import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DEFAULT_PREFERENCES, usePreferences } from "@/features/settings/preferences"
import type { FileSource } from "@/features/transfer/file-source"
import { type ControlMessage, parseControlMessage } from "@/features/transfer/protocol"
import { Receiver } from "@/features/transfer/receiver"
import { Sender } from "@/features/transfer/sender"
import { moveOutgoing } from "@/features/transfer/transfer"
import {
    INITIAL_TRANSFER_STATE,
    type IncomingFile,
    useTransfer
} from "@/features/transfer/transfer-store"

const MB = 1024 * 1024
const MAX_MESSAGE_SIZE = 64 * 1024

/** One end of a data channel. Like the real one, it delivers in order, later, and in copies. */
class FakeChannel extends EventTarget {
    readyState: RTCDataChannelState = "open"
    bufferedAmount = 0
    bufferedAmountLowThreshold = 0
    maxBuffered = 0
    /** Holds back everything after this many bytes, as if the network had stalled. */
    capacity = Number.POSITIVE_INFINITY
    delivered = 0
    readonly control: ControlMessage[] = []
    onDelivery: ((data: string | ArrayBuffer) => void) | null = null
    #waiting: (string | ArrayBuffer)[] = []

    send(data: string | Uint8Array<ArrayBuffer>) {
        if (this.readyState !== "open") throw new DOMException("Closed", "InvalidStateError")
        if (data.length > MAX_MESSAGE_SIZE) throw new TypeError("The message is too large")
        if (typeof data === "string") this.control.push(parseControlMessage(data)!)
        this.#waiting.push(typeof data === "string" ? data : data.slice().buffer)
        this.bufferedAmount += data.length
        this.maxBuffered = Math.max(this.maxBuffered, this.bufferedAmount)
        setImmediate(() => this.#deliver())
    }

    /** Lets a stalled network catch up. */
    resume() {
        this.capacity = Number.POSITIVE_INFINITY
        for (const _ of this.#waiting) setImmediate(() => this.#deliver())
    }

    close() {
        this.readyState = "closed"
        this.#waiting = []
        this.dispatchEvent(new Event("close"))
    }

    #deliver() {
        const next = this.#waiting[0]
        if (next === undefined || this.delivered >= this.capacity) return
        this.#waiting.shift()
        const size = typeof next === "string" ? next.length : next.byteLength
        const wasAbove = this.bufferedAmount > this.bufferedAmountLowThreshold
        this.bufferedAmount -= size
        this.delivered += size
        this.onDelivery?.(next)
        if (wasAbove && this.bufferedAmount <= this.bufferedAmountLowThreshold) {
            this.dispatchEvent(new Event("bufferedamountlow"))
        }
    }
}

const asChannel = (channel: FakeChannel) => channel as unknown as RTCDataChannel

const senderEvents = {
    onAllSent: vi.fn<() => void>(),
    onFileFailed: vi.fn<(name: string) => void>()
}
const receiverEvents = {
    onFileComplete: vi.fn<(file: IncomingFile & { blob: Blob }) => void>(),
    onFileRejected: vi.fn<(isDiskFull: boolean) => void>()
}
let sender: Sender
let receiver: Receiver

/** Joins the sender to the receiver, the way `transferDriver` does for each new connection. */
function connect() {
    const toReceiver = new FakeChannel()
    const toSender = new FakeChannel()
    toReceiver.onDelivery = (data) => {
        if (typeof data === "string") receiver.handle(parseControlMessage(data)!)
        else receiver.handleChunk(data)
    }
    toSender.onDelivery = (data) => sender.handle(parseControlMessage(data as string)!)
    receiver.attach(asChannel(toSender))
    sender.attach(asChannel(toReceiver), MAX_MESSAGE_SIZE)
    return {
        toReceiver,
        toSender,
        close() {
            toReceiver.close()
            toSender.close()
        }
    }
}

/** Every position gets a value that depends on it, so that lost or swapped chunks show up. */
function pattern(size: number, seed: number) {
    const bytes = new Uint8Array(size)
    for (let i = 0; i < size; i++) bytes[i] = (i * 31 + (i >> 8) * 7 + (i >> 16) * 13 + seed) & 0xff
    return bytes
}

function source(name: string, bytes: Uint8Array<ArrayBuffer>, mime = "") {
    return {
        name,
        size: bytes.length,
        mime,
        read: vi.fn(async (start: number, end: number) => bytes.slice(start, end).buffer),
        release: vi.fn()
    } satisfies FileSource
}

const outgoing = () => useTransfer.getState().outgoing
const incoming = () => useTransfer.getState().incoming
const statuses = (files: { name: string; status: string }[]) =>
    Object.fromEntries(files.map(({ name, status }) => [name, status]))

const settled = () => vi.waitFor(() => expect(senderEvents.onAllSent).toHaveBeenCalled(), 5000)

async function expectIntact(name: string, bytes: Uint8Array) {
    const file = incoming().find((other) => other.name === name)
    const received = Buffer.from(await file!.blob!.arrayBuffer())
    // Comparing buffers directly is much faster than a deep equality check.
    expect(received.length).toBe(bytes.length)
    expect(received.equals(bytes)).toBe(true)
}

beforeEach(() => {
    vi.clearAllMocks()
    useTransfer.setState(INITIAL_TRANSFER_STATE)
    usePreferences.setState(DEFAULT_PREFERENCES)
    sender = new Sender(senderEvents)
    receiver = new Receiver(receiverEvents)
})
afterEach(() => {
    sender.clear()
    receiver.clear()
})

describe("sending and receiving", () => {
    it("delivers files of any size intact, one after another", async () => {
        const files = {
            // More than two read blocks, and a size that no block or chunk divides.
            "large.bin": pattern(9 * MB + 12_345, 1),
            "one-byte.bin": pattern(1, 2),
            "exact-block.bin": pattern(4 * MB, 3)
        }
        connect()
        sender.add(Object.entries(files).map(([name, bytes]) => source(name, bytes)))
        await settled()

        expect(incoming().map(({ name }) => name)).toEqual(Object.keys(files))
        for (const [name, bytes] of Object.entries(files)) await expectIntact(name, bytes)
        expect(
            outgoing().every(({ status, bytes, size }) => status === "sent" && bytes === size)
        ).toBe(true)
        expect(senderEvents.onAllSent).toHaveBeenCalledOnce()

        const total = Object.values(files).reduce((sum, { length }) => sum + length, 0)
        expect(sender.totalBytes).toBe(total)
        expect(receiver.totalBytes).toBe(total)
    })

    it("delivers an empty file, with its type", async () => {
        connect()
        sender.add([source("empty.txt", new Uint8Array(0), "text/plain")])
        await settled()
        const [{ status, blob }] = incoming()
        expect(status).toBe("complete")
        expect(blob).toMatchObject({ size: 0, type: "text/plain" })
    })

    it("uses the preferred chunk size when the connection allows it", async () => {
        usePreferences.setState({ chunkSize: 16_384 })
        const { toReceiver } = connect()
        const chunks: number[] = []
        const deliver = toReceiver.onDelivery!
        toReceiver.onDelivery = (data) => {
            if (typeof data !== "string") chunks.push(data.byteLength)
            deliver(data)
        }
        sender.add([source("a.bin", pattern(40_000, 0))])
        await settled()
        expect(chunks).toEqual([16_384, 16_384, 7_232])
    })

    it("waits for the receiver's word before calling a file sent", async () => {
        const channel = new FakeChannel()
        sender.attach(asChannel(channel), MAX_MESSAGE_SIZE)
        sender.add([source("a.txt", pattern(10, 0))])
        await vi.waitFor(() => expect(channel.control.at(-1)?.type).toBe("end"))
        expect(outgoing()[0].status).toBe("sending")
        expect(senderEvents.onAllSent).not.toHaveBeenCalled()

        sender.handle({ type: "received", id: outgoing()[0].id })
        expect(outgoing()[0].status).toBe("sent")
        expect(senderEvents.onAllSent).toHaveBeenCalledOnce()
    })

    it("releases each source once it is done with it", async () => {
        const file = source("a.txt", pattern(10, 0))
        connect()
        sender.add([file])
        await settled()
        expect(file.release).toHaveBeenCalledOnce()
    })
})

describe("pacing", () => {
    it("keeps the channel's buffer small when the network stalls", async () => {
        const { toReceiver } = connect()
        toReceiver.capacity = 0
        sender.add([source("a.bin", pattern(8 * MB, 0))])
        await vi.waitFor(() => expect(toReceiver.bufferedAmount).toBeGreaterThan(MB))
        await new Promise((resolve) => setTimeout(resolve, 20))
        expect(toReceiver.maxBuffered).toBeLessThanOrEqual(MB + 2 * MAX_MESSAGE_SIZE)
    })

    it("stops 64 MB ahead of a receiver that can't keep up, and goes on when it has", async () => {
        const block = new ArrayBuffer(4 * MB)
        const size = 100 * MB
        const channel = new FakeChannel()
        sender.attach(asChannel(channel), MAX_MESSAGE_SIZE)
        sender.add([{ ...source("a.bin", new Uint8Array(0)), size, read: async () => block }])

        const limit = 64 * MB + MAX_MESSAGE_SIZE
        await vi.waitFor(() => expect(sender.totalBytes).toBe(limit), 5000)
        await new Promise((resolve) => setTimeout(resolve, 20))
        expect(sender.totalBytes).toBe(limit)

        sender.handle({ type: "progress", bytes: limit })
        await vi.waitFor(() => expect(sender.totalBytes).toBe(size), 5000)
    })
})

describe("reporting progress", () => {
    it("tells the sender how much is stored, once per megabyte", async () => {
        const channel = new FakeChannel()
        receiver.attach(asChannel(channel))
        receiver.handle({ type: "file", id: "x", name: "x", size: 3 * MB, mime: "" })
        for (let sent = 0; sent < 2.5 * MB; sent += MB / 2) {
            receiver.handleChunk(new ArrayBuffer(MB / 2))
        }
        await vi.waitFor(() =>
            expect(channel.control).toEqual([
                { type: "progress", bytes: MB },
                { type: "progress", bytes: 2 * MB }
            ])
        )
        receiver.publishProgress()
        expect(incoming()[0].bytes).toBe(2.5 * MB)
    })
})

describe("changing the queue", () => {
    it("drops a file that is cancelled halfway and carries on with the next", async () => {
        const { toReceiver } = connect()
        toReceiver.capacity = 2 * MB
        const cancelled = source("cancelled.bin", pattern(8 * MB, 1))
        const next = pattern(300_000, 2)
        sender.add([cancelled, source("next.bin", next)])
        await vi.waitFor(() => expect(incoming()[0]?.status).toBe("receiving"))
        await vi.waitFor(() => expect(toReceiver.delivered).toBeGreaterThanOrEqual(2 * MB))

        sender.remove(outgoing()[0].id)
        toReceiver.resume()
        await settled()

        expect(statuses(outgoing())).toEqual({ "next.bin": "sent" })
        expect(statuses(incoming())).toEqual({ "next.bin": "complete" })
        await expectIntact("next.bin", next)
        expect(cancelled.release).toHaveBeenCalledOnce()
    })

    it("never announces a file that is removed while it waits", async () => {
        sender.add([source("a.txt", pattern(5, 1)), source("b.txt", pattern(5, 2))])
        sender.remove(outgoing()[0].id)
        const { toReceiver } = connect()
        await settled()
        const announced = toReceiver.control.filter(({ type }) => type === "file")
        expect(announced).toMatchObject([{ name: "b.txt" }])
        expect(toReceiver.control.some(({ type }) => type === "cancel")).toBe(false)
    })

    it("sends in the order that waiting files were moved into", async () => {
        sender.add(["a", "b", "c", "d"].map((name, seed) => source(name, pattern(5, seed))))
        const [a, , , d] = outgoing()
        moveOutgoing(d.id, a.id)
        connect()
        await settled()
        expect(incoming().map(({ name }) => name)).toEqual(["d", "a", "b", "c"])
    })

    it("doesn't move files past one that is already being sent", async () => {
        const channel = new FakeChannel()
        sender.attach(asChannel(channel), MAX_MESSAGE_SIZE)
        sender.add([source("a", pattern(5, 0)), source("b", pattern(5, 1))])
        const [a, b] = outgoing()
        expect(a.status).toBe("sending")
        for (const [active, over] of [
            [b, a],
            [a, b]
        ]) {
            moveOutgoing(active.id, over.id)
            expect(outgoing().map(({ name }) => name)).toEqual(["a", "b"])
        }
    })
})

describe("losing the connection", () => {
    it("starts the interrupted file over and keeps what had arrived before it", async () => {
        const files = { "first.bin": pattern(100_000, 1), "second.bin": pattern(6 * MB + 7, 2) }
        const lost = connect()
        lost.toReceiver.capacity = 3 * MB
        sender.add(Object.entries(files).map(([name, bytes]) => source(name, bytes)))
        await vi.waitFor(() => expect(lost.toReceiver.delivered).toBeGreaterThanOrEqual(3 * MB))

        lost.close()
        expect(statuses(outgoing())).toEqual({ "first.bin": "sent", "second.bin": "queued" })
        expect(outgoing()[1].bytes).toBe(0)
        await vi.waitFor(() =>
            expect(statuses(incoming())).toEqual({
                "first.bin": "complete",
                "second.bin": "interrupted"
            })
        )

        const { toReceiver } = connect()
        await settled()
        // The interrupted entry is reused, and the finished file is not sent again.
        expect(incoming()).toHaveLength(2)
        expect(toReceiver.control.filter(({ type }) => type === "file")).toHaveLength(1)
        for (const [name, bytes] of Object.entries(files)) await expectIntact(name, bytes)
    })

    it("confirms a file again, without storing it twice, if the first word got lost", async () => {
        const bytes = pattern(1000, 1)
        const lost = connect()
        lost.toSender.capacity = 0
        sender.add([source("a.bin", bytes)])
        await vi.waitFor(() => expect(incoming()[0]?.status).toBe("complete"))
        const { blob } = incoming()[0]
        lost.close()
        expect(outgoing()[0].status).toBe("queued")

        connect()
        await settled()
        expect(outgoing()[0].status).toBe("sent")
        expect(incoming()).toHaveLength(1)
        expect(incoming()[0].blob).toBe(blob)
        expect(receiverEvents.onFileComplete).toHaveBeenCalledOnce()
        await expectIntact("a.bin", bytes)
    })
})

describe("files that go wrong", () => {
    it("gives up on a file that can't be read and carries on with the next", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {})
        const gone = source("gone.bin", pattern(6 * MB, 1))
        gone.read.mockImplementation(async (start) => {
            if (start > 0) throw new Error("The disk was removed")
            return new ArrayBuffer(4 * MB)
        })
        const shrunk = source("shrunk.bin", pattern(100, 2))
        shrunk.read.mockResolvedValue(new ArrayBuffer(0))
        const fine = pattern(5000, 3)

        connect()
        sender.add([gone, shrunk, source("fine.bin", fine)])
        await settled()

        expect(statuses(outgoing())).toEqual({
            "gone.bin": "failed",
            "shrunk.bin": "failed",
            "fine.bin": "sent"
        })
        expect(senderEvents.onFileFailed.mock.calls).toEqual([["gone.bin"], ["shrunk.bin"]])
        expect(statuses(incoming())).toEqual({ "fine.bin": "complete" })
        await expectIntact("fine.bin", fine)
    })

    const announce = (size: number): ControlMessage => {
        return { type: "file", id: "x", name: "x.bin", size, mime: "" }
    }

    it.each([
        // Without waiting for the end, which a hostile sender could put off forever.
        ["more data than announced", 11, false],
        ["less data than announced", 9, true]
    ])("rejects %s, and accepts the next file", async (_, actual, hasEnded) => {
        vi.spyOn(console, "error").mockImplementation(() => {})
        const channel = new FakeChannel()
        receiver.attach(asChannel(channel))
        receiver.handle(announce(10))
        receiver.handleChunk(new ArrayBuffer(actual))
        if (hasEnded) receiver.handle({ type: "end", id: "x" })
        await vi.waitFor(() => expect(incoming()[0]?.status).toBe("failed"))
        expect(incoming()[0].blob).toBeNull()
        expect(channel.control).toEqual([{ type: "rejected", id: "x" }])
        expect(receiverEvents.onFileRejected.mock.calls).toEqual([[false]])

        receiver.handle({ type: "file", id: "y", name: "y", size: 3, mime: "" })
        receiver.handleChunk(new ArrayBuffer(3))
        receiver.handle({ type: "end", id: "y" })
        await vi.waitFor(() => expect(incoming()[1]?.status).toBe("complete"))
    })

    it("marks the file as failed on the sending side when the receiver rejects it", async () => {
        const channel = new FakeChannel()
        sender.attach(asChannel(channel), MAX_MESSAGE_SIZE)
        sender.add([source("a.bin", pattern(10, 0))])
        sender.handle({ type: "rejected", id: outgoing()[0].id })
        expect(outgoing()[0].status).toBe("failed")
        expect(senderEvents.onFileFailed).toHaveBeenCalledExactlyOnceWith("a.bin")
    })

    it("strips folders from the names it is given", async () => {
        receiver.attach(asChannel(new FakeChannel()))
        receiver.handle({ ...announce(0), name: "..\\..\\Startup/run.bat" } as ControlMessage)
        await vi.waitFor(() => expect(incoming()).toHaveLength(1))
        expect(incoming()[0].name).toBe(".._.._Startup_run.bat")
    })
})
