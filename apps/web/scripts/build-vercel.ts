import { execFileSync } from "node:child_process"

function run(...args: string[]) {
    execFileSync("bun", ["run", ...args], { stdio: "inherit" })
}

run("--cwd", "../..", "test")

if (process.env.VERCEL_ENV === "production") {
    // Builds the app first and deploys the backend only if that worked, so the two always match.
    run("--cwd", "../../backend", "deploy", "--cmd", "bun run --cwd ../apps/web build")
} else {
    run("build")
}
