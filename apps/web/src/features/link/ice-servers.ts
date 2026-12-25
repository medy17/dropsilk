import { api } from "@dropsilk/backend/api"
import { backend } from "@/lib/backend"

const STUN_ONLY: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }]
/** Credentials last an hour. Fetch new ones well before that. */
const CACHE_MS = 30 * 60_000

let cached: { servers: RTCIceServer[]; expiresAt: number } | null = null

/** TURN relays when the deployment has them, or a public STUN server otherwise. */
export async function fetchIceServers(token: string): Promise<RTCIceServer[]> {
    if (cached && cached.expiresAt > Date.now()) return cached.servers
    try {
        const servers = await backend().action(api.turn.credentials, { token })
        if (!servers) return STUN_ONLY
        cached = { servers, expiresAt: Date.now() + CACHE_MS }
        return servers
    } catch (error) {
        console.warn("[ice] Could not fetch TURN credentials", error)
        return STUN_ONLY
    }
}
