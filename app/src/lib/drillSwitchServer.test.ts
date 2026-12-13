// The rollback drill's static server (e2e/archive/switch-server.mjs), run for
// real on loopback against throwaway builds: a malformed path is a 400 that
// leaves the server up, and a path that decodes to a SIBLING of the served
// root (same name prefix) is refused rather than read.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const SERVER = resolve(__dirname, "../../../e2e/archive/switch-server.mjs");

function freePort(): Promise<number> {
  return new Promise((ok, fail) => {
    const s = createServer();
    s.once("error", fail);
    s.listen(0, "127.0.0.1", () => {
      const port = (s.address() as { port: number }).port;
      s.close(() => ok(port));
    });
  });
}

/** A raw GET: `path` goes on the wire as written, never re-encoded. */
function get(port: number, path: string): Promise<{ status: number; body: string }> {
  return new Promise((ok, fail) => {
    const req = request({ host: "127.0.0.1", port, path, method: "GET" }, (res) => {
      let body = "";
      res.on("data", (c) => (body += c));
      res.on("end", () => ok({ status: res.statusCode ?? 0, body }));
    });
    req.on("error", fail);
    req.end();
  });
}

let server: ChildProcess;
let port: number;

beforeAll(async () => {
  const parent = mkdtempSync(join(tmpdir(), "drill-switch-"));
  for (const [dir, file, text] of [
    ["www-dist", "index.html", "NEW"],
    ["old-dist", "index.html", "OLD"],
    // A sibling whose name starts with the served root's: `startsWith(root)`
    // alone lets `/..%2fwww-dist-secret%2fsecret.txt` through.
    ["www-dist-secret", "secret.txt", "SECRET"],
  ]) {
    mkdirSync(join(parent, dir), { recursive: true });
    writeFileSync(join(parent, dir, file), text);
  }
  port = await freePort();
  server = spawn(process.execPath, [SERVER], {
    env: {
      ...process.env,
      DRILL_NEW_DIST: join(parent, "www-dist"),
      DRILL_OLD_DIST: join(parent, "old-dist"),
      DRILL_PORT: String(port),
    },
    stdio: "ignore",
  });
  for (let i = 0; i < 100; i++) {
    if (await get(port, "/").then(() => true, () => false)) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("switch-server did not start");
});

afterAll(() => {
  server?.kill();
});

describe("switch-server.mjs", () => {
  it("serves the current build", async () => {
    expect(await get(port, "/")).toEqual({ status: 200, body: "NEW" });
  });

  it("answers a malformed escape with 400 and keeps serving", async () => {
    expect((await get(port, "/%")).status).toBe(400);
    expect(await get(port, "/")).toEqual({ status: 200, body: "NEW" });
  });

  it("refuses a path that resolves to a sibling of the root", async () => {
    const res = await get(port, "/..%2fwww-dist-secret%2fsecret.txt");
    expect(res.body).not.toBe("SECRET");
    expect(res.status).toBe(403);
  });
});
