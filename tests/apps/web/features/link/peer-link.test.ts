import type { SignalPayload } from "@dropsilk/backend/protocol"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PeerLink, type PeerLinkOptions } from "@/features/link/peer-link"

/** Negotiates nothing, but takes the same steps in the same order as a real connection. */
class FakeConnection {
    static all: FakeConnection[] = []
    connectionState: RTCPeerConnectionState = "new"
    localDescription: { type: "offer" | "answer"; sdp: string } | null = null
    remoteDescription: { type: string } | null = null
    onicecandidate: unknown = null
    onconnectionstatechange: (() => void) | null = null
    isClosed = false

    constructor(readonly config: RTCConfiguration) {
        FakeConnection.all.push(this)
    }
    async setLocalDescription() {
        this.localDescription = { type: this.remoteDescription ? "answer" : "offer", sdp: "sdp" }
    }
    async setRemoteDescription(description: { type: string }) {
        this.remoteDescription = description
    }
    close() {
        this.isClosed = true
    }
    become(state: RTCPeerConnectionState) {
        this.connectionState = state
        this.onconnectionstatechange?.()
    }
}

const signals: { connectionId: string; payload: SignalPayload }[] = []
const states: string[] = []
const latest = () => FakeConnection.all.at(-1)!
const elapse = (ms: number) => vi.advanceTimersByTimeAsync(ms)

async function open(options: Partial<PeerLinkOptions> = {}) {
    const link = new PeerLink({
        channel: "transfer",
        isOfferer: true,
        preferLocal: false,
        sendSignal: (connectionId, payload) => signals.push({ connectionId, payload }),
        fetchIceServers: async () => [{ urls: "stun:example.com" }],
        setup: () => {},
        onStateChange: (state) => states.push(state),
        ...options
    })
    await elapse(0)
    return link
}

beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal("RTCPeerConnection", FakeConnection)
    FakeConnection.all = []
    signals.length = 0
    states.length = 0
})
afterEach(() => {
    vi.useRealTimers()
})

describe("the offering side", () => {
    it("tries without servers first on a shared network, and with them after that", async () => {
        const link = await open({ preferLocal: true })
        expect(latest().config.iceServers).toEqual([])
        await elapse(8000)
        expect(FakeConnection.all).toHaveLength(2)
        expect(latest().config.iceServers).toHaveLength(1)
        link.close()
    })

    it("ignores an answer to a connection that it has replaced", async () => {
        const link = await open()
        const [{ connectionId: stale }] = signals
        await elapse(20_000)
        const answer: SignalPayload = { kind: "description", type: "answer", sdp: "sdp" }
        link.handleSignal(stale, answer)
        await elapse(0)
        expect(latest().remoteDescription).toBeNull()
        link.handleSignal(signals.at(-1)!.connectionId, answer)
        await elapse(0)
        expect(latest().remoteDescription).toEqual(answer)
        link.close()
    })

    it("starts over when asked to, but only for the current connection", async () => {
        const link = await open()
        link.handleSignal("someone-else", { kind: "restart" })
        await elapse(0)
        expect(FakeConnection.all).toHaveLength(1)
        link.handleSignal(signals[0].connectionId, { kind: "restart" })
        await elapse(0)
        expect(FakeConnection.all).toHaveLength(2)
        expect(FakeConnection.all[0].isClosed).toBe(true)
        link.close()
    })

    it("gives a dropped connection five seconds to recover", async () => {
        const link = await open()
        latest().become("connected")
        latest().become("disconnected")
        await elapse(4000)
        latest().become("connected")
        await elapse(60_000)
        expect(FakeConnection.all).toHaveLength(1)
        latest().become("disconnected")
        await elapse(5000)
        expect(FakeConnection.all).toHaveLength(2)
        link.close()
    })

    it("doesn't hold earlier attempts against a connection that worked", async () => {
        const link = await open()
        for (let drop = 0; drop < 5; drop++) {
            latest().become("connected")
            latest().become("disconnected")
            await elapse(5000)
        }
        expect(FakeConnection.all).toHaveLength(6)
        expect(states).not.toContain("trouble")
        link.close()
    })

    it("reports trouble after three failed attempts and keeps trying until it is closed", async () => {
        const link = await open()
        await elapse(60_000)
        expect(states).toEqual(["connecting", "connecting", "connecting", "trouble"])
        latest().become("connected")
        expect(states.at(-1)).toBe("connected")
        latest().become("disconnected")
        link.close()
        await elapse(60_000)
        expect(FakeConnection.all).toHaveLength(4)
        expect(latest().isClosed).toBe(true)
    })
})

describe("the answering side", () => {
    it("answers offers, and asks for a new one when nothing comes of it", async () => {
        const link = await open({ isOfferer: false })
        expect(FakeConnection.all).toHaveLength(0)
        link.handleSignal("a", { kind: "description", type: "offer", sdp: "sdp" })
        await elapse(0)
        expect(signals).toEqual([
            { connectionId: "a", payload: { kind: "description", type: "answer", sdp: "sdp" } }
        ])
        await elapse(20_000)
        expect(signals.at(-1)).toEqual({ connectionId: "a", payload: { kind: "restart" } })
        expect(FakeConnection.all).toHaveLength(1)
        link.close()
    })
})
