import type { DndContextProps, UniqueIdentifier } from "@dnd-kit/core"
import { useTranslation } from "react-i18next"
import { useTransfer } from "../transfer-store"

/** What screen readers say while a file is moved through the queue. */
export function useReorderAccessibility(): DndContextProps["accessibility"] {
    const { t } = useTranslation()

    const describe = (id: UniqueIdentifier) => {
        const { outgoing } = useTransfer.getState()
        const index = outgoing.findIndex((file) => file.id === id)
        return { name: outgoing[index]?.name ?? "", position: index + 1 }
    }

    return {
        screenReaderInstructions: { draggable: t("reorderInstructions") },
        announcements: {
            onDragStart: ({ active }) => t("reorderStarted", describe(active.id)),
            onDragOver: ({ active, over }) =>
                over
                    ? t("reorderMoved", {
                          name: describe(active.id).name,
                          position: describe(over.id).position
                      })
                    : undefined,
            onDragEnd: ({ active }) => t("reorderEnded", describe(active.id)),
            onDragCancel: ({ active }) => t("reorderCancelled", describe(active.id))
        }
    }
}
