import { join } from "node:path";
import base from "../../playwright.config";

// The suite's own config, build and server, pointed at the archived spec:
//   pnpm exec playwright test --config e2e/archive/qc-1224.config.ts qc-1224.spec
// (qc-1224-voice.spec is for the voice branch, not for master)
export default {
  ...base,
  testDir: ".",
  testMatch: /qc-1224(-voice)?\.spec\.ts/,
  testIgnore: [],
  globalSetup: "../guard/global-setup.ts",
  projects: [{ name: "chromium", use: base.projects![0]!.use }],
  webServer: { ...base.webServer, cwd: join(__dirname, "..", "..") },
};
