import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { decimalSize, percentSmaller } from "../app/src/lib/fileSavings";

// ─────────────────────────────────────────────────────────────────────────────
// The first bulk night (Night 10-28, §2), through the real UI:
//   233 · Gallery › Select ▾ ticks photos by a rule.
//   227 · Batch › Resize & Compress, from each stored original, never bigger.
//   229 · Export recipes in Download All; the gallery is not changed.
//
// The photos are drawn in the page (gradient + noise, so they weigh what a
// photo weighs) and handed to the file input as JPEG bytes — no large
// fixtures in the repo.
// ─────────────────────────────────────────────────────────────────────────────

type Spec = { name: string; w: number; h: number; q: number };

const LARGE: Spec[] = [
  { name: "wide-1", w: 3200, h: 2400, q: 0.95 },
  { name: "wide-2", w: 3000, h: 2000, q: 0.95 },
  { name: "wide-3", w: 2800, h: 2100, q: 0.95 },
  { name: "tall-1", w: 2400, h: 3200, q: 0.95 },
  { name: "tall-2", w: 2000, h: 3000, q: 0.95 },
  { name: "square-1", w: 2400, h: 2400, q: 0.95 },
];

async function makeJpegs(page: Page, specs: Spec[]) {
  const b64 = await page.evaluate(async (specs) => {
    const out: string[] = [];
    for (const s of specs) {
      const c = new OffscreenCanvas(s.w, s.h);
      const ctx = c.getContext("2d")!;
      const g = ctx.createLinearGradient(0, 0, s.w, s.h);
      g.addColorStop(0, "#3a6ea5");
      g.addColorStop(1, "#f4c542");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.w, s.h);
      const img = ctx.getImageData(0, 0, s.w, s.h);
      let seed = s.w * 31 + s.h;
      for (let i = 0; i < img.data.length; i += 4) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        const n = (seed % 48) - 24;
        img.data[i] += n;
        img.data[i + 1] += n;
        img.data[i + 2] += n;
      }
      ctx.putImageData(img, 0, 0);
      const blob = await c.convertToBlob({ type: "image/jpeg", quality: s.q });
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      out.push(btoa(bin));
    }
    return out;
  }, specs);
  return specs.map((s, i) => ({ name: `${s.name}.jpg`, mimeType: "image/jpeg", buffer: Buffer.from(b64[i]!, "base64") }));
}

async function open(page: Page, specs: Spec[], extra: { name: string; mimeType: string; buffer: Buffer }[] = []) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
  await page.goto("/");
  const files = [...(await makeJpegs(page, specs)), ...extra];
  await page.locator('input[type="file"]').first().setInputFiles(files);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator('[aria-label^="Select photo"]')).toHaveCount(files.length, { timeout: 60_000 });
  await page.waitForTimeout(1500);
}

/** The photos whose gallery tick is on. The tick is the thumb's inner
 *  toggle ("Select image", or "Exception" while Batch is open). */
async function ticked(page: Page): Promise<string[]> {
  const names = await page.locator('[aria-label^="Select photo"]').evaluateAll((els) =>
    els
      .filter((el) => el.querySelector('button[aria-pressed="true"]'))
      .map((el) => el.getAttribute("aria-label")!.replace("Select photo ", "")),
  );
  return names.sort();
}

async function selectBy(page: Page, item: string) {
  await page.getByRole("button", { name: "Select by", exact: true }).click();
  await page.getByRole("menu", { name: "Select by" }).getByRole("menuitem", { name: item, exact: true }).click();
}

async function openBatchResize(page: Page) {
  await page.getByRole("button", { name: "Batch", exact: true }).first().click();
  await page.getByRole("toolbar", { name: "Batch sub-tools" }).getByRole("button", { name: "Resize & Compress", exact: true }).click();
  await expect(page.getByRole("radiogroup", { name: "Which photos" })).toBeVisible();
}

type Row = { name: string; status: string; width: number; height: number; mime: string; text: string };

async function resultRows(page: Page): Promise<Row[]> {
  return page.getByRole("list", { name: "Resize results" }).locator("li").evaluateAll((lis) =>
    lis.map((li) => {
      const out = li.querySelector("[data-width]");
      return {
        name: li.querySelector("span span")?.textContent ?? "",
        status: li.getAttribute("data-status") ?? "",
        width: Number(out?.getAttribute("data-width") ?? 0),
        height: Number(out?.getAttribute("data-height") ?? 0),
        mime: out?.getAttribute("data-mime") ?? "",
        text: li.textContent ?? "",
      };
    }),
  );
}

/** Sample the JS heap while a run is going; returns a stop() with the peak. */
async function heapSampler(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __peak: number; __timer: number };
    const mem = () => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;
    w.__peak = mem();
    w.__timer = window.setInterval(() => (w.__peak = Math.max(w.__peak, mem())), 50);
  });
  return async () =>
    page.evaluate(() => {
      const w = window as unknown as { __peak: number; __timer: number };
      clearInterval(w.__timer);
      return w.__peak;
    });
}

// ── 233 · Select by ─────────────────────────────────────────────────────────

test("Select ▾ Portrait ticks exactly the portrait photos; Shift adds; Invert flips", async ({ page }) => {
  await open(page, LARGE.map((s) => ({ ...s, w: Math.round(s.w / 4), h: Math.round(s.h / 4) })));
  await selectBy(page, "Portrait");
  expect(await ticked(page)).toEqual(["tall-1", "tall-2"]);

  // Square REPLACES the ticks…
  await selectBy(page, "Square");
  expect(await ticked(page)).toEqual(["square-1"]);
  // …and Shift-click ADDS.
  await page.getByRole("button", { name: "Select by", exact: true }).click();
  await page.getByRole("menuitem", { name: "Portrait", exact: true }).click({ modifiers: ["Shift"] });
  expect(await ticked(page)).toEqual(["square-1", "tall-1", "tall-2"]);

  await selectBy(page, "Invert");
  expect(await ticked(page)).toEqual(["wide-1", "wide-2", "wide-3"]);

  // The ticks are Batch's Exceptions (ADR-079).
  await openBatchResize(page);
  await expect(page.getByRole("radio", { name: /^Exceptions · 3$/ })).toBeVisible();
});

// ── 227 · Batch › Resize & Compress ─────────────────────────────────────────

/** Size is one slider since the presets rule (12-10-2026): Keep at the
 *  track's left end, 1080 · 1600 · 2048 over it when the panel has room, any
 *  width in its number box. The box works at every height, so type it. */
async function outputSize(page: Page, width: number): Promise<void> {
  const box = page.getByRole("spinbutton", { name: "Output size value", exact: true });
  await box.click();
  await box.fill(String(width));
  await box.press("Enter");
  await expect(page.getByRole("slider", { name: "Output size", exact: true })).toHaveAttribute("aria-valuetext", `${width}px`);
}

test("Batch Resize 1600 / WebP / under 300 KB on 6 large photos", async ({ page }) => {
  test.setTimeout(300_000);
  await open(page, LARGE);
  await openBatchResize(page);

  await outputSize(page, 1600);
  await page.getByRole("radio", { name: "WebP", exact: true }).click();
  await page.getByLabel("Under (KB, optional)").fill("300");

  const stop = await heapSampler(page);
  await page.getByRole("button", { name: /^Resize All Images/ }).click();
  await expect(page.getByRole("list", { name: "Resize results" }).locator("li")).toHaveCount(6, { timeout: 240_000 });
  const peak = await stop();
  console.log(`PEAK_JS_HEAP_MB ${(peak / 1024 / 1024).toFixed(1)}`);

  const rows = await resultRows(page);
  console.log("ROWS\n" + rows.map((r) => r.text).join("\n"));
  for (const r of rows) {
    expect(r.status, r.text).toBe("resized");
    expect(r.width, r.text).toBeLessThanOrEqual(1600);
    expect(r.mime, r.text).toBe("image/webp");
    const after = Number(/→ ([\d,]+) KB/.exec(r.text)![1]!.replace(/,/g, ""));
    expect(after, r.text).toBeLessThanOrEqual(300);
  }
  // 300 KB is 300,000 bytes (#204), not 307,200: the bytes written agree with
  // the label, which rounds up.
  for (const r of await rowBytes(page)) expect(r.after, r.text).toBeLessThanOrEqual(300_000);
  // From the ORIGINALS: the photos not on the canvas came out 1600 wide even
  // though the working copy is capped at 2048 — and none came out bigger.
  expect(rows.filter((r) => r.name.startsWith("wide")).every((r) => r.width === 1600)).toBe(true);
});

test("a photo that would grow is kept and reported", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, [
    { name: "tiny-q10", w: 400, h: 300, q: 0.1 },
    { name: "wide-1", w: 1200, h: 900, q: 0.9 },
  ]);
  await openBatchResize(page);
  await outputSize(page, 1600);
  // Re-encoding a q10 JPEG at q100 can only grow it.
  await page.getByRole("slider", { name: "Quality" }).fill("100");
  await page.getByRole("button", { name: /^Resize All Images/ }).click();
  await expect(page.getByRole("list", { name: "Resize results" }).locator("li")).toHaveCount(2, { timeout: 120_000 });
  const rows = await resultRows(page);
  const tiny = rows.find((r) => r.name.startsWith("tiny"))!;
  expect(tiny.status, tiny.text).toBe("kept");
  expect(tiny.text).toContain("would have grown");
  // File savings counts the kept photo at its stored size on both sides.
  await expect(page.getByTestId("batch-file-savings")).toHaveText(`File savings: ${savingsHead(await rowBytes(page))}`);
});

test("Exceptions (portraits) at 1080 while Main is 1600", async ({ page }) => {
  test.setTimeout(300_000);
  await open(page, LARGE.slice(0, 5));
  await selectBy(page, "Portrait");
  await openBatchResize(page);

  await page.getByRole("radio", { name: /^Main/ }).click();
  await outputSize(page, 1600);
  await page.getByRole("radio", { name: /^Exceptions/ }).click();
  await outputSize(page, 1080);

  await page.getByRole("button", { name: "Resize 3 to 1600 · 2 to 1080" }).click();
  await expect(page.getByRole("list", { name: "Resize results" }).locator("li")).toHaveCount(5, { timeout: 240_000 });
  const rows = await resultRows(page);
  for (const r of rows) {
    expect(r.status, r.text).toBe("resized");
    expect(r.width, r.text).toBe(r.name.startsWith("tall") ? 1080 : 1600);
  }
  // File savings: Main and Exceptions in one line, each photo once.
  const b = await rowBytes(page);
  expect(b).toHaveLength(5);
  await expect(page.getByTestId("batch-file-savings")).toHaveText(`File savings: ${savingsHead(b)}`);
});

// ── Night 3 · file savings ──────────────────────────────────────────────────

type Bytes = { name: string; status: string; before: number; after: number | null; text: string };

/** Each result row's exact bytes, as the row recorded them. */
async function rowBytes(page: Page): Promise<Bytes[]> {
  return page.getByRole("list", { name: "Resize results" }).locator("li").evaluateAll((lis) =>
    lis.map((li) => {
      const b = li.querySelector("[data-bytes-before]")!;
      const after = b.getAttribute("data-bytes-after");
      return {
        name: li.querySelector("span span")?.textContent ?? "",
        status: li.getAttribute("data-status") ?? "",
        before: Number(b.getAttribute("data-bytes-before")),
        after: after === null ? null : Number(after),
        text: li.textContent ?? "",
      };
    }),
  );
}

/** What the savings line must say for `rows`, worked out here from the rows'
 *  bytes: resized at the bytes written, kept (and an SVG kept as a vector) at
 *  its stored size, every other skip and every failure left out. */
function savingsHead(rows: Bytes[]): string {
  const counted = rows.filter((r) => r.status === "resized" || r.status === "kept" || r.text.includes("kept as a vector"));
  const before = counted.reduce((s, r) => s + r.before, 0);
  const after = counted.reduce((s, r) => s + (r.status === "resized" ? r.after! : r.before), 0);
  const n = counted.length;
  return `${n} image${n === 1 ? "" : "s"} · ${decimalSize(before)} → ${decimalSize(after)} · ${percentSmaller(before, after)}`;
}

test("file savings: the rows' bytes, with over-limit and left-out files apart", async ({ page }) => {
  test.setTimeout(300_000);
  const specs: Spec[] = [
    { name: "big-1", w: 2600, h: 1950, q: 0.95 },
    { name: "big-2", w: 2400, h: 1800, q: 0.95 },
    { name: "tiny-q10", w: 400, h: 300, q: 0.1 },
  ];
  await open(page, specs);
  await openBatchResize(page);

  // Keep the size: the photo open on the canvas (a working copy of at most
  // 2048 px) can't be written at its stored size, so it is skipped — not
  // processed. Under 1 KB is out of reach for every photo.
  const box = page.getByRole("spinbutton", { name: "Output size value", exact: true });
  await box.fill("0");
  await box.press("Enter");
  await expect(page.getByRole("slider", { name: "Output size", exact: true })).toHaveAttribute("aria-valuetext", "Keep");
  await page.getByRole("radio", { name: "WebP", exact: true }).click();
  await page.getByLabel("Under (KB, optional)").fill("1");
  await page.getByRole("button", { name: /^Resize All Images/ }).click();
  await expect(page.getByRole("list", { name: "Resize results" }).locator("li")).toHaveCount(3, { timeout: 240_000 });

  const rows = await rowBytes(page);
  console.log("ROWS\n" + rows.map((r) => `${r.status} ${r.before} ${r.after} ${r.text}`).join("\n"));
  const onCanvas = rows.filter((r) => r.text.includes("open at working size"));
  expect(onCanvas, "the open photo is left out").toHaveLength(1);

  const savings = page.getByTestId("batch-file-savings");
  await expect(savings).toContainText(`File savings: ${savingsHead(rows)}`);
  // Every counted file is over 1 KB, so every one is named as over its limit.
  const counted = rows.length - onCanvas.length;
  await expect(savings).toContainText(`${counted} over their limit`);
  await expect(savings).toContainText("Left out: 1 not processed");
  // The status line above it is unchanged in kind: one count per status.
  await expect(page.getByTestId("batch-summary")).toHaveText(/^\d+ resized/);
});

test("Stop ends a run between photos; a second run counts each photo once", async ({ page }) => {
  test.setTimeout(360_000);
  const specs: Spec[] = Array.from({ length: 6 }, (_, i) => ({ name: `photo-${i + 1}`, w: 2000, h: 1500, q: 0.95 }));
  await open(page, specs);
  await openBatchResize(page);
  await outputSize(page, 1080);

  await page.getByRole("button", { name: /^Resize All Images/ }).click();
  const list = page.getByRole("list", { name: "Resize results" }).locator("li");
  await expect(list.first()).toBeVisible({ timeout: 120_000 });
  await page.getByRole("button", { name: "Stop after this photo" }).click();
  await expect(page.getByTestId("batch-summary")).toHaveText(/^Stopped after (\d) of 6 · \d resized$/, { timeout: 120_000 });
  const done = Number((await page.getByTestId("batch-summary").textContent())!.match(/after (\d)/)![1]);
  expect(done).toBeGreaterThanOrEqual(1);
  expect(done).toBeLessThan(6);
  await expect(list).toHaveCount(done);
  const stopped = await rowBytes(page);
  const savings = page.getByTestId("batch-file-savings");
  await expect(savings).toContainText(`File savings: ${savingsHead(stopped)}`);
  await expect(savings).toContainText(`Left out: ${6 - done} not processed`);
  await expect(page.getByRole("button", { name: "Stop after this photo" })).toHaveCount(0);

  // Run again: a fresh report of six rows, from the files as they are now —
  // the ones already done start from their new size, and nothing is counted
  // twice.
  await page.getByRole("button", { name: /^Resize All Images/ }).click();
  await expect(page.getByTestId("batch-summary")).toHaveText(/^6 resized|^\d resized · \d kept/, { timeout: 240_000 });
  const again = await rowBytes(page);
  expect(again).toHaveLength(6);
  for (const r of stopped.filter((x) => x.status === "resized")) {
    const now = again.find((x) => x.name === r.name)!;
    expect(now.before, `${r.name} starts from what the first run wrote`).toBe(r.after);
  }
  await expect(savings).toHaveText(`File savings: ${savingsHead(again)}`);
});

// ── 229 · Export recipes ────────────────────────────────────────────────────

/** Entries of a STORED zip (JSZip's default): name → bytes. */
function readZip(buf: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>();
  let p = 0;
  while (p + 30 <= buf.length && buf.readUInt32LE(p) === 0x04034b50) {
    const method = buf.readUInt16LE(p + 8);
    const size = buf.readUInt32LE(p + 18);
    const nameLen = buf.readUInt16LE(p + 26);
    const extraLen = buf.readUInt16LE(p + 28);
    const name = buf.toString("utf8", p + 30, p + 30 + nameLen);
    const start = p + 30 + nameLen + extraLen;
    if (method !== 0) throw new Error(`${name}: compressed entry (method ${method})`);
    out.set(name, buf.subarray(start, start + size));
    p = start + size;
  }
  return out;
}

/** A JPEG's size from its SOF marker. */
function jpegSize(b: Buffer): { w: number; h: number } {
  let p = 2;
  while (p < b.length) {
    const marker = b[p + 1]!;
    const len = b.readUInt16BE(p + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { h: b.readUInt16BE(p + 5), w: b.readUInt16BE(p + 7) };
    }
    p += 2 + len;
  }
  throw new Error("no SOF");
}

async function openDownloadAll(page: Page) {
  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible({ timeout: 10_000 });
  await dialog.getByRole("radio", { name: /^All images/ }).click();
  return dialog;
}

test("a saved exact-size recipe: 1080×1350 JPEGs cropped from the center, named by the pattern; the gallery is unchanged", async ({ page }) => {
  test.setTimeout(240_000);
  const specs = LARGE.slice(0, 3).map((s) => ({ ...s, w: Math.round(s.w / 2), h: Math.round(s.h / 2) }));
  await open(page, specs);
  const before = await page.locator('[aria-label^="Select photo"]').count();

  const dialog = await openDownloadAll(page);
  // No built-in has an exact size (the Instagram one was removed): save one.
  await dialog.getByRole("button", { name: "Save recipe" }).click();
  const form = dialog.getByRole("form", { name: "New recipe" });
  await form.getByLabel("Recipe name").fill("Portrait 1080×1350");
  await form.getByRole("radio", { name: "JPEG", exact: true }).click();
  await form.getByRole("radio", { name: "Exact", exact: true }).click();
  await form.getByLabel("Width (px)").fill("1080");
  await form.getByLabel("Height (px)").fill("1350");
  await form.getByLabel("Quality").fill("85");
  await form.getByLabel("Name pattern").fill("{name}-portrait");
  await form.getByRole("button", { name: "Save recipe" }).click();
  await expect(dialog.getByLabel("Recipe")).toHaveValue(/^r-/);
  await expect(dialog.getByLabel("Batch settings")).toContainText(/Crop\s*3 of 3, from the center/);
  await expect(dialog.locator("#export-summary")).toHaveText("3 images · Portrait 1080×1350 · ZIP");
  const button = dialog.getByRole("button", { name: "Download ZIP", exact: true });
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 120_000 }), button.click()]);
  const zip = readZip(readFileSync((await dl.path())!));
  expect([...zip.keys()].sort()).toEqual(specs.map((s) => `${s.name}-portrait.jpg`).sort());
  for (const [name, bytes] of zip) expect(jpegSize(bytes), name).toEqual({ w: 1080, h: 1350 });

  // The gallery: same photos, same sizes as before (Batch would have changed them).
  await expect(page.locator('[aria-label^="Select photo"]')).toHaveCount(before);
  await expect(page.getByText(/Photo: 1600×1200/).first()).toBeVisible();
});

test("a recipe file name fills the shared rename tokens (ticket 237)", async ({ page }) => {
  test.setTimeout(180_000);
  // Different sizes on purpose: identical drawn bytes would share one stored
  // original (content-addressed), and so one upload name.
  const specs = LARGE.slice(0, 2).map((s, i) => ({ ...s, w: 800 + i * 40, h: 600 }));
  await open(page, specs);
  const dialog = await openDownloadAll(page);
  await dialog.getByRole("button", { name: "Save recipe" }).click();
  await dialog.getByLabel("Recipe name").fill("Dated");
  await dialog.getByRole("radio", { name: "Keep", exact: true }).click();
  await dialog.getByLabel("Name pattern").fill("{original}-{width}x{height}-{ext}-{date:YYYY}");
  await dialog.getByRole("button", { name: "Save recipe" }).click();
  await expect(dialog.getByLabel("Recipe")).toHaveValue(/^r-/);

  await expect(dialog.locator("#export-summary")).toHaveText("2 images · Dated · ZIP");
  const button = dialog.getByRole("button", { name: "Download ZIP", exact: true });
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 120_000 }), button.click()]);
  const names = [...readZip(readFileSync((await dl.path())!)).keys()].sort();
  // The drawn JPEGs carry no EXIF, so {date} is the file's date: this year.
  const year = new Date().getFullYear();
  expect(names).toHaveLength(2);
  for (const [i, s] of [...specs].sort((a, b) => a.name.localeCompare(b.name)).entries()) {
    // {ext} is the exported file's type, and the extension added after it matches.
    expect(names[i]).toMatch(new RegExp(`^${s.name}-${s.w}x${s.h}-(\\w+)-${year}\\.\\1$`));
  }
});

test("a saved recipe survives a reload", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page, LARGE.slice(0, 2).map((s) => ({ ...s, w: 800, h: 600 })));
  let dialog = await openDownloadAll(page);
  await dialog.getByRole("button", { name: "Save recipe" }).click();
  await dialog.getByLabel("Recipe name").fill("Blog 1200");
  await dialog.getByRole("radio", { name: "Width", exact: true }).click();
  await dialog.getByLabel("Size (px)").fill("1200");
  await dialog.getByRole("button", { name: "Save recipe" }).click();
  await expect(dialog.getByLabel("Recipe")).toHaveValue(/^r-/);

  await page.reload();
  const resume = page.getByRole("button", { name: /Resume editing/i });
  // The reload lands on Welcome back (the gallery is still there).
  await resume.waitFor({ state: "visible", timeout: 30_000 });
  await resume.click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  dialog = await openDownloadAll(page);
  await expect(dialog.getByLabel("Recipe").locator("option", { hasText: "Blog 1200" })).toHaveCount(1);
});

test("an edited example recipe: what it changes, saved, after a reload it applies, and no image is stored", async ({ page }) => {
  test.setTimeout(240_000);
  const specs = LARGE.slice(0, 2).map((s, i) => ({ ...s, w: 2000 + i * 40, h: 1500 }));
  await open(page, specs);
  let dialog = await openDownloadAll(page);
  const recipe = dialog.getByLabel("Recipe");
  await recipe.selectOption({ label: "Article image" });
  const batch = dialog.getByLabel("Batch settings");
  // Before anything is written: what the recipe changes.
  await expect(batch).toContainText(/Format\s*\S+ → WebP|Format\s*WebP/);
  await expect(batch).toContainText(/Size\s*1200 px wide/);
  await expect(batch).toContainText(/Quality\s*(\d+ → )?80/);
  await expect(dialog.getByText(/Keeps each photo's shape/)).toBeVisible();

  // Edit makes a copy under Saved; the example stays.
  await dialog.getByRole("button", { name: "Edit recipe" }).click();
  const form = dialog.getByRole("form", { name: "New recipe" });
  await expect(form.getByLabel("Recipe name")).toHaveValue("Article image (copy)");
  await form.getByLabel("Recipe name").fill("Article 1000");
  await form.getByLabel("Size (px)").fill("1000");
  await form.getByRole("button", { name: "Save recipe" }).click();
  await expect(recipe).toHaveValue(/^r-/);
  await expect(batch).toContainText(/Size\s*1000 px wide/);

  await page.reload();
  const resume = page.getByRole("button", { name: /Resume editing/i });
  await resume.waitFor({ state: "visible", timeout: 30_000 });
  await resume.click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });

  // Settings only: the stored recipe holds no pixels, no thumbnail, no photo.
  const stored = await page.evaluate(() => localStorage.getItem("image-horse-prefs") ?? "");
  const saved = (JSON.parse(stored) as { exportRecipes: Record<string, unknown>[] }).exportRecipes;
  expect(saved).toHaveLength(1);
  expect(Object.keys(saved[0]).sort()).toEqual(["cameraInfo", "format", "id", "name", "pattern", "quality", "size"]);
  expect(saved[0]).toMatchObject({ name: "Article 1000", format: "webp", quality: 80, size: { fit: "width", size: 1000 } });
  expect(JSON.stringify(saved[0]).length).toBeLessThan(300);
  expect(stored).not.toMatch(/data:|blob:|[A-Za-z0-9+/]{200,}/);

  dialog = await openDownloadAll(page);
  await dialog.getByLabel("Recipe").selectOption({ label: "Article 1000" });
  await expect(dialog.locator("#export-summary")).toHaveText("2 images · Article 1000 · ZIP");
  const button = dialog.getByRole("button", { name: "Download ZIP", exact: true });
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 120_000 }), button.click()]);
  const zip = readZip(readFileSync((await dl.path())!));
  expect([...zip.keys()].sort()).toEqual(specs.map((s) => `${s.name}-article.webp`).sort());
  for (const s of specs) {
    const b64 = zip.get(`${s.name}-article.webp`)!.toString("base64");
    const size = await page.evaluate(async (data) => {
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      const bmp = await createImageBitmap(new Blob([bytes], { type: "image/webp" }));
      const out = { w: bmp.width, h: bmp.height };
      bmp.close();
      return out;
    }, b64);
    // 1000 px wide, the photo's own shape: no crop.
    expect(size, s.name).toEqual({ w: 1000, h: Math.round((s.h * 1000) / s.w) });
  }
});
