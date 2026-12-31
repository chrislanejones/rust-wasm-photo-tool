import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { LIBRARY_EXAMPLES, deploymentsIn } from "./live-backend-check.mjs";

const checker = fileURLToPath(new URL("./live-backend-check.mjs", import.meta.url));
const PROD = "https://prod-llama-1.convex.cloud";
const HTML = `<script type="module" crossorigin src="/assets/index-a1.js"></script>
<link rel="modulepreload" href="/assets/vendor-b2.js">`;
const VENDOR = `throw Error("requires a URL like 'https://happy-otter-123.convex.cloud'")`;

/** Run the checker against a local site serving `files`. An unknown path gets
 *  index.html with a 200, as the real host's SPA fallback does. */
async function check(t, files, ...flags) {
  const server = createServer((req, res) => res.end(files[req.url] ?? files["/"]));
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const child = spawn(process.execPath, [checker, "--expect-deployment", PROD, ...flags], {
    env: { ...process.env, SENTINEL_SITE: `http://127.0.0.1:${server.address().port}` },
  });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (out += d));
  const status = await new Promise((r) => child.on("close", r));
  return { status, out };
}

const site = (address) => ({ "/": HTML, "/assets/index-a1.js": `const u="${address}"`, "/assets/vendor-b2.js": VENDOR });

test("passes when the live editor uses the deployment CI deploys to", async (t) => {
  const { status, out } = await check(t, site(PROD));
  assert.equal(status, 0, out);
  assert.match(out, /^ok /);
});

test("fails on another deployment, and names both", async (t) => {
  const { status, out } = await check(t, site("https://dev-ant-2.convex.cloud"));
  assert.equal(status, 1, out);
  assert.match(out, /::error::.*dev-ant-2.*prod-llama-1/);
});

test("--warn reports the same mismatch without failing", async (t) => {
  const { status, out } = await check(t, site("https://dev-ant-2.convex.cloud"), "--warn");
  assert.equal(status, 0, out);
  assert.match(out, /::warning::.*dev-ant-2.*prod-llama-1/);
});

test("a build naming both deployments does not pass", async (t) => {
  const { status, out } = await check(t, site(`${PROD} https://dev-ant-2.convex.cloud`));
  assert.equal(status, 1, out);
});

test("finding no address fails, even with --warn", async (t) => {
  const { status, out } = await check(t, site(""), "--warn");
  assert.equal(status, 1, out);
  assert.match(out, /Cannot tell/);
});

test("the example list covers every address in the installed Convex client", () => {
  const dist = join(dirname(createRequire(import.meta.url).resolve("convex/package.json")), "dist");
  const files = readdirSync(dist, { recursive: true }).filter((f) => /\.[cm]?js$/.test(f));
  assert.ok(files.length > 0);
  const text = files.map((f) => readFileSync(join(dist, f), "utf8")).join("\n");
  assert.ok(LIBRARY_EXAMPLES.some((n) => text.includes(n)));
  assert.deepEqual(deploymentsIn(text), []);
});

test("CI checks the live site against the same deployment it deploys to", () => {
  const ci = readFileSync(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
  const target = (script) => ci.match(new RegExp(`${script}\\.mjs --expect-deployment (\\S+)`))?.[1];
  assert.ok(target("live-backend-check"));
  assert.equal(target("live-backend-check"), target("convex-deploy-check"));
});
