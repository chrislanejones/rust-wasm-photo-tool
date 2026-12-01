import { test, expect } from "../guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { installAnnotationProbe, screenPoint } from "../annotation-benchmark-harness";
import { decodeCapture, type SavedEdit } from "../../app/src/lib/editPersistence";
import { encodeArchive } from "../../app/src/lib/editArchive";
import { decodeArchive as decodeV984 } from "../../app/src/lib/__fixtures__/archive/masterV6Reader";

// ─────────────────────────────────────────────────────────────────────────────
// ROLLBACK DRILL (ADR-112 §4, 1b), 11-28-2026 night. By hand, not in the suite:
//
//   ROLLBACK_OLD_DIR=~/ai-repo/<a v9.84 checkout, built> \
//     pnpm exec playwright test --config e2e/archive/rollback-drill.config.ts
//
// The question: if the release with ADR-112 ships and we roll back to v9.84
// (Vercel's instant rollback), does a photo saved to the cloud in between
// still open, on a device that has only the cloud copy?
//
//   1. THIS build (served on NEW): open the paper, add a rectangle and a text.
//      Read the document the way the cloud upload does: one `capture_state`,
//      `decodeCapture`, `encodeArchive` (useEditPersistence's upload leg).
//   2. v9.84's reader (vendored verbatim, `masterV6Reader.ts`) decodes that
//      archive, as v9.84's `getEdit` → `decodeArchive` leg would.
//   3. v9.84's OWN BUILD (served on OLD): the same paper is open, its saved
//      edit is cleared and its op log retired, and the decoded record is put in
//      their place. Reload, Resume → the photo opens WITH its edit.
//
// Step 3 hands v9.84 the decoded record through its local store, because the
// demo build has no cloud. That is the same object its cloud leg returns to
// the same restore path; the one thing not exercised is the fetch itself.
//
// Red on `feat/243-archive-keeps-shapes` (writes v7): step 2 throws "Unknown
// archive version", which in the app is "Cloud archive for this photo could
// not be read" and the photo opens with no edit.
// ─────────────────────────────────────────────────────────────────────────────

const NEW = process.env.ROLLBACK_NEW_URL ?? "http://localhost:4931";
const OLD = process.env.ROLLBACK_OLD_URL ?? "http://localhost:4932";
const FIXTURE_PNG = join(__dirname, "..", "fixtures", "paper-1200x900.png");

type Layer = { shapes: { kind: number; x0: number; y0: number }[]; texts: { text: string; x: number; y: number }[] };

async function open(page: Page, base: string) {
  await page.setViewportSize({ width: 1600, height: 1100 });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue() : route.abort();
  });
  await page.addInitScript(() =>
    localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.goto(`${base}/`);
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE_PNG);
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("1200");
  await installAnnotationProbe(page);
}

const layer = (page: Page): Promise<Layer> =>
  page.evaluate(async () => ({
    shapes: JSON.parse(await window.__annotationTool.get_shape_annotations()),
    texts: JSON.parse(await window.__annotationTool.get_text_annotations()),
  }));

const objects = (l: Layer) => ({
  shapes: l.shapes.map((s) => `${s.kind}@${Math.round(s.x0)},${Math.round(s.y0)}`).sort(),
  texts: l.texts.map((t) => `${t.text}@${t.x},${t.y}`).sort(),
});

const editor = (page: Page) => page.locator("textarea[data-text-overlay]");

async function key(page: Page, combo: string) {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press(combo);
}

async function createTool(page: Page, name: string) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name, exact: true }).first().click();
}

async function addRect(page: Page, x: number, y: number) {
  await createTool(page, "Shapes");
  const before = (await layer(page)).shapes.length;
  const a = await screenPoint(page, x, y);
  const b = await screenPoint(page, x + 120, y + 80);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  await key(page, "Enter");
  await expect.poll(async () => (await layer(page)).shapes.length).toBe(before + 1);
}

async function addText(page: Page, text: string, at: { x: number; y: number }) {
  await createTool(page, "Text");
  const before = (await layer(page)).texts.length;
  const p = await screenPoint(page, at.x, at.y);
  await page.mouse.click(p.x, p.y);
  await expect(editor(page)).toBeVisible();
  await editor(page).fill(text);
  const away = await screenPoint(page, 1100, 120);
  await page.mouse.click(away.x, away.y);
  await expect.poll(async () => (await layer(page)).texts.length).toBe(before + 1);
  await page.keyboard.press("Escape");
  await expect(editor(page)).toHaveCount(0);
}

// Bytes cross the page boundary as base64 (evaluate's arguments are JSON).
const toB64 = (u8: Uint8Array) => Buffer.from(u8).toString("base64");
const packEdit = (edit: SavedEdit) =>
  JSON.stringify(edit, (_k, v) => (v instanceof Uint8Array ? { __b64: toB64(v) } : v));

test("rollback drill: a photo saved by this build opens WITH its edit in v9.84", async ({ page, browser }) => {
  test.setTimeout(240_000);

  // 1. This build.
  await open(page, NEW);
  await addRect(page, 700, 150);
  await addText(page, "Rollback", { x: 300, y: 500 });
  const edited = await layer(page);
  const frame = Buffer.from(
    await page.evaluate(async () => {
      const u8: Uint8Array = await window.__annotationTool.capture_state();
      let s = "";
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
      return btoa(s);
    }),
    "base64",
  );
  const cap = decodeCapture(new Uint8Array(frame));
  expect(cap.undoStack.length, "the edit has undo steps").toBeGreaterThanOrEqual(2);
  expect(
    cap.undoStack.some((s) => (s.layers?.length ?? 0) > 0),
    "this build's steps carry their layers (what v9.84 can't read)",
  ).toBe(true);
  const archive = encodeArchive(
    cap.canvasW, cap.canvasH, cap.canvasPng, cap.undoStack, cap.redoStack,
    JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId, cap.exportQuality,
  );

  // 2. v9.84's reader. On a v7 writer this line throws "Unknown archive version".
  const cloudCopy = decodeV984(archive);
  expect(cloudCopy.undoStack).toHaveLength(cap.undoStack.length);

  // 3. v9.84's own build, the same paper, the edit from the cloud copy only.
  const old = await (await browser.newContext()).newPage();
  await open(old, OLD);
  expect(objects(await layer(old)), "v9.84 starts from the bare paper").toEqual({ shapes: [], texts: [] });
  await old.waitForTimeout(6000); // its first autosave, so nothing writes over what we put below
  await old.evaluate(async (packed) => {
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
    // Open as v9.84's own `openDb` does (version 1, store made on upgrade),
    // so a database v9.84 hasn't made yet comes out exactly as it would.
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
    // The photo's id, from the gallery manifest.
    const g = await req("image-horse-gallery");
    const manifest = await new Promise<{ photos?: { id: string }[] } | undefined>((res) => {
      const r = g.transaction("manifest", "readonly").objectStore("manifest").get("current");
      r.onsuccess = () => res(r.result as { photos?: { id: string }[] } | undefined);
    });
    g.close();
    if (manifest?.photos?.length !== 1) throw new Error(`v9.84's gallery should hold the one paper, holds ${manifest?.photos?.length ?? 0}`);
    const id = manifest.photos[0].id;
    // The local copy is gone; the cloud copy is all there is.
    const e = await req("image-horse-edits", "edits");
    const tx = e.transaction("edits", "readwrite");
    tx.objectStore("edits").clear();
    tx.objectStore("edits").put(edit, `edit-${id}`);
    await done(tx);
    e.close();
    // Retire its op log, so the resume reads the record.
    const d = await req("image-horse-dexie");
    const tx2 = d.transaction("oplogManifests", "readwrite");
    const store = tx2.objectStore("oplogManifests");
    const all = store.getAll();
    all.onsuccess = () => {
      for (const m of all.result) store.put({ ...m, stale: true });
    };
    await done(tx2);
    d.close();
  }, packEdit(cloudCopy));
  await old.reload();
  await old.getByRole("button", { name: /Resume editing/i }).click();
  await expect.poll(() => old.locator("canvas.main-canvas").getAttribute("width")).toBe("1200");
  await expect(old.locator('[aria-busy="true"]')).toHaveCount(0);
  await installAnnotationProbe(old);

  // The edit is there: the rectangle and the text, as this build left them.
  await expect.poll(async () => objects(await layer(old))).toEqual(objects(edited));
  // Undo is v9.84's flattened undo: there, and it steps back.
  const undo = await old.evaluate(() => window.__annotationTool.undo_count());
  expect(undo, "v9.84 has undo steps for it").toBe(cap.undoStack.length);
  await key(old, "Control+z");
  await expect.poll(async () => (await layer(old)).texts.length, { message: "undo takes the text off" }).toBe(0);
});
