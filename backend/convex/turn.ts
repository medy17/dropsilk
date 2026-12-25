import { v } from "convex/values"
import { internal } from "./_generated/api"
import { action, env } from "./_generated/server"
import { logEvent } from "./lib/log"
import { enforceLimit } from "./lib/rateLimits"

const CREDENTIAL_TTL_SECONDS = 3600

type IceServer = { urls: string | string[]; username?: string; credential?: string }

/** Short-lived relay credentials, or null when TURN is unavailable. */
export const credentials = action({
    args: { token: v.string() },
    handler: async (ctx, { token }): Promise<IceServer[] | null> => {
        const { CLOUDFLARE_TURN_TOKEN_ID: keyId, CLOUDFLARE_API_TOKEN: apiToken } = env
        if (!keyId || !apiToken) return null

        const sessionId = await ctx.runQuery(internal.rooms.pairedSession, { token })
        if (!sessionId) return null
        await enforceLimit(ctx, "turnCredentials", sessionId)

        const response = await fetch(
            `https://rtc.live.cloudflare.com/v1/turn/keys/${keyId}/credentials/generate-ice-servers`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${apiToken}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ ttl: CREDENTIAL_TTL_SECONDS })
            }
        )
        if (!response.ok) {
            logEvent("turn:error", { status: response.status })
            return null
        }
        const { iceServers } = (await response.json()) as { iceServers: IceServer | IceServer[] }
        return Array.isArray(iceServers) ? iceServers : [iceServers]
    }
})
