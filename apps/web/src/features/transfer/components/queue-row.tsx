import type { ComponentProps, ReactNode } from "react"
import { Progress } from "@/components/ui/progress"
import { formatBytes } from "@/lib/format"
import { cn } from "@/lib/utils"
import { FileIcon } from "./file-icon"

type QueueRowProps = ComponentProps<"li"> & {
    file: { name: string; size: number }
    /** From 0 to 100, or null for a file that has not started. */
    percent: number | null
    status: ReactNode
    handle?: ReactNode
    actions?: ReactNode
}

/** The layout that both queues share. */
export function QueueRow({
    file: { name, size },
    percent,
    status,
    handle,
    actions,
    className,
    ...props
}: QueueRowProps) {
    return (
        <li className={cn("flex items-center gap-3 py-4 sm:gap-4 sm:px-2", className)} {...props}>
            {handle}
            <FileIcon name={name} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="truncate font-semibold" title={`${name} (${formatBytes(size)})`}>
                    {name}
                </span>
                {percent !== null && <Progress value={percent} aria-label={name} />}
                <div className="flex items-center justify-between gap-3 text-[0.8rem] text-muted-foreground tabular-nums">
                    {percent !== null && <span>{percent}%</span>}
                    {status}
                </div>
            </div>
            {actions && <div className="flex shrink-0 items-center gap-3 sm:pl-4">{actions}</div>}
        </li>
    )
}

/** Rounded down, so that 100% always means that everything has arrived. */
export function toPercent({ bytes, size }: { bytes: number; size: number }) {
    return size > 0 ? Math.floor((bytes / size) * 100) : 0
}
