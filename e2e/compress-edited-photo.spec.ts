import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";

// ─────────────────────────────────────────────────────────────────────────────
// Compress saves the picture on the canvas (PARKING_LOT 12-18-2026).
//
// Compress Image read the photo's stored file, which is still the UPLOAD while
// an edit is open. So on an edited photo it compressed the picture from before
// the edit, and the gallery thumbnail went back to it. It now takes what Export
// takes: the live canvas for the open photo, the saved edit for any other.
//
// The photo is four flat colors and the edit is Flip Horizontal, so the two
// pictures cannot be confused. A WebP is lossy, so its pixels are compared by
// average difference, not a hash: about 1 for the right picture, over 100 for
// the wrong one.
// ─────────────────────────────────────────────────────────────────────────────

type Shot = { w: number; h: number; mean: number };

const COLORS = [[200, 40, 40], [40, 60, 200], [40, 170, 70], [230, 200, 60]] as const;
/** The corners after a horizontal flip: left and right trade places. */
const FLIPPED = [COLORS[1], COLORS[0], COLORS[3], COLORS[2]];

async function open(page: Page, sizes: [string, number, number][]) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
  await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.goto("/");
  const files = [];
  for (const [name, w, h] of sizes) {
    const b64 = await page.evaluate(async ({ w, h, colors }) => {
      const c = new OffscreenCanvas(w, h);
      const x = c.getContext("2d")!;
      colors.forEach((rgb, i) => {
        x.fillStyle = `rgb(${rgb.join(",")})`;
        x.fillRect((i % 2) * (w / 2), Math.floor(i / 2) * (h / 2), w / 2, h / 2);
      });
      const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 1 })).arrayBuffer());
      return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
    }, { w, h, colors: COLORS });
    files.push({ name, mimeType: "image/jpeg", buffer: Buffer.from(b64, "base64") });
  }
  await page.locator('input[type="file"]').first().setInputFiles(files);
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width"), { timeout: 30_000 }).toBe(String(sizes[0]![1]));
}

/** Average difference per channel between a `w`-wide picture in the page and
 *  the four expected corner colors. */
async function compare(page: Page, from: "stored" | "thumb", w: number, want: readonly (readonly number[])[]): Promise<Shot | null> {
  return page.evaluate(async ({ from, w, want }) => {
    let bmp: ImageBitmap | null = null;
    if (from === "stored") {
      const db: IDBDatabase = await new Promise((res, rej) => {
        const r = indexedDB.open("image-horse-dexie");
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const recs: { blob: Blob; width: number; createdAt: number }[] = await new Promise((res, rej) => {
        const r = db.transaction("originals").objectStore("originals").getAll();
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      db.close();
      // The compressed file is the WebP; the upload stays beside it as a JPEG.
      const rec = recs.find((x) => x.width === w && x.blob.type === "image/webp");
      if (!rec) return null;
      bmp = await createImageBitmap(rec.blob);
    } else {
      const img = document.querySelector<HTMLImageElement>(".photo-thumb img");
      if (!img?.complete || !img.naturalWidth) return null;
      bmp = await createImageBitmap(img);
    }
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const x = c.getContext("2d")!;
    x.drawImage(bmp, 0, 0);
    const px = x.getImageData(0, 0, bmp.width, bmp.height).data;
    let sum = 0;
    for (let i = 0; i < px.length; i += 4) {
      const col = (i / 4) % bmp.width < bmp.width / 2 ? 0 : 1;
      const row = Math.floor(i / 4 / bmp.width) < bmp.height / 2 ? 0 : 1;
      const rgb = want[row * 2 + col]!;
      for (let k = 0; k < 3; k++) sum += Math.abs(px[i + k]! - rgb[k]!);
    }
    return { w: bmp.width, h: bmp.height, mean: sum / ((px.length / 4) * 3) };
  }, { from, w, want });
}

async function flip(page: Page) {
  await page.keyboard.press("Alt+f");
  await expect.poll(() => page.locator("canvas.main-canvas").evaluate((c: HTMLCanvasElement) => {
    const copy = new OffscreenCanvas(c.width, c.height);
    const x = copy.getContext("2d")!;
    x.drawImage(c, 0, 0);
    const [r, , b] = x.getImageData(20, 20, 1, 1).data;
    return b! > r!;
  })).toBe(true);
}

test("Compress Image on an edited photo stores the edited picture, and the thumbnail matches", async ({ page }) => {
  await open(page, [["quarters.jpg", 600, 400]]);
  await flip(page);
  // Exact: the Resize & Compress panel has a longer-named button of its own.
  await page.getByRole("button", { name: "Compress Image", exact: true }).click();
  await expect(page.getByText(/Compressed 1 image/)).toBeVisible({ timeout: 30_000 });

  await expect.poll(async () => (await compare(page, "stored", 600, FLIPPED))?.h ?? 0).toBe(400);
  const stored = (await compare(page, "stored", 600, FLIPPED))!;
  expect(stored.mean, "the stored file is the picture on the canvas").toBeLessThan(6);
  await expect.poll(async () => (await compare(page, "thumb", 600, FLIPPED))?.mean ?? 255, { message: "the thumbnail is that picture" }).toBeLessThan(10);
});

test("Compress All stores the saved edit of a photo that is not open", async ({ page }) => {
  await open(page, [["first.jpg", 600, 400], ["second.jpg", 500, 300]]);
  await flip(page);
  await page.locator(".photo-thumb").nth(1).click();
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("500");
  await page.getByRole("button", { name: "Compress All", exact: true }).click();
  await expect(page.getByText(/Compressed 2 images/)).toBeVisible({ timeout: 30_000 });

  await expect.poll(async () => (await compare(page, "stored", 600, FLIPPED))?.h ?? 0).toBe(400);
  expect((await compare(page, "stored", 600, FLIPPED))!.mean, "the edited photo keeps its edit").toBeLessThan(6);
  expect((await compare(page, "stored", 500, COLORS))!.mean, "the untouched one is its own picture").toBeLessThan(6);
});
