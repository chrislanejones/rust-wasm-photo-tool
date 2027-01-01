import { test, expect } from "../guard/test";
import { guardContext } from "../guard/context";
import { resolve } from "node:path";
import type { Page } from "@playwright/test";
import { decodeCapture } from "../../app/src/lib/editPersistence";
import { encodeArchive } from "../../app/src/lib/editArchive";
import { engine, exportPng, exposeEngine, ICON, localOnly, photoSize, pick, resume, savedSteps, stroke, undoCount } from "../frame-harness";

// ─────────────────────────────────────────────────────────────────────────────
// ROLLBACK DRILL for op log v20 and the saved `frame` (ADR-127), 12-31-2026
// night. By hand, not in the suite:
//
//   ROLLBACK_OLD_DIST=<a v10.16 checkout>/www-dist \
//     pnpm exec playwright test --config e2e/archive/rollback-drill-v20.config.ts
//
// If the release with ADR-127 ships and we roll back to v10.16, does a photo
// edited in between still open, with its edit? Both builds are served on ONE
// origin (switch-server.mjs), so v10.16 meets the IndexedDB this build wrote.
//
//   A  LOCAL STORE. An 800×600 file with clear margins, painted on twice and
//      saved: a v20 log with Op::Frame (31) in front, and `frame` in the saved
//      edit. v10.16 refuses the log, retires it, writes no byte of it, and
//      opens the saved edit: every pixel, both undo steps. It exports TRIMMED,
//      as it does today. It also SAVES the photo again as it opens (its answer
//      to a log it can't read), without the field: so a photo opened during a
//      rollback is "none" for good, and this build trims it too. A photo not
//      opened there is not touched.
//   B  An edit made in v10.16 opens here, trimmed, never with a stale box.
//   C  CLOUD COPY ONLY. The archive this build uploads, FRAM section and all,
//      put in the store as v10.16's own reader decodes it: opens with the edit.
//      That reader is imported from the old checkout itself (beside its
//      www-dist, so ROLLBACK_OLD_DIST must be inside one), and skips a tag it
//      doesn't know; `editArchive.frame.test.ts` pins the skip.
// ─────────────────────────────────────────────────────────────────────────────

const TRIMMED = "240×360";
const WHOLE = "800×600";
const layer = (page: Page) => engine<number[]>(page, "return await t.active_layer_rgba();");

/** The op log on disk: manifests, each op's (version, variant), every byte. */
const logState = (page: Page) =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open("image-horse-dexie");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const all = <T,>(store: string) =>
      new Promise<T[]>((res, rej) => {
        const q = db.transaction(store).objectStore(store).getAll();
        q.onsuccess = () => res(q.result as T[]);
        q.onerror = () => rej(q.error);
      });
    const manifests = await all<{ cursor: number; opCount: number; stale?: boolean }>("oplogManifests");
    const chunks = (await all<{ chunkSeq: number; bytes: Uint8Array }>("opLogs")).sort((a, b) => a.chunkSeq - b.chunkSeq);
    const keys = await all<{ atOp: number; blob?: Blob; annotations?: Uint8Array }>("keyframes");
    const heads: string[] = [];
    const bytes: number[] = [];
    for (const { bytes: b } of chunks) {
      bytes.push(...b);
      const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
      for (let at = 0; at + 4 < b.length; at += 4 + v.getUint32(at, true)) heads.push(`${b[at + 4]}:${b[at + 5]}`);
    }
    for (const k of keys.sort((a, b) => a.atOp - b.atOp)) {
      if (k.blob) bytes.push(...new Uint8Array(await k.blob.arrayBuffer()));
      if (k.annotations) bytes.push(...k.annotations);
    }
    db.close();
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(bytes))), (x) => x.toString(16).padStart(2, "0")).join("");
    const m = manifests[0];
    return { count: manifests.length, cursor: m?.cursor ?? -1, ops: m?.opCount ?? -1, stale: !!m?.stale, heads, digest };
  });

/** The one saved edit's `frame`. */
const savedFrame = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<unknown>((res, rej) => {
        const r = indexedDB.open("image-horse-edits");
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const q = r.result.transaction("edits").objectStore("edits").getAll();
          q.onsuccess = () => {
            r.result.close();
            res((q.result as { frame?: unknown }[])[0]?.frame ?? null);
          };
          q.onerror = () => rej(q.error);
        };
      }),
  );

async function serve(page: Page, build: "new" | "old") {
  expect(await (await page.request.get(`/__drill/root?to=${build}`)).text()).toBe(build);
}

async function open(page: Page) {
  await localOnly(page);
  await page.setViewportSize({ width: 1600, height: 1100 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(ICON);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await exposeEngine(page);
}

/** Page errors, without the one the keyless harness build always has. */
function pageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    if (!/^Clerk: Failed to load Clerk, failed to load script: https:\/\/clerk\.[a-z0-9-]+\.invalid\//.test(e.message)) {
      errors.push(e.message.split("\n")[0]!);
    }
  });
  return errors;
}

/** Every pixel that is drawn, whatever the document's size: position-free, as
 *  the two builds may frame it differently. */
const drawn = (px: number[]) => {
  const out: number[] = [];
  for (let i = 0; i < px.length; i += 4) if (px[i + 3]) out.push(px[i]!, px[i + 1]!, px[i + 2]!, px[i + 3]!);
  return Buffer.from(out).toString("base64");
};

test("rollback drill v20: v10.16 opens the photo WITH its edit, exports it trimmed, and writes no byte of the v20 log", async ({ page, browser }) => {
  const errors = pageErrors(page);
  const warnings: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "warning" && m.text().includes("[oplog-persist]")) warnings.push(m.text());
  });

  // ── This build ────────────────────────────────────────────────────────────
  await serve(page, "new");
  await open(page);
  await expect.poll(() => photoSize(page)).toBe(WHOLE);
  await pick(page, "Brush", 24);
  await stroke(page, [180, 200], [260, 260]);
  await stroke(page, [180, 300], [260, 330]);
  const painted = await layer(page);
  await expect.poll(() => savedSteps(page), { message: "the edit is saved", timeout: 30_000 }).toBe(2);
  const cursor = await engine<number>(page, "return await t.oplog_cursor();");
  await expect.poll(async () => (await logState(page)).cursor, { message: "the v20 log is saved", timeout: 30_000 }).toBe(cursor);
  const written = await logState(page);
  expect(written).toMatchObject({ count: 1, stale: false, heads: ["20:31", "20:22", "20:0", "20:0"] });
  expect(await savedFrame(page)).toEqual({ kind: 1, x: 10, y: 10, w: 800, h: 600 });

  const frame = Buffer.from(await engine<number[]>(page, "return await t.capture_state();"));
  const cap = decodeCapture(new Uint8Array(frame));
  // As the upload writes it: no undo or redo steps (ADR-128).
  const archive = encodeArchive(
    cap.canvasW, cap.canvasH, cap.canvasPng, [], [],
    JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId, cap.exportQuality,
    undefined, cap.frame,
  );
  expect(Buffer.from(archive).includes("FRAM"), "the cloud copy has the FRAM section").toBe(true);

  // ── A: back to v10.16, same origin, same IndexedDB ────────────────────────
  await serve(page, "old");
  await resume(page);
  expect(Buffer.from(await layer(page)).equals(Buffer.from(painted)), "v10.16 opens WITH the edit, byte for byte").toBe(true);
  expect(await undoCount(page), "with the saved edit's undo steps").toBe(2);
  expect(warnings.some((w) => w.includes("restore failed")), `it refused the v20 log (${warnings})`).toBe(true);
  expect((await exportPng(page)).size, "exported trimmed, as v10.16 does today").toBe(TRIMMED);
  expect(await logState(page), "not one byte of the v20 log written; retired").toEqual({ ...written, stale: true });
  expect(errors, "no page error").toEqual([]);

  // v10.16 saves again any photo whose log it couldn't read, as it opens. So
  // OPENING the photo there is enough to lose the field, edit or no edit.
  await expect.poll(() => savedFrame(page), { message: "v10.16 re-saved it without the field", timeout: 30_000 }).toBeNull();

  // Forward again: the edit is here, and the size is "none", today's trim.
  await serve(page, "new");
  await resume(page);
  expect(Buffer.from(await layer(page)).equals(Buffer.from(painted)), "rolled forward, the edit is there").toBe(true);
  expect((await exportPng(page)).size).toBe(TRIMMED);

  // ── B: v10.16's own edit ──────────────────────────────────────────────────
  await serve(page, "old");
  await resume(page);
  await page.keyboard.press("Control+z");
  await expect.poll(() => undoCount(page)).toBe(1);
  await page.keyboard.press("Control+Shift+z");
  await expect.poll(() => undoCount(page)).toBe(2);
  expect(Buffer.from(await layer(page)).equals(Buffer.from(painted)), "its undo and redo work").toBe(true);
  await pick(page, "Brush", 24);
  await stroke(page, [200, 150], [280, 160]);
  await expect.poll(() => savedSteps(page), { message: "v10.16 saved its edit", timeout: 30_000 }).toBe(3);
  expect(await savedFrame(page)).toBeNull();
  const theirs = await layer(page);
  await serve(page, "new");
  await resume(page);
  expect(Buffer.from(await layer(page)).equals(Buffer.from(theirs)), "their edit is here").toBe(true);
  expect((await exportPng(page)).size, "and it exports trimmed: none, not a stale box").toBe(TRIMMED);
  expect(errors, "no page error").toEqual([]);

  // ── C: the cloud copy only, on a fresh store, in v10.16 ───────────────────
  await serve(page, "old");
  const context = await browser.newContext({ serviceWorkers: "block" });
  const checkContext = await guardContext(context);
  const old = await context.newPage();
  const oldErrors = pageErrors(old);
  await open(old);
  const id = await old.evaluate(
    () =>
      new Promise<string>((res, rej) => {
        const r = indexedDB.open("image-horse-gallery");
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const q = r.result.transaction("manifest").objectStore("manifest").get("current");
          q.onsuccess = () => {
            r.result.close();
            res((q.result as { photos: { id: string }[] }).photos[0]!.id);
          };
          q.onerror = () => rej(q.error);
        };
      }),
  );
  // The old checkout's own reader: it drops nothing but the tag it doesn't know.
  const { readArchive } = await import(resolve(process.env.ROLLBACK_OLD_DIST!, "../app/src/lib/editArchive.ts"));
  const { kind, edit } = readArchive(archive) as { kind: string; edit: Record<string, unknown> };
  expect(kind, "the old reader takes the archive").toBe("ok");
  expect(edit.frame, "and knows no frame").toBeUndefined();
  await old.evaluate(
    async ({ packed, id }) => {
      const edit = JSON.parse(packed, (_k, v) =>
        v && typeof v === "object" && "__b64" in v ? Uint8Array.from(atob(v.__b64), (c) => c.charCodeAt(0)) : v,
      );
      const open = (name: string, store?: string) =>
        new Promise<IDBDatabase>((res, rej) => {
          const r = store ? indexedDB.open(name, 1) : indexedDB.open(name);
          if (store) r.onupgradeneeded = () => r.result.objectStoreNames.contains(store) || r.result.createObjectStore(store);
          r.onsuccess = () => res(r.result);
          r.onerror = () => rej(r.error);
        });
      const done = (tx: IDBTransaction) => new Promise<void>((res, rej) => ((tx.oncomplete = () => res()), (tx.onerror = () => rej(tx.error))));
      const e = await open("image-horse-edits", "edits");
      const put = e.transaction("edits", "readwrite");
      put.objectStore("edits").put(edit, `edit-${id}`);
      await done(put);
      e.close();
      const d = await open("image-horse-dexie");
      const stores = ["oplogManifests", "opLogs", "keyframes"];
      const wipe = d.transaction(stores, "readwrite");
      for (const s of stores) wipe.objectStore(s).clear();
      await done(wipe);
      d.close();
    },
    { packed: JSON.stringify(edit, (_k, v) => (v instanceof Uint8Array ? { __b64: Buffer.from(v).toString("base64") } : v)), id },
  );
  // Not resume(): it waits for an undo step, and the cloud copy brings none.
  await old.reload();
  await old.getByRole("button", { name: /Resume editing/i }).click({ timeout: 30_000 });
  await old.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await expect(old.locator('[aria-busy="true"]')).toHaveCount(0);
  await exposeEngine(old);
  await expect
    .poll(async () => drawn(await layer(old)), { message: "v10.16 opens the cloud copy WITH the edit", timeout: 30_000 })
    .toBe(drawn(painted));
  expect(await undoCount(old), "the cloud copy has no undo steps").toBe(0);
  expect((await exportPng(old)).size).toBe(TRIMMED);
  expect(oldErrors, "no page error").toEqual([]);
  await context.close();
  checkContext();
});
