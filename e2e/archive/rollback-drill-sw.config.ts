import { defineConfig, devices } from "@playwright/test";

// The service worker's rollback drill (rollback-drill-sw.spec.ts, ADR-130), by
// hand only. Three production builds that must already exist, on ONE origin
// (switch-server.mjs): this checkout's www-dist-sw and www-dist-sw-kill
// (`pnpm run test:e2e:sw` makes both), and one from before the worker.
//
//   ROLLBACK_OLD_DIST=<older checkout>/www-dist \
//     pnpm exec playwright test --config e2e/archive/rollback-drill-sw.config.ts
const OLD = process.env.ROLLBACK_OLD_DIST;
if (!OLD) throw new Error("Set ROLLBACK_OLD_DIST to a built www-dist from before ADR-130 (v10.18 or older).");
const PORT = Number(process.env.DRILL_PORT ?? 4935);

export default defineConfig({
  testDir: ".",
  testMatch: "rollback-drill-sw.spec.ts",
  globalSetup: "../guard/global-setup.ts",
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 120_000,
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    ...devices["Desktop Chrome"],
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: {
    command: "node e2e/archive/switch-server.mjs",
    cwd: "../..",
    env: {
      DRILL_NEW_DIST: "www-dist-sw",
      DRILL_KILL_DIST: "www-dist-sw-kill",
      DRILL_OLD_DIST: OLD,
      DRILL_PORT: String(PORT),
      DRILL_SPA_200: "1",
    },
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
