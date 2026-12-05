#!/usr/bin/env node
// Build reuse for the two expensive artifacts: pkg/ (WASM) and www-dist/ (the
// demo-env production bundle the default Playwright harness serves).
//
//   node scripts/gate/artifacts.mjs wasm         build pkg/ only if its inputs changed
//   node scripts/gate/artifacts.mjs app          build www-dist/ only if its inputs changed
//   node scripts/gate/artifacts.mjs status       print both fingerprints and whether they are current
//
// Each artifact carries a stamp: the fingerprint (scripts/gate/fingerprint.mjs)
// of every input it was built from. Equal stamp → reuse. Anything else →
// rebuild through the ONE build path (scripts/build-wasm.sh, `pnpm run build`),
// so a reused artifact is byte-for-byte what a fresh build would make. CI
// uploads the stamp with the artifact, so a downloaded pkg/ or www-dist/ is
// reused only when it was built from this exact tree.
//
// GATE_NO_CACHE=1 ignores every stamp (release validation builds clean).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { ROOT, appFingerprint, wasmFingerprint } from "./fingerprint.mjs";
import { assertNoPlayground } from "./check-no-playground.mjs";

const WASM_STAMP = join(ROOT, "pkg", ".ih-fingerprint");
const APP_STAMP = join(ROOT, ".cache", "gate", "www-dist.fingerprint");
const noCache = process.env.GATE_NO_CACHE === "1";

// A stamp is "<input fingerprint> <sha256 of the built file>". The second half
// catches a build made OUTSIDE this script (`pnpm build` with the real .env,
// `IH_WASM_FEATURES= pnpm build:wasm`) on top of a stamped artifact: the
// inputs still match, the bytes do not, so it is rebuilt instead of trusted.
const fileSha = (p) => (existsSync(p) ? createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 16) : "none");
const WASM_FILE = join(ROOT, "pkg", "stamp_tool_bg.wasm");
const APP_FILE = join(ROOT, "www-dist", "index.html");
const readStamp = (p, file) => {
  if (!existsSync(p) || !existsSync(file)) return "";
  const [fp, sha] = readFileSync(p, "utf8").trim().split(" ");
  return sha === fileSha(file) ? fp : "";
};
// Quiet (inside the gate): the build's output goes to a log, not the report.
const run = (cmd, args, env, quietLog) => {
  let stdio = "inherit";
  if (quietLog) {
    mkdirSync(dirname(quietLog), { recursive: true });
    const fd = openSync(quietLog, "w");
    stdio = ["ignore", fd, fd];
  }
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio, env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} exited ${r.status}${quietLog ? ` (log: ${quietLog})` : ""}`);
};
const buildLog = (quiet, name) => (quiet ? join(ROOT, ".cache", "gate", "logs", `${name}-build.log`) : undefined);
// A build this process already made: the gate reports it as built, not reused.
let wasmBuiltHere = false;

export function wasmStatus() {
  const want = wasmFingerprint();
  const have = readStamp(WASM_STAMP, WASM_FILE);
  return { want, have, current: !noCache && want === have };
}

/** @returns {"reused"|"built"} */
export function ensureWasm({ quiet = false } = {}) {
  const s = wasmStatus();
  if (s.current) {
    if (!quiet) console.log(`  wasm: ${wasmBuiltHere ? "built earlier in this run" : "reused pkg/ (inputs unchanged"}, ${s.want.slice(0, 12)}${wasmBuiltHere ? "" : ")"}`);
    return wasmBuiltHere ? "built" : "reused";
  }
  console.log(`  wasm: inputs changed (${s.have.slice(0, 12) || "none"} → ${s.want.slice(0, 12)}), building`);
  run("bash", ["scripts/build-wasm.sh"], undefined, buildLog(quiet, "wasm"));
  writeFileSync(WASM_STAMP, `${s.want} ${fileSha(WASM_FILE)}\n`);
  wasmBuiltHere = true;
  return "built";
}

export function appStatus(env) {
  const want = appFingerprint(env);
  const have = readStamp(APP_STAMP, APP_FILE);
  return { want, have, current: !noCache && want === have };
}

/** @param {Record<string,string>} env the VITE_* env the bundle is built with */
export function ensureApp(env, { quiet = false } = {}) {
  ensureWasm({ quiet });
  const s = appStatus(env);
  if (s.current) {
    if (!quiet) console.log(`  app: reused www-dist/ (inputs unchanged, ${s.want.slice(0, 12)})`);
    return "reused";
  }
  console.log(`  app: inputs changed (${s.have.slice(0, 12) || "none"} → ${s.want.slice(0, 12)}), building`);
  // Drop the stamp first: a build that dies halfway must not leave a stamp
  // vouching for a half-written www-dist/.
  mkdirSync(join(ROOT, ".cache", "gate"), { recursive: true });
  writeFileSync(APP_STAMP, "");
  run("pnpm", ["run", "build"], env, buildLog(quiet, "app"));
  // Before the stamp: a bundle carrying the dev playground is never vouched for.
  assertNoPlayground();
  writeFileSync(APP_STAMP, `${s.want} ${fileSha(APP_FILE)}\n`);
  return "built";
}

/** The placeholder-backend env every default-harness build uses (e2e/guard/backend.ts). */
export async function demoEnv() {
  // Parsed from the same `demoEnv()` string playwright.config.ts uses, so there
  // is one source for the placeholder values.
  const { demoEnv: line } = await import("../../e2e/guard/backend.ts");
  return Object.fromEntries([...line().matchAll(/(VITE_\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cmd = process.argv[2];
  if (cmd === "wasm") ensureWasm();
  else if (cmd === "app") ensureApp(await demoEnv());
  else if (cmd === "status") {
    const w = wasmStatus();
    const a = appStatus(await demoEnv());
    console.log(`wasm ${w.current ? "current" : "STALE"}  want ${w.want.slice(0, 12)}  have ${w.have.slice(0, 12) || "-"}`);
    console.log(`app  ${a.current ? "current" : "STALE"}  want ${a.want.slice(0, 12)}  have ${a.have.slice(0, 12) || "-"}`);
  } else {
    console.error("usage: artifacts.mjs wasm|app|status");
    process.exit(2);
  }
}
