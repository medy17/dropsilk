import { ChevronDown } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type NewMessagesButtonProps = { unread: number; className: string; onClick(): void }

export function NewMessagesButton({ unread, className, onClick }: NewMessagesButtonProps) {
    const { t } = useTranslation()
    if (unread === 0) return null
    return (
        <Button size="sm" className={cn("rounded-full", className)} onClick={onClick}>
            {t(unread === 1 ? "newMessage" : "newMessages")}
            <ChevronDown />
        </Button>
    )
}
