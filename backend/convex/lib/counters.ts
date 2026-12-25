import type { WithoutSystemFields } from "convex/server"
import type { Doc } from "../_generated/dataModel"
import type { MutationCtx, QueryCtx } from "../_generated/server"

type Counters = WithoutSystemFields<Doc<"counters">>

const ZERO: Counters = {
    activeSessions: 0,
    activeRooms: 0,
    totalConnections: 0,
    totalDisconnections: 0,
    totalFlightsCreated: 0,
    totalFlightsJoined: 0
}

export async function readCounters(ctx: QueryCtx): Promise<Counters> {
    const doc = await ctx.db.query("counters").first()
    if (!doc) return ZERO
    const { _id, _creationTime, ...counters } = doc
    return counters
}

export async function bumpCounters(ctx: MutationCtx, changes: Partial<Counters>) {
    const doc = await ctx.db.query("counters").first()
    const next = { ...(doc ?? ZERO) }
    for (const key of Object.keys(changes) as (keyof Counters)[]) {
        next[key] = Math.max(0, next[key] + (changes[key] ?? 0))
    }
    if (doc) await ctx.db.replace("counters", doc._id, next)
    else await ctx.db.insert("counters", next)
}
