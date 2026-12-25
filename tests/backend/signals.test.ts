import { beforeEach, describe, expect, it, vi } from "vitest"
import { api } from "../../backend/convex/_generated/api"
import { MAX_SDP_LENGTH } from "../../backend/convex/protocol"
import { connect, pair, setup } from "./setup"

const errorCode = (code: string) => ({ data: expect.objectContaining({ code }) })
type Client = Awaited<ReturnType<typeof connect>>

function sendOffer(from: Client, sdp: string) {
    return from.client.mutation(api.signals.send, {
        token: from.token,
        channel: "transfer",
        connectionId: "c1",
        payload: { kind: "description", type: "offer", sdp }
    })
}

beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {})
})

describe("signals", () => {
    it("reaches the peer in order and disappears once acknowledged", async () => {
        const t = setup()
        const { host, guest } = await pair(t)
        await sendOffer(host, "first")
        await sendOffer(host, "second")

        const inbox = await guest.inbox()
        expect(inbox.map((s) => s.payload.kind === "description" && s.payload.sdp)).toEqual([
            "first",
            "second"
        ])
        expect(await host.inbox()).toEqual([])

        // Only the recipient can acknowledge.
        const ids = inbox.map((signal) => signal.id)
        await host.client.mutation(api.signals.acknowledge, { token: host.token, ids })
        expect(await guest.inbox()).toHaveLength(2)
        await guest.client.mutation(api.signals.acknowledge, { token: guest.token, ids })
        expect(await guest.inbox()).toEqual([])
    })

    it("clears pending messages when someone leaves", async () => {
        const t = setup()
        const { host, guest } = await pair(t)
        await sendOffer(host, "stale")
        await host.leave()
        expect(await guest.inbox()).toEqual([])
    })

    it("refuses oversized descriptions and people without a flight", async () => {
        const t = setup()
        const { host } = await pair(t)
        const loner = await connect(t, "Loner")
        await expect(sendOffer(host, "x".repeat(MAX_SDP_LENGTH + 1))).rejects.toMatchObject(
            errorCode("INVALID_INPUT")
        )
        await expect(sendOffer(loner, "hello")).rejects.toMatchObject(errorCode("NOT_IN_FLIGHT"))
    })
})
