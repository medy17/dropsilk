import type { ComponentProps } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** A control on top of the picture, which is dark in both colour modes. */
export function PlayerButton({
    label,
    className,
    ...props
}: ComponentProps<typeof Button> & { label: string }) {
    return (
        <Button
            variant="ghost"
            size="icon"
            title={label}
            aria-label={label}
            className={cn(
                "size-9 text-white hover:bg-white/15 hover:text-white dark:hover:bg-white/15",
                className
            )}
            {...props}
        />
    )
}
