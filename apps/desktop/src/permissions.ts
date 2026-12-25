import type { MediaAccessPermissionRequest, Session } from "electron"
import { isOwnPage } from "./web-app"

const ALLOWED = new Set([
    "clipboard-sanitized-write",
    "display-capture",
    "fullscreen",
    // Peers on the same network connect to each other directly.
    "local-network",
    "local-network-access",
    "loopback-network"
])

/** Grants what the web app needs, to the web app only. Embedded pages get nothing. */
export function limitPermissions(session: Session) {
    session.setPermissionRequestHandler((_contents, permission, callback, details) => {
        // The camera scans QR codes. Nothing records sound.
        const { mediaTypes } = details as MediaAccessPermissionRequest
        const isCamera = permission === "media" && mediaTypes?.join() === "video"
        callback(isOwnPage(details.requestingUrl) && (isCamera || ALLOWED.has(permission)))
    })
    session.setPermissionCheckHandler((_contents, permission, origin, details) => {
        const isCamera = permission === "media" && details.mediaType === "video"
        return isOwnPage(`${origin.replace(/\/$/, "")}/`) && (isCamera || ALLOWED.has(permission))
    })
}
