import { lazy, Suspense, useCallback, useMemo, useState } from "react"
import { closeDialog, type DialogState, useDialogs } from "./dialog-store"
import { DialogHosting } from "./hosted-dialog"
import { LINKED_DIALOGS } from "./linked-dialogs"

const InviteDialog = lazy(() => import("@/features/flight/invite-dialog"))
const ScanQrDialog = lazy(() => import("@/features/flight/scan-qr-dialog"))
const ZipDialog = lazy(() => import("@/features/zip/zip-dialog"))
const PreviewDialog = lazy(() => import("@/features/preview/preview-dialog"))

/** Renders the open dialog, and a closed one until it is out of sight. */
export function DialogHost() {
    const current = useDialogs((state) => state.current)
    const [shown, setShown] = useState({ dialog: current, key: 0 })
    // Every opening gets a key of its own, so that it never resumes one that is still closing.
    if (current && current !== shown.dialog) setShown({ dialog: current, key: shown.key + 1 })

    const isOpen = current !== null
    const onExited = useCallback(() => {
        if (!useDialogs.getState().current) setShown(({ key }) => ({ dialog: null, key }))
    }, [])
    const hosting = useMemo(() => ({ isOpen, onExited }), [isOpen, onExited])

    if (!shown.dialog) return null
    return (
        <DialogHosting value={hosting}>
            <Suspense fallback={null}>
                <ShownDialog key={shown.key} dialog={shown.dialog} />
            </Suspense>
        </DialogHosting>
    )
}

function ShownDialog({ dialog }: { dialog: DialogState }) {
    const props = { onClose: closeDialog }
    switch (dialog.id) {
        case "invite":
            return <InviteDialog {...props} />
        case "scan-qr":
            return <ScanQrDialog {...props} />
        case "zip":
            return <ZipDialog {...props} />
        case "preview":
            return <PreviewDialog {...props} fileId={dialog.fileId} />
        default: {
            const LinkedDialog = LINKED_DIALOGS[dialog.id]
            return <LinkedDialog {...props} />
        }
    }
}
