import { defineConfig, devices } from "@playwright/test"

/** Set this to test a server that is already running somewhere, such as a preview deployment. */
const { E2E_BASE_URL } = process.env
const DEV_SERVER = "http://localhost:3000"

/** Runs against the Convex deployment in `apps/web/.env.local`, since a flight needs a real backend. */
export default defineConfig({
    testMatch: "*.spec.ts",
    timeout: 60_000,
    expect: { timeout: 20_000 },
    forbidOnly: !!process.env.CI,
    reporter: "list",
    use: {
        ...devices["Desktop Chrome"],
        baseURL: E2E_BASE_URL ?? DEV_SERVER,
        headless: true,
        trace: "retain-on-failure"
    },
    webServer: E2E_BASE_URL
        ? undefined
        : {
              command: "bun run dev",
              cwd: "../../../../apps/web",
              url: DEV_SERVER,
              timeout: 120_000,
              // Vite refuses to start a second dev server for the same project.
              reuseExistingServer: true
          }
})
