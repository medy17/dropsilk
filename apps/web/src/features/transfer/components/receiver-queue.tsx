import { useRef } from "react"
import { useTranslation } from "react-i18next"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { openDialog } from "@/features/dialogs/dialog-store"
import { EmptyState, Panel } from "@/features/flight/dashboard/panel"
import { useReveal } from "@/features/flight/dashboard/use-reveal"
import { useTransfer } from "../transfer-store"
import { IncomingRow } from "./incoming-row"
import { QueueList } from "./queue-list"

const MIN_FILES_TO_ZIP = 4

export function ReceiverQueue() {
    const { t } = useTranslation()
    const ref = useRef<HTMLElement>(null)
    const ids = useTransfer(useShallow(({ incoming }) => incoming.map(({ id }) => id)))
    const canZip = useTransfer(
        ({ incoming }) => incoming.filter(({ blob }) => blob).length >= MIN_FILES_TO_ZIP
    )
    useReveal(ref, ids.length > 0)

    return (
        <Panel
            ref={ref}
            title={t("receiverQueue")}
            action={
                canZip && (
                    <Button
                        className="max-sm:h-9 max-sm:px-3"
                        onClick={() => openDialog({ id: "zip" })}
                    >
                        {t("downloadAllAsZip")}
                    </Button>
                )
            }
        >
            {ids.length === 0 ? (
                <EmptyState>{t("waitingForIncomingFiles")}</EmptyState>
            ) : (
                <QueueList ids={ids} Row={IncomingRow} />
            )}
        </Panel>
    )
}
