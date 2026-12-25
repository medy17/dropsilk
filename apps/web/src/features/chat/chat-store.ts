import { create } from "zustand"

export type ChatMessage = {
    id: string
    author: "self" | "peer"
    /** The peer's name at the time, since someone else may have taken their seat since. */
    authorName?: string
    text: string
    sentAt: number
    status: "sending" | "sent" | "failed"
}

export const useChat = create<{ messages: ChatMessage[] }>()(() => ({ messages: [] }))
