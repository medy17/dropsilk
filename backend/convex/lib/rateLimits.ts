import { HOUR, MINUTE, RateLimiter } from "@convex-dev/rate-limiter"
import { components } from "../_generated/api"
import type { ActionCtx, MutationCtx } from "../_generated/server"
import { appError } from "./errors"

const LIMITS = {
    // Per network. Generous, because a whole office or school can share one address.
    startSession: { kind: "token bucket", rate: 120, period: MINUTE, capacity: 120 },
    joinRoom: { kind: "token bucket", rate: 30, period: MINUTE, capacity: 30 },
    uploadPreview: { kind: "token bucket", rate: 30, period: HOUR, capacity: 15 },
    revealEmail: { kind: "token bucket", rate: 10, period: MINUTE, capacity: 10 },
    // Per session.
    createRoom: { kind: "token bucket", rate: 20, period: MINUTE, capacity: 20 },
    sendInvitation: { kind: "token bucket", rate: 20, period: MINUTE, capacity: 20 },
    sendSignal: { kind: "token bucket", rate: 300, period: MINUTE, capacity: 300 },
    turnCredentials: { kind: "token bucket", rate: 20, period: MINUTE, capacity: 20 }
} as const

const limiter = new RateLimiter(components.rateLimiter, LIMITS)

export async function enforceLimit(
    ctx: MutationCtx | ActionCtx,
    name: keyof typeof LIMITS,
    key: string
) {
    const { ok, retryAfter } = await limiter.limit(ctx, name, { key })
    if (!ok) throw appError("RATE_LIMITED", { retryAfterMs: retryAfter })
}
