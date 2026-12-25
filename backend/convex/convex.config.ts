import rateLimiter from "@convex-dev/rate-limiter/convex.config"
import { defineApp } from "convex/server"
import { v } from "convex/values"

const app = defineApp({
    env: {
        /** Salt for the network fingerprint. Without it, local discovery is switched off. */
        NETWORK_HASH_SECRET: v.optional(v.string()),
        /** Cloudflare Realtime TURN key. Without it, peers fall back to a public STUN server. */
        CLOUDFLARE_TURN_TOKEN_ID: v.optional(v.string()),
        CLOUDFLARE_API_TOKEN: v.optional(v.string()),
        /** Both are needed for the "reveal email" button in the contact dialog. */
        RECAPTCHA_SECRET_KEY: v.optional(v.string()),
        CONTACT_EMAIL: v.optional(v.string())
    }
})
app.use(rateLimiter)

export default app
