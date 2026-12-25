import { api } from "@dropsilk/backend/api"
import { useFlight } from "@/features/flight/flight-store"
import { call } from "@/features/flight/session"
import { type ChannelDriver, hostOffers, openDataChannel } from "@/features/link/channel-driver"
import { type ChatMessage, useChat } from "./chat-store"

export const MAX_MESSAGE_LENGTH = 20_000

type WireMessage = Pick<ChatMessage, "id" | "text" | "sentAt">

let channel: RTCDataChannel | null = null

function setStatus(from: ChatMessage["status"], to: ChatMessage["status"]) {
    useChat.setState(({ messages }) => ({
        messages: messages.map((m) =>
            m.author === "self" && m.status === from ? { ...m, status: to } : m
        )
    }))
}

function append(message: ChatMessage) {
    useChat.setState(({ messages }) => ({ messages: [...messages, message] }))
}

/** Messages written before the channel opened go out as soon as it does. */
function flush() {
    if (channel?.readyState !== "open") return
    for (const { id, text, sentAt, author, status } of useChat.getState().messages) {
        if (author === "self" && status === "sending") {
            channel.send(JSON.stringify({ id, text, sentAt } satisfies WireMessage))
        }
    }
    setStatus("sending", "sent")
}

function receive(raw: unknown) {
    try {
        const { id, text } = JSON.parse(String(raw)) as WireMessage
        const isKnown = useChat.getState().messages.some((message) => message.id === id)
        if (typeof text !== "string" || !text || isKnown) return
        append({
            id: String(id),
            author: "peer",
            authorName: useFlight.getState().room?.peer?.name,
            text: text.slice(0, MAX_MESSAGE_LENGTH),
            // The peer's clock may be wrong, and what matters is when it showed up here.
            sentAt: Date.now(),
            status: "sent"
        })
    } catch {
        // Not a chat message.
    }
}

export const chatDriver: ChannelDriver = {
    role: (room) =>
        room.peer && (room.self.isChatActive || room.peer.isChatActive) ? hostOffers(room) : null,
    setup(connection, role) {
        openDataChannel(connection, role, "chat", (opened) => {
            channel = opened
            opened.addEventListener("message", ({ data }) => receive(data))
            opened.addEventListener("close", () => {
                if (channel === opened) channel = null
            })
            flush()
        })
    },
    onClosed() {
        channel = null
        setStatus("sending", "failed")
    }
}

/** Returns why the message was not accepted, or null when it is on its way. */
export function sendChatMessage(text: string): "empty" | "too-long" | "no-peer" | null {
    if (!text.trim()) return "empty"
    if (text.length > MAX_MESSAGE_LENGTH) return "too-long"
    const { room } = useFlight.getState()
    if (!room?.peer) return "no-peer"

    append({
        id: crypto.randomUUID(),
        author: "self",
        text,
        sentAt: Date.now(),
        status: "sending"
    })
    flush()
    if (!room.self.isChatActive) {
        call(api.rooms.setChatActive, { active: true }).catch(() => setStatus("sending", "failed"))
    }
    return null
}

export function resetChat() {
    channel = null
    useChat.setState({ messages: [] })
}
