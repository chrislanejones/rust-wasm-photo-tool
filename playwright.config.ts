import { defineConfig, devices } from "@playwright/test";
import { SERIAL_SPECS as SERIAL_SPEC_FILES } from "./scripts/gate/rules.mjs";
import { PLACEHOLDER_CONVEX_URL, assertPlaceholderConvexUrl } from "./e2e/guard/backend";

// E2E harness. Runs against the PRODUCTION build served by `vite preview` (the
// same surface QC targets). `pnpm exec playwright test` is self-contained: the
// `webServer` below builds what is missing and serves it.
//
// BUILD REUSE (Night 12-04). The server is scripts/gate/e2e-server.mjs, which
// rebuilds pkg/ and www-dist/ only when their inputs changed (content
// fingerprints, scripts/gate/fingerprint.mjs). Before, every run rebuilt the
// app, so a one-spec check paid a full production build first.
// `PW_SERVER=dev` serves the Vite dev server instead, for iterating on one spec
// with hot reload; the gate and CI never use it.
//
// Port 4310+ per session rules (4200 is the user's own dev port).
// Overridable because Windows reserves port ranges under WSL2 and 4311 has
// landed in one; `PW_PORT=4902 pnpm exec playwright test` sidesteps it.
const PORT = Number(process.env.PW_PORT ?? 4311);
const BASE_URL = `http://localhost:${PORT}`;

// The app always mounts the Convex/Clerk providers — logged-out demo mode still
// needs them present (auth is what's optional, not the provider). A production
// build with NO env crashes ("Could not find ConvexProviderWithClerk ancestor").
// The real QC target has live keys; here we bake in PUBLIC placeholder values
// (dummy Convex URL + a well-formed pk_test key on a guaranteed-non-resolving
// `.invalid` domain) so the app boots as the real logged-out demo. These are not
// secrets — publishable keys ship to every browser, and these point nowhere. The
// unreachable-backend network noise is routed offline + filtered in the spec.
// Convex fatally rejects a deployment name that isn't the reserved
// `word-word-123` shape, so the placeholder host uses that format.
//
// The values themselves live in e2e/guard/backend.ts, shared with the SW
// config, and are CHECKED here at load: a real Convex URL fails the run before
// anything is built. The served build is checked again by the global setup,
// and every request by the auto fixture in e2e/guard/test.ts.
const E2E_CONVEX_URL = PLACEHOLDER_CONVEX_URL;
assertPlaceholderConvexUrl(E2E_CONVEX_URL);
// The served build is made with demoEnv() from the same module, inside
// scripts/gate/artifacts.mjs.

// PARALLELISM (Night 12-04). Every test gets its own browser context, so
// IndexedDB, localStorage and the engine worker are per test. Files are spread
// across workers; the tests inside one file still run in order on one worker
// (fullyParallel stays false: several files build on earlier steps in the same
// file). The few specs that MEASURE time or memory are the `serial` project:
// one worker, run as their own pass (`pnpm test:e2e` runs `chromium`, then
// `serial`; CI gives them their own job) so other workers never skew them. Not
// a `dependencies` edge: with --shard that re-runs the parallel project's
// dependencies in every shard, and a red parallel test would skip them.
// Three workers: on a 4-core, 16 GB machine (a GitHub runner, this repo's
// dev box) four ran the text-rendering specs out of memory and crashed
// renderers; three peaked at 12 GB. Measured: see docs/18-Testing.md.
// An env value is a string: "3" must reach Playwright as 3 ("50%" stays as is).
const WORKERS_ENV = process.env.PW_WORKERS;
const WORKERS = WORKERS_ENV ? (WORKERS_ENV.endsWith("%") ? WORKERS_ENV : Number(WORKERS_ENV)) : 3;
const SERIAL_SPECS = SERIAL_SPEC_FILES.map((f: string) => `**/${f}`); // the list: scripts/gate/rules.mjs
const JSON_REPORT = process.env.PW_JSON_REPORT ?? "test-results/e2e-report.json";
const IGNORED = ["**/sw/**", "**/archive/**", "**/boot-no-keys.spec.ts"];

// A sandbox whose preinstalled Chromium is not the revision this Playwright
// pins can point at it; unset everywhere else.
const launchOptions = process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {};

export default defineConfig({
  testDir: "./e2e",
  // e2e/sw/* needs a DIFFERENT build (VITE_ENABLE_SW=1) and runs under its
  // own harness: playwright.sw.config.ts (pnpm run test:e2e:sw). This
  // default harness builds WITHOUT the flag, which is itself part of the
  // gate — e2e/no-sw-default.spec.ts pins that a default build never
  // registers a service worker.
  //
  // e2e/archive/* are one-off sweeps (a release's QC slice, a PR sweep): kept
  // to read and to re-run by hand with `--config` pointed at them, never part
  // of the suite. boot-no-keys needs a build with NO keys and runs under
  // playwright.nokeys.config.ts.
  //
  // Everything else in e2e/ runs, in CI too: the CI step runs this config
  // over the WHOLE directory, so a new spec is in the net the moment it lands
  // (Night 10-07 — 23 of 49 had been left out of a hand-kept list).
  testIgnore: IGNORED,
  // Fails the run if the served build names a real Convex host, or if a spec
  // bypasses the guarded `test` (e2e/guard/).
  globalSetup: "./e2e/guard/global-setup.ts",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: WORKERS,
  // `list` for people; JSON beside it feeds scripts/gate/timing-report.mjs (the
  // 20 slowest tests). CI adds the blob reporter to merge shards.
  reporter: process.env.CI
    ? [["list"], ["json", { outputFile: JSON_REPORT }], ["blob"]]
    : [["list"], ["json", { outputFile: JSON_REPORT }]],
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: BASE_URL,
    // With retries at 0 this records nothing, which is deliberate: tracing
    // every test costs a large share of the CPU on the green path. Re-run a
    // failure with PW_TRACE=on (or --trace on) to get one.
    trace: (process.env.PW_TRACE as "on" | undefined) ?? "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      testIgnore: [...IGNORED, ...SERIAL_SPECS],
      use: { ...devices["Desktop Chrome"], launchOptions },
    },
    {
      name: "serial",
      testMatch: SERIAL_SPECS,
      workers: 1,
      use: { ...devices["Desktop Chrome"], launchOptions },
    },
  ],
  webServer: {
    command: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/gate/e2e-server.mjs ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 600_000, // a cold WASM build is minutes; a warm start is ~1 s
  },
});
