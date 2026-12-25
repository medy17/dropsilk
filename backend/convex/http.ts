import { httpRouter } from "convex/server"
import { api, internal } from "./_generated/api"
import { httpAction } from "./_generated/server"

const http = httpRouter()

const PUBLIC_HEADERS = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" }

const health = httpAction(async () => new Response("OK", { headers: PUBLIC_HEADERS }))
http.route({ path: "/", method: "GET", handler: health })
http.route({ path: "/keep-alive", method: "GET", handler: health })

http.route({
    path: "/api/status",
    method: "GET",
    handler: httpAction(async (ctx) => {
        const { isTurnConfigured, stats } = await ctx.runQuery(api.status.overview, {})
        return Response.json(
            {
                status: "operational",
                timestamp: new Date().toISOString(),
                services: {
                    backend: "operational",
                    signaling: "operational",
                    turn: isTurnConfigured ? "operational" : "not_configured"
                },
                stats
            },
            { headers: PUBLIC_HEADERS }
        )
    })
})

http.route({
    path: "/stats",
    method: "GET",
    handler: httpAction(async (ctx) => {
        const { stats } = await ctx.runQuery(api.status.overview, {})
        return Response.json(stats, { headers: PUBLIC_HEADERS })
    })
})

// `sendBeacon` posts the token as plain text, which avoids a CORS preflight that a closing tab
// would never get to finish.
http.route({
    path: "/leave",
    method: "POST",
    handler: httpAction(async (ctx, request) => {
        const token = await request.text()
        if (token.length <= 128) await ctx.runMutation(internal.sessions.end, { token })
        return new Response(null, { status: 204, headers: PUBLIC_HEADERS })
    })
})

export default http
