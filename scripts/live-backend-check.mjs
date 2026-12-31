#!/usr/bin/env node
// Does the LIVE editor talk to the Convex deployment CI deploys to?
//
// WHY THIS EXISTS. `convex-deploy-check.mjs` proves the functions landed on the
// deployment the key belongs to. Nothing proved that anyone uses it. CI deployed
// every merge to `pastel-alligator-180` while the live editor stayed on
// `brave-ant-608`, so #776 and #782 were reported live with every check green
// and reached no signed-in user (found 12-30-2026).
//
// It reads the address out of the JavaScript the site serves, because the
// address is a Vercel build variable: the repo cannot say what it is.
//
//   node scripts/live-backend-check.mjs --expect-deployment <url> [--warn]
//
// Exit 0 when the live editor uses <url>. On a different one, exit 1, or with
// --warn an annotation and exit 0. Not being able to tell is always exit 1: a
// check that passes when it read nothing is no check.
//
// SENTINEL_SITE aims it at another host, as it does deploy-sentinel.sh.
import { pathToFileURL } from "node:url";

const SITE = process.env.SENTINEL_SITE || "https://edit.imagehorse.app";

/** Addresses in the Convex client's own error messages ("requires a URL like
 *  'https://happy-otter-123.convex.cloud'"), bundled with every build. The
 *  sentinel job installs nothing, so they are listed here; the test reads the
 *  installed package and fails if an upgrade adds one. */
export const LIBRARY_EXAMPLES = ["happy-animal-123", "happy-otter-123", "small-mouse-123"];

/** Every Convex deployment named in `text`, without the library's examples. */
export function deploymentsIn(text) {
  const names = [...text.matchAll(/https?:\/\/([a-z0-9-]+)\.convex\.cloud/g)].map((m) => m[1]);
  return [...new Set(names)].filter((n) => !LIBRARY_EXAMPLES.includes(n)).sort();
}

/** The scripts index.html loads up front: the entry and its preloads. The
 *  Convex provider wraps the app, so its address is always in one of them. If
 *  that ever changes, nothing is found and the check fails. */
export function scriptsIn(html, base) {
  const refs = [...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((m) => new URL(m[1], base));
  return [...new Set(refs.filter((u) => u.origin === new URL(base).origin).map((u) => u.href))];
}

async function read(url) {
  let why;
  for (const wait of [0, 5000, 10000]) {
    if (wait) await new Promise((r) => setTimeout(r, wait));
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (res.ok) return await res.text();
      why = `HTTP ${res.status}`;
    } catch (err) {
      why = String(err?.cause?.message ?? err?.message ?? err);
    }
  }
  throw new Error(`could not fetch ${url}: ${why}`);
}

async function main(argv) {
  const at = argv.indexOf("--expect-deployment");
  const expected = at === -1 ? undefined : /^https:\/\/([a-z0-9-]+)\.convex\.cloud$/.exec(argv[at + 1] ?? "")?.[1];
  if (!expected) {
    console.error("usage: live-backend-check.mjs --expect-deployment https://<name>.convex.cloud [--warn]");
    return 2;
  }

  let live;
  try {
    const scripts = scriptsIn(await read(`${SITE}/`), `${SITE}/`);
    live = deploymentsIn((await Promise.all(scripts.map(read))).join("\n"));
  } catch (err) {
    console.error(`::error::Cannot tell which Convex deployment the live editor uses: ${err.message}`);
    return 1;
  }
  if (live.length === 0) {
    console.error(`::error::Cannot tell which Convex deployment the live editor uses: no address in the scripts ${SITE} loads.`);
    return 1;
  }

  if (live.length === 1 && live[0] === expected) {
    console.log(`ok  ${SITE} uses ${expected}, the deployment CI deploys to`);
    return 0;
  }
  const level = argv.includes("--warn") ? "warning" : "error";
  console.error(
    `::${level}::The live editor uses ${live.join(" and ")}, but CI deploys Convex to ${expected}. ` +
      "Merged backend changes do not reach users until they are deployed there by hand (docs/12-Deploying.md).",
  );
  return level === "warning" ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2));
}
