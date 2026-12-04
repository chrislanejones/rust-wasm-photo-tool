// The developer playground (app/playground.html, app/src/dev/) must never
// ship. Vite builds index.html alone, so it doesn't today; this proves it
// against the actual build output instead of trusting the config.
//
//   node scripts/gate/check-no-playground.mjs [dir]   (default: www-dist)
//
// Run by ensureApp() after every app build, so `pnpm gate` and CI's App build
// job both check the bundle they built. Fails on either sign of the
// playground: its page, or the marker isolate.ts sets
// (`__IH_PLAYGROUND__`), which would appear in any bundle that pulled in a
// playground module.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const MARKER = "__IH_PLAYGROUND__";
const TEXT = /\.(html|js|mjs|css|json|map|txt|webmanifest)$/;

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else yield p;
  }
}

/** @returns {string[]} what was found; empty means the build is clean */
export function findPlayground(dir = join(ROOT, "www-dist")) {
  const found = [];
  for (const p of files(dir)) {
    const rel = relative(dir, p);
    if (/playground/i.test(rel)) found.push(`${rel}: a playground file`);
    else if (TEXT.test(p) && readFileSync(p, "utf8").includes(MARKER)) found.push(`${rel}: contains ${MARKER}`);
  }
  return found;
}

export function assertNoPlayground(dir) {
  const found = findPlayground(dir);
  if (found.length) {
    throw new Error(
      `The developer playground reached the production build:\n  ${found.join("\n  ")}\n` +
        "It must stay dev-only (app/playground.html is never a build input).",
    );
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] ? resolve(process.argv[2]) : undefined;
  try {
    assertNoPlayground(dir);
    console.log("check-no-playground: clean (no playground page or marker in the build)");
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
