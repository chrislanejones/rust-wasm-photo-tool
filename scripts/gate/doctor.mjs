#!/usr/bin/env node
// pnpm doctor — is this machine set up to run the gate? Prints one line per
// prerequisite and the fix for each that is missing. Changes nothing.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./fingerprint.mjs";
import { appStatus, demoEnv, wasmStatus } from "./artifacts.mjs";

const sh = (cmd, args) => {
  try {
    return execFileSync(cmd, args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  } catch {
    return null;
  }
};
let bad = 0;
const row = (ok, what, detail, fix) => {
  if (!ok) bad++;
  console.log(`${ok ? "✓" : "✗"} ${what.padEnd(22)} ${detail}${!ok && fix ? `\n    fix: ${fix}` : ""}`);
};
const warn = (what, detail, fix) => console.log(`! ${what.padEnd(22)} ${detail}${fix ? `\n    note: ${fix}` : ""}`);

const node = process.versions.node;
row(Number(node.split(".")[0]) >= 22, "node", node, "Node 22+ (CI uses 24)");
const pkgMgr = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).packageManager?.split("@")[1];
const pnpm = sh("pnpm", ["--version"]);
row(pnpm === pkgMgr, "pnpm", pnpm ?? "missing", `corepack enable && corepack prepare pnpm@${pkgMgr} --activate`);
row(existsSync(join(ROOT, "node_modules")), "node_modules", existsSync(join(ROOT, "node_modules")) ? "installed" : "missing", "pnpm install");

const pin = readFileSync(join(ROOT, "rust-toolchain.toml"), "utf8").match(/channel\s*=\s*"([^"]+)"/)?.[1];
const rustc = sh("rustc", ["--version"])?.split(" ")[1];
row(rustc === pin, "rustc", rustc ?? "missing", `rustup show (pinned ${pin} by rust-toolchain.toml)`);
const wp = sh("wasm-pack", ["--version"])?.split(" ")[1];
const wpPin = readFileSync(join(ROOT, "scripts", "build-wasm.sh"), "utf8").match(/WASM_PACK_VERSION="([^"]+)"/)?.[1];
row(wp === wpPin, "wasm-pack", wp ?? "missing", `cargo install wasm-pack --version ${wpPin} --locked`);
const rg = sh("rg", ["--version"])?.split("\n")[0];
row(!!rg, "ripgrep", rg ?? "missing", "install ripgrep (guardrails needs the real binary)");

const pw = sh("pnpm", ["exec", "playwright", "--version"]);
row(!!pw, "playwright", pw ?? "missing", "pnpm install");
if (pw && !process.env.PW_CHROMIUM_PATH) {
  const dry = sh("pnpm", ["exec", "playwright", "install", "--dry-run", "chromium"]) ?? "";
  const loc = dry.match(/Install location:\s*(\S+)/)?.[1];
  row(!loc || existsSync(loc), "chromium", loc ?? "unknown", "pnpm exec playwright install chromium (or set PW_CHROMIUM_PATH)");
} else if (process.env.PW_CHROMIUM_PATH) row(existsSync(process.env.PW_CHROMIUM_PATH), "chromium", `PW_CHROMIUM_PATH=${process.env.PW_CHROMIUM_PATH}`);

const hooks = sh("git", ["config", "--get", "core.hooksPath"]);
if (hooks !== ".githooks") warn("git hooks", "not enabled", "git config core.hooksPath .githooks (optional; `pnpm gate` covers the same checks)");
else row(true, "git hooks", ".githooks");

const base = sh("git", ["rev-parse", "--verify", "--quiet", "origin/master"]);
row(!!base, "origin/master", base ? base.slice(0, 8) : "missing", "git fetch origin master (the gate diffs against it)");
if (base) {
  const behind = sh("git", ["rev-list", "--count", "HEAD..origin/master"]);
  if (Number(behind) > 0) warn("branch", `${behind} commit(s) behind origin/master`, "rebase or merge before trusting a lane");
}

const w = wasmStatus();
console.log(`${w.current ? "✓" : "·"} ${"pkg/ (WASM)".padEnd(22)} ${w.current ? "current — will be reused" : "will be built on the next gate/e2e run"}`);
const a = appStatus(await demoEnv());
console.log(`${a.current ? "✓" : "·"} ${"www-dist/ (e2e bundle)".padEnd(22)} ${a.current ? "current — will be reused" : "will be built on the next browser run"}`);
console.log(bad ? `\n${bad} problem(s).` : "\nReady: `pnpm gate`.");
process.exit(bad ? 1 : 0);
