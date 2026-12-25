import { readFile } from "node:fs/promises"
import path from "node:path"
import { app, protocol } from "electron"
import { byteRange, contentType, resolveAsset } from "./assets"

const SCHEME = "app"
const HOST = "dropsilk"

/** Set by `bun run dev`. A packaged app always serves its own files. */
const devServer = app.isPackaged ? undefined : process.env.DROPSILK_DEV_SERVER

export const WEB_ORIGIN = devServer ?? `${SCHEME}://${HOST}`

const webRoot = app.isPackaged
    ? path.join(app.getAppPath(), "web")
    : path.join(app.getAppPath(), "../web/.output/public")

export const APP_ICON = path.join(webRoot, "favicons/favicon-512x512.png")

export function isOwnPage(url: string) {
    return url.startsWith(`${WEB_ORIGIN}/`)
}

/** Has to run before the app is ready. Gives the pages the same APIs that an https site has. */
export function registerWebAppScheme() {
    protocol.registerSchemesAsPrivileged([
        {
            scheme: SCHEME,
            privileges: {
                standard: true,
                secure: true,
                supportFetchAPI: true,
                stream: true,
                codeCache: true
            }
        }
    ])
}

async function serve(request: Request) {
    const { host, pathname } = new URL(request.url)
    const asset = host === HOST ? resolveAsset(webRoot, pathname) : null
    if (!asset) return new Response(null, { status: 404 })

    let content: Buffer<ArrayBuffer>
    try {
        content = await readFile(asset)
    } catch {
        return new Response(null, { status: 404 })
    }

    const headers = {
        "Content-Type": contentType(asset),
        "X-Content-Type-Options": "nosniff",
        "Accept-Ranges": "bytes"
    }
    // Chromium only lets audio start over when the server supports ranges.
    const range = byteRange(request.headers.get("Range"), content.length)
    if (!range) return new Response(content, { headers })
    return new Response(content.subarray(range.start, range.end + 1), {
        status: 206,
        headers: {
            ...headers,
            "Content-Range": `bytes ${range.start}-${range.end}/${content.length}`
        }
    })
}

export function serveWebApp() {
    protocol.handle(SCHEME, serve)
}
