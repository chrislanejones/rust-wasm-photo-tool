import { test, expect } from "./guard/test";
import type { Download, Locator, Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { installAnnotationProbe, screenPoint } from "./annotation-benchmark-harness";

// ─────────────────────────────────────────────────────────────────────────────
// Export › "Under N KB" (Night 1, web optimization). A CMS upload limit: the
// Export dialog measures the edited image before Download and writes the
// file it measured — the highest quality, at or under Resize & Compress's,
// whose final bytes (camera info included) fit. 1 KB = 1,000 bytes.
//
// Every download here is read back: its real byte count, its magic bytes, its
// decoded size and pixels. The photo is generated in the page from a seeded
// noise field, so WebP has real work to do at 1200×900 (~375 KB at the
// default quality, measured on master 12-14-2026) and the search has to go
// below the ceiling to meet 150 KB. Uncropped it is ~140 KB even at Quality
// 10, so the uncropped tests ask for 200 KB and up.
// ─────────────────────────────────────────────────────────────────────────────

const TEXT = "Under the limit, with the words still on it.";

type Px = { w: number; h: number; px: number[] };

async function open(page: Page, viewport = { width: 1400, height: 1000 }) {
  await page.setViewportSize(viewport);
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
  await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.goto("/");
}

/** A 1200×900 PNG made in the page: a seeded noise photo, or with `alpha`, a
 *  fully transparent hole in the middle (inside the photo's bounds: "Photo
 *  only" export trims clear EDGES, as the plain download always has). */
async function upload(page: Page, name: string, alpha = false) {
  const b64 = await page.evaluate(async (withAlpha) => {
    let s = 12345;
    const rnd = () => (s = (s * 1103515245 + 12345) >>> 0) / 2 ** 32;
    const w = 1200, h = 900;
    const c = new OffscreenCanvas(w, h);
    const x = c.getContext("2d")!;
    const d = x.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const px = i % w, py = (i / w) | 0, n = rnd() * 90;
      d.data[i * 4] = (px / w) * 200 + n;
      d.data[i * 4 + 1] = (py / h) * 180 + n;
      d.data[i * 4 + 2] = 120 + n * 0.5;
      d.data[i * 4 + 3] = withAlpha && px >= 400 && px < 800 && py >= 300 && py < 600 ? 0 : 255;
    }
    x.putImageData(d, 0, 0);
    const blob = await c.convertToBlob({ type: "image/png" });
    return await new Promise<string>((res) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result).split(",")[1]);
      r.readAsDataURL(blob);
    });
  }, alpha);
  await page.locator('input[type="file"]').first().setInputFiles({ name, mimeType: "image/png", buffer: Buffer.from(b64, "base64") });
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("1200");
  await installAnnotationProbe(page);
}

async function composite(page: Page): Promise<Px> {
  return page.evaluate(async () => {
    const t = window.__annotationTool;
    return { w: await t.width(), h: await t.height(), px: Array.from(await t.get_image_data()) };
  });
}

/** What must not move: the document's pixels and its History. */
async function documentState(page: Page) {
  return page.evaluate(async () => {
    const t = window.__annotationTool;
    const px = await t.get_image_data();
    let hash = 0;
    for (let i = 0; i < px.length; i += 7) hash = (hash * 31 + px[i]) >>> 0;
    return { labels: await t.history_labels(), node: await t.history_node(), w: await t.width(), h: await t.height(), hash };
  });
}

async function decode(page: Page, bytes: Buffer, mime: string): Promise<Px> {
  return page.evaluate(
    async ({ b64, type }) => {
      const data = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const bmp = await createImageBitmap(new Blob([data], { type }), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = c.getContext("2d", { colorSpace: "srgb" })!;
      ctx.drawImage(bmp, 0, 0);
      return { w: bmp.width, h: bmp.height, px: Array.from(ctx.getImageData(0, 0, bmp.width, bmp.height).data) };
    },
    { b64: bytes.toString("base64"), type: mime },
  );
}

/** Mean RGB per 8×8 block, so a lossy file can be compared with the canvas. */
function blocks(img: Px, size = 8): number[] {
  const out: number[] = [];
  for (let by = 0; by + size <= img.h; by += size)
    for (let bx = 0; bx + size <= img.w; bx += size) {
      let sum = 0;
      for (let y = by; y < by + size; y++)
        for (let x = bx; x < bx + size; x++) {
          const i = (y * img.w + x) * 4;
          sum += img.px[i] + img.px[i + 1] + img.px[i + 2];
        }
      out.push(sum / (size * size * 3));
    }
  return out;
}

async function boxedText(page: Page) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Text", exact: true }).first().click();
  const at = await screenPoint(page, 150, 300);
  await page.mouse.click(at.x, at.y);
  const input = page.locator("textarea").first();
  await expect(input).toBeVisible();
  await input.fill(TEXT);
  const away = await screenPoint(page, 800, 800);
  await page.mouse.click(away.x, away.y);
  await page.waitForTimeout(600);
  await page.keyboard.press("Escape");
  await expect
    .poll(async () => JSON.parse(await page.evaluate(async () => await window.__annotationTool.get_text_annotations())).length)
    .toBe(1);
}

async function cropSquare(page: Page) {
  const opts = page.getByRole("region", { name: "Tool options" });
  await opts.getByRole("button", { name: "Edit", exact: true }).first().click();
  await opts.getByRole("button", { name: "Crop", exact: true }).first().click();
  await page.getByRole("radiogroup", { name: "Ratio" }).getByRole("radio", { name: "1:1" }).click();
  await page.getByRole("button", { name: "Apply Crop" }).click();
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("900");
}

async function openExport(page: Page, format: "JPEG" | "PNG" | "WebP" | "AVIF") {
  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Export", exact: true })).toBeVisible();
  await dialog.getByRole("radio", { name: format, exact: true }).click();
  return dialog;
}

async function download(page: Page, click: () => Promise<void>): Promise<{ dl: Download; bytes: Buffer }> {
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30_000 }), click()]);
  return { dl, bytes: readFileSync((await dl.path())!) };
}

const result = (dialog: Locator) => dialog.getByTestId("export-limit-result");

/** The bytes the status line says it measured: "146,912 of 150,000 bytes". */
async function statedBytes(dialog: Locator): Promise<number> {
  const t = (await dialog.getByTestId("export-limit-status").textContent()) ?? "";
  return Number(t.match(/([\d,]+) of [\d,]+ bytes/)![1].replace(/,/g, ""));
}

test("a cropped photo with text downloads under 150 KB, as measured, with History untouched", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  await cropSquare(page);
  const plain = await composite(page);
  await boxedText(page);
  const edited = await composite(page);
  const before = await documentState(page);

  const dialog = await openExport(page, "WebP");
  const maxQuality = Number(((await dialog.getByTestId("export-limit-max-quality").textContent()) ?? "").match(/\d+/)![0]);
  await dialog.getByRole("switch", { name: "Limit file size" }).click();
  await expect(dialog.getByLabel("Under")).toHaveValue("150");
  // Download waits for a measurement.
  await expect(dialog.getByRole("button", { name: "Download WebP" })).toBeDisabled();
  await expect(result(dialog)).toHaveText(/^\d+ KB · WebP · Quality \d+ · Under limit$/, { timeout: 30_000 });
  const quality = Number((await result(dialog).textContent())!.match(/Quality (\d+)/)![1]);
  expect(quality, "the search went below the ceiling").toBeLessThan(maxQuality);
  expect(quality).toBeGreaterThanOrEqual(10);
  const stated = await statedBytes(dialog);
  await page.screenshot({ path: test.info().outputPath("export-under-150kb.png") });

  const { dl, bytes } = await download(page, () => dialog.getByRole("button", { name: "Download WebP" }).click());
  expect(dl.suggestedFilename()).toBe("noise-revised.webp");
  expect(bytes.length, "the file is the measured one").toBe(stated);
  expect(bytes.length).toBeLessThanOrEqual(150_000);
  expect(bytes.subarray(0, 4).toString()).toBe("RIFF");
  expect(bytes.subarray(8, 12).toString()).toBe("WEBP");

  const out = await decode(page, bytes, "image/webp");
  expect({ w: out.w, h: out.h }, "the crop is in the file").toEqual({ w: edited.w, h: edited.h });
  // The edits are in the file: blocks the text changed match the edited
  // canvas, not the plain one, and the whole picture agrees on average.
  const [p, e, o] = [blocks(plain), blocks(edited), blocks(out)];
  const textBlocks = e.map((v, i) => (Math.abs(v - p[i]) > 20 ? i : -1)).filter((i) => i >= 0);
  expect(textBlocks.length, "the text changed the canvas").toBeGreaterThan(5);
  const closerToEdited = textBlocks.filter((i) => Math.abs(o[i] - e[i]) < Math.abs(o[i] - p[i])).length;
  expect(closerToEdited / textBlocks.length).toBeGreaterThan(0.9);
  const meanDiff = o.reduce((s, v, i) => s + Math.abs(v - e[i]), 0) / o.length;
  expect(meanDiff).toBeLessThan(6);

  expect(await documentState(page), "History and pixels are unchanged").toEqual(before);
});

test("an undo with the dialog open drops the measurement; the file is the undone image", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  await cropSquare(page);
  await boxedText(page);
  const edited = await composite(page);

  const dialog = await openExport(page, "WebP");
  await dialog.getByRole("switch", { name: "Limit file size" }).click();
  await expect(result(dialog)).toHaveText(/Under limit$/, { timeout: 30_000 });
  const button = dialog.getByRole("button", { name: "Download WebP" });
  await expect(button).toBeEnabled();

  // Ctrl+Z on the focused Download reaches the app's undo.
  const nodeBefore = await page.evaluate(async () => await window.__annotationTool.history_node());
  await button.focus();
  await page.keyboard.press("Control+z");
  await expect.poll(() => page.evaluate(async () => await window.__annotationTool.history_node())).not.toBe(nodeBefore);
  const undone = await composite(page);
  expect(undone.px, "the undo changed the pixels").not.toEqual(edited.px);

  // Measured afresh before Download comes back.
  await expect(result(dialog)).toHaveText(/Under limit$/, { timeout: 30_000 });
  await expect(button).toBeEnabled();
  const stated = await statedBytes(dialog);
  const { bytes } = await download(page, () => button.click());
  expect(bytes.length).toBe(stated);
  const out = await decode(page, bytes, "image/webp");
  expect({ w: out.w, h: out.h }).toEqual({ w: undone.w, h: undone.h });
  const [e, u, o] = [blocks(edited), blocks(undone), blocks(out)];
  const changed = e.map((v, i) => (Math.abs(v - u[i]) > 20 ? i : -1)).filter((i) => i >= 0);
  expect(changed.length, "the undo changed whole blocks").toBeGreaterThan(5);
  const closerToUndone = changed.filter((i) => Math.abs(o[i] - u[i]) < Math.abs(o[i] - e[i])).length;
  expect(closerToUndone / changed.length, "the file is the undone image").toBeGreaterThan(0.9);
});

test("PNG keeps its transparency, is measured once, and a miss blocks Download", async ({ page }) => {
  await open(page);
  await upload(page, "half-clear.png", true);
  const before = await documentState(page);
  const dialog = await openExport(page, "PNG");
  await dialog.getByRole("switch", { name: "Limit file size" }).click();
  await dialog.getByLabel("Under").fill("1");
  await expect(result(dialog)).toHaveText(/^[\d,]+ KB · PNG · Over by [\d,]+ KB$/, { timeout: 30_000 });
  await expect(dialog.getByTestId("export-limit-status")).toContainText("PNG is lossless");
  await expect(dialog.getByRole("button", { name: "Download PNG" })).toBeDisabled();

  // Use the limit the measured file meets.
  await dialog.getByRole("button", { name: /^Use [\d,]+ KB$/ }).click();
  await expect(result(dialog)).toHaveText(/^[\d,]+ KB · PNG · Under limit$/, { timeout: 30_000 });
  const limitKb = Number(await dialog.getByLabel("Under").inputValue());
  const stated = await statedBytes(dialog);
  const { dl, bytes } = await download(page, () => dialog.getByRole("button", { name: "Download PNG" }).click());
  expect(dl.suggestedFilename()).toBe("half-clear-revised.png");
  expect(bytes.length).toBe(stated);
  expect(bytes.length).toBeLessThanOrEqual(limitKb * 1000);
  expect(bytes.subarray(1, 4).toString()).toBe("PNG");
  const out = await decode(page, bytes, "image/png");
  expect({ w: out.w, h: out.h }).toEqual({ w: 1200, h: 900 });
  const alphaAt = (x: number, y: number) => out.px[(y * out.w + x) * 4 + 3];
  expect(alphaAt(600, 450), "the clear hole stays clear").toBe(0);
  expect(alphaAt(100, 100)).toBe(255);
  expect(await documentState(page)).toEqual(before);
});

test("Resize… leaves the dialog for Resize & Compress", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  const dialog = await openExport(page, "WebP");
  await dialog.getByRole("switch", { name: "Limit file size" }).click();
  await dialog.getByLabel("Under").fill("2");
  await expect(result(dialog)).toHaveText(/Quality 10 · Over by/, { timeout: 30_000 });
  await dialog.getByRole("button", { name: "Resize…" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Image weight", { exact: true })).toBeVisible();
});

test("an AVIF this browser cannot write is measured, named and saved as the PNG it is", async ({ page }) => {
  await open(page);
  // The shipped AVIF encoder fails to load: the encode falls back to the
  // canvas, which answers image/png.
  await page.route(/avif_enc/, (route) => route.abort());
  await upload(page, "noise.png");
  const dialog = await openExport(page, "AVIF");
  await dialog.getByRole("switch", { name: "Limit file size" }).click();
  await dialog.getByLabel("Under").fill("5000");
  await expect(result(dialog)).toHaveText(/^[\d,]+ KB · PNG · Under limit$/, { timeout: 60_000 });
  await expect(dialog.getByTestId("export-limit-status")).toContainText("can't write AVIF; it saves PNG");
  await expect(dialog.locator("#export-file-ext")).toHaveText(".png");
  const { dl, bytes } = await download(page, () => dialog.getByRole("button", { name: "Download PNG" }).click());
  expect(dl.suggestedFilename()).toBe("noise-revised.png");
  expect(bytes.subarray(1, 4).toString()).toBe("PNG");
});

test("rapid changes land on the last value; close mid-search and reopen measures afresh", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  let dialog = await openExport(page, "WebP");
  await dialog.getByRole("switch", { name: "Limit file size" }).click();
  const field = dialog.getByLabel("Under");
  for (const v of ["600", "500", "400", "300", "250"]) await field.fill(v);
  await expect(result(dialog)).toHaveText(/Under limit$/, { timeout: 30_000 });
  await expect(dialog.getByTestId("export-limit-status")).toContainText("of 250,000 bytes");
  expect(await statedBytes(dialog)).toBeLessThanOrEqual(250_000);

  // Change, then close before the search can finish.
  await field.fill("200");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  dialog = await openExport(page, "WebP");
  // The choice is remembered for the visit; the measurement is not.
  await expect(dialog.getByRole("switch", { name: "Limit file size" })).toHaveAttribute("aria-checked", "true");
  await expect(dialog.getByLabel("Under")).toHaveValue("200");
  await expect(result(dialog)).toHaveText(/Under limit$/, { timeout: 30_000 });
  await expect(dialog.getByTestId("export-limit-status")).toContainText("of 200,000 bytes");
  const stated = await statedBytes(dialog);
  const { bytes } = await download(page, () => dialog.getByRole("button", { name: "Download WebP" }).click());
  expect(bytes.length).toBe(stated);
  expect(bytes.length).toBeLessThanOrEqual(200_000);
});

for (const viewport of [
  { name: "short", width: 1280, height: 560 },
  { name: "tall", width: 1280, height: 1100 },
]) {
  test(`keyboard only, ${viewport.name} window: switch on, set the limit, download`, async ({ page }) => {
    await open(page, viewport);
    await upload(page, "noise.png");
    const dialog = await openExport(page, "WebP");
    const sw = dialog.getByRole("switch", { name: "Limit file size" });
    await sw.focus();
    await page.keyboard.press("Space");
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Tab");
    const field = dialog.getByLabel("Under");
    await expect(field).toBeFocused();
    await expect(field).toBeInViewport();
    await page.keyboard.press("ArrowUp");
    await expect(field).toHaveValue("151");
    await page.keyboard.press("Control+a");
    await page.keyboard.type("200");
    await expect(result(dialog)).toHaveText(/Under limit$/, { timeout: 30_000 });
    await expect(dialog.getByTestId("export-limit-status")).toContainText("of 200,000 bytes");
    const button = dialog.getByRole("button", { name: "Download WebP" });
    await button.focus();
    await expect(button).toBeInViewport();
    await page.screenshot({ path: test.info().outputPath(`export-limit-${viewport.name}.png`) });
    const stated = await statedBytes(dialog);
    const { bytes } = await download(page, () => page.keyboard.press("Enter"));
    expect(bytes.length).toBe(stated);
    expect(bytes.length).toBeLessThanOrEqual(200_000);
  });
}

test("off by default: the plain download is unchanged", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  const dialog = await openExport(page, "WebP");
  await expect(dialog.getByRole("switch", { name: "Limit file size" })).toHaveAttribute("aria-checked", "false");
  const { dl, bytes } = await download(page, () => dialog.getByRole("button", { name: "Download WebP" }).click());
  expect(dl.suggestedFilename()).toBe("noise-revised.webp");
  // The plain path at the default quality (375,042 bytes on master, 12-14-2026).
  expect(bytes.length).toBeGreaterThan(150_000);
  expect(bytes.subarray(8, 12).toString()).toBe("WEBP");
});
