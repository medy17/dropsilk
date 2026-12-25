import { ArrowDown, ArrowUp, type LucideIcon, Zap } from "lucide-react"
import { useTranslation } from "react-i18next"
import { useTransfer } from "@/features/transfer/transfer-store"
import { formatBytes } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Panel } from "./panel"

export function MetricsPanel() {
    const { t } = useTranslation()
    const sent = useTransfer((state) => state.sentBytes)
    const received = useTransfer((state) => state.receivedBytes)
    const speed = useTransfer((state) => state.speed)
    return (
        <Panel title={t("overallMetrics")}>
            <dl className="flex flex-col gap-4">
                <Metric
                    icon={ArrowUp}
                    color="text-brand"
                    label={t("sent")}
                    value={formatBytes(sent)}
                />
                <Metric
                    icon={ArrowDown}
                    color="text-brand-secondary"
                    label={t("received")}
                    value={formatBytes(received)}
                />
                <Metric
                    icon={Zap}
                    color="text-amber-400"
                    label={t("speed")}
                    value={`${formatBytes(Math.round(speed))}/s`}
                />
            </dl>
        </Panel>
    )
}

type MetricProps = { icon: LucideIcon; color: string; label: string; value: string }

function Metric({ icon: Icon, color, label, value }: MetricProps) {
    return (
        <div className="flex items-center gap-1">
            <dt className="flex items-center gap-6">
                <span className="tint-subtle flex size-7 items-center justify-center rounded-md">
                    <Icon className={cn("size-5", color)} />
                </span>
                {label}:
            </dt>
            <dd className="tabular-nums">{value}</dd>
        </div>
    )
}
