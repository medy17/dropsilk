import type { ComponentProps, ReactNode } from "react"
import { Card, CardAction, CardContent, CardHeader } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type PanelProps = Omit<ComponentProps<"section">, "title"> & {
    title: string
    /** Sits opposite the title. */
    action?: ReactNode
}

/** A titled card, the building block of the dashboard. */
export function Panel({ title, action, className, children, ref, ...props }: PanelProps) {
    return (
        <section ref={ref} aria-label={title} className="min-w-0 scroll-mt-24" {...props}>
            <Card className={cn("h-full gap-4 py-5 sm:py-6", className)}>
                <CardHeader className="grid-rows-[auto] items-center gap-0 px-5 sm:px-6">
                    <h2 className="font-semibold text-brand text-lg leading-tight">{title}</h2>
                    {action && <CardAction className="row-span-1 self-center">{action}</CardAction>}
                </CardHeader>
                <CardContent className="flex min-h-0 flex-1 flex-col px-5 sm:px-6">
                    {children}
                </CardContent>
            </Card>
        </section>
    )
}

export function EmptyState({ children }: { children: ReactNode }) {
    return <p className="m-auto py-4 text-center text-muted-foreground text-sm">{children}</p>
}
