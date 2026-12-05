// Content fingerprints for build reuse and check-result reuse.
//
// One definition of "the inputs of X", used by the gate, the E2E server and CI.
// A fingerprint is a sha256 over (path, git blob hash) for every file in a set
// of pathspecs, taken from the INDEX for clean files and from the WORKING TREE
// for modified, untracked and deleted ones — so staged, unstaged and untracked
// edits all move it, and a clean CI checkout hashes exactly what was committed.
//
// Pinned tool versions are read from the repo files that pin them
// (rust-toolchain.toml, scripts/build-wasm.sh), which are themselves inputs,
// so a toolchain bump invalidates every artifact built with the old one
// without needing the tool installed to ask it.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export function git(args, opts = {}) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 256 << 20, ...opts });
}

/** sha256 over every file the pathspecs select, index + working tree. */
export function treeHash(pathspecs) {
  const entries = new Map();
  for (const rec of git(["ls-files", "-s", "-z", "--", ...pathspecs]).split("\0")) {
    if (!rec) continue;
    const tab = rec.indexOf("\t");
    entries.set(rec.slice(tab + 1), rec.slice(0, tab).split(" ")[1]);
  }
  const dirty = [
    ...new Set(git(["ls-files", "-z", "-m", "-o", "--exclude-standard", "--", ...pathspecs]).split("\0").filter(Boolean)),
  ];
  const present = [];
  for (const p of dirty) {
    if (existsSync(join(ROOT, p))) present.push(p);
    else entries.delete(p);
  }
  if (present.length > 0) {
    const hashes = git(["hash-object", "--stdin-paths"], { input: present.join("\n") }).trim().split("\n");
    present.forEach((p, i) => entries.set(p, hashes[i]));
  }
  const h = createHash("sha256");
  for (const [p, v] of [...entries].sort((a, b) => (a[0] < b[0] ? -1 : 1))) h.update(`${p}\0${v}\n`);
  return h.digest("hex");
}

export const hash = (...parts) => createHash("sha256").update(parts.join("\n")).digest("hex").slice(0, 32);

// ── Input sets ────────────────────────────────────────────────────────────────
// Over-inclusion costs a rebuild; under-inclusion serves a stale artifact. When
// unsure, include.
export const INPUTS = {
  // Everything that can change the bytes of pkg/: the crate, its lockfile, the
  // pinned rustc, the rustflags (.cargo/config.toml) and the pinned
  // wasm-pack/binaryen (named in build-wasm.sh).
  wasm: ["src", "Cargo.toml", "Cargo.lock", "rust-toolchain.toml", ".cargo", "scripts/build-wasm.sh"],
  // Native Rust tests and lints see the integration tests and benches too.
  rust: ["src", "tests", "benches", "Cargo.toml", "Cargo.lock", "rust-toolchain.toml", ".cargo"],
  // The editor bundle. Test files are not bundled, so editing a test never
  // forces a rebuild. convex/ is in because the client imports its generated API.
  app: [
    "app",
    ":(exclude,glob)app/**/*.test.ts",
    ":(exclude,glob)app/**/*.test.tsx",
    ":(exclude,glob)app/**/__fixtures__/**",
    "shared",
    "convex",
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
  ],
  // Unit tests: the app plus its tests and the vitest harness.
  unit: ["app", "shared", "convex", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml"],
  // The browser harness itself.
  // playwright.config.ts reads SERIAL_SPECS from rules.mjs, so it is a harness input.
  e2eHarness: ["e2e/guard", "e2e/fixtures", "playwright.config.ts", "scripts/gate/e2e-server.mjs", "scripts/gate/rules.mjs"],
};

export const WASM_FEATURES = () => process.env.IH_WASM_FEATURES ?? "tiles,patchmatch";

export function wasmFingerprint() {
  return hash("wasm-v1", treeHash(INPUTS.wasm), `features=${WASM_FEATURES()}`);
}

/** The demo-env production build the default Playwright harness serves. */
export function appFingerprint(env) {
  const vite = Object.entries(env)
    .filter(([k]) => k.startsWith("VITE_"))
    .sort()
    .map(([k, v]) => `${k}=${v}`);
  // Vite also reads app/.env* (gitignored, so invisible to treeHash) into the
  // bundle; their contents are inputs too.
  const dotenv = readdirSync(join(ROOT, "app"))
    .filter((n) => n.startsWith(".env"))
    .sort()
    .map((n) => `${n}:${hash(readFileSync(join(ROOT, "app", n), "utf8"))}`);
  return hash(
    "app-v1",
    treeHash(INPUTS.app),
    wasmFingerprint(),
    `node=${process.versions.node.split(".")[0]}`,
    ...vite,
    ...dotenv,
  );
}
