#!/usr/bin/env node
// Where the validation time goes.
//
//   pnpm timing                       last local e2e run + the gate's check history
//   node scripts/gate/timing-report.mjs <playwright-json>   (CI: the merged shard report)
//
// Prints markdown: the 20 slowest browser tests, the slowest spec files, the
// suite's total test time against its wall time (the parallel speed-up), and,
// locally, the most expensive gate checks from .cache/gate/history.jsonl.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./fingerprint.mjs";

const fmt = (ms) => (ms >= 60_000 ? `${(ms / 60_000).toFixed(1)} min` : `${(ms / 1000).toFixed(1)} s`);
// Default: the newest browser report, the gate's (.cache/gate/e2e-*.json)
// or a plain `playwright test` run's.
const newest = () => {
  const dir = join(ROOT, ".cache", "gate");
  const found = [join(ROOT, "test-results", "e2e-report.json")];
  if (existsSync(dir)) for (const f of readdirSync(dir)) if (/^e2e-.*\.json$/.test(f)) found.push(join(dir, f));
  return found.filter(existsSync).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] ?? found[0];
};
const file = process.argv[2] ?? newest();
const out = [];

if (existsSync(file)) {
  const raw = readFileSync(file, "utf8");
  const report = JSON.parse(raw.slice(raw.indexOf("{")));
  const tests = [];
  const walk = (suite, fileName) => {
    const f = suite.file ?? fileName;
    for (const spec of suite.specs ?? [])
      for (const t of spec.tests ?? [])
        for (const r of t.results ?? []) tests.push({ file: f, title: spec.title, ms: r.duration, status: r.status, line: spec.line });
    for (const s of suite.suites ?? []) walk(s, f);
  };
  for (const s of report.suites ?? []) walk(s);
  const sum = tests.reduce((a, t) => a + t.ms, 0);
  const wall = report.stats?.duration ?? 0;
  out.push(`### Browser tests: ${tests.length} results, ${fmt(sum)} of test time${wall ? ` in ${fmt(wall)} wall (${(sum / wall).toFixed(1)}× parallel)` : ""}`);
  out.push("", "| # | Test | Time | Result |", "|---|---|---|---|");
  tests
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 20)
    .forEach((t, i) => out.push(`| ${i + 1} | \`${t.file}:${t.line}\` ${t.title.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").slice(0, 90)} | ${fmt(t.ms)} | ${t.status} |`));
  const byFile = new Map();
  for (const t of tests) byFile.set(t.file, (byFile.get(t.file) ?? 0) + t.ms);
  out.push("", "| Slowest spec files | Time |", "|---|---|");
  [...byFile].sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([f, ms]) => out.push(`| \`${f}\` | ${fmt(ms)} |`));
} else out.push(`_No Playwright JSON report at ${file}._`);

const hist = join(ROOT, ".cache", "gate", "history.jsonl");
if (!process.argv[2] && existsSync(hist)) {
  const rows = readFileSync(hist, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const by = new Map();
  for (const r of rows) {
    const e = by.get(r.id) ?? { n: 0, total: 0, max: 0 };
    e.n++;
    e.total += r.secs;
    e.max = Math.max(e.max, r.secs);
    by.set(r.id, e);
  }
  out.push("", "### Gate checks (local history, runs that executed)", "", "| Check | Runs | Mean | Max |", "|---|---|---|---|");
  [...by].sort((a, b) => b[1].total / b[1].n - a[1].total / a[1].n).forEach(([id, e]) =>
    out.push(`| ${id} | ${e.n} | ${fmt((e.total / e.n) * 1000)} | ${fmt(e.max * 1000)} |`),
  );
}
console.log(out.join("\n"));
