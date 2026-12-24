import { test, expect } from "../guard/test";
import type { Browser, Page } from "@playwright/test";
import { join, resolve } from "node:path";
import { mkdirSync } from "node:fs";
import { installAnnotationProbe } from "../annotation-benchmark-harness";
import { decodeCapture, type SavedEdit } from "../../app/src/lib/editPersistence";
import { encodeArchive } from "../../app/src/lib/editArchive";

// ─────────────────────────────────────────────────────────────────────────────
// TIME MACHINE ROLLBACK DRILL (ADR-113, ADR-118 decision 2; doc 23 step 4).
// By hand, not in the suite:
//
//   ROLLBACK_OLD_DIR=<a v10.3 checkout, built> \
//     pnpm exec playwright test --config e2e/archive/rollback-drill.config.ts time-machine-rollback
//
// The question: a photo saved WITH Time Machine branches by this build, then
// a rollback to v10.3. Does v10.3 open it, with its edit and without the
// branches, and without throwing? From its local store, and from the cloud
// copy alone. And does this build still open what v10.3 then saved?
//
//   1. THIS build (NEW), the Beta on: Vivid, Noir, two undos, Warm. One branch
//      of two steps. Its saved edit holds `branches`; the upload's archive
//      holds a BRCH section.
//   2. v10.3 (OLD), the local store: the record exactly as this build wrote
//      it, put in v10.3's store (its op log retired). Reload, Resume.
//   3. v10.3 (OLD), the cloud copy alone: the archive decoded by v10.3's OWN
//      reader (imported from ROLLBACK_OLD_DIR), put in a cleared store.
//   4. v10.3 edits that photo and saves; THIS build opens what it saved: whole.
//
// The demo build has no cloud, so a cloud copy reaches the app through the
// local store, as in rollback-drill.spec.ts: the same object its cloud leg
// hands the same restore path. Screenshots go to DRILL_SHOTS.
// ─────────────────────────────────────────────────────────────────────────────

const NEW = process.env.ROLLBACK_NEW_URL ?? "http://localhost:4931";
const OLD = process.env.ROLLBACK_OLD_URL ?? "http://localhost:4932";
const OLD_DIR = process.env.ROLLBACK_OLD_DIR ?? "";
const SHOTS = process.env.DRILL_SHOTS ?? "/tmp/ih-tm-drill";
const FIXTURE_PNG = join(__dirname, "..", "fixtures", "checker.png"); // 256×256, 276 with the artboard

type Probe = {
  undo_count(): Promise<number>;
  redo_count(): Promise<number>;
  composite_hash_hex(): Promise<string>;
  history_branch_count(): Promise<number>;
  capture_state(): Promise<Uint8Array>;
};
const engine = <T,>(page: Page, f: (t: Probe) => Promise<T>): Promise<T> =>
  page.evaluate(`(${f.toString()})(window.__annotationTool)`) as Promise<T>;
const hash = (page: Page) => engine(page, (t) => t.composite_hash_hex());
const depth = (page: Page) => engine(page, async (t) => [await t.undo_count(), await t.redo_count()]);

async function open(page: Page, base: string) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue() : route.abort();
  });
  // The Beta on in both builds: v10.3 has the switch too, and still must not
  // show a branch it can't hold.
  await page.addInitScript(() => localStorage.setItem("ih_history_forks", "1"));
  await page.goto(`${base}/`);
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE_PNG);
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("276");
  await installAnnotationProbe(page);
}

async function openReview(page: Page) {
  if ((await page.getByText("History", { exact: true }).count()) === 0) {
    await page.getByRole("button", { name: "Review", exact: true }).first().click();
  }
  // Builds with add-and-close Review sections start empty: add History the
  // way a user does. Older builds open it by default and have no such button.
  const review = page.getByRole("complementary", { name: "Review" });
  const add = review.getByRole("button", { name: "Add section", exact: true });
  if ((await add.count()) > 0 && (await review.getByRole("heading", { name: "History", exact: true }).count()) === 0) {
    await add.click();
    await review.locator(".review-picker").getByRole("button", { name: "History", exact: true }).click();
  }
  await expect(page.getByText("History", { exact: true }).first()).toBeVisible();
}

const branchRows = (page: Page) => page.getByTestId("history-branches").locator(".history-list [role='button']");

async function presetTo(page: Page, name: string, undo: number) {
  await page.getByRole("button", { name: new RegExp(`^Apply ${name} —`) }).first().click();
  // Leave the grid so no hover preview stands over the applied photo.
  await page.locator("canvas.main-canvas").hover({ position: { x: 5, y: 5 } });
  await expect.poll(() => depth(page)).toEqual([undo, 0]);
}
async function undoTo(page: Page, undo: number, redo: number) {
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await expect.poll(() => depth(page)).toEqual([undo, redo]);
}

/** The one record in the page's local store, whole, packed for the trip. */
function readRecord(page: Page): Promise<string | null> {
  return page.evaluate(
    () =>
      new Promise<string | null>((resolve) => {
        const req = indexedDB.open("image-horse-edits");
        // Never CREATE the app's database: an empty one made here first would
        // keep the app's own open from adding its store, and every save fails.
        req.onupgradeneeded = () => req.transaction!.abort();
        req.onerror = () => resolve(null);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("edits")) { db.close(); resolve(null); return; }
          const all = db.transaction("edits").objectStore("edits").getAll();
          all.onsuccess = () => {
            db.close();
            if (all.result.length !== 1) { resolve(null); return; }
            const b64 = (u8: Uint8Array) => {
              let s = "";
              for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
              return btoa(s);
            };
            resolve(JSON.stringify(all.result[0], (_k, v) => (v instanceof Uint8Array ? { __b64: b64(v) } : v)));
          };
        };
      }),
  );
}

async function savedAt(page: Page, undo: number, redo: number) {
  await expect
    .poll(async () => {
      const r = await readRecord(page);
      return r ? [unpack(r).undoStack.length, unpack(r).redoStack.length] : null;
    }, { message: `the autosave wrote undo ${undo}, redo ${redo}`, timeout: 30_000 })
    .toEqual([undo, redo]);
}

const unpack = (json: string): SavedEdit =>
  JSON.parse(json, (_k, v) => (v && typeof v === "object" && "__b64" in v ? new Uint8Array(Buffer.from(v.__b64, "base64")) : v));
const pack = (edit: SavedEdit) =>
  JSON.stringify(edit, (_k, v) => (v instanceof Uint8Array ? { __b64: Buffer.from(v).toString("base64") } : v));

/** Put `packed` as the photo's only record, retire the op log, reload, Resume. */
async function resumeFrom(page: Page, packed: string) {
  // The photo's id, once the gallery lists it (rollback-drill.spec.ts reads it
  // the same way). An unedited photo is never autosaved, so nothing writes
  // over what goes in below.
  await expect
    .poll(() => photoIds(page), { message: "the gallery holds the one photo", timeout: 30_000 })
    .toHaveLength(1);
  const [id] = await photoIds(page);
  await page.evaluate(async ([json, key]) => {
    const edit = JSON.parse(json, (_k, v) => {
      if (v && typeof v === "object" && "__b64" in v) {
        const bin = atob(v.__b64);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
      }
      return v;
    });
    const db = (name: string) =>
      new Promise<IDBDatabase>((res, rej) => {
        const r = indexedDB.open(name);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    const done = (tx: IDBTransaction) =>
      new Promise<void>((res, rej) => {
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
    // Opened as the app opens it (version 1, its store made on upgrade), so a
    // database the app hasn't made yet comes out as the app would make it.
    const e = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open("image-horse-edits", 1);
      r.onupgradeneeded = () => {
        if (!r.result.objectStoreNames.contains("edits")) r.result.createObjectStore("edits");
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = e.transaction("edits", "readwrite");
    tx.objectStore("edits").clear();
    tx.objectStore("edits").put(edit, `edit-${key}`);
    await done(tx);
    e.close();
    const d = await db("image-horse-dexie");
    const tx2 = d.transaction("oplogManifests", "readwrite");
    const store = tx2.objectStore("oplogManifests");
    const all = store.getAll();
    all.onsuccess = () => { for (const m of all.result) store.put({ ...m, stale: true }); };
    await done(tx2);
    d.close();
  }, [packed, id] as const);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click();
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("276");
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await installAnnotationProbe(page);
  await openReview(page);
  return errors;
}

/** The gallery manifest's photo ids. */
function photoIds(page: Page): Promise<string[]> {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve) => {
        const req = indexedDB.open("image-horse-gallery");
        req.onupgradeneeded = () => req.transaction!.abort(); // read-only: never create it
        req.onerror = () => resolve([]);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("manifest")) { db.close(); resolve([]); return; }
          const r = db.transaction("manifest").objectStore("manifest").get("current");
          r.onsuccess = () => {
            db.close();
            resolve(((r.result as { photos?: { id: string }[] } | undefined)?.photos ?? []).map((p) => p.id));
          };
        };
      }),
  );
}

async function fresh(browser: Browser, base: string) {
  const page = await (await browser.newContext()).newPage();
  await open(page, base);
  return page;
}

test("Time Machine rollback drill: v10.3 opens a photo saved with branches, edit intact, branches dropped", async ({ page, browser }) => {
  test.setTimeout(300_000);
  if (!OLD_DIR) throw new Error("Set ROLLBACK_OLD_DIR to the built v10.3 checkout.");
  mkdirSync(SHOTS, { recursive: true });
  // v10.3's own archive reader, as its cloud leg runs it.
  const { decodeArchive: decodeV103 } = (await import(resolve(OLD_DIR, "app/src/lib/editArchive.ts"))) as {
    decodeArchive(data: Uint8Array): SavedEdit;
  };

  // 1. This build, the Beta on: one branch of two steps. Each step waits
  // for its save (history-forks.spec.ts, `forkTwoSteps`, says why).
  await open(page, NEW);
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Presets", exact: true }).first().click();
  await openReview(page);
  await presetTo(page, "Vivid", 1);
  await savedAt(page, 1, 0);
  await presetTo(page, "Noir", 2);
  await savedAt(page, 2, 0);
  await undoTo(page, 1, 1);
  await savedAt(page, 1, 1);
  await undoTo(page, 0, 2);
  await savedAt(page, 0, 2);
  await presetTo(page, "Warm", 1);
  await expect(branchRows(page)).toHaveCount(1);
  const edited = await hash(page);
  let local: string | null = null;
  await expect
    .poll(async () => {
      local = await readRecord(page);
      return local ? (unpack(local).branches ?? []).map((b) => b.steps.length) : null;
    }, { message: "this build saved the branch beside the edit", timeout: 30_000 })
    .toEqual([2]);
  await page.screenshot({ path: join(SHOTS, "1-new-build-with-branch.png") });
  const frame = Buffer.from(
    await engine(page, async (t) => {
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
    JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId,
    cap.exportQuality, cap.branches,
  );
  expect(cap.branches?.length, "the archive carries the branch").toBe(1);

  // 2. v10.3, from its local store: this build's record, as written.
  const oldLocal = await fresh(browser, OLD);
  const errorsLocal = await resumeFrom(oldLocal, local!);
  expect(await hash(oldLocal), "v10.3 opens the edit").toBe(edited);
  expect(await depth(oldLocal), "with its undo").toEqual([1, 0]);
  await expect(branchRows(oldLocal), "and no branch").toHaveCount(0);
  expect(errorsLocal, "nothing thrown").toEqual([]);
  await oldLocal.screenshot({ path: join(SHOTS, "2-v10.3-local-store.png") });

  // 3. v10.3, from the cloud copy alone, read by v10.3's own reader.
  const cloudCopy = decodeV103(archive);
  expect(cloudCopy.undoStack).toHaveLength(1);
  const oldCloud = await fresh(browser, OLD);
  const errorsCloud = await resumeFrom(oldCloud, pack(cloudCopy));
  expect(await hash(oldCloud), "v10.3 opens the cloud copy's edit").toBe(edited);
  expect(await depth(oldCloud)).toEqual([1, 0]);
  await expect(branchRows(oldCloud)).toHaveCount(0);
  expect(errorsCloud, "nothing thrown").toEqual([]);
  await oldCloud.screenshot({ path: join(SHOTS, "3-v10.3-cloud-copy.png") });

  // 4. Back on this build, with what v10.3 saved: still whole. v10.3 makes an
  // edit of its own first: until its save lands, the record in the store is the
  // one put in at step 3, and one undo step looks the same in both.
  await oldCloud.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await oldCloud.getByRole("button", { name: "Presets", exact: true }).first().click();
  await presetTo(oldCloud, "Noir", 2);
  const editedByOld = await hash(oldCloud);
  expect(editedByOld, "v10.3's edit shows").not.toBe(edited);
  let afterOld: string | null = null;
  await expect
    .poll(async () => {
      afterOld = await readRecord(oldCloud);
      return afterOld ? unpack(afterOld).undoStack.length : null;
    }, { message: "v10.3 saved its own edit (what step 3 put in has one undo step)", timeout: 30_000 })
    .toBe(2);
  const back = await fresh(browser, NEW);
  const errorsBack = await resumeFrom(back, afterOld!);
  expect(await hash(back), "this build reopens it, v10.3's edit intact").toBe(editedByOld);
  expect(await depth(back)).toEqual([2, 0]);
  expect(errorsBack, "nothing thrown").toEqual([]);
  await back.screenshot({ path: join(SHOTS, "4-new-build-reopens.png") });
});
