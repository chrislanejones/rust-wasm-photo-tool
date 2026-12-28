import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";

// ─────────────────────────────────────────────────────────────────────────────
// Image weight is the file Apply writes (PARKING_LOT 12-18-2026).
//
// The format row is a preview, and Apply keeps the photo's own format. But the
// meter weighed the LIT format: a JPEG with WebP lit (how the panel opens) read
// 22 KB and Apply saved 69 KB. The meter now weighs the photo's own format, and
// the lit one has its own line: "Export as WebP: about N KB".
// ─────────────────────────────────────────────────────────────────────────────

async function openJpeg(page: Page) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
  await page.goto("/");
  // Soft shapes with some grain: a photo's kind of detail, so the two formats
  // weigh clearly different amounts.
  const b64 = await page.evaluate(async () => {
    const c = new OffscreenCanvas(600, 400);
    const x = c.getContext("2d")!;
    const d = x.createImageData(600, 400);
    let s = 12345;
    for (let i = 0; i < 600 * 400; i++) {
      s = (s * 1103515245 + 12345) >>> 0;
      const n = (s / 2 ** 32) * 40;
      const px = i % 600, py = (i / 600) | 0;
      d.data.set([110 + 70 * Math.sin(px / 23) + n, 110 + 70 * Math.sin(py / 17) + n, 110 + 70 * Math.sin((px + py) / 31) + n, 255], i * 4);
    }
    x.putImageData(d, 0, 0);
    const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 0.95 })).arrayBuffer());
    return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
  });
  await page.locator('input[type="file"]').first().setInputFiles({ name: "grain.jpg", mimeType: "image/jpeg", buffer: Buffer.from(b64, "base64") });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Resize & Compress", exact: true }).first().click();
}

/** The newest stored file: what the last Apply wrote. */
const newest = (page: Page) =>
  page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((res, rej) => {
      const r = indexedDB.open("image-horse-dexie");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const recs: { blob: Blob; createdAt: number }[] = await new Promise((res, rej) => {
      const r = db.transaction("originals").objectStore("originals").getAll();
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    db.close();
    const last = recs.sort((a, b) => b.createdAt - a.createdAt)[0]!;
    return { count: recs.length, bytes: last.blob.size, type: last.blob.type };
  });

test("a JPEG with WebP lit: the weight is the JPEG Apply saves, and WebP is the export line", async ({ page }) => {
  await openJpeg(page);
  await expect(page.getByTestId("pagespeed-box").getByRole("radio", { name: "WebP", exact: true })).toBeChecked();
  const box = page.getByRole("spinbutton", { name: "Quality" });
  await box.fill("60");
  await box.press("Enter");
  const apply = page.getByRole("button", { name: "Apply Compression", exact: true });
  await expect(apply).toBeEnabled();

  const limit = page.getByTestId("weight-meter-limit");
  await expect(limit).toContainText("KB");
  await expect(limit, "measured, not estimated").not.toContainText("≈", { timeout: 15_000 });
  const shownKb = Number(/(\d+) KB \//.exec((await limit.textContent())!)![1]);

  const before = (await newest(page)).count;
  await apply.click();
  await expect.poll(async () => (await newest(page)).count).toBeGreaterThan(before);
  const saved = await newest(page);
  expect(saved.type).toBe("image/jpeg");
  const savedKb = saved.bytes / 1000;
  expect(Math.abs(shownKb - savedKb) / savedKb, `panel ${shownKb} KB, saved ${savedKb} KB`).toBeLessThan(0.1);

  const line = page.getByTestId("export-weight");
  await expect(line).toHaveText(/^Export as WebP: about \d+ KB$/, { timeout: 15_000 });
  const webpKb = Number(/(\d+) KB/.exec((await line.textContent())!)![1]);
  expect(Math.abs(webpKb - savedKb) / savedKb, "the two formats weigh clearly different amounts").toBeGreaterThan(0.1);

  // The photo's own format lit: one number, so no second line.
  await page.getByTestId("pagespeed-box").getByRole("radio", { name: "JPEG", exact: true }).click();
  await expect(line).toHaveCount(0);
});
