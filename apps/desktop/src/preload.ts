import { contextBridge, ipcRenderer } from "electron"
import type { DesktopBridge } from "../../web/src/lib/desktop"

const bridge: DesktopBridge = {
    selectFiles: () => ipcRenderer.invoke("files:select"),
    selectFolder: () => ipcRenderer.invoke("files:select-folder"),
    read: (id, start, end) => ipcRenderer.invoke("files:read", id, start, end),
    release: (id) => ipcRenderer.invoke("files:release", id)
}

contextBridge.exposeInMainWorld("dropsilkDesktop", bridge)
