import { env, query } from "./_generated/server"
import { readCounters } from "./lib/counters"

export const overview = query({
    args: {},
    handler: async (ctx) => ({
        isTurnConfigured: Boolean(env.CLOUDFLARE_TURN_TOKEN_ID && env.CLOUDFLARE_API_TOKEN),
        stats: await readCounters(ctx)
    })
})
