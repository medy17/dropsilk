import { v } from "convex/values"
import { action, env } from "./_generated/server"
import { appError } from "./lib/errors"
import { logEvent } from "./lib/log"
import { networkKey } from "./lib/network"
import { enforceLimit } from "./lib/rateLimits"

/** Reveals the contact address to people who pass reCAPTCHA. */
export const revealEmail = action({
    args: { recaptchaToken: v.string() },
    handler: async (ctx, { recaptchaToken }) => {
        const { RECAPTCHA_SECRET_KEY: secret, CONTACT_EMAIL: email } = env
        if (!secret || !email) throw appError("NOT_CONFIGURED")
        if (!recaptchaToken) throw appError("RECAPTCHA_FAILED")

        const { ip } = await ctx.meta.getRequestMetadata()
        await enforceLimit(ctx, "revealEmail", (await networkKey(ip)) ?? "unknown")

        const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
            method: "POST",
            body: new URLSearchParams({ secret, response: recaptchaToken })
        })
        const { success } = (await response.json()) as { success?: boolean }
        if (!success) {
            logEvent("contact:error", { reason: "recaptcha_failed" })
            throw appError("RECAPTCHA_FAILED")
        }
        return email
    }
})
