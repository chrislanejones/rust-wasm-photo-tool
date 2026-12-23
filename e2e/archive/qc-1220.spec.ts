import { test, expect } from "../guard/test";
import type { Page, Request } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { installAnnotationProbe } from "../annotation-benchmark-harness";

// QC 12-20-2026 (docs/qc/qc-1220.md): v10.6 (`b11d05dc`), its own production
// build, keyless (logged out). What the suite's own specs don't already ask:
//
//   A1  The autosave fix (#688): Vivid, Noir, Undo, Undo, Warm as fast as the
//       app answers, then a photo switch at once, History forks ON (the suite
//       runs the switch with forks off only). Back on the photo: Warm.
//   A2  Idle for 30 s after the sequence: no extra saves. Forks off and on
//       (the suite idles 10 s, forks off).
//   X1  Export ticked (#677): 3 ticked → "3 images" → a ZIP of 3 files.
//   X2  Nothing ticked → the open photo, one file.
//   R1  Resize & Compress (#679, #674): Image weight = the status bar's size =
//       the downloaded file's bytes, KB = 1,000.
//   H1  HEIC Beta (v10.5): off → no libheif request; on → a .heic opens; off
//       again → the photo resumes, the picker drops .heic, and libheif is
//       not requested again.
//
// Smart Brush reload and the phone run as the suite's own specs
// (smart-stroke-survives-reload, phone-no-engine) against the same build.
// Every wait is on state (ADR-121), except A2's idle, which IS the check.

test.setTimeout(240_000);
const fx = (p: string) => join(__dirname, "..", "fixtures", p);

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
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) return route.continue();
    return route.abort();
  });
}

async function dismissNotices(page: Page): Promise<void> {
  for (let i = 0; i < 6; i++) {
    const ok = page.getByRole("dialog").getByRole("button", { name: /^(Got it|Continue)$/ });
    if (!(await ok.isVisible().catch(() => false))) return;
    await ok.click();
  }
}

// ── The autosave (A1, A2) ───────────────────────────────────────────────────

async function bootPresets(page: Page, forksOn: boolean, files: string[]): Promise<void> {
  if (forksOn) await page.addInitScript(() => localStorage.setItem("ih_history_forks", "1"));
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(files);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), { timeout: 30_000 })
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Presets", exact: true }).first().click();
  await installAnnotationProbe(page);
}

async function presetTo(page: Page, name: string, undo: number) {
  await page.getByRole("button", { name: new RegExp(`^Apply ${name} —`) }).first().click();
  await page.locator("canvas.main-canvas").hover({ position: { x: 5, y: 5 } });
  await expect.poll(() => depth(page), { message: `${name} is a step` }).toEqual([undo, 0]);
}

async function undoTo(page: Page, undo: number, redo: number) {
  await page.getByRole("button", { name: "Undo", exact: true }).first().click();
  await expect.poll(() => depth(page)).toEqual([undo, redo]);
}

/** A saved record holds the photo the engine shows (or `__ihWant`), byte for byte. */
function savedIsEngine(page: Page): Promise<boolean> {
  return page.evaluate(async () => {
    const w = window as unknown as {
      __annotationTool: { capture_composite(): Promise<{ width: number; height: number; rgba: Uint8Array }> };
      __ihWant?: { width: number; height: number; rgba: Uint8Array };
    };
    const live = w.__ihWant ?? (await w.__annotationTool.capture_composite());
    const pngs = await new Promise<Uint8Array[]>((resolve) => {
      const req = indexedDB.open("image-horse-edits");
      req.onupgradeneeded = () => req.transaction!.abort();
      req.onerror = () => resolve([]);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("edits")) { db.close(); resolve([]); return; }
        const all = db.transaction("edits").objectStore("edits").getAll();
        all.onsuccess = () => { db.close(); resolve(all.result.map((r: { canvasPng: Uint8Array }) => r.canvasPng)); };
      };
    });
    for (const png of pngs) {
      const bmp = await createImageBitmap(new Blob([png], { type: "image/png" }), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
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

async function savedAsEngine(page: Page, message: string) {
  await expect.poll(() => savedIsEngine(page), { message, timeout: 30_000 }).toBe(true);
}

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

test("A1 forks on: the fast sequence, then a photo switch at once; back on the photo it is Warm", async ({ page }) => {
  await bootPresets(page, true, [fx("checker.png"), fx("resize-256.png")]);
  const thumbs = page.locator('[aria-label^="Select photo"]');
  await expect(thumbs).toHaveCount(2);
  const { warm } = await fastSequence(page);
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

for (const forksOn of [false, true]) {
  test(`A2 forks ${forksOn ? "on" : "off"}: idle for 30 s after the sequence, no extra saves`, async ({ page }) => {
    await bootPresets(page, forksOn, [fx("checker.png")]);
    await fastSequence(page);
    await savedAsEngine(page, "the autosave wrote Warm");
    await page.evaluate(() => {
      const w = window as unknown as { __ihPuts: number };
      w.__ihPuts = 0;
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<IDBObjectStore["put"]>) {
        if (this.name === "edits") w.__ihPuts++;
        return put.apply(this, args);
      };
    });
    // Thirty seconds of nothing, by the page's own clock: the check itself.
    await page.evaluate(() => new Promise((r) => setTimeout(r, 30_000)));
    const puts = await page.evaluate(() => (window as unknown as { __ihPuts: number }).__ihPuts);
    console.log(`A2 forks ${forksOn ? "on" : "off"}: ${puts} saves in 30 s idle`);
    expect(puts, "no save without an edit").toBe(0);
  });
}

// ── Export ticked (X1, X2) ──────────────────────────────────────────────────

function zipNames(buf: Buffer): string[] {
  const out: string[] = [];
  for (let i = buf.indexOf("PK\x01\x02", 0, "latin1"); i >= 0; i = buf.indexOf("PK\x01\x02", i + 4, "latin1")) {
    const n = buf.readUInt16LE(i + 28);
    out.push(buf.subarray(i + 46, i + 46 + n).toString("utf8"));
  }
  return out;
}

async function fourPhotos(page: Page) {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  const sky = readFileSync(fx("sky-building.png"));
  await input.setInputFiles([
    { name: "alpha.png", mimeType: "image/png", buffer: readFileSync(fx("checker.png")) },
    { name: "bravo.png", mimeType: "image/png", buffer: sky },
    { name: "charlie.png", mimeType: "image/png", buffer: Buffer.concat([sky, Buffer.from([0])]) },
    { name: "delta.png", mimeType: "image/png", buffer: readFileSync(fx("resize-256.png")) },
  ]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.getByRole("button", { name: /^Select photo / })).toHaveCount(4, { timeout: 30_000 });
  await dismissNotices(page);
  await page.getByRole("button", { name: "Select photo alpha" }).click();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
}

async function tick(page: Page, name: string) {
  const thumb = page.getByRole("button", { name: `Select photo ${name}` });
  await thumb.hover();
  await thumb.locator("xpath=ancestor-or-self::*[.//*[@aria-label='Select image']][1]").getByLabel("Select image").click();
}

const openExport = (page: Page) => page.getByRole("button", { name: /^Export or Share Image/ }).click();

test("X1 three ticked: '3 images', and the ZIP holds those three", async ({ page }) => {
  await fourPhotos(page);
  for (const n of ["bravo", "charlie", "delta"]) await tick(page, n);
  const dialog = page.getByRole("dialog");
  await openExport(page);
  await expect(dialog.getByRole("radio", { name: "Selected images (3)" })).toHaveAttribute("aria-checked", "true");
  await expect(dialog.getByText(/^3 images · /)).toBeVisible();
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    dialog.getByRole("button", { name: "Download ZIP (3)" }).click(),
  ]);
  const names = zipNames(readFileSync((await dl.path())!));
  console.log("X1", dl.suggestedFilename(), JSON.stringify(names));
  expect(names).toHaveLength(3);
  for (const n of ["bravo", "charlie", "delta"]) expect(names.some((x) => x.startsWith(n)), n).toBe(true);
  expect(names.some((x) => x.startsWith("alpha")), "not the open, unticked photo").toBe(false);
});

test("X2 nothing ticked: the open photo, one file", async ({ page }) => {
  await fourPhotos(page);
  const dialog = page.getByRole("dialog");
  await openExport(page);
  await expect(dialog.getByRole("radio", { name: "Selected image", exact: true })).toHaveAttribute("aria-checked", "true");
  const [one] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    dialog.getByRole("button", { name: /^Download/ }).last().click(),
  ]);
  console.log("X2", one.suggestedFilename());
  expect(one.suggestedFilename()).not.toMatch(/\.zip$/);
  expect(one.suggestedFilename()).toMatch(/^alpha/);
});

// ── Resize & Compress (R1) ──────────────────────────────────────────────────

test("R1 Image weight = the status bar = the downloaded file's bytes (KB = 1,000), PNG and WebP", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await blockExternalNetwork(page);
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles([fx("sky-building.png")]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await dismissNotices(page);
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Resize & Compress", exact: true }).first().click();
  const box = page.getByTestId("pagespeed-box");
  const readout = page.getByTestId("image-weight");
  const quality = await page.getByRole("slider", { name: "Quality" }).getAttribute("aria-valuetext");

  const rows: Record<string, { panel: string; bar: string; file: number; fileKB: string }> = {};
  for (const format of ["PNG", "WebP"]) {
    await box.getByRole("radio", { name: format, exact: true }).click();
    await expect(readout.getByRole("status")).toHaveCount(0, { timeout: 15_000 });
    await expect(readout).toContainText("KB", { timeout: 15_000 });
    await expect(readout).not.toContainText("≈", { timeout: 15_000 });
    const panel = (await readout.locator("span.tabular-nums").first().textContent())!.split(" / ")[0].trim();
    const bar = (await page.getByTestId("status-file-size").textContent())!.trim();

    await openExport(page);
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("group", { name: "Format" }).or(dialog.getByRole("radiogroup", { name: "Format" })).getByRole("radio", { name: new RegExp(`^${format}`) }).first().click();
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), dialog.getByRole("button", { name: /^Download/ }).last().click()]);
    const file = readFileSync((await dl.path())!).length;
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    rows[format] = { panel, bar, file, fileKB: `${Math.round(file / 1000)} KB` };
  }
  console.log("R1", `quality ${quality}`, JSON.stringify(rows));
  for (const [format, r] of Object.entries(rows)) {
    expect(r.bar, `${format}: the status bar says what the panel says`).toBe(r.panel);
    expect(r.fileKB, `${format}: the file weighs what the panel says`).toBe(r.panel);
  }
});

// ── HEIC Beta (H1) ──────────────────────────────────────────────────────────

const PROJECT_ACCEPT = ".ihorse,.psd,image/vnd.adobe.photoshop,.ora";

test("H1 HEIC Beta off → on → off: libheif only while on, the picker follows", async ({ page }) => {
  const libheif: string[] = [];
  page.context().on("request", (r: Request) => { if (/libheif/i.test(r.url())) libheif.push(r.url()); });
  await blockExternalNetwork(page);
  const input = page.locator('input[type="file"]').first();

  // Off.
  await page.goto("/");
  await input.waitFor({ state: "attached", timeout: 30_000 });
  await expect(input).toHaveAttribute("accept", `image/*,.svg,${PROJECT_ACCEPT}`);
  await input.setInputFiles([fx("sky-building-600x400.heic")]);
  await expect(page.getByText("Couldn't open sky-building-600x400.heic.")).toBeVisible({ timeout: 30_000 });
  expect(libheif, "off: no libheif").toEqual([]);

  // On.
  await page.evaluate(() => localStorage.setItem("ih_heic_import", "1"));
  await page.reload();
  await input.waitFor({ state: "attached", timeout: 30_000 });
  await expect(input).toHaveAttribute("accept", `image/*,.svg,.heic,.heif,.hif,${PROJECT_ACCEPT}`);
  expect(libheif, "on, nothing opened yet: no libheif").toEqual([]);
  await input.setInputFiles([fx("sky-building-600x400.heic")]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator(".status-zoom", { hasText: "Photo:" }).first()).toHaveText("Photo: 600×400", { timeout: 60_000 });
  expect(libheif.length, "on: libheif fetched for the .heic").toBeGreaterThan(0);
  const onCount = libheif.length;

  // Off again.
  await page.evaluate(() => localStorage.removeItem("ih_heic_import"));
  await page.reload();
  // The photo is stored, so the app greets with "Welcome back": the photo that
  // came in as HEIC (stored as WebP) opens with the Beta off, no libheif.
  await page.getByRole("button", { name: "Resume editing" }).click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator(".status-zoom", { hasText: "Photo:" }).first()).toHaveText("Photo: 600×400", { timeout: 60_000 });
  await expect(page.locator('input[type="file"]').first()).toHaveAttribute("accept", `image/*,.svg,${PROJECT_ACCEPT}`);
  console.log("H1", JSON.stringify({ onRequests: onCount, afterOff: libheif.length - onCount }));
  expect(libheif.length, "off again: libheif not requested again").toBe(onCount);
});
