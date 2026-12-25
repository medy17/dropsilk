import { ChevronsDown, ChevronsUp } from "lucide-react"
import { type ComponentType, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"

const COLLAPSED_ITEMS = 4

type QueueListProps = {
    ids: string[]
    /** Each row subscribes to its own file, so that progress never renders the whole list. */
    Row: ComponentType<{ id: string }>
}

export function QueueList({ ids, Row }: QueueListProps) {
    const { t } = useTranslation()
    const [isExpanded, setIsExpanded] = useState(false)
    const visibleIds = isExpanded ? ids : ids.slice(0, COLLAPSED_ITEMS)
    const Chevrons = isExpanded ? ChevronsUp : ChevronsDown

    return (
        <>
            <ul className="divide-y">
                {visibleIds.map((id) => (
                    <Row key={id} id={id} />
                ))}
            </ul>
            {ids.length > COLLAPSED_ITEMS && (
                <Button
                    size="sm"
                    className="mx-auto mt-2"
                    aria-expanded={isExpanded}
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    <Chevrons />
                    {isExpanded ? t("showLess") : t("expandQueue", { count: ids.length })}
                </Button>
            )}
        </>
    )
}
