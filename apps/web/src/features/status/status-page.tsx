import { Link } from "@tanstack/react-router"
import { Activity, ArrowLeft, Globe, Monitor, Radio, RefreshCw, Server } from "lucide-react"
import { useTranslation } from "react-i18next"
import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { HealthDot, ServiceCard } from "./service-card"
import type { StatusReport } from "./service-checks"
import { useServiceStatus } from "./use-service-status"

export function StatusPage() {
    const { t, i18n } = useTranslation()
    const { report, isChecking, refresh } = useServiceStatus()

    const count = (value: number | undefined) =>
        value === undefined ? null : new Intl.NumberFormat(i18n.language).format(value)
    const latency = (service: { latencyMs: number | null } | undefined) => {
        if (!service) return null
        return service.latencyMs === null
            ? t("noResponse")
            : t("latency", { count: service.latencyMs })
    }

    return (
        <div className="flex min-h-dvh flex-col">
            <SiteHeader />
            <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center gap-8 px-4 py-8 sm:py-12">
                <div className="flex flex-col items-center gap-3 text-center">
                    <Activity
                        aria-hidden="true"
                        className="size-12 animate-heartbeat text-brand"
                        strokeWidth={1.5}
                    />
                    <h1 className="font-bold text-4xl">{t("systemStatus")}</h1>
                    <OverallStatus report={isChecking ? null : report} />
                    <p className="text-muted-foreground text-sm">
                        {report
                            ? t("lastChecked", {
                                  time: report.checkedAt.toLocaleString(i18n.language)
                              })
                            : t("notCheckedYet")}
                    </p>
                </div>

                <div className="grid w-full gap-4 md:grid-cols-2">
                    <ServiceCard
                        icon={Monitor}
                        name={t("serviceFrontend")}
                        description={t("serviceFrontendDescription")}
                        health={report?.frontend.health}
                        details={[
                            [t("responseTime"), latency(report?.frontend)],
                            [
                                t("protocol"),
                                report && window.location.protocol.slice(0, -1).toUpperCase()
                            ]
                        ]}
                    />
                    <ServiceCard
                        icon={Server}
                        name={t("serviceBackend")}
                        description={t("serviceBackendDescription")}
                        health={report?.backend.health}
                        details={[
                            [t("responseTime"), latency(report?.backend)],
                            [t("hostedBy"), "Convex"]
                        ]}
                    />
                    <ServiceCard
                        icon={Radio}
                        name={t("serviceRealtime")}
                        description={t("serviceRealtimeDescription")}
                        health={report?.realtime}
                        details={[
                            [t("activeConnections"), count(report?.stats?.activeSessions)],
                            [t("activeFlights"), count(report?.stats?.activeRooms)]
                        ]}
                    />
                    <ServiceCard
                        icon={Globe}
                        name={t("serviceTurn")}
                        description={t("serviceTurnDescription")}
                        health={report?.turn}
                        details={[
                            [t("provider"), "Cloudflare"],
                            [t("purpose"), t("relayFallback")]
                        ]}
                    />
                </div>

                {report?.stats && (
                    <Card className="w-full gap-4 p-5">
                        <h2 className="font-bold text-lg">{t("serverMetrics")}</h2>
                        <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
                            <Metric
                                label={t("totalConnections")}
                                value={count(report.stats.totalConnections)}
                            />
                            <Metric
                                label={t("totalDisconnections")}
                                value={count(report.stats.totalDisconnections)}
                            />
                            <Metric
                                label={t("flightsCreated")}
                                value={count(report.stats.totalFlightsCreated)}
                            />
                            <Metric
                                label={t("flightsJoined")}
                                value={count(report.stats.totalFlightsJoined)}
                            />
                        </dl>
                    </Card>
                )}

                <div className="flex flex-wrap justify-center gap-3">
                    <Button onClick={refresh} disabled={isChecking}>
                        <RefreshCw className={cn(isChecking && "animate-spin")} />
                        {t("refreshStatus")}
                    </Button>
                    <Button asChild variant="secondary">
                        <Link to="/">
                            <ArrowLeft />
                            {t("backToDropSilk")}
                        </Link>
                    </Button>
                </div>
            </main>
            <SiteFooter />
        </div>
    )
}

/** TURN is only a fallback, so a missing relay doesn't count against the service. */
function OverallStatus({ report }: { report: StatusReport | null }) {
    const { t } = useTranslation()
    const services = report && [report.frontend.health, report.backend.health, report.realtime]
    const health = !services
        ? undefined
        : services.includes("down")
          ? "down"
          : services.includes("degraded")
            ? "degraded"
            : "operational"
    const label = {
        checking: t("checkingServices"),
        operational: t("allSystemsOperational"),
        degraded: t("degradedPerformance"),
        down: t("partialOutage")
    }[health ?? "checking"]

    return (
        <p
            role="status"
            className="flex items-center gap-2.5 rounded-full border bg-card px-5 py-2 font-semibold text-sm"
        >
            <HealthDot health={health} />
            {label}
        </p>
    )
}

function Metric({ label, value }: { label: string; value: string | null }) {
    return (
        <div className="flex flex-col-reverse items-center gap-1 text-center">
            <dt className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
                {label}
            </dt>
            <dd className="font-bold font-mono text-2xl text-brand">{value}</dd>
        </div>
    )
}
