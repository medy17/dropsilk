import { type ReactNode, useId, useRef } from "react"
import { createPortal } from "react-dom"
import { Button } from "@/components/ui/button"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"

/** Points at its children and dims the rest of the page, until it is dismissed. */
export function OnboardingTip({
    isOpen,
    onDismiss,
    title,
    description,
    action,
    children
}: {
    isOpen: boolean
    onDismiss(): void
    title: string
    description: string
    action: string
    children: ReactNode
}) {
    const id = useId()
    const anchorRef = useRef<HTMLDivElement>(null)
    const actionRef = useRef<HTMLButtonElement>(null)

    const onOpen = () => {
        anchorRef.current?.scrollIntoView({ block: "center" })
        actionRef.current?.focus({ preventScroll: true })
    }

    return (
        <Popover open={isOpen} onOpenChange={(open) => !open && onDismiss()}>
            {isOpen &&
                createPortal(<div className="glass-scrim fixed inset-0 z-[45]" />, document.body)}
            <PopoverAnchor
                ref={anchorRef}
                className={isOpen ? "relative z-[46] rounded-lg bg-card" : undefined}
            >
                {children}
            </PopoverAnchor>
            <PopoverContent
                sideOffset={12}
                collisionPadding={16}
                onOpenAutoFocus={onOpen}
                aria-labelledby={`${id}-title`}
                aria-describedby={`${id}-description`}
                className="w-80 max-w-[calc(100vw-2rem)] rounded-xl border-2 border-brand bg-card p-6"
            >
                <h2 id={`${id}-title`} className="font-bold text-brand text-lg leading-tight">
                    {title}
                </h2>
                <p id={`${id}-description`} className="mt-3 text-muted-foreground leading-relaxed">
                    {description}
                </p>
                <Button ref={actionRef} className="mt-5 w-full" onClick={onDismiss}>
                    {action}
                </Button>
            </PopoverContent>
        </Popover>
    )
}
