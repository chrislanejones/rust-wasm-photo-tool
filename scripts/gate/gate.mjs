#!/usr/bin/env node
// pnpm gate — the one routine validation command.
//
//   pnpm gate            classify the change, run what its lane needs, report
//   pnpm gate --plan     print the lane and the plan, run nothing
//   pnpm gate:full       L3: everything CI runs on master, plus the extra harnesses
//   pnpm release:check   L3 with every cache ignored (clean builds), on a clean tree
//
//   --only static|unit|e2e   one group (check:quick, test:affected, test:e2e:smoke use this)
//   --lane L0..L3            raise the lane (never lowers it)
//   --base <ref>             target branch (default origin/master)
//   --no-cache               ignore recorded passes and artifact stamps
//
// RESULT REUSE. Every check has a fingerprint of exactly what it reads
// (scripts/gate/fingerprint.mjs). A check that already PASSED on the same
// fingerprint is reported "reused" and not run again; anything that changed
// one of its inputs runs it. Failures are never reused, but a re-run on
// identical inputs is flagged: investigate, do not just retry.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { classify, describe, plan as makePlan } from "./classify.mjs";
import { INPUTS, ROOT, hash, treeHash, wasmFingerprint } from "./fingerprint.mjs";
import { demoEnv, ensureApp, ensureWasm, appStatus } from "./artifacts.mjs";

const DIR = join(ROOT, ".cache", "gate");
const LOGS = join(DIR, "logs");
const RESULTS = join(DIR, "results.json");
const HISTORY = join(DIR, "history.jsonl");
mkdirSync(LOGS, { recursive: true });

// ── args ─────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const opt = { plan: false, full: false, release: false, only: null, lane: null, base: undefined, noCache: false, json: false };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--plan") opt.plan = true;
  else if (a === "--full") opt.full = true;
  else if (a === "--release") (opt.release = true), (opt.full = true), (opt.noCache = true);
  else if (a === "--only") opt.only = argv[++i];
  else if (a === "--lane") opt.lane = argv[++i];
  else if (a === "--base") opt.base = argv[++i];
  else if (a === "--no-cache") opt.noCache = true;
  else if (a === "--json") opt.json = true;
  else {
    console.error(`unknown argument: ${a}`);
    process.exit(2);
  }
}
if (opt.noCache) process.env.GATE_NO_CACHE = "1";

const c = classify({ base: opt.base, full: opt.full });
if (opt.lane && ["L0", "L1", "L2", "L3"].indexOf(opt.lane) > ["L0", "L1", "L2", "L3"].indexOf(c.lane)) c.lane = opt.lane;
const p = makePlan(c);

// ── checks ───────────────────────────────────────────────────────────────────
const results = existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, "utf8")) : {};
const saveResults = () => writeFileSync(RESULTS, JSON.stringify(results, null, 1));
const fmt = (s) => (s >= 60 ? `${Math.floor(s / 60)}m ${Math.round(s % 60)}s` : `${s.toFixed(1)}s`);

const lazy = (fn) => {
  let v;
  return () => (v ??= fn());
};
const fp = {
  unit: lazy(() => treeHash(INPUTS.unit)),
  rust: lazy(() => treeHash(INPUTS.rust)),
  wasm: lazy(() => wasmFingerprint()),
  all: lazy(() => treeHash(["."])),
  e2eSpecs: lazy(() => treeHash(["e2e"])),
};

/** @type {{id:string,label:string,group:string,cmd?:string[],fn?:()=>string,env?:object,inputs:()=>string,parallel?:boolean,alwaysRun?:boolean,before?:()=>void}[]} */
const checks = [];
const add = (ch) => checks.push(ch);

if (p.tsc)
  add({
    id: "tsc",
    label: "TypeScript",
    group: "static",
    parallel: true,
    cmd: ["pnpm", "--filter", "stamp-tool", "exec", "tsc", "-b", "--noEmit"],
    inputs: () => hash(fp.unit(), fp.wasm()),
  });
if (p.eslint === "all" || p.eslint.length)
  add({
    id: "eslint",
    label: p.eslint === "all" ? "ESLint" : `ESLint (${p.eslint.length} file${p.eslint.length === 1 ? "" : "s"})`,
    group: "static",
    parallel: true,
    cmd: p.eslint === "all" ? ["pnpm", "lint"] : ["pnpm", "exec", "eslint", ...p.eslint],
    inputs: () =>
      p.eslint === "all"
        ? hash(fp.all())
        : hash(p.eslint.join(" "), treeHash(p.eslint), treeHash(["eslint.config.mjs", "eslint.config.compiler.mjs", "pnpm-lock.yaml"])),
  });
if (p.guardrails)
  add({
    id: "guardrails",
    label: "Guardrails",
    group: "static",
    parallel: true,
    cmd: ["bash", "scripts/guardrails.sh"],
    inputs: () => hash(fp.all(), c.mergeBase ?? ""),
  });
if (p.unit === "related")
  add({
    id: "vitest-related",
    label: "Affected unit tests",
    group: "unit",
    parallel: true,
    before: () => ensureWasm({ quiet: true }), // some app modules import pkg/
    cmd: ["pnpm", "-C", "app", "exec", "vitest", "related", "--run", "--passWithNoTests", ...p.relatedFiles.map((f) => join(ROOT, f))],
    inputs: () => hash(p.relatedFiles.join(" "), fp.unit(), fp.wasm()),
  });
if (p.unit === "full")
  add({
    id: "vitest",
    label: "Unit tests (all)",
    group: "unit",
    parallel: true,
    before: () => ensureWasm({ quiet: true }),
    cmd: ["pnpm", "-C", "app", "exec", "vitest", "run"],
    inputs: () => hash(fp.unit(), fp.wasm()),
  });
if (p.convex)
  add({
    id: "convex",
    label: "Convex tests + typecheck",
    group: "unit",
    cmd: ["bash", "-c", "pnpm test:convex && pnpm exec tsc --project convex/tsconfig.json"],
    inputs: () => hash(treeHash(["convex", "scripts/convex-deploy-check*", "scripts/live-backend-check*", ".github/workflows/ci.yml", "vitest.config.ts", "pnpm-lock.yaml"]), fp.unit()),
  });
if (p.marketing)
  add({
    id: "marketing",
    label: "Marketing build",
    group: "unit",
    cmd: ["pnpm", "--filter", "photo-horse-marketing", "build"],
    inputs: () => hash(treeHash(["marketing", "pnpm-lock.yaml"])),
  });
// The classifier's own tests (lanes, and no per-feature rows in the L3
// registry files). Every change they can catch is L3, so L3 runs them.
if (p.release)
  add({
    id: "gate-classify",
    label: "Gate classifier tests",
    group: "static",
    parallel: true,
    cmd: ["node", "--test", "scripts/gate/classify.test.mjs"],
    inputs: () => hash(fp.all()),
  });
if (p.rust) {
  add({ id: "cargo-fmt", label: "cargo fmt", group: "rust", cmd: ["cargo", "fmt", "--all", "--check"], inputs: () => fp.rust() });
  add({
    id: "cargo-clippy",
    label: "cargo clippy",
    group: "rust",
    cmd: ["cargo", "clippy", "--all-targets", "--features", "tiles", "--", "-D", "warnings"],
    inputs: () => fp.rust(),
  });
  add({ id: "cargo-test", label: "Rust tests", group: "rust", cmd: ["cargo", "test", "--features", "tiles"], inputs: () => fp.rust() });
}
if (p.wasm)
  add({
    id: "wasm",
    label: "WASM build",
    group: "rust",
    fn: () => ensureWasm(),
    alwaysRun: true, // ensureWasm keeps its own stamp; asking it is ~0.1 s
    inputs: () => fp.wasm(),
  });

const env = await demoEnv();
const appFp = lazy(() => appStatus(env).want);
const pw = ["pnpm", "exec", "playwright", "test"];
if (p.e2e.mode === "focused" && p.e2e.specs.length) {
  const parallelSpecs = p.e2e.specs.filter((s) => !p.serialSpecs.includes(s));
  const label = `Browser: ${parallelSpecs.length} spec${parallelSpecs.length === 1 ? "" : "s"}${parallelSpecs.includes("smoke.spec.ts") ? " incl. smoke" : ""}`;
  if (parallelSpecs.length)
    add({
      id: "e2e-focused",
      label,
      group: "e2e",
      before: () => ensureApp(env, { quiet: true }),
      cmd: [...pw, "--project=chromium", ...parallelSpecs.map((s) => `e2e/${s}`)],
      inputs: () => hash(parallelSpecs.join(" "), appFp(), fp.e2eSpecs(), treeHash(INPUTS.e2eHarness)),
    });
  if (p.serialSpecs.length)
    add({
      id: "e2e-serial",
      label: `Browser: ${p.serialSpecs.length} timing spec(s), alone`,
      group: "e2e",
      before: () => ensureApp(env, { quiet: true }),
      cmd: [...pw, "--project=serial", ...p.serialSpecs.map((s) => `e2e/${s}`)],
      inputs: () => hash(p.serialSpecs.join(" "), appFp(), fp.e2eSpecs(), treeHash(INPUTS.e2eHarness)),
    });
}
if (p.e2e.mode === "full") {
  add({
    id: "e2e-coverage",
    label: "Every spec is in the run",
    group: "e2e",
    cmd: ["node", "scripts/e2e-coverage-check.mjs"],
    inputs: () => hash(fp.e2eSpecs(), treeHash(INPUTS.e2eHarness)),
  });
  add({
    id: "e2e-full",
    label: "Browser: full suite (parallel)",
    group: "e2e",
    before: () => ensureApp(env, { quiet: true }),
    cmd: [...pw, "--project=chromium"],
    inputs: () => hash(appFp(), fp.e2eSpecs(), treeHash(INPUTS.e2eHarness)),
  });
  add({
    id: "e2e-full-serial",
    label: "Browser: timing specs (serial)",
    group: "e2e",
    before: () => ensureApp(env, { quiet: true }),
    cmd: [...pw, "--project=serial"],
    inputs: () => hash(appFp(), fp.e2eSpecs(), treeHash(INPUTS.e2eHarness)),
  });
  add({
    id: "e2e-sw",
    label: "Browser: service worker harness",
    group: "e2e",
    cmd: ["pnpm", "run", "test:e2e:sw"],
    inputs: () => hash(fp.all()),
  });
  add({
    id: "e2e-nokeys",
    label: "Browser: keyless boot",
    group: "e2e",
    cmd: ["pnpm", "run", "test:e2e:nokeys"],
    inputs: () => hash(fp.all()),
  });
  add({
    id: "gate-helper",
    label: "Gate helper + mutation run",
    group: "static",
    cmd: ["bash", "-c", "./scripts/gate-run.test.sh && ./scripts/gate-run.test.sh --prove-red"],
    inputs: () => hash(treeHash(["scripts/gate-run.sh", "scripts/gate-run.test.sh"])),
  });
}

const selected = checks.filter((ch) => !opt.only || ch.group === opt.only);

// ── report header ────────────────────────────────────────────────────────────
const bold = (s) => (process.stdout.isTTY ? `\x1b[1m${s}\x1b[0m` : s);
const color = (code, s) => (process.stdout.isTTY ? `\x1b[${code}m${s}\x1b[0m` : s);
console.log(`\n${bold("IMAGE HORSE — DEVELOPMENT GATE")}\n`);
console.log(describe(c, p).replace(/^/gm, "    "));
console.log("");

if (opt.plan || opt.json) {
  if (opt.json) console.log(JSON.stringify({ classification: c, plan: p, checks: selected.map((x) => x.id) }, null, 2));
  else for (const ch of selected) console.log(`    would run  ${ch.label}`);
  process.exit(0);
}
if (opt.release) {
  const dirty = (await import("./fingerprint.mjs")).git(["status", "--porcelain"]).trim();
  if (dirty) {
    console.log(color(31, "release:check needs a clean working tree (commit or stash first)."));
    process.exit(1);
  }
}

// ── run ──────────────────────────────────────────────────────────────────────
function runCmd(ch) {
  return new Promise((resolve) => {
    const log = join(LOGS, `${ch.id}.log`);
    writeFileSync(log, `$ ${ch.cmd.join(" ")}\n`);
    const env = { ...process.env, ...(ch.env ?? {}), FORCE_COLOR: "0" };
    if (ch.group === "e2e") {
      // The gate has already built (or verified) pkg/ and www-dist/; the web
      // server must not rebuild them a second time under --no-cache.
      delete env.GATE_NO_CACHE;
      // Its own port, so a dev-mode server someone left on 4311 is never
      // what the gate tests.
      env.PW_PORT ??= "4319";
      // As CI sets it: a string, so the config's parsing is exercised locally too.
      env.PW_WORKERS ??= "3";
      // Each browser check keeps its own JSON report where the next run will
      // not clear it (Playwright empties test-results/ on start): `pnpm timing`.
      env.PW_JSON_REPORT = join(ROOT, ".cache", "gate", `${ch.id}.json`);
    }
    const child = spawn(ch.cmd[0], ch.cmd.slice(1), {
      cwd: ROOT,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    child.stdout.on("data", (d) => appendFileSync(log, d));
    child.stderr.on("data", (d) => appendFileSync(log, d));
    child.on("close", (code) => resolve({ ok: code === 0, log }));
  });
}

async function runCheck(ch) {
  const key = ch.inputs();
  const prev = results[ch.id];
  if (!opt.noCache && !ch.alwaysRun && prev?.ok && prev.fp === key) return { ch, status: "reused", secs: 0, prevSecs: prev.secs };
  const sameInputsFailed = prev && !prev.ok && prev.fp === key;
  const t0 = performance.now();
  let r;
  try {
    ch.before?.();
    if (ch.fn) {
      const what = ch.fn();
      r = { ok: true, note: what };
    } else r = await runCmd(ch);
  } catch (e) {
    r = { ok: false, error: String(e?.message ?? e) };
  }
  const secs = (performance.now() - t0) / 1000;
  results[ch.id] = { fp: key, ok: r.ok, secs, at: new Date().toISOString() };
  appendFileSync(HISTORY, JSON.stringify({ id: ch.id, ok: r.ok, secs, lane: c.lane, at: results[ch.id].at }) + "\n");
  return { ch, status: r.ok ? "pass" : "fail", secs, log: r.log, error: r.error, note: r.note, sameInputsFailed };
}

const t0 = performance.now();
const outcomes = [];
const show = (o) => {
  const name = o.ch.label.padEnd(40);
  if (o.status === "reused") console.log(`    ${color(32, "✓")} ${name} ${color(90, `reused (inputs unchanged)`)}`);
  else if (o.status === "pass") console.log(`    ${color(32, "✓")} ${name} ${fmt(o.secs)}${o.note === "reused" ? color(90, "  (pkg/ reused)") : o.note === "built" ? color(90, "  (pkg/ built this run)") : ""}`);
  else console.log(`    ${color(31, "✗")} ${name} ${fmt(o.secs)}`);
};
// Independent static/unit checks run side by side; Rust and the browser run
// one at a time (they each want every core).
const groups = ["static", "unit", "rust", "e2e"];
let failed = false;
for (const g of groups) {
  const inGroup = selected.filter((ch) => ch.group === g);
  if (!inGroup.length) continue;
  const par = inGroup.filter((ch) => ch.parallel);
  const seq = inGroup.filter((ch) => !ch.parallel);
  const rs = await Promise.all(par.map(runCheck));
  rs.forEach(show);
  outcomes.push(...rs);
  for (const ch of seq) {
    // Do not start the browser on a tree that already failed a cheaper check.
    if (failed && g === "e2e") {
      console.log(`    ${color(33, "-")} ${ch.label.padEnd(40)} skipped (an earlier check failed)`);
      continue;
    }
    const o = await runCheck(ch);
    show(o);
    outcomes.push(o);
    if (o.status === "fail") failed = true;
  }
  if (rs.some((o) => o.status === "fail")) failed = true;
  saveResults();
}
saveResults();

// ── report footer ────────────────────────────────────────────────────────────
const L = ["L0", "L1", "L2", "L3"].indexOf(c.lane);
console.log("");
if (!opt.only) {
  console.log(`    WASM build: ${p.wasm ? "required" : "Not required"}`);
  console.log(`    Full E2E: ${p.e2e.mode === "full" ? "required" : "Not required"}`);
  console.log(`    Release QC: ${L >= 3 ? "at release (pnpm release:check)" : "Not required"}`);
  console.log(`    ADR: ${L >= 3 ? "only if this changes a recorded decision" : "Not required"}`);
  console.log("");
}
const total = (performance.now() - t0) / 1000;
const bad = outcomes.filter((o) => o.status === "fail");
for (const o of bad) {
  console.log(color(31, `── ${o.ch.label} failed ──`));
  if (o.sameInputsFailed) console.log(color(33, "   These exact inputs failed last time too. Investigate before re-running."));
  if (o.error) console.log(`   ${o.error}`);
  if (o.log) {
    const tail = readFileSync(o.log, "utf8").trimEnd().split("\n").slice(-30).join("\n");
    console.log(tail.replace(/^/gm, "   "));
    console.log(`   full log: ${o.log.replace(ROOT + "/", "")}`);
  }
}
// A passing check's output stays in its log, except what it marked as a warning.
for (const o of outcomes.filter((o) => o.status !== "fail" && o.ch.cmd)) {
  const log = join(LOGS, `${o.ch.id}.log`);
  const warnings = existsSync(log) ? readFileSync(log, "utf8").match(/^WARN .*$/gm) : null;
  if (warnings) console.log(`${color(33, warnings.map((w) => `    ${w}`).join("\n"))}\n`);
}
const reused = outcomes.filter((o) => o.status === "reused").length;
if (c.lane === "none" && !opt.full) console.log(`${bold("PASS")} — nothing changed against ${c.base ?? "the target"}`);
else if (bad.length) console.log(`${color(31, bold("FAIL"))} — ${fmt(total)} (${bad.length} failed)`);
else console.log(`${color(32, bold("PASS"))} — ${fmt(total)}${reused ? ` (${reused} reused)` : ""}`);
process.exit(bad.length ? 1 : 0);
