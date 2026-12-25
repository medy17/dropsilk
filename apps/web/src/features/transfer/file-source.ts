import type { DesktopBridge, DesktopFile } from "@/lib/desktop"

/** Something to send. Hides whether it is a browser file or one the desktop app reads. */
export type FileSource = {
    name: string
    size: number
    mime: string
    read(start: number, end: number): Promise<ArrayBuffer>
    release(): void
}

export function fromBrowserFile(file: File): FileSource {
    return {
        name: file.name,
        size: file.size,
        mime: file.type,
        read: (start, end) => file.slice(start, end).arrayBuffer(),
        release: () => {}
    }
}

export function fromDesktopFile(file: DesktopFile, bridge: DesktopBridge): FileSource {
    return {
        name: file.name,
        size: file.size,
        mime: "",
        read: (start, end) => bridge.read(file.id, start, end),
        release: () => void bridge.release(file.id)
    }
}
