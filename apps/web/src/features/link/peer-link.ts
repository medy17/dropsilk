import type { Channel, SignalCandidate, SignalPayload } from "@dropsilk/backend/protocol"

const FIRST_LAN_TIMEOUT_MS = 8_000
const CONNECT_TIMEOUT_MS = 20_000
/** ICE often recovers by itself, for example when a phone hops between access points. */
const DISCONNECT_GRACE_MS = 5_000
const MAX_RETRY_DELAY_MS = 10_000
const CANDIDATE_BATCH_MS = 60
const TROUBLE_THRESHOLD = 3

/** "reconnecting" is for links that have worked before, "trouble" for ones that keep failing. */
export type LinkState = "connecting" | "connected" | "reconnecting" | "trouble"

export type PeerLinkOptions = {
    channel: Channel
    /** Exactly one side makes offers, which rules out two crossing each other. */
    isOfferer: boolean
    /** Devices on one network first try without any servers, which keeps the traffic local. */
    preferLocal: boolean
    sendSignal(connectionId: string, payload: SignalPayload): void
    fetchIceServers(): Promise<RTCIceServer[]>
    /** Called for every new connection. The offering side adds its channels or tracks here. */
    setup(connection: RTCPeerConnection): void
    onStateChange?(state: LinkState): void
}

/**
 * One WebRTC connection that keeps itself alive: it reconnects from scratch, with a growing
 * delay, until `close` is called. Callers get a fresh RTCPeerConnection through `setup` each time.
 */
export class PeerLink {
    readonly #options: PeerLinkOptions
    #connection: RTCPeerConnection | null = null
    #connectionId = ""
    #attempts = 0
    #wasConnected = false
    #isClosed = false
    /** Fires when the current step takes too long. There is only ever one step to wait for. */
    #timer: ReturnType<typeof setTimeout> | undefined
    #candidateTimer: ReturnType<typeof setTimeout> | undefined
    #candidates: SignalCandidate[] = []
    /** Signals are handled strictly in order, since each step is asynchronous. */
    #queue: Promise<void> = Promise.resolve()

    constructor(options: PeerLinkOptions) {
        this.#options = options
        if (options.isOfferer) this.#enqueue(() => this.#offer())
        else this.#expect(CONNECT_TIMEOUT_MS)
    }

    handleSignal(connectionId: string, payload: SignalPayload) {
        this.#enqueue(() => this.#handle(connectionId, payload))
    }

    close() {
        this.#isClosed = true
        this.#dispose()
    }

    #enqueue(task: () => Promise<void>) {
        this.#queue = this.#queue.then(async () => {
            if (this.#isClosed) return
            try {
                await task()
            } catch (error) {
                if (this.#isClosed) return
                console.warn(`[link:${this.#options.channel}]`, error)
                this.#expect(this.#retryDelay())
            }
        })
    }

    async #handle(connectionId: string, payload: SignalPayload) {
        const { isOfferer } = this.#options
        switch (payload.kind) {
            case "restart":
                // Ignore requests about a connection that has already been replaced.
                if (isOfferer && (!connectionId || connectionId === this.#connectionId)) {
                    await this.#offer()
                }
                return
            case "candidates":
                if (connectionId !== this.#connectionId || !this.#connection) return
                for (const candidate of payload.candidates) {
                    await this.#connection.addIceCandidate(candidate).catch(() => {})
                }
                return
            case "description": {
                if (payload.type === "answer") {
                    if (connectionId !== this.#connectionId) return
                    await this.#connection?.setRemoteDescription(payload)
                    return
                }
                if (isOfferer) return
                const connection = await this.#open(connectionId)
                if (!connection) return
                await connection.setRemoteDescription(payload)
                await connection.setLocalDescription()
                this.#sendDescription(connection)
            }
        }
    }

    async #offer() {
        const connection = await this.#open(crypto.randomUUID())
        if (!connection) return
        await connection.setLocalDescription()
        this.#sendDescription(connection)
    }

    #sendDescription(connection: RTCPeerConnection) {
        const { type, sdp } = connection.localDescription!
        this.#options.sendSignal(this.#connectionId, {
            kind: "description",
            type: type as "offer" | "answer",
            sdp
        })
    }

    async #open(connectionId: string) {
        this.#dispose()
        this.#connectionId = connectionId
        this.#attempts++
        this.#reportConnecting()

        const isLocalAttempt = this.#options.preferLocal && this.#attempts === 1
        const iceServers = isLocalAttempt ? [] : await this.#options.fetchIceServers()
        if (this.#isClosed) return null

        const connection = new RTCPeerConnection({ iceServers })
        this.#connection = connection
        connection.onicecandidate = ({ candidate }) => candidate && this.#queueCandidate(candidate)
        connection.onconnectionstatechange = () => this.#onConnectionState(connection)
        this.#options.setup(connection)
        this.#expect(isLocalAttempt ? FIRST_LAN_TIMEOUT_MS : CONNECT_TIMEOUT_MS)
        return connection
    }

    #reportConnecting() {
        const state = this.#wasConnected ? "reconnecting" : "connecting"
        this.#options.onStateChange?.(this.#attempts > TROUBLE_THRESHOLD ? "trouble" : state)
    }

    #onConnectionState(connection: RTCPeerConnection) {
        if (connection !== this.#connection) return
        switch (connection.connectionState) {
            case "connected":
                clearTimeout(this.#timer)
                this.#attempts = 0
                this.#wasConnected = true
                this.#options.onStateChange?.("connected")
                return
            case "disconnected":
                this.#reportConnecting()
                this.#expect(DISCONNECT_GRACE_MS)
                return
            case "failed":
                this.#reportConnecting()
                this.#expect(this.#retryDelay())
        }
    }

    #retryDelay() {
        return Math.min(500 * 2 ** this.#attempts, MAX_RETRY_DELAY_MS)
    }

    /** Starts over unless the link connects within `timeout`. */
    #expect(timeout: number) {
        clearTimeout(this.#timer)
        this.#timer = setTimeout(() => {
            if (this.#options.isOfferer) {
                this.#enqueue(() => this.#offer())
            } else {
                this.#options.sendSignal(this.#connectionId, { kind: "restart" })
                this.#expect(CONNECT_TIMEOUT_MS)
            }
        }, timeout)
    }

    #queueCandidate({ candidate, sdpMid, sdpMLineIndex, usernameFragment }: RTCIceCandidate) {
        this.#candidates.push({ candidate, sdpMid, sdpMLineIndex, usernameFragment })
        this.#candidateTimer ??= setTimeout(() => {
            this.#candidateTimer = undefined
            const candidates = this.#candidates.splice(0)
            this.#options.sendSignal(this.#connectionId, { kind: "candidates", candidates })
        }, CANDIDATE_BATCH_MS)
    }

    #dispose() {
        clearTimeout(this.#timer)
        clearTimeout(this.#candidateTimer)
        this.#candidateTimer = undefined
        this.#candidates = []
        this.#connection?.close()
        this.#connection = null
    }
}
