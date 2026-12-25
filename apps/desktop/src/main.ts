import { app, BrowserWindow, Menu, session } from "electron"
import { lockDownNavigation } from "./links"
import { createMainWindow } from "./main-window"
import { limitPermissions } from "./permissions"
import { enableScreenShare } from "./screen-picker"
import { registerWebAppScheme, serveWebApp } from "./web-app"

function start() {
    registerWebAppScheme()
    lockDownNavigation()

    app.whenReady().then(() => {
        // macOS needs a menu for its shortcuts. Elsewhere it would only take up space.
        if (process.platform !== "darwin") Menu.setApplicationMenu(null)
        serveWebApp()
        limitPermissions(session.defaultSession)
        enableScreenShare(session.defaultSession)
        createMainWindow()
    })

    app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
    })
    app.on("second-instance", () => {
        const [window] = BrowserWindow.getAllWindows()
        if (window?.isMinimized()) window.restore()
        window?.focus()
    })
    app.on("window-all-closed", () => {
        if (process.platform !== "darwin") app.quit()
    })
}

// Two copies would fight over the same storage, including files that are being received.
if (app.requestSingleInstanceLock()) start()
else app.quit()
