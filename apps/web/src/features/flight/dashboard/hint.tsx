import type { ReactNode } from "react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/** Explains a button on hover and focus. */
export function Hint({ text, children }: { text: string; children: ReactNode }) {
    return (
        <Tooltip>
            <TooltipTrigger asChild>{children}</TooltipTrigger>
            <TooltipContent sideOffset={4} className="max-w-64">
                {text}
            </TooltipContent>
        </Tooltip>
    )
}
