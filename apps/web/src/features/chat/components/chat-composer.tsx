import type { FormEvent, KeyboardEvent } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useFlight } from "@/features/flight/flight-store"
import { sendChatMessage } from "../chat"

type ChatComposerProps = { draft: string; onDraftChange(draft: string): void }

export function ChatComposer({ draft, onDraftChange }: ChatComposerProps) {
    const { t } = useTranslation()
    const hasPeer = useFlight(({ room }) => !!room?.peer)

    const onSubmit = (event: FormEvent) => {
        event.preventDefault()
        switch (sendChatMessage(draft.trim())) {
            case null:
                onDraftChange("")
                return
            case "too-long":
                toast.error(t("chatTooLongTitle"), { description: t("chatTooLongBody") })
                return
            case "no-peer":
                toast.error(t("noPeerForChatTitle"), { description: t("noPeerForChatBody") })
        }
    }

    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        // Enter also confirms a suggestion of an input method, which must not send anything.
        if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
        event.preventDefault()
        event.currentTarget.form?.requestSubmit()
    }

    return (
        <form className="flex items-end gap-2" onSubmit={onSubmit}>
            <Textarea
                rows={1}
                value={draft}
                disabled={!hasPeer}
                placeholder={t("typeMessagePlaceholder")}
                aria-label={t("typeMessagePlaceholder")}
                className="max-h-32 min-h-11 resize-none py-2.5 leading-normal"
                onChange={(event) => onDraftChange(event.target.value)}
                onKeyDown={onKeyDown}
            />
            <Button type="submit" disabled={!hasPeer}>
                {t("send")}
            </Button>
        </form>
    )
}
