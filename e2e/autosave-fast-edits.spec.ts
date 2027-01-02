import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { installAnnotationProbe } from "./annotation-benchmark-harness";

// The autosave decides "unsaved" by the engine's edit revision, not the undo
// count (PARKING_LOT 12-18-2026, fix/autosave-edit-revision).
//
// Vivid is saved at undo 1. Then Noir, Undo, Undo, Warm, as fast as the app
// answers: the count is back on 1 with a different photo. Compared by count
// the autosave read clean and never wrote Warm, so a reload from the saved
// edit (the op log retired, ADR-103) came back on Vivid. Found writing
// history-forks.spec.ts's reload tests with History forks on (4 of 9); the
// same reading says forks off too, so both run here.
//
// Every wait is on state (ADR-121): the engine's undo depth, the saved record
// in IndexedDB, the composite hash. No clocks.

test.setTimeout(120_000);
const FIXTURE_PNG = join(__dirname, "fixtures", "checker.png"); // 256×256

type Probe = {
  undo_count(): Promise<number>;
  redo_count(): Promise<number>;
  composite_hash_hex(): Promise<string>;
};
const engine = <T,>(page: Page, f: (t: Probe) => Promise<T>): Promise<T> =>
  page.evaluate(`(${f.toString()})(window.__annotationTool)`) as Promise<T>;
const hash = (page: Page) => engine(page, (t) => t.composite_hash_hex());
const depth = (page: Page) => engine(page, async (t) => [await t.undo_count(), await t.redo_count()]);

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

async function boot(page: Page, forksOn: boolean, files: string[] = [FIXTURE_PNG]): Promise<void> {
  if (forksOn) await page.addInitScript(() => localStorage.setItem("ih_history_forks", "1"));
  await blockExternalNetwork(page);
  await page.goto("/");
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.waitFor({ state: "attached" });
  await fileInput.setInputFiles(files);
  const canvas = page.locator("canvas.main-canvas");
  await canvas.waitFor({ state: "visible", timeout: 60_000 });
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Presets", exact: true }).first().click();
  await installAnnotationProbe(page);
}

async function presetTo(page: Page, name: string, undo: number) {
  await page.getByRole("button", { name: new RegExp(`^Apply ${name} —`) }).first().click();
  // Leave the grid so no hover preview stands over the applied photo.
  await page.locator("canvas.main-canvas").hover({ position: { x: 5, y: 5 } });
  await expect.poll(() => depth(page), { message: `${name} is a step` }).toEqual([undo, 0]);
}

async function undoTo(page: Page, undo: number, redo: number) {
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await expect.poll(() => depth(page)).toEqual([undo, redo]);
}

/** Does a saved record hold the photo the engine shows now (or the one
 *  `remember` kept, once another photo is open)? Its canvas PNG, decoded,
 *  against the engine's composite, byte for byte. */
function savedIsEngine(page: Page): Promise<boolean> {
  return page.evaluate(async () => {
    const w = window as unknown as {
      __annotationTool: { capture_composite(): Promise<{ width: number; height: number; rgba: Uint8Array }> };
      __ihWant?: { width: number; height: number; rgba: Uint8Array };
    };
    const live = w.__ihWant ?? (await w.__annotationTool.capture_composite());
    const pngs = await new Promise<Uint8Array[]>((resolve) => {
      const req = indexedDB.open("image-horse-edits");
      // Never CREATE the app's database: an empty one made here first would
      // keep the app's own open from adding its store, and every save fails.
      req.onupgradeneeded = () => req.transaction!.abort();
      req.onerror = () => resolve([]);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("edits")) { db.close(); resolve([]); return; }
        const all = db.transaction("edits").objectStore("edits").getAll(IDBKeyRange.bound("edit-", "edit-\uffff"));
        all.onsuccess = () => {
          db.close();
          resolve(all.result.map((r: { canvasPng: Uint8Array }) => r.canvasPng));
        };
      };
    });
    for (const png of pngs) {
      const bmp = await createImageBitmap(new Blob([png], { type: "image/png" }), {
        premultiplyAlpha: "none",
        colorSpaceConversion: "none",
      });
      if (bmp.width !== live.width || bmp.height !== live.height) continue;
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const g = c.getContext("2d")!;
      g.drawImage(bmp, 0, 0);
      const got = g.getImageData(0, 0, bmp.width, bmp.height).data;
      let same = got.length === live.rgba.length;
      for (let i = 0; same && i < got.length; i++) same = got[i] === live.rgba[i];
      if (same) return true;
    }
    return false;
  });
}

/** A saved record holds the photo as the engine shows it now. */
async function savedAsEngine(page: Page, message: string) {
  await expect.poll(() => savedIsEngine(page), { message, timeout: 30_000 }).toBe(true);
}

/** Retire the op log on disk (ADR-103's stale log), so Resume reads the record. */
async function retireOplog(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open("image-horse-dexie");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction("oplogManifests", "readwrite");
          const store = tx.objectStore("oplogManifests");
          const all = store.getAll();
          all.onsuccess = () => { for (const m of all.result) store.put({ ...m, stale: true }); };
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => reject(tx.error);
        };
      }),
  );
}

/** Vivid saved, then Noir, Undo, Undo, Warm as fast as the app answers. */
async function fastSequence(page: Page): Promise<{ vivid: string; warm: string }> {
  await presetTo(page, "Vivid", 1);
  const vivid = await hash(page);
  await savedAsEngine(page, "Vivid is saved first");
  await presetTo(page, "Noir", 2);
  await undoTo(page, 1, 1);
  await undoTo(page, 0, 2);
  await presetTo(page, "Warm", 1);
  const warm = await hash(page);
  expect(warm, "setup: Warm is a different photo").not.toBe(vivid);
  return { vivid, warm };
}

for (const forksOn of [false, true]) {
  const mode = forksOn ? "forks on" : "forks off";

  test(`${mode}: Vivid, Noir, Undo, Undo, Warm, then a reload from the saved edit shows Warm`, async ({ page }) => {
    await boot(page, forksOn);
    const { warm } = await fastSequence(page);
    await savedAsEngine(page, "the autosave wrote Warm");
    await retireOplog(page);
    await page.reload();
    await page.getByRole("button", { name: /Resume editing/i }).click();
    await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("276");
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await installAnnotationProbe(page);
    await expect.poll(() => hash(page), { message: "Resume shows Warm, not Vivid" }).toBe(warm);
  });
}

test("forks off: a photo switch right after the sequence saves it, and switching back shows Warm", async ({ page }) => {
  await boot(page, false, [FIXTURE_PNG, join(__dirname, "fixtures", "resize-256.png")]);
  const thumbs = page.locator('[aria-label^="Select photo"]');
  await expect(thumbs).toHaveCount(2);
  const { warm } = await fastSequence(page);
  // Keep Warm's composite in the page: the engine holds the other photo next.
  await page.evaluate(async () => {
    const w = window as unknown as { __annotationTool: { capture_composite(): Promise<unknown> }; __ihWant?: unknown };
    w.__ihWant = await w.__annotationTool.capture_composite();
  });
  await thumbs.nth(1).click(); // at once: before the debounce could write Warm
  await savedAsEngine(page, "the switch wrote Warm");
  await thumbs.nth(0).click();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await installAnnotationProbe(page);
  await expect.poll(() => hash(page), { message: "back on the photo: Warm" }).toBe(warm);
});

test("an idle photo does not save again", async ({ page }) => {
  await boot(page, false);
  await fastSequence(page);
  await savedAsEngine(page, "the autosave wrote Warm");
  // Count the archive writes from here: every save puts the record again.
  await page.evaluate(() => {
    const w = window as unknown as { __ihPuts: number };
    w.__ihPuts = 0;
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore["put"]>) {
      if (this.name === "edits") w.__ihPuts++;
      return put.apply(this, args);
    };
  });
  // Ten seconds of nothing, measured by the page's own clock.
  await page.evaluate(() => new Promise((r) => setTimeout(r, 10_000)));
  expect(await page.evaluate(() => (window as unknown as { __ihPuts: number }).__ihPuts), "no save without an edit").toBe(0);
});
