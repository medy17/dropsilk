import path from "node:path"
import {
    app,
    BrowserWindow,
    type DesktopCapturerSource,
    desktopCapturer,
    type Session,
    type WebFrameMain
} from "electron"
import en from "../../web/src/i18n/locales/en.json"
import es from "../../web/src/i18n/locales/es.json"
import fr from "../../web/src/i18n/locales/fr.json"
import it from "../../web/src/i18n/locales/it.json"
import ja from "../../web/src/i18n/locales/ja.json"
import ms from "../../web/src/i18n/locales/ms.json"
import pt from "../../web/src/i18n/locales/pt.json"
import sw from "../../web/src/i18n/locales/sw.json"
import zh from "../../web/src/i18n/locales/zh.json"

const STRINGS = { en, es, fr, it, ja, ms, pt, sw, zh }

/** What the picker takes over from the page, so that it follows the palette and the mode. */
const STYLES = [
    "color-scheme",
    "--background",
    "--foreground",
    "--card",
    "--border",
    "--brand",
    "--accent",
    "--ring"
]

export type PickerContent = {
    language: string
    title: string
    cancel: string
    /** The app's current theme, as CSS properties. */
    styles: Record<string, string>
    sources: { id: string; name: string; thumbnail: string }[]
}

type Appearance = Pick<PickerContent, "language" | "styles">

function appearanceOf(frame: WebFrameMain) {
    return frame.executeJavaScript(`(() => {
        const computed = getComputedStyle(document.documentElement)
        const styles = ${JSON.stringify(STYLES)}.map((name) => [name, computed.getPropertyValue(name)])
        return { language: document.documentElement.lang, styles: Object.fromEntries(styles) }
    })()`) as Promise<Appearance>
}

function chooseSource(
    parent: BrowserWindow,
    sources: DesktopCapturerSource[],
    { language, styles }: Appearance
) {
    const { shareScreen, cancel } = STRINGS[language as keyof typeof STRINGS] ?? en
    const content: PickerContent = {
        language,
        title: shareScreen,
        cancel,
        styles,
        sources: sources.map(({ id, name, thumbnail }) => ({
            id,
            name,
            thumbnail: thumbnail.isEmpty() ? "" : thumbnail.toDataURL()
        }))
    }

    return new Promise<DesktopCapturerSource | null>((resolve) => {
        const picker = new BrowserWindow({
            parent,
            modal: true,
            show: false,
            width: 760,
            height: 560,
            minWidth: 360,
            minHeight: 320,
            title: shareScreen,
            minimizable: false,
            maximizable: false,
            webPreferences: {
                preload: path.join(app.getAppPath(), "dist/screen-picker-preload.cjs"),
                contextIsolation: true,
                sandbox: true,
                nodeIntegration: false
            }
        })
        let choice: DesktopCapturerSource | null = null
        picker.webContents.ipc.handle("picker:content", () => content)
        picker.webContents.ipc.on("picker:choose", (_event, id: unknown) => {
            choice = sources.find((source) => source.id === id) ?? null
            picker.close()
        })
        picker.once("ready-to-show", () => picker.show())
        picker.once("closed", () => resolve(choice))
        void picker.loadFile(path.join(app.getAppPath(), "static/screen-picker.html"))
    })
}

async function requestSource(frame: WebFrameMain) {
    const sources = await desktopCapturer.getSources({
        types: ["screen", "window"],
        thumbnailSize: { width: 320, height: 180 }
    })
    // Wayland doesn't let apps list windows. It has already asked which one to share.
    if (process.platform === "linux" && process.env.XDG_SESSION_TYPE === "wayland") {
        return sources[0] ?? null
    }
    const parent = BrowserWindow.getAllWindows().find(
        ({ webContents }) => webContents.mainFrame === frame.top
    )
    return parent ? chooseSource(parent, sources, await appearanceOf(frame)) : null
}

/** Answers `getDisplayMedia()`, which has no picker of its own in Electron. */
export function enableScreenShare(session: Session) {
    session.setDisplayMediaRequestHandler(
        async ({ frame, audioRequested }, callback) => {
            const source = frame && (await requestSource(frame).catch(() => null))
            if (!source) {
                callback(null)
                return
            }
            // The system can only be recorded as a whole, which would be a surprise for a window.
            const hasSound =
                audioRequested && process.platform === "win32" && source.id.startsWith("screen:")
            callback({ video: source, ...(hasSound && { audio: "loopback" }) })
        },
        // macOS 15 and later.
        { useSystemPicker: true }
    )
}
