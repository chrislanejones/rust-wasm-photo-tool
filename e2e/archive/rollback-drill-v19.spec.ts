import { test, expect } from "../guard/test";
import { guardContext } from "../guard/context";
import type { Page } from "@playwright/test";
import { deflateSync } from "node:zlib";
import { decodeCapture } from "../../app/src/lib/editPersistence";
import { encodeArchive, decodeArchive } from "../../app/src/lib/editArchive";

// ─────────────────────────────────────────────────────────────────────────────
// ROLLBACK DRILL for op log v19 (ADR-116), 12-12-2026 night. By hand, not in
// the suite:
//
//   ROLLBACK_OLD_DIST=<a v9.98 checkout>/www-dist \
//     pnpm exec playwright test --config e2e/archive/rollback-drill-v19.config.ts
//
// The question: if the release with op log v19 ships and we roll back to
// v9.98 (the last v18 build; Vercel's instant rollback), does a photo edited
// in between still open, and does v9.98 leave the v19 log alone?
//
// Both builds are served on ONE origin (switch-server.mjs), so v9.98 meets the
// very IndexedDB this build wrote, v19 op log included — what a rollback does
// to a real browser. The editArchive format did not change on this branch, so
// its reader here IS v9.98's.
//
//   A  LOCAL STORE. This build: a Smart Brush stroke (Op::SmartStroke) and a
//      Regular one; the v19 log is saved fresh. Switch to v9.98, reload,
//      Resume: v9.98 rejects the v19 log (UnsupportedVersion(19) → "failed")
//      and falls back to the working copy, which opens WITH the edit,
//      flattened, byte for byte, no page error. It writes not one byte of the
//      v19 log, opened once or twice, but it marks the log retired (`stale`).
//      Rolled forward to this build, the edit opens (from the working copy).
//      A new edit in v9.98 is saved in the working copy and reopens; the
//      retired v19 log stays on disk, untouched and never restored.
//   B  CLOUD COPY ONLY. The archive this build would upload (capture_state →
//      decodeCapture → encodeArchive), read back, handed to v9.98 on a store
//      with no op log: opens with the edit.
// ─────────────────────────────────────────────────────────────────────────────

const W = 480;
const H = 320;
const EDGE_X = 240;

/** A light field with a hard dark block on the right: an edge to stop at. */
function edgePng(): Buffer {
  const t = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = t[(c ^ x) & 255]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const row = Buffer.alloc(W * 4 + 1);
  for (let x = 0; x < W; x++) row.set(x < EDGE_X ? [210, 205, 195, 255] : [35, 40, 50, 255], 1 + x * 4);
  const raw = Buffer.concat(Array.from({ length: H }, () => row));
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
const FILE = { name: "edge.png", mimeType: "image/png", buffer: edgePng() };

async function exposeEngine(page: Page): Promise<void> {
  const found = () =>
    page.evaluate(() => {
      const root = document.querySelector("#root") as unknown as Record<string, unknown>;
      const key = Object.keys(root).find((k) => k.startsWith("__reactContainer"))!;
      type Fiber = { child?: Fiber; sibling?: Fiber; memoizedState?: unknown };
      const isTool = (v: unknown) =>
        !!v && typeof (v as { active_layer_rgba?: unknown }).active_layer_rgba === "function";
      let tool: unknown = null;
      const walk = (f: Fiber | undefined, d: number) => {
        if (!f || tool || d > 600) return;
        let s = f.memoizedState as { memoizedState?: unknown; next?: unknown } | undefined;
        for (let i = 0; s && i < 80; i++) {
          const v = s.memoizedState as { current?: unknown } | undefined;
          if (v && isTool(v.current)) {
            tool = v.current;
            return;
          }
          s = s.next as typeof s;
        }
        walk(f.child, d + 1);
        walk(f.sibling, d + 1);
      };
      walk(root[key] as Fiber, 0);
      (window as unknown as { __ihTool: unknown }).__ihTool = tool;
      return !!tool;
    });
  await expect.poll(found, { message: "engine handle reachable", timeout: 30_000 }).toBe(true);
}

const engine = <T>(page: Page, body: string): Promise<T> =>
  page.evaluate(async (src) => {
    const t = (window as unknown as { __ihTool: unknown }).__ihTool;
    const r = await new Function("t", `return (async () => { ${src} })()`)(t);
    return (r instanceof Uint8Array ? Array.from(r) : r) as never;
  }, body);

const layer = (page: Page) => engine<number[]>(page, "return await t.active_layer_rgba();");
const undoCount = (page: Page) => engine<number>(page, "return await t.undo_count();");
const width = (page: Page) => engine<number>(page, "return await t.width();");
const height = (page: Page) => engine<number>(page, "return await t.height();");

const changed = (a: number[], b: number[]) => {
  let n = a.length === b.length ? 0 : Infinity;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) n++;
  }
  return n;
};

/** The one photo's id, from the gallery manifest. */
const photoId = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string | null>(async (resolve) => {
        // Never open a database the app has not made: an open without a
        // version CREATES it, empty, and the app's own upgrade then never runs.
        if (!(await indexedDB.databases()).some((d) => d.name === "image-horse-gallery")) return resolve(null);
        const r = indexedDB.open("image-horse-gallery");
        r.onerror = () => resolve(null);
        r.onsuccess = () => {
          const db = r.result;
          if (!db.objectStoreNames.contains("manifest")) return resolve(null);
          const g = db.transaction("manifest").objectStore("manifest").get("current");
          g.onsuccess = () => {
            const m = g.result as { photos?: { id: string }[] } | undefined;
            resolve(m?.photos?.length === 1 ? m.photos[0]!.id : null);
            db.close();
          };
          g.onerror = () => resolve(null);
        };
      }),
  );

/** Steps in the photo's saved working copy (`edit-<id>`), or -1. */
const savedSteps = (page: Page, id: string) =>
  page.evaluate(
    (id) =>
      new Promise<number>(async (resolve) => {
        if (!(await indexedDB.databases()).some((d) => d.name === "image-horse-edits")) return resolve(-1);
        const r = indexedDB.open("image-horse-edits");
        r.onerror = () => resolve(-1);
        r.onsuccess = () => {
          const db = r.result;
          if (!db.objectStoreNames.contains("edits")) return resolve(-1);
          const g = db.transaction("edits").objectStore("edits").get(`edit-${id}`);
          g.onsuccess = () => {
            resolve((g.result as { undoStack?: unknown[] } | undefined)?.undoStack?.length ?? -1);
            db.close();
          };
          g.onerror = () => resolve(-1);
        };
      }),
    id,
  );

type LogState = {
  manifest: { cursor: number; opCount: number; stale?: boolean } | null;
  /** The version byte of every framed op in every chunk, in order. */
  versions: number[];
  /** The variant byte of every framed op (postcard index, < 128 here). */
  variants: number[];
  /** SHA-256 of every chunk's and keyframe's bytes, in key order. */
  digest: string;
};

/** The photo's persisted op log: manifest, frame versions and a digest of every byte. */
const logState = (page: Page, id: string) =>
  page.evaluate(
    (id) =>
      new Promise<LogState>(async (resolve, reject) => {
        if (!(await indexedDB.databases()).some((d) => d.name === "image-horse-dexie")) {
          return resolve({ manifest: null, versions: [], variants: [], digest: "" });
        }
        const r = indexedDB.open("image-horse-dexie");
        r.onerror = () => reject(r.error);
        r.onsuccess = async () => {
          const db = r.result;
          const all = <T,>(store: string) =>
            new Promise<T[]>((res, rej) => {
              const q = db.transaction(store).objectStore(store).getAll();
              q.onsuccess = () => res(q.result as T[]);
              q.onerror = () => rej(q.error);
            });
          type Chunk = { photoId: string; chunkSeq: number; bytes: Uint8Array };
          type Key = { photoId: string; atOp: number; blob?: Blob; annotations?: Uint8Array };
          const manifests = await all<{ photoId: string; cursor: number; opCount: number; stale?: boolean }>("oplogManifests");
          const chunks = (await all<Chunk>("opLogs")).filter((c) => c.photoId === id).sort((a, b) => a.chunkSeq - b.chunkSeq);
          const keys = (await all<Key>("keyframes")).filter((k) => k.photoId === id).sort((a, b) => a.atOp - b.atOp);
          const versions: number[] = [];
          const variants: number[] = [];
          const parts: Uint8Array[] = [];
          for (const c of chunks) {
            parts.push(c.bytes);
            const v = new DataView(c.bytes.buffer, c.bytes.byteOffset, c.bytes.byteLength);
            for (let at = 0; at + 4 < c.bytes.length; at += 4 + v.getUint32(at, true)) {
              versions.push(c.bytes[at + 4]!);
              variants.push(c.bytes[at + 5]!);
            }
          }
          for (const k of keys) {
            if (k.blob) parts.push(new Uint8Array(await k.blob.arrayBuffer()));
            if (k.annotations) parts.push(k.annotations);
          }
          const total = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
          let at = 0;
          for (const p of parts) {
            total.set(p, at);
            at += p.length;
          }
          const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", total));
          const m = manifests.find((x) => x.photoId === id) ?? null;
          db.close();
          resolve({
            manifest: m && { cursor: m.cursor, opCount: m.opCount, stale: m.stale },
            versions,
            variants,
            digest: Array.from(hash, (b) => b.toString(16).padStart(2, "0")).join(""),
          });
        };
      }),
    id,
  );

async function serve(page: Page, build: "new" | "old") {
  const res = await page.request.get(`/__drill/root?to=${build}`);
  expect(await res.text()).toBe(build);
}

async function open(page: Page) {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
  await page.setViewportSize({ width: 1600, height: 1100 });
  await page.addInitScript(() => localStorage.setItem("ih_smart_edge", "1"));
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FILE);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await exposeEngine(page);
  await expect.poll(() => width(page)).toBeGreaterThan(1);
}

async function brush(page: Page, smart: boolean) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Brush", exact: true }).first().click();
  const toggle = page.getByRole("button", { name: /^Smart Brush/ });
  const on = page.getByRole("button", { name: "Smart Brush: on" });
  if (smart !== (await on.isVisible())) await toggle.click();
  await expect(on).toBeVisible({ visible: smart });
  const size = page.getByRole("spinbutton", { name: "Size" }).or(page.getByRole("textbox", { name: "Size" })).first();
  await size.fill("48");
  await size.press("Enter");
}

/** A real-mouse drag in DOCUMENT pixels; resolves when the engine has the step. */
async function drag(page: Page, pts: [number, number][]) {
  const box = (await page.locator("canvas.main-canvas").boundingBox())!;
  const s = box.width / (await width(page));
  const at = (p: [number, number]) => [box.x + p[0] * s, box.y + p[1] * s] as const;
  const before = await undoCount(page);
  await page.mouse.move(...at(pts[0]!));
  await page.mouse.down();
  for (const p of pts.slice(1)) await page.mouse.move(...at(p), { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => undoCount(page), { message: "the stroke landed as an undo step" }).toBe(before + 1);
}

async function resume(page: Page) {
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click({ timeout: 30_000 });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await exposeEngine(page);
  await expect.poll(() => undoCount(page)).toBeGreaterThan(0);
}

test("rollback drill v19: a photo edited by this build opens WITH its edit in v9.98, which writes no byte of the v19 log", async ({
  page,
  browser,
}) => {
  // Page errors, tagged with the build that threw. The keyless harness build
  // cannot load Clerk (its script host is `*.invalid`, and every non-local
  // request is aborted below): that error is the harness, in either build, and
  // the only one let through.
  const errors: string[] = [];
  let phase = "new";
  const clerkLoader = /^Clerk: Failed to load Clerk, failed to load script: https:\/\/clerk\.[a-z0-9-]+\.invalid\//;
  page.on("pageerror", (e) => {
    if (!clerkLoader.test(e.message)) errors.push(`[${phase}] ${e.message.split("\n")[0]}`);
  });
  const warnings: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "warning" && m.text().includes("[oplog-persist]")) warnings.push(m.text());
  });

  // ── This build: a Smart stroke and a Regular one, saved as a v19 log ──────
  await serve(page, "new");
  await open(page);
  const left = ((await width(page)) - W) / 2;
  const top = ((await height(page)) - H) / 2;
  const x = left + EDGE_X - 14;
  await brush(page, true);
  await drag(page, [
    [x, top + 60],
    [x, top + 260],
  ]);
  await brush(page, false);
  await drag(page, [
    [left + 40, top + 40],
    [left + 160, top + 120],
  ]);
  const painted = await layer(page);
  const steps = await undoCount(page);
  const id = (await photoId(page))!;
  expect(id, "one photo in the gallery").toBeTruthy();
  await expect.poll(() => savedSteps(page, id), { message: "the working copy is saved", timeout: 30_000 }).toBe(steps);
  const cursor = await engine<number>(page, "return await t.oplog_cursor();");
  await expect
    .poll(async () => (await logState(page, id)).manifest?.cursor ?? -1, { message: "the v19 log is saved", timeout: 30_000 })
    .toBe(cursor);
  const written = await logState(page, id);
  expect(written.manifest?.stale, "the log is fresh, not retired").toBeFalsy();
  expect(written.versions.every((v) => v === 19), `every frame is v19 (${written.versions})`).toBe(true);
  expect(written.variants, "the Smart stroke is a SmartStroke (30), the Regular one a Stroke (0)").toEqual(
    expect.arrayContaining([30, 0]),
  );

  // B's cloud copy, taken now: the archive the upload leg would send.
  const frame = Buffer.from(
    await page.evaluate(async () => {
      const t = (window as unknown as { __ihTool: { capture_state(): Promise<Uint8Array> } }).__ihTool;
      const u8 = await t.capture_state();
      let s = "";
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
      return btoa(s);
    }),
    "base64",
  );
  const cap = decodeCapture(new Uint8Array(frame));
  const archive = encodeArchive(
    cap.canvasW, cap.canvasH, cap.canvasPng, cap.undoStack, cap.redoStack,
    JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId, cap.exportQuality,
  );
  const cloudCopy = decodeArchive(archive);
  expect(cloudCopy.undoStack).toHaveLength(cap.undoStack.length);

  // ── A: roll back to v9.98, same origin, same IndexedDB ───────────────────
  await serve(page, "old");
  phase = "old";
  await resume(page);
  expect(changed(await layer(page), painted), "v9.98 opens WITH the edit, byte for byte").toBe(0);
  expect(await undoCount(page), "v9.98 has the edit's undo steps (flattened)").toBe(steps);
  expect(errors, "no page error").toEqual([]);
  expect(
    warnings.some((w) => w.includes("restore failed")),
    `v9.98 rejected the v19 log and fell back (warnings: ${warnings})`,
  ).toBe(true);
  // v9.98 writes not one byte of the v19 log: every chunk and keyframe, the
  // cursor and the op count are as this build left them. It does RETIRE it
  // (`stale`), its standing answer to a log it could not restore; so a roll
  // FORWARD opens from the working copy too (below), never from a log that
  // no longer matches it. Found by this drill, 12-12; ADR-116 §Rollback.
  const retired = { ...written, manifest: { ...written.manifest!, stale: true } };
  expect(await logState(page, id), "opening in v9.98 wrote no byte of the v19 log, and retired it").toEqual(retired);
  // Open it again (the reload flushes anything v9.98 had pending): the same.
  await resume(page);
  expect(changed(await layer(page), painted)).toBe(0);
  expect(await logState(page, id), "a second open writes nothing either").toEqual(retired);
  // Its undo works on the flattened steps.
  await page.keyboard.press("Control+z");
  await expect.poll(() => undoCount(page)).toBe(steps - 1);
  await page.keyboard.press("Control+Shift+z");
  await expect.poll(() => undoCount(page)).toBe(steps);
  expect(changed(await layer(page), painted)).toBe(0);

  // Roll FORWARD: this build again, same store. The edit is there.
  await serve(page, "new");
  phase = "new (roll forward)";
  await resume(page);
  expect(changed(await layer(page), painted), "rolled forward, the edit is there").toBe(0);
  expect(await undoCount(page)).toBe(steps);
  expect(errors, "no page error").toEqual([]);

  // The boundary: a NEW edit in v9.98 replaces the log with its own v18 one.
  await serve(page, "old");
  phase = "old (new edit)";
  await resume(page);
  await brush(page, false);
  await drag(page, [
    [left + 40, top + 280],
    [left + 160, top + 300],
  ]);
  // v9.98 saves the new edit in its working copy. Its engine keeps a fresh
  // log for the archive-opened document, but it does not persist that over
  // the retired one, so the v19 bytes stay on disk, retired, never restored.
  await expect
    .poll(() => savedSteps(page, id), { message: "v9.98 saved the new edit in the working copy", timeout: 30_000 })
    .toBe(steps + 1);
  expect(await logState(page, id), "the retired v19 log is still retired, still untouched").toEqual(retired);
  await resume(page);
  expect(await undoCount(page), "v9.98 reopens with the new edit too").toBe(steps + 1);
  expect(errors, "no page error").toEqual([]);

  // ── B: the cloud copy only, on a fresh store, in v9.98 ───────────────────
  // A context of its own (a fresh store), so the test fixture's backend
  // guard never sees it: guard it here, and check it at the end. The v9.98
  // build is whatever ROLLBACK_OLD_DIST points at, and the served-bundle scan
  // in global setup reads only this checkout's build.
  const oldContext = await browser.newContext({ serviceWorkers: "block" });
  const checkOldContext = await guardContext(oldContext);
  const old = await oldContext.newPage();
  const oldErrors: string[] = [];
  old.on("pageerror", (e) => {
    if (!clerkLoader.test(e.message)) oldErrors.push(e.message.split("\n")[0]!);
  });
  await open(old); // the switch server is still on v9.98
  await expect.poll(() => photoId(old), { message: "v9.98's gallery holds the photo" }).toBeTruthy();
  const oldId = (await photoId(old))!;
  await old.evaluate(
    async ({ packed, id }) => {
      const revive = (_k: string, v: unknown) => {
        if (v && typeof v === "object" && "__b64" in (v as object)) {
          const bin = atob((v as { __b64: string }).__b64);
          const out = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
          return out;
        }
        return v;
      };
      const edit = JSON.parse(packed, revive);
      // Open as v9.98's own `openDb` does (version 1, store made on upgrade),
      // so a database it hasn't made yet comes out exactly as it would.
      const req = (name: string, store?: string) =>
        new Promise<IDBDatabase>((res, rej) => {
          const r = store ? indexedDB.open(name, 1) : indexedDB.open(name);
          if (store) {
            r.onupgradeneeded = () => {
              if (!r.result.objectStoreNames.contains(store)) r.result.createObjectStore(store);
            };
          }
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });
      const done = (tx: IDBTransaction) =>
        new Promise<void>((res, rej) => {
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        });
      // The cloud copy is all there is: the working copy is replaced by it…
      const e = await req("image-horse-edits", "edits");
      const tx = e.transaction("edits", "readwrite");
      tx.objectStore("edits").put(edit, `edit-${id}`);
      await done(tx);
      e.close();
      // …and no op log is left to restore from.
      const d = await req("image-horse-dexie");
      const tx2 = d.transaction(["oplogManifests", "opLogs", "keyframes"], "readwrite");
      for (const s of ["oplogManifests", "opLogs", "keyframes"]) tx2.objectStore(s).clear();
      await done(tx2);
      d.close();
    },
    {
      packed: JSON.stringify(cloudCopy, (_k, v) => (v instanceof Uint8Array ? { __b64: Buffer.from(v).toString("base64") } : v)),
      id: oldId,
    },
  );
  await resume(old);
  expect(changed(await layer(old), painted), "v9.98 opens the cloud copy WITH the edit").toBe(0);
  expect(await undoCount(old)).toBe(cloudCopy.undoStack.length);
  expect(oldErrors, "no page error").toEqual([]);
  await oldContext.close();
  checkOldContext();
});
