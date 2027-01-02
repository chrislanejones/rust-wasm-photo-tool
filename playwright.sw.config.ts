import { defineConfig, devices } from "@playwright/test";
import { PLACEHOLDER_CONVEX_URL, assertPlaceholderConvexUrl, demoEnv } from "./e2e/guard/backend";

// Service-worker lifecycle harness (ADR-129). A SEPARATE config from
// playwright.config.ts because these specs need THREE builds on one origin: a
// release, the release after it, and a kill build (VITE_ENABLE_SW=kill). The
// drill's switch server serves them, and a spec picks which one is "deployed".
// The builds land in www-dist-sw* (gitignored), never in www-dist.
//
// Run with: pnpm run test:e2e:sw
//
// Port 4312 (4311 = default harness, 4200 = the user's own dev port).
// Same escape hatch as playwright.config.ts: `PW_SW_PORT=4901 pnpm run test:e2e:sw`.
const PORT = Number(process.env.PW_SW_PORT ?? 4312);
const BASE_URL = `http://127.0.0.1:${PORT}`;

// Same PUBLIC placeholder env as playwright.config.ts (see the rationale
// there): dummy Convex URL + a well-formed pk_test key on non-resolving
// hosts, so the production build boots as the real logged-out demo.
// Checked at load (e2e/guard/backend.ts): a real Convex URL fails the run.
const E2E_CONVEX_URL = PLACEHOLDER_CONVEX_URL;
assertPlaceholderConvexUrl(E2E_CONVEX_URL);
const DEMO_ENV = demoEnv(E2E_CONVEX_URL);

// As in playwright.config.ts: a preinstalled Chromium of another revision.
const launchOptions = process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {};

const build = (dist: string) => `${DEMO_ENV} pnpm --filter stamp-tool exec vite build --outDir ../${dist}`;

export default defineConfig({
  testDir: "./e2e/sw",
  globalSetup: "./e2e/guard/global-setup.ts",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], launchOptions },
    },
  ],
  webServer: {
    // The same source twice: each build has its own hash, so the second is a
    // new release to the worker and to the skew guard.
    command:
      `${build("www-dist-sw")} & A=$!; ${build("www-dist-sw-next")} & B=$!; ` +
      `VITE_ENABLE_SW=kill ${build("www-dist-sw-kill")} & C=$!; ` +
      `wait $A && wait $B && wait $C && node e2e/archive/switch-server.mjs`,
    env: {
      DRILL_OLD_DIST: "www-dist-sw",
      DRILL_NEW_DIST: "www-dist-sw-next",
      DRILL_KILL_DIST: "www-dist-sw-kill",
      DRILL_PORT: String(PORT),
    },
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
