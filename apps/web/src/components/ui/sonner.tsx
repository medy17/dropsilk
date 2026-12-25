"use client"

import { Loader2 } from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { usePreferences } from "@/features/settings/preferences"
import { cn } from "@/lib/utils"

const Toaster = ({ className, style, toastOptions, icons, ...props }: ToasterProps) => {
    const mode = usePreferences((state) => state.mode)
    const classNames = toastOptions?.classNames

    return (
        <Sonner
            theme={mode}
            className={cn("toaster group", className)}
            icons={{
                // Sonner's default bar spinner looks nothing like the app's; use the shared one.
                loading: <Loader2 className="size-4 animate-spin" />,
                ...icons
            }}
            style={{
                ...style,
                fontFamily: "var(--font-sans)"
            }}
            toastOptions={{
                ...toastOptions,
                classNames: {
                    ...classNames,
                    toast: cn(
                        // Radix turns pointer events off outside an open dialog, and toasts live outside.
                        "group toast pointer-events-auto! rounded-xl! border-2! border-border! bg-card! font-sans text-foreground! shadow-none!",
                        classNames?.toast
                    ),
                    title: cn("font-sans", classNames?.title),
                    description: cn("font-sans text-muted-foreground!", classNames?.description),
                    actionButton: cn(
                        "tint-primary h-9! rounded-lg! border! border-brand! bg-transparent! px-3.5! font-sans font-semibold! text-brand!",
                        classNames?.actionButton
                    ),
                    cancelButton: cn(
                        "tint-secondary h-9! rounded-lg! border! border-brand-secondary! bg-transparent! px-3.5! font-sans font-semibold! text-brand-secondary!",
                        classNames?.cancelButton
                    ),
                    closeButton: cn("font-sans", classNames?.closeButton)
                }
            }}
            {...props}
        />
    )
}

export { Toaster }
