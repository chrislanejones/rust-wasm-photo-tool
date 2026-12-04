#!/usr/bin/env node
// Change classifier: what changed, which lane it is, and what must run.
//
//   node scripts/gate/classify.mjs                 human summary
//   node scripts/gate/classify.mjs --json          the plan as JSON
//   node scripts/gate/classify.mjs --github-output write the plan to $GITHUB_OUTPUT (CI)
//   --base <ref>   compare against <ref> (default: $GATE_BASE, origin/master, master)
//   --full         force L3
//   --files a b …  classify these paths instead of asking git (benchmarks, tests)
//
// The changed set is the UNION of: commits on this branch since the merge-base
// with the target, staged changes, unstaged changes and untracked files. The
// lane is the highest of any file's lane (scripts/gate/rules.mjs); unknown
// paths are L3. Browser specs come from explicit area mappings, from the
// data-testid / aria-label strings the changed files carry, and from changed
// specs themselves — never from a keyword guess alone.
import { existsSync, readdirSync, readFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, git } from "./fingerprint.mjs";
import {
  AREAS,
  ENGINE_BASELINE_SPECS,
  LANES,
  LANE_RULES,
  SERIAL_SPECS,
  SMOKE_SPEC,
  globRe,
  matches,
} from "./rules.mjs";

const RANK = { none: -1, L0: 0, L1: 1, L2: 2, L3: 3 };
const maxLane = (a, b) => (RANK[a] >= RANK[b] ? a : b);

// ── What changed ─────────────────────────────────────────────────────────────
export function resolveBase(explicit) {
  const candidates = [explicit, process.env.GATE_BASE, "origin/master", "master"].filter(Boolean);
  for (const ref of candidates) {
    try {
      git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
      const mergeBase = git(["merge-base", ref, "HEAD"]).trim();
      return { ref, mergeBase };
    } catch {
      /* try the next */
    }
  }
  return { ref: null, mergeBase: null };
}

const lines = (s) => s.split("\0").filter(Boolean);

export function changedFiles(mergeBase) {
  const sources = new Map();
  const add = (p, src) => sources.set(p, [...(sources.get(p) ?? []), src]);
  if (mergeBase) for (const p of lines(git(["diff", "--name-only", "-z", "--no-renames", mergeBase, "HEAD"]))) add(p, "committed");
  for (const p of lines(git(["diff", "--name-only", "-z", "--no-renames", "--cached"]))) add(p, "staged");
  for (const p of lines(git(["diff", "--name-only", "-z", "--no-renames"]))) add(p, "unstaged");
  for (const p of lines(git(["ls-files", "-z", "-o", "--exclude-standard"]))) add(p, "untracked");
  return sources;
}

// ── Cosmetic detection for UI components ────────────────────────────────────
// A .tsx edit is cosmetic when, with string literals, JSX text, comments and
// lucide icon names masked, the removed and added lines are the same code.
// Lines that compare, store or key on a string are never masked away.
const LOGIC = /===|!==|\bcase\b|localStorage|sessionStorage|\.(get|set)Item\(|\bkey=|data-testid|\bid=|\bhref=|\bswitch\b/;
function lucideNames(src) {
  const out = new Set();
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']lucide-react["']/g))
    for (const n of m[1].split(",")) {
      const name = n.trim().split(/\s+as\s+/).pop();
      if (name) out.add(name);
    }
  return out;
}
function skeleton(line, icons) {
  let s = line.trim();
  if (s === "" || s.startsWith("//") || s.startsWith("*") || s.startsWith("/*") || s.startsWith("{/*")) return null;
  if (/from\s*["']lucide-react["']/.test(s) || /^[A-Za-z0-9_,\s]+,?$/.test(s) && [...s.matchAll(/\w+/g)].every((m) => icons.has(m[0])))
    return "ICON_IMPORT";
  s = s.replace(/\/\/.*$/, "");
  s = s.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\$]|\\.)*`/g, '""');
  if (!/[<>{}=;()[\]]/.test(s)) return "JSX_TEXT"; // a line of JSX copy
  for (const name of icons) s = s.replace(new RegExp(`\\b${name}\\b`, "g"), "ICON");
  return s.replace(/\s+/g, " ");
}
export function isCosmeticDiff(path, mergeBase) {
  if (!path.endsWith(".tsx") || !existsSync(join(ROOT, path))) return false;
  let diff;
  try {
    diff = git(["diff", "-U0", "--no-color", mergeBase ?? "HEAD", "--", path]);
  } catch {
    return false;
  }
  if (!diff.trim()) return false; // untracked: a new component is never cosmetic
  let before = "";
  try {
    before = git(["show", `${mergeBase ?? "HEAD"}:${path}`], { stdio: ["ignore", "pipe", "ignore"] }); // absent in base: new file
  } catch {
    return false; // new file
  }
  const icons = new Set([...lucideNames(before), ...lucideNames(readFileSync(join(ROOT, path), "utf8"))]);
  const removed = [];
  const added = [];
  for (const l of diff.split("\n")) {
    if (l.startsWith("---") || l.startsWith("+++")) continue;
    if (l.startsWith("-")) removed.push(l.slice(1));
    else if (l.startsWith("+")) added.push(l.slice(1));
  }
  if (removed.length + added.length === 0) return false;
  if ([...removed, ...added].some((l) => LOGIC.test(l))) return false;
  const bag = (ls) => ls.map((l) => skeleton(l, icons)).filter((s) => s !== null && s !== "ICON_IMPORT").sort();
  const [r, a] = [bag(removed), bag(added)];
  // JSX copy lines may be added or removed freely; code lines must pair up.
  const code = (b) => b.filter((s) => s !== "JSX_TEXT");
  return JSON.stringify(code(r)) === JSON.stringify(code(a));
}

// ── Specs ────────────────────────────────────────────────────────────────────
let specList;
function allSpecs() {
  if (specList) return specList;
  const walk = (dir, rel = "") =>
    readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((d) => {
      const r = rel ? `${rel}/${d.name}` : d.name;
      if (d.isDirectory()) return ["sw", "archive", "guard", "fixtures"].includes(d.name) ? [] : walk(`${dir}/${d.name}`, r);
      return d.name.endsWith(".spec.ts") && d.name !== "boot-no-keys.spec.ts" ? [r] : [];
    });
  specList = walk("e2e");
  return specList;
}
const expandSpecs = (globs) => allSpecs().filter((s) => globs.some((g) => globRe(g).test(s)));

/** Specs that mention a data-testid / aria-label string the file defines. */
function specsByUiStrings(path, mergeBase) {
  if (!/^app\/src\/.*\.tsx?$/.test(path)) return [];
  const texts = [];
  if (existsSync(join(ROOT, path))) texts.push(readFileSync(join(ROOT, path), "utf8"));
  try {
    texts.push(git(["show", `${mergeBase ?? "HEAD"}:${path}`], { stdio: ["ignore", "pipe", "ignore"] }));
  } catch {
    /* new file */
  }
  const keys = new Set();
  for (const t of texts)
    for (const m of t.matchAll(/(?:data-testid|aria-label)=\{?["'`]([^"'`{}$]{4,})["'`]/g)) keys.add(m[1]);
  if (keys.size === 0) return [];
  const hits = [];
  for (const spec of allSpecs()) {
    const body = readFileSync(join(ROOT, "e2e", spec), "utf8");
    for (const k of keys)
      if (body.includes(`"${k}"`) || body.includes(`'${k}'`) || body.includes(`\`${k}\``)) {
        hits.push(spec);
        break;
      }
  }
  return hits;
}

// ── Classify ─────────────────────────────────────────────────────────────────
export function laneOf(path) {
  for (const r of LANE_RULES) if (matches(path, r.paths)) return { lane: r.lane, why: r.why };
  return { lane: "L3", why: "unknown path (escalated)" };
}

export function classify({ base, full = false, files: given } = {}) {
  const { ref, mergeBase } = resolveBase(base);
  const sources = given ? new Map(given.map((p) => [p, ["given"]])) : changedFiles(mergeBase);
  const files = [...sources.keys()].sort();
  const perFile = [];
  let lane = files.length ? "L0" : "none";
  const areas = new Set();
  const specs = new Set();
  for (const path of files) {
    let { lane: l, why } = laneOf(path);
    if (l === "L1" && /^app\/src\/(components|features)\/.*\.tsx$/.test(path) && !/\.test\.tsx$/.test(path) && isCosmeticDiff(path, mergeBase)) {
      l = "L0";
      why = "copy / className / icon only";
    }
    perFile.push({ path, lane: l, why, sources: sources.get(path) });
    lane = maxLane(lane, l);
    for (const a of AREAS)
      if (matches(path, a.paths)) {
        areas.add(a.area);
        for (const s of expandSpecs(a.specs)) specs.add(s);
      }
    if (/^e2e\/.*\.spec\.ts$/.test(path) && existsSync(join(ROOT, path))) specs.add(path.slice("e2e/".length));
    for (const s of specsByUiStrings(path, mergeBase)) specs.add(s);
  }
  if (full) lane = "L3";
  return { base: ref, mergeBase, lane, files: perFile, areas: [...areas], specs: [...specs].sort() };
}

// ── Plan ─────────────────────────────────────────────────────────────────────
const is = (re) => (f) => re.test(f.path);
export function plan(c) {
  const L = RANK[c.lane];
  const f = c.files;
  const any = (re) => f.some(is(re));
  const rust = L >= 3 || any(/^(src|tests|benches)\/|^Cargo\.|^rust-toolchain|^\.cargo\//);
  const appTs = f.filter(is(/^(app|shared)\/.*\.(ts|tsx)$/)).map((x) => x.path);
  const code = f.some((x) => !/\.md$|^docs\/|^LICENSE$|^\.design-sync\//.test(x.path));
  const lintable = f
    .filter(is(/^(app\/src|marketing\/src|marketing\/scripts)\/.*\.(ts|tsx|js|mjs)$|^eslint\.config\.mjs$/))
    .filter((x) => existsSync(join(ROOT, x.path)))
    .map((x) => x.path);

  let e2e = { mode: "none", specs: [] };
  if (L >= 3) e2e = { mode: "full", specs: [] };
  else if (L >= 1) {
    const s = new Set(c.specs);
    if (L >= 2) for (const b of ENGINE_BASELINE_SPECS) s.add(b);
    s.add(SMOKE_SPEC);
    e2e = { mode: "focused", specs: [...s].sort() };
  } else if (c.areas.includes("Theme & accessibility")) {
    // L0 visual validation: only the contrast checks, only for theme files.
    e2e = { mode: "focused", specs: c.specs };
  }

  let unit = "none";
  if (L >= 3 || (L >= 2 && rust)) unit = "full";
  else if (appTs.length) unit = "related";

  const tsc = L >= 3 || rust || appTs.length > 0;
  // The bundle is built when a browser runs, at L3 (its CSS-warning check),
  // or when anything the bundle is made of changed.
  const appBuild = L >= 3 || e2e.mode !== "none" || any(/^(app|shared)\//);
  return {
    lane: c.lane,
    laneName: LANES[c.lane]?.name ?? "No changes",
    tsc,
    eslint: L >= 3 ? "all" : lintable,
    guardrails: L >= 3 || (code && f.length > 0),
    unit,
    relatedFiles: appTs.filter((p) => existsSync(join(ROOT, p))),
    rust,
    // pkg/ is needed to build the bundle, to run unit tests that import it,
    // and by every browser run.
    wasm: rust || appBuild || unit !== "none",
    appBuild,
    e2e,
    serialSpecs: e2e.specs.filter((s) => SERIAL_SPECS.includes(s)),
    convex: L >= 3 || any(/^convex\//),
    marketing: L >= 3 || any(/^marketing\//),
    release: L >= 3,
  };
}

// ── CLI ──────────────────────────────────────────────────────────────────────
function parseArgs(argv) {
  const o = { json: false, gh: false, full: false, base: undefined, files: undefined };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") o.json = true;
    else if (a === "--github-output") o.gh = true;
    else if (a === "--full") o.full = true;
    else if (a === "--base") o.base = argv[++i];
    else if (a === "--files") o.files = argv.slice(i + 1).filter(Boolean), (i = argv.length);
  }
  return o;
}

export function describe(c, p) {
  const out = [];
  out.push(`Lane: ${c.lane === "none" ? "— (no changes)" : `${c.lane} — ${p.laneName}`}`);
  out.push(`Changed files: ${c.files.length}${c.base ? `  (vs ${c.base} @ ${c.mergeBase?.slice(0, 8)})` : ""}`);
  if (c.areas.length) out.push(`Area: ${c.areas.join(", ")}`);
  const top = c.files.filter((x) => x.lane === c.lane).slice(0, 6);
  for (const x of top) out.push(`  ${x.lane} ${x.path}  (${x.why})`);
  if (c.files.filter((x) => x.lane === c.lane).length > top.length) out.push(`  … and more at ${c.lane}`);
  return out.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const o = parseArgs(process.argv.slice(2));
  const c = classify(o);
  const p = plan(c);
  if (o.gh) {
    const out = process.env.GITHUB_OUTPUT;
    const kv = {
      lane: c.lane,
      tsc: p.tsc,
      guardrails: p.guardrails,
      rust: p.rust,
      wasm: p.wasm,
      unit: p.unit,
      e2e: p.e2e.mode,
      app_build: p.appBuild,
      // Full runs are split across runners; a focused run is one job.
      shards: JSON.stringify(p.e2e.mode === "full" ? [1, 2, 3, 4] : [1]),
      serial_specs: p.serialSpecs.map((s) => `e2e/${s}`).join(" "),
      specs: p.e2e.specs.map((s) => `e2e/${s}`).join(" "),
      related: p.relatedFiles.join(" "),
      eslint: Array.isArray(p.eslint) ? p.eslint.join(" ") : p.eslint,
      convex: p.convex,
      marketing: p.marketing,
      release: p.release,
    };
    const body = Object.entries(kv).map(([k, v]) => `${k}=${v}`).join("\n") + "\n";
    if (out) appendFileSync(out, body);
    process.stdout.write(body);
    if (process.env.GITHUB_STEP_SUMMARY)
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Validation lane\n\n\`\`\`\n${describe(c, p)}\n\`\`\`\n`);
  } else if (o.json) console.log(JSON.stringify({ classification: c, plan: p }, null, 2));
  else {
    console.log(describe(c, p));
    console.log(`\nPlan: tsc=${p.tsc} eslint=${Array.isArray(p.eslint) ? p.eslint.length + " files" : p.eslint} unit=${p.unit} rust=${p.rust} wasm=${p.wasm} e2e=${p.e2e.mode}${p.e2e.specs.length ? ` (${p.e2e.specs.join(", ")})` : ""}`);
  }
}
