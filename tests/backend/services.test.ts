import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { api, internal } from "../../backend/convex/_generated/api"
import { networkGroup } from "../../backend/convex/lib/network"
import { PPTX_MIME_TYPE, PREVIEW_RETENTION_MS } from "../../backend/convex/protocol"
import { connect, pair, setup } from "./setup"

const errorCode = (code: string) => ({ data: expect.objectContaining({ code }) })

beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {})
})
afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.useRealTimers()
})

describe("network groups", () => {
    it.each([
        ["192.168.1.5", "192.168.1"],
        ["10.0.4.9", "10.0.4"],
        ["8.8.8.8", "8.8.8.8"],
        ["::ffff:192.168.1.5", "192.168.1"],
        ["2001:db8:1:2:aaaa::1", "2001:db8:1:2"],
        ["::1", "127.0.0"],
        ["nonsense", null],
        [null, null]
    ])("groups %s as %s", (ip, group) => expect(networkGroup(ip)).toBe(group))
})

describe("TURN credentials", () => {
    const configure = () => {
        vi.stubEnv("CLOUDFLARE_TURN_TOKEN_ID", "key")
        vi.stubEnv("CLOUDFLARE_API_TOKEN", "secret")
    }

    it("returns null when TURN is not configured", async () => {
        const t = setup()
        const { host } = await pair(t)
        expect(await t.action(api.turn.credentials, { token: host.token })).toBeNull()
    })

    it("serves paired participants only", async () => {
        configure()
        const iceServers = [{ urls: ["turn:example.com"], username: "u", credential: "c" }]
        const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
            Response.json({ iceServers })
        )
        vi.stubGlobal("fetch", fetchMock)
        const t = setup()
        const { host } = await pair(t)
        const loner = await connect(t, "Loner")
        await loner.create()

        expect(await t.action(api.turn.credentials, { token: loner.token })).toBeNull()
        expect(fetchMock).not.toHaveBeenCalled()
        expect(await t.action(api.turn.credentials, { token: host.token })).toEqual(iceServers)
        const [url, init] = fetchMock.mock.calls[0]
        expect(url).toContain("/keys/key/")
        expect(init.body).toBe(JSON.stringify({ ttl: 3600 }))
    })

    it("falls back when Cloudflare fails", async () => {
        configure()
        vi.stubGlobal("fetch", async () => new Response("no", { status: 500 }))
        const t = setup()
        const { host } = await pair(t)
        expect(await t.action(api.turn.credentials, { token: host.token })).toBeNull()
    })
})

describe("contact email", () => {
    it("reports a missing configuration", async () => {
        const t = setup()
        await expect(
            t.action(api.contact.revealEmail, { recaptchaToken: "x" })
        ).rejects.toMatchObject(errorCode("NOT_CONFIGURED"))
    })

    it("reveals the address only after reCAPTCHA passes", async () => {
        vi.stubEnv("RECAPTCHA_SECRET_KEY", "secret")
        vi.stubEnv("CONTACT_EMAIL", "hello@example.com")
        let success = false
        vi.stubGlobal("fetch", async () => Response.json({ success }))
        const t = setup()
        const reveal = () => t.action(api.contact.revealEmail, { recaptchaToken: "x" })

        await expect(reveal()).rejects.toMatchObject(errorCode("RECAPTCHA_FAILED"))
        success = true
        expect(await reveal()).toBe("hello@example.com")
    })
})

describe("PowerPoint previews", () => {
    const store = (t: ReturnType<typeof setup>, type: string) =>
        t.run((ctx) => ctx.storage.store(new Blob(["deck"], { type })))
    const countFiles = (t: ReturnType<typeof setup>) =>
        t.run(async (ctx) => (await ctx.db.system.query("_storage").collect()).length)

    it("needs a session to upload", async () => {
        const t = setup()
        await expect(
            t.mutation(api.previews.createUploadUrl, { token: "nobody" })
        ).rejects.toMatchObject(errorCode("SESSION_NOT_FOUND"))
    })

    it("deletes uploads that are not presentations", async () => {
        const t = setup()
        const { token } = await connect(t, "Ada")
        const storageId = await store(t, "text/html")
        expect(await t.mutation(api.previews.publish, { token, storageId })).toBeNull()
        expect(await countFiles(t)).toBe(0)
    })

    it("publishes presentations and deletes them after a day", async () => {
        vi.useFakeTimers()
        const t = setup()
        const { token } = await connect(t, "Ada")
        const storageId = await store(t, PPTX_MIME_TYPE)
        expect(await t.mutation(api.previews.publish, { token, storageId })).toBeTypeOf("string")

        await t.mutation(internal.previews.deleteExpired, {})
        expect(await countFiles(t)).toBe(1)
        vi.advanceTimersByTime(PREVIEW_RETENTION_MS + 1000)
        await t.mutation(internal.previews.deleteExpired, {})
        expect(await countFiles(t)).toBe(0)
    })
})

describe("HTTP endpoints", () => {
    it("reports status, stats and health", async () => {
        const t = setup()
        await pair(t)
        const status = await (await t.fetch("/api/status")).json()
        expect(status).toMatchObject({
            status: "operational",
            services: { backend: "operational", signaling: "operational", turn: "not_configured" },
            stats: { activeSessions: 2, activeRooms: 1, totalFlightsJoined: 1 }
        })
        expect(await (await t.fetch("/stats")).json()).toMatchObject({ totalConnections: 2 })
        expect((await t.fetch("/keep-alive")).status).toBe(200)
    })
})
