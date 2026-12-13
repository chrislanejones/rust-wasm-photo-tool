import { defineConfig, devices } from "@playwright/test";

// The op log v19 rollback drill (rollback-drill-v19.spec.ts, ADR-116), by hand
// only. Serves TWO production builds that must already exist, on ONE origin
// (switch-server.mjs): this checkout's www-dist, and a v9.98 checkout's
// (master 4f1ae868, the last v18 build). Nothing here builds, so the drill
// tests the bytes that were built, and the old build stays exactly the
// rollback target.
//
//   ROLLBACK_OLD_DIST=<v9.98 checkout>/www-dist \
//     pnpm exec playwright test --config e2e/archive/rollback-drill-v19.config.ts
const OLD = process.env.ROLLBACK_OLD_DIST;
if (!OLD) throw new Error("Set ROLLBACK_OLD_DIST to a built v9.98 www-dist (see rollback-drill-v19.spec.ts).");
const PORT = Number(process.env.DRILL_PORT ?? 4933);

export default defineConfig({
  testDir: ".",
  testMatch: "rollback-drill-v19.spec.ts",
  globalSetup: "../guard/global-setup.ts",
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 240_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Desktop Chrome"],
    // A service worker would keep serving the build it cached after the
    // switch; the drill is about the bytes each build writes, not the SW.
    serviceWorkers: "block",
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: {
    command: "node e2e/archive/switch-server.mjs",
    cwd: "../..",
    env: { DRILL_NEW_DIST: "www-dist", DRILL_OLD_DIST: OLD, DRILL_PORT: String(PORT) },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
