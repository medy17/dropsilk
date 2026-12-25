import { Check, Copy } from "lucide-react"
import { memo, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { useTimedFlag } from "@/features/flight/dashboard/use-timed-flag"
import { cn, copyToClipboard } from "@/lib/utils"
import type { ChatMessage } from "../chat-store"
import { MessageText } from "./message-text"

const PREVIEW_LENGTH = 2000
const COPIED_FEEDBACK_MS = 1200

export const ChatBubble = memo(function ChatBubble({ message }: { message: ChatMessage }) {
    const { t, i18n } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)
    const { author, authorName, text, sentAt, status } = message
    const isSelf = author === "self"
    const isCut = text.length > PREVIEW_LENGTH && !isExpanded

    return (
        <li
            className={cn(
                "flex w-fit max-w-[85%] flex-col gap-1 rounded-lg border px-3 py-2 sm:max-w-3/4",
                isSelf ? "tint-primary ml-auto border-brand" : "tint-subtle",
                status === "failed" && "border-destructive"
            )}
        >
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                <MessageText text={isCut ? `${text.slice(0, PREVIEW_LENGTH)}…` : text} />
            </p>
            {isCut && (
                <Button
                    variant="secondary"
                    size="sm"
                    className="w-fit"
                    onClick={() => setIsExpanded(true)}
                >
                    {t("readMore")}
                </Button>
            )}
            <div className="flex items-center gap-3 text-muted-foreground text-xs">
                <span className="mr-auto">{isSelf ? t("you") : (authorName ?? t("peer"))}</span>
                {status === "sending" && <span>{t("sending")}</span>}
                {status === "failed" && (
                    <span className="text-destructive">{t("chatSendFailedTitle")}</span>
                )}
                <time dateTime={new Date(sentAt).toISOString()}>
                    {new Date(sentAt).toLocaleTimeString(i18n.language, {
                        hour: "2-digit",
                        minute: "2-digit"
                    })}
                </time>
                <CopyButton text={text} />
            </div>
        </li>
    )
})

function CopyButton({ text }: { text: string }) {
    const { t } = useTranslation()
    const [isCopied, showCopied] = useTimedFlag(COPIED_FEEDBACK_MS)
    const label = t(isCopied ? "copied" : "copyMessage")
    const Icon = isCopied ? Check : Copy

    const copy = async () => {
        if (await copyToClipboard(text)) showCopied()
        else toast.error(t("copyMessageFailed"))
    }

    return (
        <Button
            variant="ghost"
            size="icon"
            className="-my-1 -mr-1.5 size-7"
            title={label}
            aria-label={label}
            onClick={copy}
        >
            <Icon className={cn("size-3.5", isCopied && "text-success")} />
        </Button>
    )
}
