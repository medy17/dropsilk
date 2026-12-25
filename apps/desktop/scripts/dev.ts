import { spawn } from "node:child_process"
import path from "node:path"
import { setTimeout as sleep } from "node:timers/promises"

const DEV_SERVER = "http://localhost:3000"
const WEB_APP = path.resolve(import.meta.dirname, "../../web")
const STARTUP_LIMIT_MS = 60_000

async function isServerUp() {
    return fetch(DEV_SERVER).then(
        (response) => response.ok,
        () => false
    )
}

/** Starts Vite unless `bun run dev` already did. Without a shell in between, it can be stopped. */
async function startWebApp() {
    if (await isServerUp()) return null
    const vite = path.join("node_modules", "vite", "bin", "vite.js")
    const server = spawn("node", [vite, "dev", "--port", "3000", "--strictPort"], {
        cwd: WEB_APP,
        stdio: "inherit"
    })
    const deadline = Date.now() + STARTUP_LIMIT_MS
    while (!(await isServerUp())) {
        if (server.exitCode !== null || Date.now() > deadline) {
            server.kill()
            throw new Error("The web app did not start")
        }
        await sleep(250)
    }
    return server
}

const server = await startWebApp()
const electron = spawn("electron", ["."], {
    stdio: "inherit",
    env: { ...process.env, DROPSILK_DEV_SERVER: DEV_SERVER }
})
electron.on("exit", (code) => {
    server?.kill()
    process.exit(code ?? 0)
})
