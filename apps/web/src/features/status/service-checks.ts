import { backend } from "@/lib/backend"

const TIMEOUT_MS = 10_000

export type Health = "operational" | "degraded" | "down" | "not-configured" | "unknown"

/** What `GET /api/status` in backend/convex/http.ts returns. */
type BackendReport = {
    services: { turn: "operational" | "not_configured" }
    stats: {
        activeSessions: number
        activeRooms: number
        totalConnections: number
        totalDisconnections: number
        totalFlightsCreated: number
        totalFlightsJoined: number
    }
}

type HttpCheck = { health: Health; latencyMs: number | null; response: Response | null }

export type StatusReport = {
    checkedAt: Date
    frontend: { health: Health; latencyMs: number | null }
    backend: { health: Health; latencyMs: number | null }
    realtime: Health
    turn: Health
    stats: BackendReport["stats"] | null
}

async function request(url: string, method: "GET" | "HEAD"): Promise<HttpCheck> {
    const startedAt = performance.now()
    try {
        const response = await fetch(url, {
            method,
            cache: "no-store",
            signal: AbortSignal.timeout(TIMEOUT_MS)
        })
        return {
            health: response.ok ? "operational" : "degraded",
            latencyMs: Math.round(performance.now() - startedAt),
            response
        }
    } catch {
        return { health: "down", latencyMs: null, response: null }
    }
}

async function checkBackend() {
    const { health, latencyMs, response } = await request(
        `${import.meta.env.VITE_CONVEX_SITE_URL}/api/status`,
        "GET"
    )
    if (health !== "operational" || !response) return { health, latencyMs, report: null }
    try {
        return { health, latencyMs, report: (await response.json()) as BackendReport }
    } catch {
        return { health: "degraded" as const, latencyMs, report: null }
    }
}

/** The first check on a page starts the connection, so give it time to open. */
function checkRealtime(): Promise<Health> {
    const { client } = backend()
    if (client.connectionState().isWebSocketConnected) return Promise.resolve("operational")

    return new Promise((resolve) => {
        const finish = (health: Health) => {
            clearTimeout(timer)
            unsubscribe()
            resolve(health)
        }
        const timer = setTimeout(() => finish("down"), TIMEOUT_MS)
        const unsubscribe = client.subscribeToConnectionState(({ isWebSocketConnected }) => {
            if (isWebSocketConnected) finish("operational")
        })
    })
}

function turnHealth(report: BackendReport | null): Health {
    if (!report) return "unknown"
    return report.services.turn === "operational" ? "operational" : "not-configured"
}

export async function checkServices(): Promise<StatusReport> {
    const [frontend, { report, ...api }, realtime] = await Promise.all([
        request("/", "HEAD"),
        checkBackend(),
        checkRealtime()
    ])
    return {
        checkedAt: new Date(),
        frontend: { health: frontend.health, latencyMs: frontend.latencyMs },
        backend: api,
        realtime,
        turn: turnHealth(report),
        stats: report?.stats ?? null
    }
}
