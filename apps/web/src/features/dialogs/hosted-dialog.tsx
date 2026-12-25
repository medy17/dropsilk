import { type ComponentProps, createContext, use } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"

type DialogHosting = {
    isOpen: boolean
    /** The dialog has finished its closing animation. */
    onExited(): void
}

export const DialogHosting = createContext<DialogHosting>({ isOpen: true, onExited() {} })

/** The frame of every dialog that `DialogHost` shows. */
export function HostedDialog({
    onClose,
    ...props
}: ComponentProps<typeof DialogContent> & { onClose(): void }) {
    const { isOpen, onExited } = use(DialogHosting)
    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent onCloseAutoFocus={onExited} {...props} />
        </Dialog>
    )
}
