import path from "node:path"
import { app, BrowserWindow, dialog, type IpcMainInvokeEvent } from "electron"
import { filesBelow, SharedFiles } from "./shared-files"
import { APP_ICON, isOwnPage, WEB_ORIGIN } from "./web-app"

/** Frames inside the page, such as the donation form, have no business with files. */
export function assertFromPage({ senderFrame }: Pick<IpcMainInvokeEvent, "senderFrame">) {
    if (!senderFrame || senderFrame.parent || !isOwnPage(senderFrame.url)) {
        throw new Error("Not allowed")
    }
}

/** Answers the preload script of this window. Other windows can't reach these handlers. */
function shareFilesWith(window: BrowserWindow) {
    const { webContents } = window
    const files = new SharedFiles()

    const handle = <Args extends unknown[]>(
        channel: string,
        listener: (...args: Args) => Promise<unknown>
    ) => {
        webContents.ipc.handle(channel, (event, ...args) => {
            assertFromPage(event)
            return listener(...(args as Args))
        })
    }

    const select = async (kind: "openFile" | "openDirectory") => {
        const { filePaths } = await dialog.showOpenDialog(window, {
            properties: [kind, "multiSelections"]
        })
        return filePaths
    }
    handle("files:select", async () => files.add(await select("openFile")))
    handle("files:select-folder", async () => {
        const folders = await select("openDirectory")
        return files.add((await Promise.all(folders.map(filesBelow))).flat())
    })
    // The arguments come from the page. `SharedFiles` checks them.
    handle("files:read", (id: string, start: number, end: number) => files.read(id, start, end))
    handle("files:release", (id: string) => files.release(id))

    // A page that reloads or crashes has forgotten its ids.
    webContents.on("did-navigate", () => files.releaseAll())
    webContents.on("render-process-gone", () => files.releaseAll())
    window.on("closed", () => files.releaseAll())
}

export function createMainWindow() {
    const window = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 360,
        minHeight: 480,
        show: false,
        icon: APP_ICON,
        webPreferences: {
            preload: path.join(app.getAppPath(), "dist/preload.cjs"),
            contextIsolation: true,
            sandbox: true,
            nodeIntegration: false
        }
    })
    window.once("ready-to-show", () => window.show())
    shareFilesWith(window)
    void window.loadURL(`${WEB_ORIGIN}/`)
    if (!WEB_ORIGIN.startsWith("app:")) window.webContents.openDevTools()
}
