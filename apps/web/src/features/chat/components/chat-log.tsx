import { useEffectEvent, useLayoutEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { EmptyState } from "@/features/flight/dashboard/panel"
import { useFlight } from "@/features/flight/flight-store"
import { cn } from "@/lib/utils"
import { type ChatMessage, useChat } from "../chat-store"
import { ChatBubble } from "./chat-bubble"
import { NewMessagesButton } from "./new-messages-button"
import { useUnread } from "./use-unread"

const BOTTOM_TOLERANCE_PX = 40

/** Follows the conversation, unless the reader has scrolled up. */
export function ChatLog({ className }: { className?: string }) {
    const { t } = useTranslation()
    const messages = useChat((state) => state.messages)
    const peerName = useFlight(({ room }) => room?.peer?.name)
    const log = useRef<HTMLDivElement>(null)
    const [isAtBottom, setIsAtBottom] = useState(true)
    const unread = useUnread(isAtBottom)
    const newest = messages.at(-1)

    const scrollToBottom = () => log.current?.scrollTo({ top: log.current.scrollHeight })

    const follow = useEffectEvent((message: ChatMessage) => {
        if (isAtBottom || message.author === "self") scrollToBottom()
    })
    useLayoutEffect(() => {
        if (newest) follow(newest)
    }, [newest])

    const onScroll = () => {
        const { scrollTop, clientHeight, scrollHeight } = log.current!
        setIsAtBottom(scrollTop + clientHeight >= scrollHeight - BOTTOM_TOLERANCE_PX)
    }

    return (
        <div className={cn("relative flex min-h-0 flex-col", className)}>
            <div
                ref={log}
                role="log"
                aria-label={t("chat")}
                onScroll={onScroll}
                className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain"
            >
                {messages.length === 0 ? (
                    <EmptyState>
                        {peerName ? t("chatEmpty", { peerName }) : t("startChatPlaceholder")}
                    </EmptyState>
                ) : (
                    <ol className="flex flex-col gap-2">
                        {messages.map((message) => (
                            <ChatBubble key={message.id} message={message} />
                        ))}
                    </ol>
                )}
            </div>
            <NewMessagesButton
                unread={unread}
                className="absolute inset-x-0 bottom-2 mx-auto w-fit"
                onClick={scrollToBottom}
            />
        </div>
    )
}
