import rateLimiter from "@convex-dev/rate-limiter/test"
import { convexTest } from "convex-test"
import { api } from "../../backend/convex/_generated/api"
import schema from "../../backend/convex/schema"

const modules = import.meta.glob("../../backend/convex/**/*.ts")

export const HOME_IP = "203.0.113.10"
export const OFFICE_IP = "198.51.100.20"

export function setup() {
    const t = convexTest(schema, modules)
    rateLimiter.register(t)
    return t
}
export type TestBackend = ReturnType<typeof setup>

let nextToken = 0

/** Opens a session and returns helpers bound to its token. */
export async function connect(t: TestBackend, name: string, ip = HOME_IP) {
    const token = (nextToken++).toString(16).padStart(64, "0")
    const client = t.withRequestMetadata({ ip })
    await client.mutation(api.sessions.start, { token, name })

    return {
        token,
        client,
        id: async () => (await client.query(api.sessions.current, { token }))!.id,
        room: () => client.query(api.rooms.current, { token }),
        nearby: () => client.query(api.network.nearby, { token }),
        inbox: () => client.query(api.signals.inbox, { token }),
        invitations: () => client.query(api.network.invitations, { token }),
        create: () => client.mutation(api.rooms.create, { token }),
        join: (code: string) => client.mutation(api.rooms.join, { token, code }),
        leave: () => client.mutation(api.rooms.leave, { token })
    }
}

export async function pair(t: TestBackend, guestIp = HOME_IP) {
    const host = await connect(t, "Host")
    const guest = await connect(t, "Guest", guestIp)
    const code = await host.create()
    await guest.join(code)
    return { host, guest, code }
}
