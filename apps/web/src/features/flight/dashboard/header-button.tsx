import type { LucideIcon } from "lucide-react"
import type { ComponentProps } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type HeaderButtonProps = ComponentProps<typeof Button> & { icon: LucideIcon; label: string }

/** Shows only its icon on phones, where three labels don't fit next to each other. */
export function HeaderButton({ icon: Icon, label, className, ...props }: HeaderButtonProps) {
    return (
        <Button
            aria-label={label}
            className={cn("max-sm:size-11 max-sm:has-[>svg]:px-0", className)}
            {...props}
        >
            <Icon className="size-4.5" />
            <span className="max-sm:hidden">{label}</span>
        </Button>
    )
}
