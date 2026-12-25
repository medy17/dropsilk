/** A file picked through a native dialog. The path stays in the main process, behind `id`. */
export type DesktopFile = { id: string; name: string; size: number }

/** The API that apps/desktop exposes on `window`. */
export type DesktopBridge = {
    selectFiles(): Promise<DesktopFile[]>
    selectFolder(): Promise<DesktopFile[]>
    read(id: string, start: number, end: number): Promise<ArrayBuffer>
    release(id: string): Promise<void>
}

declare global {
    interface Window {
        dropsilkDesktop?: DesktopBridge
    }
}
