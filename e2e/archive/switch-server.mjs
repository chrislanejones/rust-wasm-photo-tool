// A static server for the SAME-ORIGIN rollback drill (rollback-drill-v19.spec.ts).
//
// Also serves e2e/sw/ (playwright.sw.config.ts), with a third build, `kill`.
//
// Serves one of two production builds on one port, so both builds see the same
// origin and therefore the same IndexedDB: exactly what a Vercel instant
// rollback does to a user's browser. `GET /__drill/root?to=old|new|kill` switches
// which build is served; every other path is a file of the current build, with
// the SPA fallback to index.html that `vite preview` gives. No caching headers,
// so a reload after a switch loads the other build.
//
//   DRILL_NEW_DIST=<www-dist> DRILL_OLD_DIST=<www-dist> DRILL_PORT=4933 node switch-server.mjs
//
// Listens on 127.0.0.1 only.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";

const roots = { new: resolve(process.env.DRILL_NEW_DIST ?? ""), old: resolve(process.env.DRILL_OLD_DIST ?? "") };
if (process.env.DRILL_KILL_DIST) roots.kill = resolve(process.env.DRILL_KILL_DIST);
for (const [k, v] of Object.entries(roots)) {
  if (!v || !(await stat(join(v, "index.html")).catch(() => null))) {
    throw new Error(`DRILL_${k.toUpperCase()}_DIST must be a built www-dist (no index.html in "${v}")`);
  }
}
let current = "new";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
};

// Loopback only (see listen below): the drill is a local test, never a server
// on the network.
createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname === "/__drill/root") {
    const to = url.searchParams.get("to");
    if (to !== null && Object.hasOwn(roots, to)) current = to;
    res.writeHead(200, { "content-type": "text/plain", "cache-control": "no-store" });
    return res.end(current);
  }
  const root = roots[current];
  let path;
  try {
    path = decodeURIComponent(url.pathname);
  } catch {
    // A malformed escape ("/%") throws; uncaught, it would kill the server.
    res.writeHead(400);
    return res.end();
  }
  let file = normalize(join(root, path));
  // The root itself or a path INSIDE it: a bare prefix test would let
  // "/..%2fwww-dist-old/x" reach a sibling directory whose name starts with
  // the root's.
  if (file !== root && !file.startsWith(root + sep)) {
    res.writeHead(403);
    return res.end();
  }
  const s = await stat(file).catch(() => null);
  // A missing FILE is a 404, as `vite preview` answers; only a route (no
  // extension) falls back to the SPA's index.html.
  // DRILL_SPA_200: index.html with a 200 for those too, as Vercel's rewrite does.
  if (!s && extname(url.pathname) && !process.env.DRILL_SPA_200) {
    res.writeHead(404, { "cache-control": "no-store" });
    return res.end();
  }
  if (!s || s.isDirectory()) file = s?.isDirectory() && url.pathname !== "/" ? join(file, "index.html") : join(root, "index.html");
  const body = await readFile(file).catch(() => readFile(join(root, "index.html")));
  res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
  res.end(body);
}).listen(Number(process.env.DRILL_PORT ?? 4933), "127.0.0.1");
