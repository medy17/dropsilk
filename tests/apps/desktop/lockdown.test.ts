import { EventEmitter } from "node:events"
import type { Session, WebContents, WebFrameMain } from "electron"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { lockDownNavigation } from "../../../apps/desktop/src/links"
import { assertFromPage } from "../../../apps/desktop/src/main-window"
import { limitPermissions } from "../../../apps/desktop/src/permissions"

const { app, shell } = vi.hoisted(() => ({
    app: { isPackaged: true, getAppPath: () => "/app", on: vi.fn() },
    shell: { openExternal: vi.fn(async (_url: string) => {}) }
}))
vi.mock("electron", () => ({ app, shell, protocol: {}, dialog: {}, BrowserWindow: class {} }))

const FOREIGN_PAGES = [
    "https://example.com/",
    "app://dropsilk.example.com/",
    "app://other/",
    "file:///C:/Windows/win.ini",
    "about:blank",
    ""
]

beforeEach(() => vi.clearAllMocks())

describe("navigation", () => {
    type OpenHandler = Parameters<WebContents["setWindowOpenHandler"]>[0]

    /** A page in the app, after the lockdown has been applied to it. */
    function createContents() {
        let open: OpenHandler | undefined
        const contents = Object.assign(new EventEmitter(), {
            setWindowOpenHandler: (handler: OpenHandler) => {
                open = handler
            }
        })
        lockDownNavigation()
        const onCreated = app.on.mock.lastCall?.[1] as (event: unknown, contents: unknown) => void
        onCreated({}, contents)
        return {
            open: (url: string) => open?.({ url } as Parameters<OpenHandler>[0]),
            emit(name: string, url = "") {
                const event = { url, preventDefault: vi.fn() }
                contents.emit(name, event)
                return event.preventDefault.mock.calls.length > 0 ? "blocked" : "allowed"
            }
        }
    }

    it("never opens a window, and sends links to the browser instead", () => {
        const { open } = createContents()
        const urls = ["https://example.com/a", "http://example.com/", "mailto:a@example.com"]
        for (const url of urls) expect(open(url)).toEqual({ action: "deny" })
        expect(shell.openExternal.mock.calls.flat()).toEqual(urls)
    })

    it("opens its own pages on the public site", () => {
        createContents().open("app://dropsilk/status?a=1")
        expect(shell.openExternal).toHaveBeenCalledExactlyOnceWith(
            "https://dropsilk.xyz/status?a=1"
        )
    })

    it.each([
        "file:///C:/Windows/System32/calc.exe",
        "ms-settings:",
        "javascript:alert(1)",
        "smb://server/share",
        "app://other/https://example.com"
    ])("refuses to hand %s to the system", (url) => {
        const { open, emit } = createContents()
        expect(open(url)).toEqual({ action: "deny" })
        expect(emit("will-navigate", url)).toBe("blocked")
        expect(shell.openExternal).not.toHaveBeenCalled()
    })

    it("stays in the app", () => {
        const { emit } = createContents()
        expect(emit("will-navigate", "app://dropsilk/status")).toBe("allowed")
        expect(shell.openExternal).not.toHaveBeenCalled()
        expect(emit("will-navigate", "https://example.com/")).toBe("blocked")
        expect(shell.openExternal).toHaveBeenCalledOnce()
        expect(emit("will-attach-webview")).toBe("blocked")
    })
})

describe("permissions", () => {
    type RequestHandler = NonNullable<Parameters<Session["setPermissionRequestHandler"]>[0]>
    type CheckHandler = NonNullable<Parameters<Session["setPermissionCheckHandler"]>[0]>

    let onRequest: RequestHandler
    let onCheck: CheckHandler
    beforeEach(() => {
        limitPermissions({
            setPermissionRequestHandler: (handler: RequestHandler) => {
                onRequest = handler
            },
            setPermissionCheckHandler: (handler: CheckHandler) => {
                onCheck = handler
            }
        } as unknown as Session)
    })

    function request(permission: string, details: object = {}, url = "app://dropsilk/") {
        const callback = vi.fn()
        onRequest(null as never, permission as Parameters<RequestHandler>[1], callback, {
            requestingUrl: url,
            ...details
        } as Parameters<RequestHandler>[3])
        return callback.mock.lastCall?.[0]
    }
    const check = (permission: string, details: object = {}, origin = "app://dropsilk") =>
        onCheck(
            null,
            permission as Parameters<CheckHandler>[1],
            origin,
            details as Parameters<CheckHandler>[3]
        )

    it("grants the camera, but not the microphone", () => {
        expect(request("media", { mediaTypes: ["video"] })).toBe(true)
        expect(request("media", { mediaTypes: ["audio"] })).toBe(false)
        expect(request("media", { mediaTypes: ["video", "audio"] })).toBe(false)
        expect(request("media")).toBe(false)
        expect(check("media", { mediaType: "video" })).toBe(true)
        expect(check("media", { mediaType: "audio" })).toBe(false)
    })

    it("grants what the app uses and nothing else", () => {
        for (const permission of ["clipboard-sanitized-write", "display-capture", "fullscreen"]) {
            expect(request(permission)).toBe(true)
            expect(check(permission)).toBe(true)
        }
        for (const permission of ["geolocation", "notifications", "clipboard-read", "hid"]) {
            expect(request(permission)).toBe(false)
            expect(check(permission)).toBe(false)
        }
    })

    it.each(FOREIGN_PAGES)("grants nothing to %j", (url) => {
        expect(request("fullscreen", {}, url)).toBe(false)
        expect(request("media", { mediaTypes: ["video"] }, url)).toBe(false)
        expect(check("fullscreen", {}, url)).toBe(false)
    })
})

describe("assertFromPage", () => {
    const from = (senderFrame: Partial<WebFrameMain> | null) => () =>
        assertFromPage({ senderFrame: senderFrame as WebFrameMain | null })

    it("accepts the page itself", () => {
        expect(from({ url: "app://dropsilk/", parent: null })).not.toThrow()
    })

    it("turns away other pages, embedded frames and frames that are gone", () => {
        for (const url of FOREIGN_PAGES) expect(from({ url, parent: null })).toThrow("Not allowed")
        const parent = {} as WebFrameMain
        expect(from({ url: "app://dropsilk/", parent })).toThrow("Not allowed")
        expect(from(null)).toThrow("Not allowed")
    })
})
