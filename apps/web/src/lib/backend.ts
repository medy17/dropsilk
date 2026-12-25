import type { ErrorData } from "@dropsilk/backend/protocol"
import { ConvexClient } from "convex/browser"
import { ConvexError } from "convex/values"

let client: ConvexClient | undefined

/** The shared Convex connection. Browser only: the pages are prerendered without one. */
export function backend() {
    client ??= new ConvexClient(import.meta.env.VITE_CONVEX_URL)
    return client
}

export function errorCode(error: unknown): ErrorData["code"] | null {
    return error instanceof ConvexError ? (error.data as ErrorData).code : null
}
