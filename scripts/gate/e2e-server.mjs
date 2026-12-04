#!/usr/bin/env node
// The default Playwright harness's web server (playwright.config.ts → webServer).
//
//   preview mode (default)  production bundle with the placeholder backend,
//                           served by `vite preview`. pkg/ and www-dist/ are
//                           REUSED when their inputs are unchanged
//                           (scripts/gate/artifacts.mjs), so a second run of
//                           any spec starts the server in ~1 s instead of
//                           rebuilding the engine and the app.
//   dev mode (PW_SERVER=dev) the Vite dev server with the same env, for
//                           iterating on one spec with hot reload. Not a gate:
//                           the gate and CI always test the production bundle.
//
//   prebuilt (IH_E2E_PREBUILT=1) CI's browser jobs: pkg/ and www-dist/ were
//                           built ONCE by the build job of the same run and
//                           downloaded; serve them as they are. Refuses to
//                           start if either is missing rather than building.
//
// Usage: node scripts/gate/e2e-server.mjs <port>
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./fingerprint.mjs";
import { demoEnv, ensureApp, ensureWasm } from "./artifacts.mjs";

const port = process.argv[2];
if (!port) {
  console.error("usage: e2e-server.mjs <port>");
  process.exit(2);
}
const env = await demoEnv();
const dev = process.env.PW_SERVER === "dev";

let args;
if (process.env.IH_E2E_PREBUILT === "1") {
  for (const f of ["pkg/stamp_tool_bg.wasm", "www-dist/index.html"])
    if (!existsSync(join(ROOT, f))) {
      console.error(`IH_E2E_PREBUILT=1 but ${f} is missing: the build artifact did not arrive.`);
      process.exit(1);
    }
  args = ["--filter", "stamp-tool", "exec", "vite", "preview", "--port", port, "--strictPort"];
} else if (dev) {
  ensureWasm();
  args = ["--filter", "stamp-tool", "exec", "vite", "--port", port, "--strictPort"];
} else {
  ensureApp(env);
  args = ["--filter", "stamp-tool", "exec", "vite", "preview", "--port", port, "--strictPort"];
}
const child = spawn("pnpm", args, { cwd: ROOT, stdio: "inherit", env: { ...process.env, ...env } });
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
child.on("exit", (code) => process.exit(code ?? 1));
