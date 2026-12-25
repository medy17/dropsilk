import { type RefObject, useEffect, useState } from "react"
import { useChat } from "../chat-store"

const VISIBLE_SHARE = 0.2

/** Whether a reasonable part of the element is on screen. */
export function useIsInView(ref: RefObject<Element | null>) {
    const [isInView, setIsInView] = useState(false)
    useEffect(() => {
        if (!ref.current) return
        const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting), {
            threshold: VISIBLE_SHARE
        })
        observer.observe(ref.current)
        return () => observer.disconnect()
    }, [ref])
    return isInView
}

export function useReceivedCount() {
    return useChat(({ messages }) => messages.filter((message) => message.author === "peer").length)
}

/** How many messages from the peer have arrived since `isReading` was last true. */
export function useUnread(isReading: boolean) {
    const received = useReceivedCount()
    const [seen, setSeen] = useState(received)
    if (isReading && seen !== received) setSeen(received)
    return isReading ? 0 : received - seen
}
