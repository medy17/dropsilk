import type { RoomView } from "@dropsilk/backend/protocol"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { chatDriver, MAX_MESSAGE_LENGTH, resetChat, sendChatMessage } from "@/features/chat/chat"
import { useChat } from "@/features/chat/chat-store"
import { useFlight } from "@/features/flight/flight-store"
import { call } from "@/features/flight/session"

vi.mock("@/features/flight/session", () => ({ call: vi.fn(async () => null) }))

const participant = {
    id: "self",
    name: "SwiftFox100",
    role: "host" as const,
    ready: false,
    fileCount: 0,
    totalBytes: 0,
    isSharingScreen: false,
    isChatActive: false
}

function enterRoom({ hasPeer = true, isChatActive = false } = {}) {
    const room: RoomView = {
        code: "ABC234",
        status: "paired",
        shouldConnect: false,
        connectionType: "lan",
        self: { ...participant, isChatActive },
        peer: hasPeer ? { ...participant, id: "peer", role: "guest" } : null
    }
    useFlight.setState({ room })
    return room
}

/** Opens the chat channel as the host and returns it, along with what is sent through it. */
function openChannel() {
    const sent: { id: string; text: string }[] = []
    const channel = Object.assign(new EventTarget(), {
        readyState: "open",
        send: (raw: string) => void sent.push(JSON.parse(raw))
    })
    const connection = { createDataChannel: () => channel } as unknown as RTCPeerConnection
    chatDriver.setup(connection, "offerer")
    const receive = (data: unknown) =>
        channel.dispatchEvent(
            new MessageEvent("message", {
                data: typeof data === "string" ? data : JSON.stringify(data)
            })
        )
    return { sent, receive }
}

const messages = () => useChat.getState().messages

beforeEach(() => {
    vi.clearAllMocks()
    resetChat()
    enterRoom()
})

describe("sending", () => {
    it("refuses blank and oversized messages, and accepts the longest one allowed", () => {
        expect(sendChatMessage(" \n\t")).toBe("empty")
        expect(sendChatMessage("a".repeat(MAX_MESSAGE_LENGTH + 1))).toBe("too-long")
        expect(messages()).toHaveLength(0)
        expect(sendChatMessage("a".repeat(MAX_MESSAGE_LENGTH))).toBeNull()
        expect(messages()).toHaveLength(1)
    })

    it("refuses to talk to nobody", () => {
        enterRoom({ hasPeer: false })
        expect(sendChatMessage("hello")).toBe("no-peer")
        expect(messages()).toHaveLength(0)
        expect(call).not.toHaveBeenCalled()
    })

    it("asks for a connection once, and sends what was written meanwhile when it opens", () => {
        sendChatMessage("first")
        expect(call).toHaveBeenCalledOnce()
        enterRoom({ isChatActive: true })
        sendChatMessage("second")
        expect(call).toHaveBeenCalledOnce()
        expect(messages().map(({ status }) => status)).toEqual(["sending", "sending"])

        const { sent } = openChannel()
        expect(sent.map(({ text }) => text)).toEqual(["first", "second"])
        sendChatMessage("third")
        expect(sent.map(({ text }) => text)).toEqual(["first", "second", "third"])
        expect(messages().every(({ status }) => status === "sent")).toBe(true)
    })

    it("marks only undelivered messages as failed when the peer leaves", () => {
        const { sent } = openChannel()
        sendChatMessage("delivered")
        chatDriver.onClosed()
        sendChatMessage("too late")
        chatDriver.onClosed()
        expect(sent).toHaveLength(1)
        expect(messages().map(({ status }) => status)).toEqual(["sent", "failed"])
    })
})

describe("receiving", () => {
    it("shows a message once, even if it is sent again after a reconnect", () => {
        const { receive } = openChannel()
        receive({ id: "1", text: "hello", sentAt: 0 })
        receive({ id: "1", text: "hello", sentAt: 0 })
        expect(messages()).toMatchObject([{ id: "1", author: "peer", text: "hello" }])
    })

    it("cuts messages down to the limit and ignores what is not a message", () => {
        const { receive } = openChannel()
        for (const data of ["", "{", "null", { id: "1" }, { id: "2", text: "" }, { text: 5 }]) {
            receive(data)
        }
        expect(messages()).toHaveLength(0)
        receive({ id: "3", text: "a".repeat(MAX_MESSAGE_LENGTH + 500), sentAt: 0 })
        expect(messages()[0].text).toHaveLength(MAX_MESSAGE_LENGTH)
    })
})

describe("role", () => {
    it("connects once either side has said something, and only with a peer", () => {
        const quiet = enterRoom()
        expect(chatDriver.role(quiet)).toBeNull()
        const active = { ...quiet, peer: { ...quiet.peer!, isChatActive: true } }
        expect(chatDriver.role(active)).toBe("offerer")
        expect(chatDriver.role({ ...active, self: { ...active.self, role: "guest" } })).toBe(
            "answerer"
        )
        expect(chatDriver.role({ ...active, peer: null })).toBeNull()
    })
})
