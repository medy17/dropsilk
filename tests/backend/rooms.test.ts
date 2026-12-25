import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { api, internal } from "../../backend/convex/_generated/api"
import { ROOM_CODE_ALPHABET, ROOM_TTL_MS } from "../../backend/convex/protocol"
import { connect, OFFICE_IP, pair, setup } from "./setup"

const errorCode = (code: string) => ({ data: expect.objectContaining({ code }) })

beforeEach(() => {
    vi.useFakeTimers()
    vi.spyOn(console, "log").mockImplementation(() => {})
})
afterEach(() => vi.useRealTimers())

describe("creating and joining", () => {
    it("creates a waiting room with a readable code", async () => {
        const t = setup()
        const host = await connect(t, "Host")
        const code = await host.create()

        expect(code).toMatch(new RegExp(`^[${ROOM_CODE_ALPHABET}]{6}$`))
        expect(await host.room()).toMatchObject({
            code,
            status: "waiting",
            shouldConnect: false,
            connectionType: null,
            self: { name: "Host", role: "host" },
            peer: null
        })
    })

    it("pairs two people, ignoring case in the code", async () => {
        const t = setup()
        const host = await connect(t, "Host")
        const guest = await connect(t, "Guest")
        await guest.join((await host.create()).toLowerCase())

        expect(await host.room()).toMatchObject({ status: "paired", peer: { name: "Guest" } })
        expect(await guest.room()).toMatchObject({
            self: { role: "guest" },
            peer: { name: "Host", role: "host" }
        })
    })

    it("tells LAN and WAN apart", async () => {
        const t = setup()
        const lan = await pair(t)
        const wan = await pair(t, OFFICE_IP)
        expect((await lan.host.room())?.connectionType).toBe("lan")
        expect((await wan.host.room())?.connectionType).toBe("wan")
    })

    it("rejects unknown codes, full rooms and double joins", async () => {
        const t = setup()
        const { host, code } = await pair(t)
        const third = await connect(t, "Third")

        await expect(third.join("ZZZZZZ")).rejects.toMatchObject(errorCode("ROOM_NOT_FOUND"))
        await expect(third.join(code)).rejects.toMatchObject(errorCode("ROOM_FULL"))
        await expect(host.join(code)).rejects.toMatchObject(errorCode("ALREADY_IN_FLIGHT"))
        await expect(host.create()).rejects.toMatchObject(errorCode("ALREADY_IN_FLIGHT"))
    })

    it("closes your own empty lobby when you join someone else", async () => {
        const t = setup()
        const host = await connect(t, "Host")
        const other = await connect(t, "Other")
        const abandoned = await other.create()
        const code = await host.create()
        await other.join(code)

        expect((await other.room())?.code).toBe(code)
        const third = await connect(t, "Third")
        await expect(third.join(abandoned)).rejects.toMatchObject(errorCode("ROOM_NOT_FOUND"))
    })
})

describe("room state", () => {
    it("asks both sides to connect once either has files", async () => {
        const t = setup()
        const { host, guest } = await pair(t)
        await guest.client.mutation(api.rooms.setReady, {
            token: guest.token,
            fileCount: 2,
            totalBytes: 2048
        })
        expect(await host.room()).toMatchObject({
            status: "ready",
            shouldConnect: true,
            peer: { ready: true, fileCount: 2, totalBytes: 2048 }
        })
    })

    it("allows one screen share at a time", async () => {
        const t = setup()
        const { host, guest } = await pair(t)
        const share = (who: typeof host, active: boolean) =>
            who.client.mutation(api.rooms.setScreenShare, { token: who.token, active })

        await share(host, true)
        expect((await guest.room())?.peer?.isSharingScreen).toBe(true)
        await expect(share(guest, true)).rejects.toMatchObject(errorCode("PEER_ALREADY_SHARING"))
        await share(host, false)
        await share(guest, true)
        expect((await host.room())?.peer?.isSharingScreen).toBe(true)
    })

    it("tracks chat per participant", async () => {
        const t = setup()
        const { host, guest } = await pair(t)
        await host.client.mutation(api.rooms.setChatActive, { token: host.token, active: true })
        expect(await guest.room()).toMatchObject({
            self: { isChatActive: false },
            peer: { isChatActive: true }
        })
    })
})

describe("leaving", () => {
    it("promotes the guest and keeps their files queued", async () => {
        const t = setup()
        const { host, guest, code } = await pair(t)
        await guest.client.mutation(api.rooms.setReady, {
            token: guest.token,
            fileCount: 3,
            totalBytes: 300
        })
        await guest.client.mutation(api.rooms.setChatActive, { token: guest.token, active: true })
        await host.leave()

        expect(await host.room()).toBeNull()
        expect(await guest.room()).toMatchObject({
            code,
            status: "waiting",
            self: { role: "host", ready: true, fileCount: 3, isChatActive: false },
            peer: null
        })
        const next = await connect(t, "Next")
        await next.join(code)
        expect((await guest.room())?.peer?.name).toBe("Next")
    })

    it("deletes the room when the last person leaves", async () => {
        const t = setup()
        const { host, guest, code } = await pair(t)
        await guest.leave()
        await host.leave()
        const late = await connect(t, "Late")
        await expect(late.join(code)).rejects.toMatchObject(errorCode("ROOM_NOT_FOUND"))
        expect((await t.query(api.status.overview, {})).stats.activeRooms).toBe(0)
    })

    it("expires abandoned rooms", async () => {
        const t = setup()
        const host = await connect(t, "Host")
        const code = await host.create()
        vi.advanceTimersByTime(ROOM_TTL_MS + 1)

        const late = await connect(t, "Late")
        await expect(late.join(code)).rejects.toMatchObject(errorCode("ROOM_NOT_FOUND"))
        await t.mutation(internal.rooms.sweepExpired, {})
        expect(await host.room()).toBeNull()
        await host.create()
    })
})
