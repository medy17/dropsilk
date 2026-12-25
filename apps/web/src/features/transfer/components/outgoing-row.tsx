import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import type { TFunction } from "i18next"
import { GripVertical, X } from "lucide-react"
import { memo } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { removeOutgoing } from "../transfer"
import { type OutgoingFile, useTransfer } from "../transfer-store"
import { QueueRow, toPercent } from "./queue-row"
import { formatRemainingTime } from "./remaining-time"

export const OutgoingRow = memo(function OutgoingRow({ id }: { id: string }) {
    const file = useTransfer(({ outgoing }) => outgoing.find((other) => other.id === id))
    return file && <SortableRow file={file} />
})

function SortableRow({ file }: { file: OutgoingFile }) {
    const { t } = useTranslation()
    const { id, name, status } = file
    const isWaiting = status === "queued"
    const { setNodeRef, transform, transition, isDragging, ...sortable } = useSortable({
        id,
        disabled: !isWaiting
    })

    return (
        <QueueRow
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={cn(isDragging && "relative z-10 bg-card opacity-80")}
            file={file}
            percent={percentOf(file)}
            status={
                <span className={cn(status === "failed" && "text-destructive")}>
                    {describe(file, t)}
                </span>
            }
            handle={
                isWaiting && (
                    <button
                        type="button"
                        ref={sortable.setActivatorNodeRef}
                        {...sortable.attributes}
                        {...sortable.listeners}
                        aria-label={t("reorderFile", { name })}
                        className="-mx-1 flex h-10 w-6 shrink-0 sm:mx-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 active:cursor-grabbing"
                    >
                        <GripVertical className="size-5" />
                    </button>
                )
            }
            actions={status !== "sent" && <RemoveButton file={file} />}
        />
    )
}

function RemoveButton({ file: { id, name, status } }: { file: OutgoingFile }) {
    const { t } = useTranslation()
    const label = t(status === "failed" ? "removeFile" : "cancelFile", { name })
    return (
        <Button
            variant="secondary"
            size="icon"
            title={label}
            aria-label={label}
            onClick={() => removeOutgoing(id)}
        >
            <X />
        </Button>
    )
}

function percentOf(file: OutgoingFile) {
    if (file.status === "sent") return 100
    return file.status === "sending" ? toPercent(file) : null
}

function describe({ status, remainingSeconds }: OutgoingFile, t: TFunction) {
    switch (status) {
        case "queued":
            return t("queued")
        case "sending":
            return remainingSeconds === null
                ? t("sending")
                : formatRemainingTime(remainingSeconds, t)
        case "sent":
            return t("sentStatus")
        case "failed":
            return t("fileFailed")
    }
}
