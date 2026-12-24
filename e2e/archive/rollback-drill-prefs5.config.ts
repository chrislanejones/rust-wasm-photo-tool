import { defineConfig, devices } from "@playwright/test";

// The prefs format 5 rollback drill (rollback-drill-prefs5.spec.ts, ADR-125),
// by hand only. Two production builds that must already exist, on ONE origin
// (switch-server.mjs): this checkout's www-dist, and one of the release before
// (v10.11, the last format-4 build).
//
//   ROLLBACK_OLD_DIST=<v10.11 checkout>/www-dist \
//     pnpm exec playwright test --config e2e/archive/rollback-drill-prefs5.config.ts
const OLD = process.env.ROLLBACK_OLD_DIST;
if (!OLD) throw new Error("Set ROLLBACK_OLD_DIST to a built v10.11 www-dist.");
const PORT = Number(process.env.DRILL_PORT ?? 4934);

export default defineConfig({
  testDir: ".",
  testMatch: "rollback-drill-prefs5.spec.ts",
  globalSetup: "../guard/global-setup.ts",
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    ...devices["Desktop Chrome"],
    serviceWorkers: "block",
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: {
    command: "node e2e/archive/switch-server.mjs",
    cwd: "../..",
    env: { DRILL_NEW_DIST: "www-dist", DRILL_OLD_DIST: OLD, DRILL_PORT: String(PORT) },
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
