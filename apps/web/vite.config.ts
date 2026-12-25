import { execFileSync } from "node:child_process"
import tailwindcss from "@tailwindcss/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import react from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { defineConfig } from "vite"
import packageJson from "./package.json" with { type: "json" }

/** The server that the decoy WordPress paths have always been forwarded to. */
const HONEYPOT_ORIGIN = "https://dropsilk-server.onrender.com"

function git(...args: string[]) {
    try {
        return execFileSync("git", args, { encoding: "utf8", stdio: "pipe" }).trim()
    } catch {
        return ""
    }
}

/** Names the branch and commit, so that a preview build can't be mistaken for a release. */
function buildLabel() {
    const branch = process.env.VERCEL_GIT_COMMIT_REF || git("rev-parse", "--abbrev-ref", "HEAD")
    const commit = process.env.VERCEL_GIT_COMMIT_SHA || git("rev-parse", "HEAD")
    return !branch || branch === "main" ? "" : `${branch}@${commit.slice(0, 7)}`
}

export default defineConfig({
    define: {
        __APP_VERSION__: JSON.stringify(packageJson.version),
        __BUILD_LABEL__: JSON.stringify(buildLabel())
    },
    resolve: { tsconfigPaths: true },
    plugins: [
        tanstackStart({
            prerender: { enabled: true, crawlLinks: false },
            pages: [{ path: "/" }, { path: "/status" }]
        }),
        react(),
        tailwindcss(),
        nitro({
            routeRules: {
                "/wp-admin/**": { proxy: `${HONEYPOT_ORIGIN}/wp-admin/**` },
                "/wordpress/**": { proxy: `${HONEYPOT_ORIGIN}/wordpress/**` },
                "/wp-login.php": { proxy: `${HONEYPOT_ORIGIN}/wp-login.php` },
                "/honeypot-leaderboard": { proxy: `${HONEYPOT_ORIGIN}/honeypot-leaderboard` }
            }
        })
    ]
})
