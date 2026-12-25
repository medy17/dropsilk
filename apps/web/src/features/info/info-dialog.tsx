import type { ReactNode } from "react"
import { DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { HostedDialog } from "@/features/dialogs/hosted-dialog"
import { cn } from "@/lib/utils"

/** A narrow dialog whose body scrolls below its title. */
export function InfoDialog({
    title,
    onClose,
    className,
    children
}: {
    title: string
    onClose(): void
    className?: string
    children: ReactNode
}) {
    return (
        <HostedDialog
            onClose={onClose}
            aria-describedby={undefined}
            className={cn("flex max-h-[85dvh] flex-col sm:max-w-[25rem]", className)}
        >
            <DialogHeader className="shrink-0">
                <DialogTitle>{title}</DialogTitle>
            </DialogHeader>
            {/* Reaches the border of the dialog, so that text scrolls out of view there. */}
            <div className="-mx-6 -mt-5 -mb-6 min-h-0 overflow-y-auto overscroll-contain rounded-b-xl p-6">
                {children}
            </div>
        </HostedDialog>
    )
}
