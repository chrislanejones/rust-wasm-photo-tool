// Shared by the Export › "Under N KB" specs (Night 1, export-size-limit) and
// Compare Edited and Export (Night 2, export-compare): a generated noise
// photo, the engine's composite and History, decoding a file, and the Export
// dialog's limit row.
import { expect } from "./guard/test";
import type { Download, Locator, Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { installAnnotationProbe, screenPoint } from "./annotation-benchmark-harness";

export const TEXT = "Under the limit, with the words still on it.";

/** RGBA pixels. `px` is a Node Buffer: pixels cross from the page as base64
 *  (a native encode), not as a JSON array of 3 million numbers, which cost
 *  4–7 s per 900×900 read and pushed the Compare specs to their timeout
 *  under a 3-worker gate (12-14). Compare two with `samePixels`. */
export type Px = { w: number; h: number; px: Uint8Array };

/** Byte-for-byte pixel equality (what `toEqual` on the arrays asserted). */
export function samePixels(a: Px, b: Px): boolean {
  return a.w === b.w && a.h === b.h && Buffer.from(a.px.buffer, a.px.byteOffset, a.px.byteLength).equals(b.px);
}

/** A page-side `{ w, h, b64 }` as a Px. */
export function fromPage(r: { w: number; h: number; b64: string }): Px {
  return { w: r.w, h: r.h, px: Buffer.from(r.b64, "base64") };
}

// Page side, inside each evaluate (a callback cannot close over a helper):
// bytes → base64 by the browser's own encoder, FileReader.readAsDataURL.

export async function open(page: Page, viewport = { width: 1400, height: 1000 }) {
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
export async function upload(page: Page, name: string, alpha = false) {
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

export async function composite(page: Page): Promise<Px> {
  return fromPage(
    await page.evaluate(async () => {
      const toB64 = (u8: Uint8Array) =>
        new Promise<string>((res) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result).split(",")[1] ?? "");
          r.readAsDataURL(new Blob([u8 as Uint8Array<ArrayBuffer>]));
        });
      const t = window.__annotationTool;
      return { w: await t.width(), h: await t.height(), b64: await toB64(await t.get_image_data()) };
    }),
  );
}

/** What must not move: the document's pixels and its History. */
export async function documentState(page: Page) {
  return page.evaluate(async () => {
    const t = window.__annotationTool;
    const px = await t.get_image_data();
    let hash = 0;
    for (let i = 0; i < px.length; i += 7) hash = (hash * 31 + px[i]) >>> 0;
    return { labels: await t.history_labels(), node: await t.history_node(), w: await t.width(), h: await t.height(), hash };
  });
}

export async function decode(page: Page, bytes: Buffer, mime: string): Promise<Px> {
  return fromPage(
    await page.evaluate(
      async ({ b64, type }) => {
        const toB64 = (u8: Uint8Array) =>
          new Promise<string>((res) => {
            const r = new FileReader();
            r.onload = () => res(String(r.result).split(",")[1] ?? "");
            r.readAsDataURL(new Blob([u8 as Uint8Array<ArrayBuffer>]));
          });
        const data = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const bmp = await createImageBitmap(new Blob([data], { type }), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const ctx = c.getContext("2d", { colorSpace: "srgb" })!;
        ctx.drawImage(bmp, 0, 0);
        return { w: bmp.width, h: bmp.height, b64: await toB64(ctx.getImageData(0, 0, bmp.width, bmp.height).data) };
      },
      { b64: bytes.toString("base64"), type: mime },
    ),
  );
}

/** Mean RGB per 8×8 block, so a lossy file can be compared with the canvas. */
export function blocks(img: Px, size = 8): number[] {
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

export async function boxedText(page: Page) {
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

export async function cropSquare(page: Page) {
  const opts = page.getByRole("region", { name: "Tool options" });
  await opts.getByRole("button", { name: "Edit", exact: true }).first().click();
  await opts.getByRole("button", { name: "Crop", exact: true }).first().click();
  await page.getByRole("radiogroup", { name: "Ratio" }).getByRole("radio", { name: "1:1" }).click();
  await page.getByRole("button", { name: "Apply Crop" }).click();
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("900");
}

export async function openExport(page: Page, format: "JPEG" | "PNG" | "WebP" | "AVIF") {
  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Export", exact: true })).toBeVisible();
  await dialog.getByRole("radio", { name: format, exact: true }).click();
  return dialog;
}

export async function download(page: Page, click: () => Promise<void>): Promise<{ dl: Download; bytes: Buffer }> {
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30_000 }), click()]);
  return { dl, bytes: readFileSync((await dl.path())!) };
}

export const result = (dialog: Locator) => dialog.getByTestId("export-limit-result");

/** The bytes the status line says it measured: "146,912 of 150,000 bytes". */
export async function statedBytes(dialog: Locator): Promise<number> {
  const t = (await dialog.getByTestId("export-limit-status").textContent()) ?? "";
  return Number(t.match(/([\d,]+) of [\d,]+ bytes/)![1].replace(/,/g, ""));
}
