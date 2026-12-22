import { test, expect } from "../guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { installAnnotationProbe, screenPoint } from "../annotation-benchmark-harness";
import { decodeCapture, type SavedEdit } from "../../app/src/lib/editPersistence";
import { decodeArchive, encodeArchive } from "../../app/src/lib/editArchive";

// QC 12-21-2026 (docs/qc/qc-1221.md): v10.7 (`3202a82f`), its own production
// build, keyless (logged out). By hand, not in the suite. What the suite's own
// specs don't already ask:
//
//   T1  Forks on: undo 3, then DRAW (a real brush stroke) → a branch. Reload:
//       it is in History. Open it: that timeline is back, the one left is a
//       branch. Reload again: both are there. From the usual road, and with
//       only the cloud copy.
//   T2  Forks off: the same edits; no branch UI, and a reload as before.
//   T3  The #688 case: Vivid, Noir, Undo, Undo, Warm at full speed, reload:
//       Warm AND its branch.
//   T4  A 24 MP photo: 4 forks at one step survive a reload.
//   R1  Adaptive Review at 720, 800 and 1080 px tall.
//   E1  Single-image Export open on photo A, then B is picked under it.
//   G1-G3 The full-screen Gallery. It is signed in only, and this build has no
//       keys, so these drive the REAL component in the dev playground's
//       Gallery lab: PLAYGROUND_URL=<a `vite` server of the same tree>.
//
// Time Machine's T1 to T4 also ran on the local merge of the three a11y /
// Escape branches, where Review opens empty: openReview() adds History there.
// Every wait is on state (ADR-121).

test.setTimeout(240_000);
const fx = (p: string) => join(__dirname, "..", "fixtures", p);

type Probe = {
  undo_count(): Promise<number>;
  redo_count(): Promise<number>;
  composite_hash_hex(): Promise<string>;
  history_branch_count(): Promise<number>;
  capture_state(): Promise<Uint8Array>;
  width(): Promise<number>;
};
const engine = <T,>(page: Page, f: (t: Probe) => Promise<T>): Promise<T> =>
  page.evaluate(`(${f.toString()})(window.__annotationTool)`) as Promise<T>;
const hash = (page: Page) => engine(page, (t) => t.composite_hash_hex());
const depth = (page: Page) => engine(page, async (t) => [await t.undo_count(), await t.redo_count()]);

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue() : route.abort();
  });
}

const review = (page: Page) => page.locator('aside[aria-label="Review"]');
const branchList = (page: Page) => page.getByTestId("history-branches");
const branchRows = (page: Page) => branchList(page).locator(".history-list [role='button']");
const historyHead = (page: Page) => review(page).locator('section.review-section[data-section="history"]');

/** Review open with its History section, on master and on the add-and-close Review. */
async function openReview(page: Page): Promise<void> {
  if (!(await review(page).isVisible())) {
    await page.getByRole("button", { name: "Review", exact: true }).first().click();
    await expect(review(page)).toBeVisible();
  }
  const add = review(page).getByRole("button", { name: "Add section", exact: true });
  if ((await historyHead(page).count()) === 0 && (await add.count()) === 1) {
    await add.click();
    await review(page).locator(".review-picker").getByRole("button", { name: "History", exact: true }).click();
  }
  await expect(historyHead(page)).toBeVisible();
}

/** The live engine is reachable and holds the document the canvas shows. (A
 *  canvas nobody has drawn on is already 300 px wide, so its width alone
 *  says nothing.) */
async function engineReady(page: Page) {
  await expect(async () => {
    await installAnnotationProbe(page);
    const [w, shown] = [
      await engine(page, (t) => t.width()),
      await page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")!.width),
    ];
    expect(w).toBeGreaterThan(1);
    expect(shown).toBe(w);
  }).toPass({ timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 60_000 });
}

/** Opens the photo in the editor. Returns every error the page throws from
 *  here on, reloads included: read it at the end of the test. */
async function boot(page: Page, forksOn: boolean, file: Parameters<ReturnType<Page["locator"]>["setInputFiles"]>[0] = fx("checker.png")) {
  const errors: string[] = [];
  // Sign-in's script cannot load with the outside network blocked. Only that.
  page.on("pageerror", (e) => { if (!e.message.startsWith("Clerk: Failed to load Clerk")) errors.push(e.message); });
  if (forksOn) await page.addInitScript(() => localStorage.setItem("ih_history_forks", "1"));
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(file);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await engineReady(page);
  await openReview(page);
  return errors;
}

async function presets(page: Page) {
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Presets", exact: true }).first().click();
}
async function presetTo(page: Page, name: string, undo: number) {
  await page.getByRole("button", { name: new RegExp(`^Apply ${name} —`) }).first().click();
  await page.locator("canvas.main-canvas").hover({ position: { x: 5, y: 5 } });
  await expect.poll(() => depth(page), { message: `${name} is a step`, timeout: 30_000 }).toEqual([undo, 0]);
}
async function undoTo(page: Page, undo: number, redo: number) {
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await expect.poll(() => depth(page), { timeout: 30_000 }).toEqual([undo, redo]);
}

/** A real mouse stroke with the Brush: one undo step. */
async function draw(page: Page, undo: number) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Brush", exact: true }).first().click();
  const w = await engine(page, (t) => t.width());
  const a = await screenPoint(page, w * 0.25, w * 0.3);
  const b = await screenPoint(page, w * 0.7, w * 0.6);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => depth(page), { message: "the stroke is a step" }).toEqual([undo, 0]);
}

type Rec = { key: string; undo: number; redo: number; branches: number[] };
function localRecords(page: Page): Promise<Rec[]> {
  return page.evaluate(
    () =>
      new Promise<Rec[]>((resolve) => {
        const req = indexedDB.open("image-horse-edits");
        req.onupgradeneeded = () => req.transaction!.abort(); // read-only: never create it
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
              key: String(keys.result[i]), undo: r.undoStack.length, redo: r.redoStack.length,
              branches: (r.branches ?? []).map((b) => b.steps.length),
            })));
          };
        };
      }),
  );
}
type Rec2 = Omit<Rec, "key">;
async function recordSaved(page: Page, want: Rec2) {
  await expect
    .poll(async () => (await localRecords(page)).map(({ undo, redo, branches }) => ({ undo, redo, branches })), {
      message: "the autosave wrote the edit and its branches", timeout: 60_000,
    })
    .toEqual([want]);
}

function retireOplog(page: Page) {
  return page.evaluate(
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
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await engineReady(page);
  await openReview(page);
}

/** The local store is gone; what the upload would have sent is all there is. */
async function onlyTheCloudCopy(page: Page) {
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
  // Named, so the row proves the restore read THIS copy.
  cloud.branches![0].label = "Cloud copy";
  const [{ key }] = await localRecords(page);
  const packed = JSON.stringify(cloud, (_k, v) => (v instanceof Uint8Array ? { __b64: Buffer.from(v).toString("base64") } : v));
  await page.evaluate(
    ([json, id]) =>
      new Promise<void>((resolve, reject) => {
        const edit = JSON.parse(json, (_k, v) => {
          if (!v || typeof v !== "object" || !("__b64" in v)) return v;
          return Uint8Array.from(atob((v as { __b64: string }).__b64), (c) => c.charCodeAt(0));
        });
        const req = indexedDB.open("image-horse-edits");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction("edits", "readwrite");
          tx.objectStore("edits").clear();
          tx.objectStore("edits").put(edit, id);
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => reject(tx.error);
        };
      }),
    [packed, key] as const,
  );
  await retireOplog(page);
}

for (const road of ["the usual road", "the cloud copy alone"] as const) {
  test(`T1 forks on, ${road}: undo 3 and draw, reload, open the branch, reload again: both timelines`, async ({ page }) => {
    const errors = await boot(page, true);
    await presets(page);
    await presetTo(page, "Vivid", 1);
    await presetTo(page, "Noir", 2);
    await presetTo(page, "Cool", 3);
    const abandoned = await hash(page);
    await undoTo(page, 2, 1);
    await undoTo(page, 1, 2);
    await undoTo(page, 0, 3);
    await draw(page, 1);
    const drawn = await hash(page);
    expect(drawn).not.toBe(abandoned);
    await expect(branchRows(page)).toHaveCount(1);
    await recordSaved(page, { undo: 1, redo: 0, branches: [3] });
    if (road === "the cloud copy alone") await onlyTheCloudCopy(page);

    await reloadAndResume(page);
    expect(await hash(page), "the drawing is there").toBe(drawn);
    await expect(branchRows(page), "the branch is in History").toHaveCount(1);
    await expect(branchRows(page).first().locator(".history-index")).toHaveText("3");
    if (road === "the cloud copy alone") await expect(branchRows(page).first()).toContainText("Cloud copy");

    await branchRows(page).first().click();
    await expect.poll(() => hash(page), { message: "opening it is back on that timeline" }).toBe(abandoned);
    await expect(branchRows(page), "the timeline left is a branch now").toHaveCount(1);
    await expect(branchRows(page).first().locator(".history-index")).toHaveText("1");
    await recordSaved(page, { undo: 3, redo: 0, branches: [1] });

    await reloadAndResume(page);
    expect(await hash(page), "second reload: the opened timeline").toBe(abandoned);
    expect(await depth(page)).toEqual([3, 0]);
    await expect(branchRows(page), "and the drawing's branch").toHaveCount(1);
    await branchRows(page).first().click();
    await expect.poll(() => hash(page), { message: "which still holds the drawing" }).toBe(drawn);
    expect(errors, "nothing thrown").toEqual([]);
  });
}

test("T2 forks off: no branch UI, and a reload as before", async ({ page }) => {
  const errors = await boot(page, false);
  await presets(page);
  await presetTo(page, "Vivid", 1);
  await presetTo(page, "Noir", 2);
  await undoTo(page, 1, 1);
  await undoTo(page, 0, 2);
  await draw(page, 1);
  const drawn = await hash(page);
  await expect(page.getByText("Time Machine")).toHaveCount(0);
  await recordSaved(page, { undo: 1, redo: 0, branches: [] });
  await reloadAndResume(page);
  expect(await hash(page)).toBe(drawn);
  expect(await depth(page)).toEqual([1, 0]);
  await expect(branchList(page)).toHaveCount(0);
  await expect(page.getByText("Time Machine")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("T3 the fast sequence (#688), forks on: reload gives Warm and its branch", async ({ page }) => {
  const errors = await boot(page, true);
  await presets(page);
  await presetTo(page, "Vivid", 1);
  // The first save lands at one undo step: the count Warm comes back to.
  await recordSaved(page, { undo: 1, redo: 0, branches: [] });
  await presetTo(page, "Noir", 2);
  const noir = await hash(page);
  await undoTo(page, 1, 1);
  await undoTo(page, 0, 2);
  await presetTo(page, "Warm", 1);
  const warm = await hash(page);
  await recordSaved(page, { undo: 1, redo: 0, branches: [2] });
  await reloadAndResume(page);
  expect(await hash(page), "Warm").toBe(warm);
  await expect(branchRows(page), "and its branch").toHaveCount(1);
  await branchRows(page).first().click();
  await expect.poll(() => hash(page)).toBe(noir);
  expect(errors).toEqual([]);
});

/** A 6000×4000 JPEG, drawn in the page. */
async function photo24mp(page: Page): Promise<Buffer> {
  const b64 = await page.evaluate(async () => {
    const c = new OffscreenCanvas(6000, 4000);
    const g = c.getContext("2d")!;
    const l = g.createLinearGradient(0, 0, 6000, 4000);
    l.addColorStop(0, "#d9a066"); l.addColorStop(0.5, "#3b7dd8"); l.addColorStop(1, "#1d3b2a");
    g.fillStyle = l;
    g.fillRect(0, 0, 6000, 4000);
    for (let i = 0; i < 60; i++) { g.fillStyle = `hsl(${i * 31} 60% 55%)`; g.fillRect((i * 977) % 5600, (i * 613) % 3700, 260, 180); }
    const u8 = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 0.85 })).arrayBuffer());
    let s = "";
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
    return btoa(s);
  });
  return Buffer.from(b64, "base64");
}

test("T4 a 24 MP photo: 4 forks at one step survive a reload, and a 5th raises no error", async ({ page }) => {
  await page.goto("about:blank");
  const buffer = await photo24mp(page);
  const errors = await boot(page, true, { name: "big-24mp.jpg", mimeType: "image/jpeg", buffer });
  await presets(page);
  const tips: string[] = [];
  const names = ["Vivid", "Noir", "Warm", "Cool", "Enhance", "Noir"];
  for (let i = 0; i < 4; i++) {
    await presetTo(page, names[i]!, 1);
    tips.push(await hash(page));
    await undoTo(page, 0, 1);
  }
  await presetTo(page, names[4]!, 1);
  await expect(branchRows(page), "four forks at the photo").toHaveCount(4);
  const live = await hash(page);
  await recordSaved(page, { undo: 1, redo: 0, branches: [1, 1, 1, 1] });
  await reloadAndResume(page);
  expect(await hash(page)).toBe(live);
  await expect(branchRows(page), "all four are back").toHaveCount(4);
  // And each still holds its own photo. The timeline left goes to the
  // front of the list, so opening the last row four times visits the four saved.
  const opened: string[] = [];
  for (let i = 0; i < 4; i++) {
    const was = await hash(page);
    await branchRows(page).last().click();
    await expect.poll(() => hash(page), { message: `branch ${i + 1} opens` }).not.toBe(was);
    opened.push(await hash(page));
  }
  expect([...opened].sort(), "the four photos saved").toEqual([...tips].sort());
  const size = await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>("canvas.main-canvas")!; return `${c.width}×${c.height}`; });

  await presets(page);
  await undoTo(page, 0, 1);
  await presetTo(page, names[5]!, 1);
  await expect.poll(() => engine(page, (t) => t.history_branch_count())).toBeGreaterThanOrEqual(4);
  const held = await engine(page, (t) => t.history_branch_count());
  await expect(branchRows(page)).toHaveCount(held);
  console.log("T4", JSON.stringify({ upload: "6000×4000", document: size, tips: new Set(tips).size, heldAfterFifth: held }));
  expect(errors).toEqual([]);
});

// ── Adaptive Review (#683) ──────────────────────────────────────────────────

test("R1 Review shares its height by need at 720, 800 and 1080 px tall, floors kept", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await boot(page, false);
  test.skip((await review(page).locator(".review-toggles").count()) === 0, "the add-and-close Review: review-adaptive.spec.ts covers it");
  await presets(page);
  const names = ["Vivid", "Noir", "Warm", "Cool"];
  for (let i = 0; i < 12; i++) await presetTo(page, names[i % 4]!, i + 1);
  const rows: unknown[] = [];
  for (const height of [720, 800, 1080]) {
    await page.setViewportSize({ width: 1440, height });
    await expect.poll(() => page.evaluate(() => window.innerHeight)).toBe(height);
    await expect.poll(() => review(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    const m = await review(page).evaluate((p) => {
      const body = p.querySelector<HTMLElement>("[data-review-body]")!;
      return {
        overflow: body.scrollHeight - body.clientHeight,
        secs: [...p.querySelectorAll<HTMLElement>("section.review-section")].map((s) => {
          const probe = document.createElement("div");
          probe.style.cssText = `position:absolute;visibility:hidden;height:var(--review-floor-${s.dataset.section})`;
          body.appendChild(probe);
          const floor = probe.getBoundingClientRect().height;
          probe.remove();
          const list = s.querySelector<HTMLElement>(":scope > .history-list")!;
          const lb = list.getBoundingClientRect();
          const whole = [...list.querySelectorAll(":scope > .full-width-badge")].filter((r) => {
            const b = r.getBoundingClientRect();
            return b.top >= lb.top - 1 && b.bottom <= lb.bottom + 1;
          });
          return { key: s.dataset.section!, h: Math.round(s.getBoundingClientRect().height), floor: Math.round(floor), whole: whole.length, current: whole.some((r) => r.getAttribute("aria-current") === "step" || !!r.querySelector('[aria-current="step"]')) };
        }),
      };
    });
    rows.push({ height, ...m });
    const hist = m.secs.find((s) => s.key === "history")!;
    const lay = m.secs.find((s) => s.key === "layers")!;
    expect(m.overflow, `${height}: the default sections fit`).toBeLessThanOrEqual(1);
    expect(hist.h, `${height}: History keeps its floor`).toBeGreaterThanOrEqual(hist.floor - 1);
    expect(lay.whole, `${height}: a whole layer row`).toBeGreaterThanOrEqual(1);
    expect(hist.current, `${height}: the current step is in view`).toBe(true);
    expect(hist.h, `${height}: 13 steps get more room than the short lists`).toBeGreaterThan(lay.h);
  }
  console.log("R1", JSON.stringify(rows));
});

// ── Single-image Export (#701) ──────────────────────────────────────────────

test("E1 Export open on A, B picked under it: never exports B under A's name", async ({ page }) => {
  await blockExternalNetwork(page);
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles([
    { name: "alpha.png", mimeType: "image/png", buffer: readFileSync(fx("checker.png")) },
    { name: "bravo.png", mimeType: "image/png", buffer: readFileSync(fx("resize-256.png")) },
  ]);
  const thumb = (n: string) => page.getByRole("button", { name: `Select photo ${n}` });
  await expect(thumb("bravo")).toHaveCount(1, { timeout: 60_000 });
  await thumb("alpha").click();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.getByRole("button", { name: /^Export or Share Image/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("textbox", { name: "File Name" })).toHaveValue(/^alpha/);
  // The dialog is modal, so no pointer reaches the gallery: the switch is a
  // DOM click, standing in for an import that lands or a late load.
  await page.evaluate(() => document.querySelector<HTMLElement>('[aria-label="Select photo bravo"]')!.click());
  await expect(page.getByText("The open photo changed, so Export closed. Choose Export again to export it.")).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.getByRole("button", { name: /^Export or Share Image/ }).click();
  await expect(dialog.getByRole("textbox", { name: "File Name" })).toHaveValue(/^bravo/);
});

// ── The full-screen Gallery (#694), in the playground's Gallery lab ─────────

const LAB = process.env.PLAYGROUND_URL;
const viewer = (page: Page) => page.locator("[data-gallery-viewer]");
const actions = (page: Page) => page.getByTestId("action-log");

async function lab(page: Page, fixture = "nine photos") {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${LAB}/playground.html?lab=Gallery&fixture=${encodeURIComponent(fixture)}`);
  const open = page.getByTestId("open-viewer");
  await expect(open).toBeEnabled({ timeout: 60_000 });
  await open.click();
  await expect(viewer(page)).toHaveAttribute("data-view", "grid");
}

test.describe("full-screen Gallery (playground)", () => {
  test.skip(!LAB, "set PLAYGROUND_URL");

  test("G1 choose three, inspect one at 100%, export exactly those three", async ({ page }) => {
    await lab(page);
    const checks = viewer(page).getByRole("checkbox");
    const names = await checks.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")!.replace(/^Select /, "")));
    for (const i of [1, 4, 7]) await checks.nth(i).click();
    await expect(viewer(page).getByRole("button", { name: "Export (3)" })).toBeVisible();
    await viewer(page).getByRole("button", { name: new RegExp(`^${names[4]!.replace(/\W/g, "\\$&")}, 5 of 9`) }).click();
    await expect(viewer(page)).toHaveAttribute("data-view", "photo");
    await viewer(page).getByRole("group", { name: "Zoom" }).getByRole("button", { name: /100%/ }).click();
    await expect(viewer(page).getByRole("group", { name: / at 100%: drag/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(viewer(page)).toHaveAttribute("data-view", "grid");
    await viewer(page).getByRole("button", { name: "Export (3)" }).click();
    await expect(viewer(page)).toHaveCount(0);
    await expect(actions(page)).toContainText(`export handoff: ${[1, 4, 7].map((i) => names[i]).join(", ")}`);
    await expect(actions(page)).not.toContainText("LEAKED");
  });

  test("G2 keyboard: Space ticks, Enter opens, arrows walk", async ({ page }) => {
    await lab(page);
    const first = viewer(page).getByRole("checkbox").first();
    await first.focus();
    await page.keyboard.press("Space");
    await expect(first).toHaveAttribute("aria-checked", "true");
    await viewer(page).getByRole("button", { name: /, 1 of 9$/ }).focus();
    await page.keyboard.press("Enter");
    await expect(viewer(page)).toHaveAttribute("data-view", "photo");
    const at = page.getByTestId("gallery-viewer-position");
    await expect(at).toContainText("1 of 9");
    for (const [k, n] of [["ArrowRight", 2], ["End", 9], ["ArrowLeft", 8], ["Home", 1]] as const) {
      await page.keyboard.press(k);
      await expect(at).toContainText(`${n} of 9`);
    }
    await expect(actions(page)).not.toContainText("LEAKED");
  });

  test("G3 Escape goes photo, grid, closed, one layer at a time, and focus returns", async ({ page }) => {
    await lab(page);
    await viewer(page).getByRole("button", { name: /, 3 of 9$/ }).click();
    await expect(viewer(page)).toHaveAttribute("data-view", "photo");
    await page.keyboard.press("Escape");
    await expect(viewer(page)).toHaveAttribute("data-view", "grid");
    await page.keyboard.press("Escape");
    await expect(viewer(page)).toHaveCount(0);
    await expect(page.getByTestId("open-viewer")).toBeFocused();
    await expect(actions(page)).not.toContainText("LEAKED");
  });
});
