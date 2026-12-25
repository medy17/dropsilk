import {
    closestCenter,
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors
} from "@dnd-kit/core"
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers"
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy
} from "@dnd-kit/sortable"
import { useRef } from "react"
import { useTranslation } from "react-i18next"
import { useShallow } from "zustand/react/shallow"
import { EmptyState, Panel } from "@/features/flight/dashboard/panel"
import { useReveal } from "@/features/flight/dashboard/use-reveal"
import { moveOutgoing } from "../transfer"
import { useTransfer } from "../transfer-store"
import { OutgoingRow } from "./outgoing-row"
import { QueueList } from "./queue-list"
import { useReorderAccessibility } from "./reorder-accessibility"

export function SendingQueue() {
    const { t } = useTranslation()
    const ref = useRef<HTMLElement>(null)
    const ids = useTransfer(useShallow(({ outgoing }) => outgoing.map(({ id }) => id)))
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    )
    const accessibility = useReorderAccessibility()
    useReveal(ref, ids.length > 0)

    const onDragEnd = ({ active, over }: DragEndEvent) => {
        if (over && active.id !== over.id) moveOutgoing(String(active.id), String(over.id))
    }

    return (
        <Panel ref={ref} title={t("sendingQueue")}>
            {ids.length === 0 ? (
                <EmptyState>{t("selectFilesToSend")}</EmptyState>
            ) : (
                <DndContext
                    sensors={sensors}
                    accessibility={accessibility}
                    collisionDetection={closestCenter}
                    modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                    onDragEnd={onDragEnd}
                >
                    <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                        <QueueList ids={ids} Row={OutgoingRow} />
                    </SortableContext>
                </DndContext>
            )}
        </Panel>
    )
}
