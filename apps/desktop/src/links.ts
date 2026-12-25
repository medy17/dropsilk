import { app, shell } from "electron"
import { isOwnPage, WEB_ORIGIN } from "./web-app"

const SITE_ORIGIN = "https://dropsilk.xyz"

/** Pages of the app itself open on the public site, so that the flight in this window goes on. */
function openInBrowser(url: string) {
    const target = isOwnPage(url) ? url.replace(WEB_ORIGIN, SITE_ORIGIN) : url
    // Other schemes can start programs. `mailto:` is for the address in the contact dialog.
    if (/^(https?|mailto):/.test(target)) shell.openExternal(target).catch(console.warn)
}

/** Windows never leave the app and never open others. Links go to the default browser. */
export function lockDownNavigation() {
    app.on("web-contents-created", (_event, contents) => {
        contents.setWindowOpenHandler(({ url }) => {
            openInBrowser(url)
            return { action: "deny" }
        })
        contents.on("will-navigate", (event) => {
            if (isOwnPage(event.url)) return
            event.preventDefault()
            openInBrowser(event.url)
        })
        contents.on("will-attach-webview", (event) => event.preventDefault())
    })
}
