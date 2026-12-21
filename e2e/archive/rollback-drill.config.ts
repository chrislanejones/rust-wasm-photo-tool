import { defineConfig, devices } from "@playwright/test";

// The rollback drill (rollback-drill.spec.ts), by hand only. Serves TWO
// production builds that must already exist (`pnpm run build` with the demo
// env, as playwright.config.ts does): this checkout's www-dist on NEW, and a
// v9.84 checkout's on OLD. Nothing here builds, so the drill tests the bytes
// that were built, and the old build stays exactly the rollback target.
const OLD_DIR = process.env.ROLLBACK_OLD_DIR;
if (!OLD_DIR) throw new Error("Set ROLLBACK_OLD_DIR to a built v9.84 checkout (see rollback-drill.spec.ts).");
const NEW_PORT = 4931;
const OLD_PORT = 4932;
const preview = (port: number) => `pnpm --filter stamp-tool exec vite preview --port ${port} --strictPort`;

export default defineConfig({
  testDir: ".",
  // The ADR-112 drill, and Time Machine's (ADR-113): name one on the command line.
  testMatch: ["rollback-drill.spec.ts", "time-machine-rollback.spec.ts"],
  globalSetup: "../guard/global-setup.ts",
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  timeout: 240_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: `http://localhost:${NEW_PORT}`,
    ...devices["Desktop Chrome"],
    // A container whose Chromium isn't Playwright's own (playwright.config.ts does the same).
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: [
    { command: preview(NEW_PORT), cwd: "../..", url: `http://localhost:${NEW_PORT}`, reuseExistingServer: false, timeout: 60_000 },
    { command: preview(OLD_PORT), cwd: OLD_DIR, url: `http://localhost:${OLD_PORT}`, reuseExistingServer: false, timeout: 60_000 },
  ],
});
