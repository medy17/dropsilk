import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { api, internal } from "../../backend/convex/_generated/api"
import { PAIRING_GRACE_MS, SESSION_OFFLINE_MS } from "../../backend/convex/protocol"
import { connect, OFFICE_IP, pair, setup } from "./setup"

const errorCode = (code: string) => ({ data: expect.objectContaining({ code }) })
const names = (people: { name: string }[]) => people.map((person) => person.name).sort()

beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(console, "log").mockImplementation(() => {})
})
afterEach(() => vi.useRealTimers())

describe("sessions", () => {
    it("rejects bad tokens and names, and tolerates retries", async () => {
        const t = setup()
        const start = (token: string, name: string) =>
            t.mutation(api.sessions.start, { token, name })
        const token = "a".repeat(64)

        await expect(start("short", "Ada")).rejects.toMatchObject(errorCode("INVALID_INPUT"))
        await expect(start(token, "  ")).rejects.toMatchObject(errorCode("INVALID_INPUT"))
        await expect(start(token, "x".repeat(51))).rejects.toMatchObject(errorCode("INVALID_INPUT"))
        await start(token, "Ada")
        await start(token, "Ada")
        expect((await t.query(api.status.overview, {})).stats).toMatchObject({
            activeSessions: 1,
            totalConnections: 1
        })
    })

    it("never exposes the token or internal ids to the peer", async () => {
        const t = setup()
        const { host, guest } = await pair(t)
        const seen = JSON.stringify(await guest.room())
        expect(seen).not.toContain(host.token)
        expect(seen).not.toContain("sessionId")
    })

    it("stores no IP address", async () => {
        const t = setup()
        await connect(t, "Ada")
        const sessions = await t.run((ctx) => ctx.db.query("sessions").collect())
        expect(JSON.stringify(sessions)).not.toContain("203.0.113")
    })

    it("ends a session through the leave beacon", async () => {
        const t = setup()
        const { host, guest } = await pair(t)
        const response = await t.fetch("/leave", { method: "POST", body: host.token })
        expect(response.status).toBe(204)
        expect(await guest.room()).toMatchObject({ status: "waiting", peer: null })
        expect(await host.client.mutation(api.sessions.heartbeat, { token: host.token })).toBe(
            false
        )
    })

    it("drops offline peers but keeps a lone host's flight open", async () => {
        const t = setup()
        const host = await connect(t, "Host")
        const code = await host.create()
        vi.advanceTimersByTime(SESSION_OFFLINE_MS + 1)
        await t.mutation(internal.sessions.sweepOffline, {})

        const guest = await connect(t, "Guest")
        expect(await guest.nearby()).toEqual([])
        await guest.join(code)
        await t.mutation(internal.sessions.sweepOffline, {})
        expect((await guest.room())?.peer?.name).toBe("Host")

        vi.advanceTimersByTime(PAIRING_GRACE_MS + 1)
        await guest.client.mutation(api.sessions.heartbeat, { token: guest.token })
        await t.mutation(internal.sessions.sweepOffline, {})
        expect(await guest.room()).toMatchObject({ peer: null, self: { role: "host" } })
    })
})

describe("people nearby", () => {
    it("lists only available people on the same network", async () => {
        const t = setup()
        const ada = await connect(t, "Ada")
        const bob = await connect(t, "Bob")
        await connect(t, "Cy", OFFICE_IP)
        const dee = await connect(t, "Dee")

        expect(names(await ada.nearby())).toEqual(["Bob", "Dee"])
        await dee.join(await bob.create())
        expect(await ada.nearby()).toEqual([])
        expect(await bob.nearby()).toEqual([])
        await dee.leave()
        expect(names(await ada.nearby())).toEqual(["Bob", "Dee"])
    })

    it("does not group people whose network is unknown", async () => {
        const t = setup()
        const token = "b".repeat(64)
        await t.withRequestMetadata({ ip: null }).mutation(api.sessions.start, { token, name: "A" })
        await t
            .withRequestMetadata({ ip: null })
            .mutation(api.sessions.start, { token: "c".repeat(64), name: "B" })
        expect(await t.query(api.network.nearby, { token })).toEqual([])
    })

    it("delivers, replaces and dismisses invitations", async () => {
        const t = setup()
        const ada = await connect(t, "Ada")
        const bob = await connect(t, "Bob")
        const cy = await connect(t, "Cy", OFFICE_IP)
        const code = await ada.create()
        const invite = async (inviteeId: string) =>
            ada.client.mutation(api.network.invite, { token: ada.token, inviteeId })

        await expect(invite(await cy.id())).rejects.toMatchObject(errorCode("INVITEE_UNAVAILABLE"))
        await invite(await bob.id())
        await invite(await bob.id())
        const [invitation, ...rest] = await bob.invitations()
        expect(rest).toEqual([])
        expect(invitation).toMatchObject({ code, fromName: "Ada" })

        await bob.client.mutation(api.network.dismissInvitation, {
            token: bob.token,
            id: invitation.id
        })
        expect(await bob.invitations()).toEqual([])
    })

    it("withdraws invitations once the flight is full", async () => {
        const t = setup()
        const ada = await connect(t, "Ada")
        const bob = await connect(t, "Bob")
        const dee = await connect(t, "Dee")
        const code = await ada.create()
        await ada.client.mutation(api.network.invite, {
            token: ada.token,
            inviteeId: await bob.id()
        })
        await dee.join(code)
        expect(await bob.invitations()).toEqual([])
    })
})
