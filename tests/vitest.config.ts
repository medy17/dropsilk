import { defineConfig } from "vitest/config"

/** One project per part of the repository, since each runs in a different environment. */
export default defineConfig({
    test: {
        projects: [
            {
                resolve: { tsconfigPaths: true },
                test: {
                    name: "web",
                    include: ["apps/web/**/*.test.{ts,tsx}"],
                    restoreMocks: true,
                    unstubGlobals: true
                }
            },
            { test: { name: "desktop", include: ["apps/desktop/**/*.test.ts"] } },
            {
                test: {
                    name: "backend",
                    include: ["backend/**/*.test.ts"],
                    environment: "edge-runtime",
                    env: { NETWORK_HASH_SECRET: "test-secret" },
                    server: { deps: { inline: ["convex-test"] } }
                }
            }
        ]
    }
})
