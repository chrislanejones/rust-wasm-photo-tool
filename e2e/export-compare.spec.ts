import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import {
  blocks,
  boxedText,
  composite,
  cropSquare,
  documentState,
  open,
  openExport,
  result,
  statedBytes,
  upload,
  fromPage,
  samePixels,
  type Px,
} from "./export-limit-harness";

// ─────────────────────────────────────────────────────────────────────────────
// Export › Compare Edited and Export (Night 2, web optimization). From the
// "Under N KB" result: the measured file Download writes, decoded, against
// the pixels it was encoded from. The canvas's own A/B compare (Original vs
// the live canvas) is not this and is not touched.
//
// What is checked against the engine and the file, not against the UI's own
// claims: Edited IS the composite; Export is close to it for a lossy file and
// IDENTICAL for PNG — same size, orientation, alpha and color path; JPEG's
// hole is matted white on both halves; at 100% the halves line up to the
// pixel wherever the divider is; a measurement replaced while Compare is open
// is never shown; and nothing is left behind after repeated opens.
// ─────────────────────────────────────────────────────────────────────────────

/** Every ImageBitmap made while Compare is on screen, so a spec can check
 *  each was closed (a closed bitmap reads 0 × 0). */
async function trackBitmaps(page: Page) {
  await page.addInitScript(() => {
    const made: ImageBitmap[] = [];
    (window as unknown as { __compareBitmaps: ImageBitmap[] }).__compareBitmaps = made;
    const real = window.createImageBitmap.bind(window);
    window.createImageBitmap = (async (...args: Parameters<typeof createImageBitmap>) => {
      const bmp = await real(...args);
      if (document.querySelector('[data-testid="export-compare"]')) made.push(bmp);
      return bmp;
    }) as typeof createImageBitmap;
  });
}

async function measure(page: Page, format: "JPEG" | "PNG" | "WebP", kb?: string) {
  const dialog = await openExport(page, format);
  await dialog.getByRole("switch", { name: "Limit file size" }).click();
  if (kb) await dialog.getByLabel("Under").fill(kb);
  await expect(result(dialog)).toHaveText(new RegExp(`^\\d[\\d,]* KB · ${format}`), { timeout: 30_000 });
  return dialog;
}

async function openCompare(page: Page, dialog: Locator) {
  await dialog.getByRole("button", { name: "Compare…" }).click();
  const cmp = page.getByTestId("export-compare");
  await expect(cmp.getByRole("heading", { name: "Compare Edited and Export" })).toBeVisible();
  await expect(cmp.getByTestId("export-compare-stage")).toHaveAttribute("data-ready", "true", { timeout: 15_000 });
  return cmp;
}

/** A Compare canvas's pixels, at its own resolution. */
async function canvasPixels(page: Page, testid: string): Promise<Px> {
  return fromPage(
    await page.evaluate(async (id) => {
      const toB64 = (u8: Uint8Array) =>
      new Promise<string>((res) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(",")[1] ?? "");
        r.readAsDataURL(new Blob([u8 as Uint8Array<ArrayBuffer>]));
      });
      const c = document.querySelector<HTMLCanvasElement>(`[data-testid="${id}"]`)!;
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      return { w: c.width, h: c.height, b64: await toB64(d) };
    }, testid),
  );
}

/** One pixel of a Compare canvas. */
async function pixelAt(page: Page, testid: string, x: number, y: number): Promise<number[]> {
  return page.evaluate(
    ({ id, x, y }) => {
      const c = document.querySelector<HTMLCanvasElement>(`[data-testid="${id}"]`)!;
      return Array.from(c.getContext("2d")!.getImageData(x, y, 1, 1).data);
    },
    { id: testid, x, y },
  );
}

/** The viewport as the screen shows it, decoded to RGBA. */
async function shot(page: Page, el: Locator): Promise<Px> {
  const png = await el.screenshot({ animations: "disabled" });
  return fromPage(await page.evaluate(async (b64) => {
    const toB64 = (u8: Uint8Array) =>
      new Promise<string>((res) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(",")[1] ?? "");
        r.readAsDataURL(new Blob([u8 as Uint8Array<ArrayBuffer>]));
      });
    const data = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([data], { type: "image/png" }));
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0);
    bmp.close();
    return { w: c.width, h: c.height, b64: await toB64(ctx.getImageData(0, 0, c.width, c.height).data) };
  }, png.toString("base64")));
}

/** Share of pixels in columns [x0, x1) (rows below the chips) that differ. */
function differing(a: Px, b: Px, x0: number, x1: number, top = 48): number {
  let diff = 0;
  let n = 0;
  for (let y = top; y < Math.min(a.h, b.h); y++)
    for (let x = Math.max(0, x0); x < Math.min(x1, a.w, b.w); x++) {
      const i = (y * a.w + x) * 4;
      const j = (y * b.w + x) * 4;
      n++;
      if (Math.abs(a.px[i] - b.px[j]) + Math.abs(a.px[i + 1] - b.px[j + 1]) + Math.abs(a.px[i + 2] - b.px[j + 2]) > 3) diff++;
    }
  if (!n) throw new Error("nothing compared");
  return diff / n;
}

const show = (cmp: Locator, name: string) => cmp.getByRole("radiogroup", { name: "Show" }).getByRole("radio", { name, exact: true });
const zoom = (cmp: Locator, name: string) => cmp.getByRole("radiogroup", { name: "Zoom" }).getByRole("radio", { name, exact: true });

test("WebP: Edited is the composite, Export the measured file; 100% lines up; Difference on demand", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  await cropSquare(page);
  const edited = await composite(page);
  const before = await documentState(page);
  const dialog = await measure(page, "WebP");
  const stated = await statedBytes(dialog);
  const cmp = await openCompare(page, dialog);

  await expect(cmp.getByTestId("export-compare-stage")).toHaveAttribute("data-bytes", String(stated));
  await expect(cmp.getByText(/Export is the file Download writes, decoded: \d+ KB · WebP · Quality \d+\./)).toBeVisible();
  const overlay = cmp.getByTestId("export-compare-overlay");
  await expect(overlay.getByText("Edited", { exact: true })).toBeVisible();
  await expect(overlay.getByText("Export", { exact: true })).toBeVisible();

  // Edited is exactly what was encoded; Export is the lossy file, close to it.
  const left = await canvasPixels(page, "export-compare-edited");
  expect({ w: left.w, h: left.h }).toEqual({ w: 900, h: 900 });
  expect(samePixels(left, edited), "Edited is the composite").toBe(true);
  const right = await canvasPixels(page, "export-compare-export");
  expect({ w: right.w, h: right.h }).toEqual({ w: 900, h: 900 });
  expect(samePixels(right, edited), "the export is lossy").toBe(false);
  const [e, o] = [blocks(edited), blocks(right)];
  expect(o.reduce((s, v, i) => s + Math.abs(v - e[i]), 0) / o.length).toBeLessThan(6);

  // 100%: one image px per CSS px, opened on the middle of the picture.
  await zoom(cmp, "100%").click();
  const stage = cmp.getByTestId("export-compare-stage");
  expect(await stage.evaluate((el) => [el.offsetWidth, el.offsetHeight])).toEqual([900, 900]);
  const viewport = cmp.getByTestId("export-compare-viewport");
  await viewport.evaluate((el) => el.scrollTo(173, 211));
  // The divider stays in the visible part of the image, not the middle of it.
  const [vb, ob] = [await viewport.boundingBox(), await overlay.boundingBox()];
  const inner = await viewport.evaluate((el) => [el.clientWidth, el.clientHeight]);
  expect(Math.round(ob!.x - vb!.x)).toBe(0);
  expect(Math.round(ob!.width)).toBe(inner[0]);

  // Alignment: left of the divider is Edited and right is Export, to the
  // pixel, against each shown alone at the same scroll.
  const split = await shot(page, viewport);
  await show(cmp, "Edited").click();
  const editedOnly = await shot(page, viewport);
  await show(cmp, "Export").click();
  const exportOnly = await shot(page, viewport);
  const mid = Math.round(inner[0] / 2);
  // ±20 px around the line: its knob and its 8 px shadow.
  expect(differing(split, editedOnly, 0, mid - 20)).toBeLessThan(0.001);
  expect(differing(split, exportOnly, mid + 20, inner[0])).toBeLessThan(0.001);
  expect(differing(editedOnly, exportOnly, 0, inner[0]), "the halves do differ (lossy)").toBeGreaterThan(0.01);

  // Keyboard: the divider moves; End shows Edited across the whole window.
  await show(cmp, "Split").click();
  const divider = cmp.getByRole("slider", { name: "Divider between Edited and Export" });
  await divider.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(divider).toHaveAttribute("aria-valuenow", "49");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(divider).toHaveAttribute("aria-valuenow", "59");
  await page.keyboard.press("End");
  await expect(divider).toHaveAttribute("aria-valuetext", "Edited 100%, Export 0%");
  expect(differing(await shot(page, viewport), editedOnly, 0, inner[0] - 20)).toBeLessThan(0.001);

  // Difference: asked for, of the visible region only, and plainly worded.
  await show(cmp, "Difference").click();
  const note = cmp.getByTestId("export-compare-difference-note");
  await expect(note).toHaveText(
    /^Difference ×8 in the outlined \d+ × \d+ px: [\d,]+ of [\d,]+ pixels differ, the largest by \d+ of 255\. A changed pixel isn't necessarily visible damage; check Split at 100%\.$/,
  );
  const [, w, h, changed] = (await note.textContent())!.match(/outlined (\d+) × (\d+) px: ([\d,]+) of/)!;
  expect(Number(w)).toBeLessThanOrEqual(512);
  expect(Number(h)).toBeLessThanOrEqual(512);
  expect(Number(changed.replace(/,/g, ""))).toBeGreaterThan(0);
  await expect(cmp.getByTestId("export-compare-difference")).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("export-compare-difference.png") });

  await zoom(cmp, "Fit").click();
  await show(cmp, "Split").click();
  await page.screenshot({ path: test.info().outputPath("export-compare-split.png") });

  // Escape closes Compare only; the measurement and the document are intact.
  await page.keyboard.press("Escape");
  await expect(cmp).toHaveCount(0);
  await expect(result(dialog)).toBeVisible();
  expect(await documentState(page)).toEqual(before);
});

test("PNG with a transparent hole: Export decodes to the same pixels, alpha and all", async ({ page }) => {
  await open(page);
  await upload(page, "hole.png", true);
  const edited = await composite(page);
  const cmp = await openCompare(page, await measure(page, "PNG", "5000"));

  const left = await canvasPixels(page, "export-compare-edited");
  const right = await canvasPixels(page, "export-compare-export");
  expect(samePixels(left, edited), "Edited is the composite").toBe(true);
  // Lossless: same size, orientation, color and alpha — nothing differs.
  expect(samePixels(right, left), "the PNG decodes to the same pixels").toBe(true);
  expect(await pixelAt(page, "export-compare-export", 600, 450)).toEqual([0, 0, 0, 0]);

  await show(cmp, "Difference").click();
  await expect(cmp.getByTestId("export-compare-difference-note")).toHaveText(/: 0 of [\d,]+ pixels differ, the largest by 0 of 255\./);
});

test("JPEG: the hole is matted white on both halves, as the encoder matted it", async ({ page }) => {
  await open(page);
  await upload(page, "hole.png", true);
  await openCompare(page, await measure(page, "JPEG", "400"));
  expect(await pixelAt(page, "export-compare-edited", 600, 450)).toEqual([255, 255, 255, 255]);
  const out = await pixelAt(page, "export-compare-export", 600, 450);
  expect(out[3]).toBe(255);
  for (const c of out.slice(0, 3)) expect(c).toBeGreaterThan(245);
});

test("an undo while Compare is open never shows the old export", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  await cropSquare(page);
  await boxedText(page);
  const withText = await composite(page);
  const dialog = await measure(page, "WebP");
  const cmp = await openCompare(page, dialog);
  const stage = cmp.getByTestId("export-compare-stage");
  const firstBytes = await stage.getAttribute("data-bytes");
  expect(samePixels(await canvasPixels(page, "export-compare-edited"), withText)).toBe(true);

  // Ctrl+Z on a focused Compare control reaches the app's undo.
  await show(cmp, "Split").focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(stage).toHaveAttribute("data-ready", "false");
  await expect(cmp.getByTestId("export-compare-status")).toContainText(/Measuring the export|Decoding the export/);
  await expect(stage).toHaveAttribute("data-ready", "true", { timeout: 30_000 });
  const undone = await composite(page);
  expect(samePixels(undone, withText), "the undo removed the text").toBe(false);
  expect(samePixels(await canvasPixels(page, "export-compare-edited"), undone)).toBe(true);
  await expect(stage).toHaveAttribute("data-bytes", String(await statedBytes(dialog)));
  expect(await stage.getAttribute("data-bytes")).not.toBe(firstBytes);
  const [u, o] = [blocks(undone), blocks(await canvasPixels(page, "export-compare-export"))];
  expect(o.reduce((s, v, i) => s + Math.abs(v - u[i]), 0) / o.length).toBeLessThan(6);
});

test("repeated opens leave nothing behind: every decode closed, no canvases kept", async ({ page }) => {
  await trackBitmaps(page);
  await open(page);
  await upload(page, "noise.png");
  const dialog = await measure(page, "WebP", "300");
  for (let i = 0; i < 5; i++) {
    const cmp = await openCompare(page, dialog);
    if (i % 2) await page.keyboard.press("Escape");
    else await cmp.getByRole("button", { name: "Close" }).click();
    await expect(cmp).toHaveCount(0);
  }
  const bitmaps = await page.evaluate(() =>
    (window as unknown as { __compareBitmaps: ImageBitmap[] }).__compareBitmaps.map((b) => [b.width, b.height]),
  );
  expect(bitmaps.length).toBeGreaterThanOrEqual(5);
  for (const size of bitmaps) expect(size, "closed").toEqual([0, 0]);
  expect(await page.locator('canvas[data-testid^="export-compare"]').count()).toBe(0);
  await expect(result(dialog)).toBeVisible();
});

test.describe("touch", () => {
  test.use({ hasTouch: true });

  test("Show is a tap toggle between Edited and Export", async ({ page }) => {
    await open(page, { width: 1024, height: 768 });
    await upload(page, "noise.png");
    // A tablet's window is the dock's: it greets once with a notice.
    await page.getByRole("dialog", { name: "Compact version" }).getByRole("button", { name: "Continue", exact: true }).click();
    const cmp = await openCompare(page, await measure(page, "WebP", "300"));
    await show(cmp, "Export").tap();
    await expect(show(cmp, "Export")).toHaveAttribute("aria-checked", "true");
    await expect(cmp.getByTestId("export-compare-edited")).toBeHidden();
    await expect(cmp.getByText("Export", { exact: true }).last()).toBeVisible();
    await show(cmp, "Edited").tap();
    await expect(cmp.getByTestId("export-compare-edited")).toBeVisible();
    await expect(cmp.getByTestId("export-compare-export")).toBeHidden();
    await zoom(cmp, "100%").tap();
    expect(await cmp.getByTestId("export-compare-stage").evaluate((el) => el.offsetWidth)).toBe(1200);
    await page.screenshot({ path: test.info().outputPath("export-compare-touch.png") });
  });
});
