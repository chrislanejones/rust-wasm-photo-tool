import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { installAnnotationProbe } from "./annotation-benchmark-harness";
import { decodeCapture, type SavedEdit } from "../app/src/lib/editPersistence";
import { decodeArchive, encodeArchive } from "../app/src/lib/editArchive";

// Beta "history forks" (ADR-086, ported from the 09-24 Time Machine branch),
// against the PRODUCTION build in logged-out demo mode. tests/history_branches.rs
// proves the branch store; this proves the CLICK PATH — edit after undo, a row
// appears, clicking it puts the abandoned photo back — and that with the Beta
// OFF nothing appears at all.
//
// Presets are the edit: each click is one undo step with a distinct label and
// a visibly different photo, with no drag geometry to unwind.

test.setTimeout(120_000);
const FIXTURE_PNG = join(__dirname, "fixtures", "checker.png"); // 256×256

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

/** The photo as the user sees it. */
async function pixels(page: Page): Promise<string> {
  await page.waitForTimeout(400);
  return page.evaluate(
    () => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.toDataURL("image/png") ?? "",
  );
}

async function applyPreset(page: Page, name: string): Promise<void> {
  // The accessible name is the whole tooltip — "Apply Vivid — …".
  await page.getByRole("button", { name: new RegExp(`^Apply ${name} —`) }).first().click();
  // Leave the grid so no hover preview stands over the applied photo.
  await page.locator("canvas.main-canvas").hover({ position: { x: 5, y: 5 } });
  await page.waitForTimeout(300);
}

async function undo(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await page.waitForTimeout(300);
}

/** The Review panel holds the History section. */
async function openReview(page: Page): Promise<void> {
  if ((await page.getByText("History", { exact: true }).count()) === 0) {
    await page.getByRole("button", { name: "Review", exact: true }).first().click();
  }
  await expect(page.getByText("History", { exact: true }).first()).toBeVisible();
}

const branchList = (page: Page) => page.getByTestId("history-branches");
const branchRows = (page: Page) => branchList(page).locator(".history-list [role='button']");

async function boot(page: Page, forksOn: boolean): Promise<void> {
  if (forksOn) await page.addInitScript(() => localStorage.setItem("ih_history_forks", "1"));
  await blockExternalNetwork(page);
  await page.goto("/");
  const fileInput = page.locator('input[type="file"]').first();
  await fileInput.waitFor({ state: "attached" });
  await fileInput.setInputFiles(FIXTURE_PNG);
  const canvas = page.locator("canvas.main-canvas");
  await canvas.waitFor({ state: "visible", timeout: 60_000 });
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Presets", exact: true }).first().click();
  await openReview(page);
}

test("the invite link turns history forks on for this device", async ({ page }) => {
  await blockExternalNetwork(page);
  await page.goto("/?beta=history-forks");
  await page.locator('input[type="file"]').first().waitFor({ state: "attached" });
  expect(await page.evaluate(() => localStorage.getItem("ih_history_forks"))).toBe("1");
});

test("OFF: an edit after an undo clears redo and shows no branch list", async ({ page }) => {
  await boot(page, false);
  await applyPreset(page, "Vivid");
  await applyPreset(page, "Noir");
  await undo(page);
  await undo(page);
  const redo = page.getByRole("button", { name: "Redo", exact: true }).first();
  await expect(redo, "two steps to redo before the edit").toBeEnabled();

  await applyPreset(page, "Warm");

  await expect(redo, "the redo future is cleared, as always").toBeDisabled();
  await expect(branchList(page)).toHaveCount(0);
  await expect(page.getByText("Time Machine")).toHaveCount(0);
});

test("ON: an edit after an undo keeps the abandoned photo, and clicking it brings it back", async ({ page }) => {
  await boot(page, true);
  await expect(branchList(page), "nothing forked yet").toHaveCount(0);

  await applyPreset(page, "Vivid");
  await applyPreset(page, "Noir");
  const abandonedTip = await pixels(page);

  await undo(page);
  await undo(page);
  const atTheFork = await pixels(page);
  expect(atTheFork, "two undos are back at the original").not.toBe(abandonedTip);

  await applyPreset(page, "Warm");
  const otherTimeline = await pixels(page);
  expect(otherTimeline).not.toBe(atTheFork);

  await expect(branchList(page)).toBeVisible();
  await expect(branchRows(page), "one abandoned timeline, one row").toHaveCount(1);
  // Presets all label their step "Preset", so the row is told apart by its
  // step count: the abandoned Vivid -> Noir pair is two steps.
  await expect(branchRows(page).first().locator(".history-index")).toHaveText("2");

  // Keyboard path: focus the row and press Enter.
  await branchRows(page).first().focus();
  await page.keyboard.press("Enter");
  expect(await pixels(page), "the row lands on that timeline's tip — the Noir photo").toBe(abandonedTip);

  // The timeline just left took its place, so the trip is reversible…
  await expect(branchRows(page), "the way back is a row too").toHaveCount(1);
  await expect(branchRows(page).first().locator(".history-index"), "the Warm timeline: one step").toHaveText("1");
  await branchRows(page).first().click();
  expect(await pixels(page), "travelling back lands exactly where we were").toBe(otherTimeline);

  // …and plain undo still walks the timeline we are on.
  await undo(page);
  expect(await pixels(page), "one undo from Warm is the original").toBe(atTheFork);
});

test("ON: forgetting a timeline removes its row and leaves the photo alone", async ({ page }) => {
  await boot(page, true);
  await applyPreset(page, "Vivid");
  await undo(page);
  await applyPreset(page, "Noir");

  const row = branchRows(page).first();
  await expect(row).toBeVisible();
  const showing = await pixels(page);

  await row.hover();
  // Scoped to the ✕ itself: the row's own accessible name CONTAINS its
  // actions' labels, so a loose match finds the row and travels instead.
  await branchList(page).getByRole("button", { name: "Forget this timeline", exact: true }).first().click();

  await expect(branchList(page)).toHaveCount(0);
  expect(await pixels(page), "forgetting a branch is not an edit").toBe(showing);
});

// ── A branch survives a reload (ADR-113, doc 23 step 3) ─────────────────────
//
// The same fork as above, then a reload and Resume by each road a photo comes
// back: the saved edit (op log retired), the op log (the usual road: the main
// timeline from the log, the branch from the record), and the cloud copy
// alone (the local store cleared). Everything waits on the engine's state,
// never on a clock (ADR-121); pixels are the engine's composite hash.

type Probe = {
  undo_count(): Promise<number>;
  redo_count(): Promise<number>;
  composite_hash_hex(): Promise<string>;
  oplog_op_count(): Promise<number>;
  oplog_cursor(): Promise<number>;
  history_branch_count(): Promise<number>;
  capture_state(): Promise<Uint8Array>;
};

const engine = <T,>(page: Page, f: (t: Probe) => Promise<T>): Promise<T> =>
  page.evaluate(`(${f.toString()})(window.__annotationTool)`) as Promise<T>;

const hash = (page: Page) => engine(page, (t) => t.composite_hash_hex());
const depth = (page: Page) =>
  engine(page, async (t) => [await t.undo_count(), await t.redo_count()]);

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

/** Vivid, Noir, two undos, Warm: one branch of two steps. Each step waits
 *  for the autosave to write it, as a user who pauses would: the autosave's
 *  dirty check compares undo counts, so steps faster than a save can land
 *  back on a count already saved and read clean (PARKING_LOT, 12-18-2026). */
async function forkTwoSteps(page: Page) {
  await boot(page, true);
  await installAnnotationProbe(page);
  await presetTo(page, "Vivid", 1);
  await saved(page, 1, 0);
  await presetTo(page, "Noir", 2);
  await saved(page, 2, 0);
  const abandonedTip = await hash(page);
  await undoTo(page, 1, 1);
  await saved(page, 1, 1);
  await undoTo(page, 0, 2);
  await saved(page, 0, 2);
  await presetTo(page, "Warm", 1);
  const otherTimeline = await hash(page);
  await expect(branchRows(page)).toHaveCount(1);
  return { abandonedTip, otherTimeline };
}

/** The local record is at this point of the history. */
async function saved(page: Page, undo: number, redo: number) {
  await expect
    .poll(async () => (await localRecords(page)).map((r) => [r.undo, r.redo]), {
      message: `the autosave wrote undo ${undo}, redo ${redo}`,
      timeout: 30_000,
    })
    .toEqual([[undo, redo]]);
}

/** What the local store holds for the photo: one record, read whole. */
function localRecords(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{ key: string; undo: number; redo: number; branches: number[] }[]>((resolve) => {
        const req = indexedDB.open("image-horse-edits");
        // Never CREATE the app's database: an empty one made here first would
        // keep the app's own open from adding its store, and every save fails.
        req.onupgradeneeded = () => req.transaction!.abort();
        req.onerror = () => resolve([]);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains("edits")) { db.close(); resolve([]); return; }
          const store = db.transaction("edits").objectStore("edits");
          const keys = store.getAllKeys();
          const all = store.getAll();
          all.onsuccess = () => {
            db.close();
            resolve(all.result.map((r: { undoStack: unknown[]; redoStack: unknown[]; branches?: { steps: unknown[] }[] }, i: number) => ({
              key: String(keys.result[i]),
              undo: r.undoStack.length,
              redo: r.redoStack.length,
              branches: (r.branches ?? []).map((b) => b.steps.length),
            })));
          };
        };
      }),
  );
}

/** The saved edit has the fork: the one undo step under Warm, and the branch. */
async function recordSaved(page: Page) {
  await expect
    .poll(async () => (await localRecords(page)).map(({ undo, redo, branches }) => ({ undo, redo, branches })), {
      message: "the autosave wrote the branch beside the edit",
      timeout: 30_000,
    })
    .toEqual([{ undo: 1, redo: 0, branches: [2] }]);
}

/** The op log on disk has every op the engine has, at the engine's cursor. */
async function logSaved(page: Page) {
  const want = await engine(page, async (t) => [await t.oplog_op_count(), await t.oplog_cursor()]);
  expect(want[0], "the edits are in the op log").toBeGreaterThan(0);
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            new Promise<number[][]>((resolve) => {
              const req = indexedDB.open("image-horse-dexie");
              req.onupgradeneeded = () => req.transaction!.abort(); // read-only: never create it
              req.onsuccess = () => {
                const db = req.result;
                const all = db.transaction("oplogManifests").objectStore("oplogManifests").getAll();
                all.onsuccess = () => {
                  db.close();
                  resolve(all.result.filter((m: { stale?: boolean }) => !m.stale).map((m: { opCount: number; cursor: number }) => [m.opCount, m.cursor]));
                };
              };
              req.onerror = () => resolve([]);
            }),
        ),
      { message: "the op log on disk caught up", timeout: 30_000 },
    )
    .toEqual([want]);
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

async function reloadAndResume(page: Page) {
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click();
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("276");
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await installAnnotationProbe(page);
  await openReview(page);
}

/** After the reload: the branch is a row, it travels, and the way back is one. */
async function branchTravels(page: Page, before: { abandonedTip: string; otherTimeline: string }) {
  expect(await hash(page), "Resume shows the photo as it was left").toBe(before.otherTimeline);
  await expect(branchRows(page), "the branch came back").toHaveCount(1);
  await expect(branchRows(page).first().locator(".history-index")).toHaveText("2");

  await branchRows(page).first().click();
  await expect.poll(() => hash(page), { message: "the row lands on the branch's tip" }).toBe(before.abandonedTip);

  await expect(branchRows(page).first().locator(".history-index"), "the timeline left: Warm, one step").toHaveText("1");
  await branchRows(page).first().click();
  await expect.poll(() => hash(page), { message: "and back" }).toBe(before.otherTimeline);
}

test("ON: a branch survives a reload, from the saved edit", async ({ page }) => {
  const before = await forkTwoSteps(page);
  await recordSaved(page);
  await retireOplog(page);
  await reloadAndResume(page);
  expect(await engine(page, (t) => t.oplog_op_count()), "Resume read the saved edit, not the log").toBe(0);
  await branchTravels(page, before);
});

test("ON: a branch survives a reload, from the op log", async ({ page }) => {
  const before = await forkTwoSteps(page);
  await recordSaved(page);
  await logSaved(page);
  await reloadAndResume(page);
  expect(await engine(page, (t) => t.oplog_op_count()), "Resume replayed the op log").toBeGreaterThan(0);
  expect(await depth(page), "the main timeline is the log's").toEqual([1, 0]);
  await branchTravels(page, before);
});

test("ON: a branch survives a reload, from the cloud copy alone", async ({ page }) => {
  const before = await forkTwoSteps(page);
  await recordSaved(page);
  // The cloud leg: the capture the upload encodes, this build's encoder, then
  // this build's reader, as `getEdit` → `decodeArchive` hands it back.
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
  const cloud: SavedEdit = decodeArchive(
    encodeArchive(
      cap.canvasW, cap.canvasH, cap.canvasPng, cap.undoStack, cap.redoStack,
      JSON.stringify(cap.annotations), JSON.stringify(cap.shapes), cap.layers, cap.activeLayerId,
      cap.exportQuality, cap.branches,
    ),
  );
  expect(cloud.branches?.map((b) => b.steps.length), "the cloud copy carries the branch").toEqual([2]);
  // Named so the row shows the restore read THIS copy, not one an unload
  // save might write over it.
  cloud.branches![0].label = "Cloud copy";
  const [{ key }] = await localRecords(page);
  const toB64 = (u8: Uint8Array) => Buffer.from(u8).toString("base64");
  const packed = JSON.stringify(cloud, (_k, v) => (v instanceof Uint8Array ? { __b64: toB64(v) } : v));
  await page.evaluate(
    ([json, id]) =>
      new Promise<void>((resolve, reject) => {
        const edit = JSON.parse(json, (_k, v) => {
          if (v && typeof v === "object" && "__b64" in v) {
            const bin = atob((v as { __b64: string }).__b64);
            const out = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
            return out;
          }
          return v;
        });
        const req = indexedDB.open("image-horse-edits");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction("edits", "readwrite");
          // The local copy is gone; the cloud copy is all there is.
          tx.objectStore("edits").clear();
          tx.objectStore("edits").put(edit, id);
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => reject(tx.error);
        };
      }),
    [packed, key] as const,
  );
  await retireOplog(page);
  await reloadAndResume(page);
  await expect(branchRows(page).first(), "the row is the cloud copy's").toContainText("Cloud copy");
  await branchTravels(page, before);
});
