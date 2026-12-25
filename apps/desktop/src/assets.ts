import path from "node:path"

const CONTENT_TYPES: Record<string, string> = {
    ".css": "text/css; charset=utf-8",
    ".gif": "image/gif",
    ".html": "text/html; charset=utf-8",
    ".ico": "image/x-icon",
    ".jpg": "image/jpeg",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".map": "application/json; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".mp3": "audio/mpeg",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".ttf": "font/ttf",
    ".txt": "text/plain; charset=utf-8",
    ".wasm": "application/wasm",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".webp": "image/webp",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".xml": "application/xml; charset=utf-8"
}

export function contentType(file: string) {
    return CONTENT_TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream"
}

/** Maps the path of a URL to a file below `root`, or to null if it points anywhere else. */
export function resolveAsset(root: string, pathname: string) {
    let decoded: string
    try {
        decoded = decodeURIComponent(pathname)
    } catch {
        return null
    }
    if (decoded.includes("\0")) return null

    const file = path.resolve(root, `.${path.posix.join("/", decoded)}`)
    const relative = path.relative(path.resolve(root), file)
    if (relative.split(path.sep)[0] === ".." || path.isAbsolute(relative)) return null
    // Pages are prerendered as `index.html` in a folder of their own.
    return path.extname(file) ? file : path.join(file, "index.html")
}

/** Reads a `Range` header with a single range. Both ends are inclusive. */
export function byteRange(header: string | null, size: number) {
    const [, first, last] = header?.match(/^bytes=(\d+)-(\d*)$/) ?? []
    if (!first) return null
    const start = Number(first)
    const end = last ? Math.min(Number(last), size - 1) : size - 1
    return start <= end ? { start, end } : null
}
