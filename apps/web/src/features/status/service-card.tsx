import type { LucideIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { Health } from "./service-checks"

const DOT_COLORS: Record<Health, string> = {
    operational: "bg-success",
    degraded: "bg-amber-500",
    "not-configured": "bg-amber-500",
    down: "bg-destructive",
    unknown: "bg-muted-foreground"
}

const HEALTH_LABELS = {
    operational: "healthOperational",
    degraded: "healthDegraded",
    "not-configured": "healthNotConfigured",
    down: "healthDown",
    unknown: "healthUnknown"
} as const satisfies Record<Health, string>

/** Without a health yet, it shows that the check is still running. */
export function HealthDot({ health }: { health: Health | undefined }) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                "size-2.5 shrink-0 rounded-full",
                health ? DOT_COLORS[health] : "animate-pulse bg-muted-foreground"
            )}
        />
    )
}

export function ServiceCard({
    icon: Icon,
    name,
    description,
    health,
    details
}: {
    icon: LucideIcon
    name: string
    description: string
    health: Health | undefined
    details: [label: string, value: string | null][]
}) {
    const { t } = useTranslation()
    return (
        <Card className="gap-4 p-5">
            <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-brand text-brand tint-subtle">
                    <Icon aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                    <h2 className="font-semibold leading-tight">{name}</h2>
                    <p className="text-muted-foreground text-sm">{description}</p>
                </div>
                <Badge variant="outline" className="gap-1.5">
                    <HealthDot health={health} />
                    {health ? t(HEALTH_LABELS[health]) : t("healthChecking")}
                </Badge>
            </div>
            <dl className="grid grid-cols-2 gap-4 border-t pt-4">
                {details.map(([label, value]) => (
                    <div key={label}>
                        <dt className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                            {label}
                        </dt>
                        <dd className="font-medium font-mono text-sm">{value ?? "–"}</dd>
                    </div>
                ))}
            </dl>
        </Card>
    )
}
