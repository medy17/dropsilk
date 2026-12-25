import { Maximize, Minimize } from "lucide-react"
import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog"
import { Panel } from "@/features/flight/dashboard/panel"
import { scrollToElement, useReveal } from "@/features/flight/dashboard/use-reveal"
import { useFlight } from "@/features/flight/flight-store"
import { ChatComposer } from "./chat-composer"
import { ChatLog } from "./chat-log"
import { NewMessagesButton } from "./new-messages-button"
import { useIsInView, useReceivedCount, useUnread } from "./use-unread"

export function ChatPanel() {
    const { t } = useTranslation()
    const hasPeer = useFlight(({ room }) => !!room?.peer)
    const ref = useRef<HTMLElement>(null)
    const [isExpanded, setIsExpanded] = useState(false)
    // Lives here so that expanding the chat keeps what has been typed.
    const [draft, setDraft] = useState("")
    const unread = useUnread(useIsInView(ref) || isExpanded)
    useReveal(ref, useReceivedCount() > 0)

    return (
        <Dialog open={isExpanded} onOpenChange={setIsExpanded}>
            <Panel
                ref={ref}
                title={t("chat")}
                className={hasPeer ? undefined : "opacity-60 grayscale-80"}
                action={
                    <DialogTrigger asChild>
                        <Button
                            variant="secondary"
                            size="icon"
                            disabled={!hasPeer}
                            title={t("enterFullscreen")}
                            aria-label={t("enterFullscreen")}
                        >
                            <Maximize />
                        </Button>
                    </DialogTrigger>
                }
            >
                <ChatLog className="mb-3 max-h-80 min-h-24" />
                <ChatComposer draft={draft} onDraftChange={setDraft} />
            </Panel>
            <DialogContent
                aria-describedby={undefined}
                showCloseButton={false}
                className="top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-4 rounded-none border-0 bg-card p-4 pt-safe-offset-4 pb-safe-offset-4 sm:max-w-none"
            >
                <div className="flex items-center justify-between">
                    <DialogTitle className="font-semibold text-brand text-lg">
                        {t("chat")}
                    </DialogTitle>
                    <DialogClose asChild>
                        <Button
                            variant="secondary"
                            size="icon"
                            title={t("exitFullscreen")}
                            aria-label={t("exitFullscreen")}
                        >
                            <Minimize />
                        </Button>
                    </DialogClose>
                </div>
                <ChatLog className="flex-1" />
                <ChatComposer draft={draft} onDraftChange={setDraft} />
            </DialogContent>
            <NewMessagesButton
                unread={unread}
                className="fixed inset-x-0 bottom-safe-offset-6 z-40 mx-auto w-fit"
                onClick={() => scrollToElement(ref.current)}
            />
        </Dialog>
    )
}
