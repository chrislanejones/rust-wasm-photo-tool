import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { blocks, boxedText, composite, cropSquare, decode, documentState, download, fromPage, open, openExport, upload, type Px } from "./export-limit-harness";

// Export › Compare qualities, with the real encoders: every tile is the same
// region of its own file, edges included; the file that downloads is the one
// that was measured, camera info and all; and an undo, a close, a format
// change or a failed encode leaves nothing stale behind.

const QUALITIES = [50, 70, 80, 90];

async function openProof(page: Page, dialog: Locator, measured = true) {
  await dialog.getByRole("button", { name: "Compare qualities…" }).click();
  const proof = page.getByTestId("quality-proof");
  await expect(proof.getByRole("heading", { name: "Compare qualities" })).toBeVisible();
  if (measured) await allPainted(proof);
  return proof;
}

async function allPainted(proof: Locator, qualities = QUALITIES) {
  for (const q of qualities)
    await expect(proof.getByTestId(`quality-proof-${q}`)).toHaveAttribute("data-painted", "true", { timeout: 30_000 });
}

/** The px region a tile says it shows. */
const regionOf = (proof: Locator, q: number) => proof.getByTestId(`quality-proof-${q}`).locator("canvas").getAttribute("data-region");

async function sameRegion(proof: Locator, qualities = QUALITIES): Promise<number[]> {
  const all = await Promise.all(qualities.map((q) => regionOf(proof, q)));
  expect(new Set(all).size, `one region: ${all.join(" | ")}`).toBe(1);
  return all[0]!.split(",").map(Number);
}

async function tilePixels(page: Page, q: number): Promise<Px> {
  return fromPage(
    await page.evaluate(async (id) => {
      const c = document.querySelector<HTMLCanvasElement>(`[data-testid="${id}"] canvas`)!;
      const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      const b64 = await new Promise<string>((res) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(",")[1] ?? "");
        r.readAsDataURL(new Blob([d]));
      });
      return { w: c.width, h: c.height, b64 };
    }, `quality-proof-${q}`),
  );
}

function crop(img: Px, [x, y, w, h]: number[]): Px {
  const px = new Uint8Array(w * h * 4);
  for (let r = 0; r < h; r++) px.set(img.px.subarray(((y + r) * img.w + x) * 4, ((y + r) * img.w + x + w) * 4), r * w * 4);
  return { w, h, px };
}

/** Largest channel difference: 0 or 1 for two decodes of one file. */
function worst(a: Px, b: Px): number {
  expect({ w: a.w, h: a.h }).toEqual({ w: b.w, h: b.h });
  let m = 0;
  for (let i = 0; i < a.px.length; i++) m = Math.max(m, Math.abs(a.px[i] - b.px[i]));
  return m;
}

const mean = (a: Px, b: Px) => {
  const [p, q] = [blocks(a), blocks(b)];
  return p.reduce((s, v, i) => s + Math.abs(v - q[i]), 0) / p.length;
};

/** The exact bytes a tile says its file has. */
async function tileBytes(proof: Locator, q: number): Promise<number> {
  const name = await proof.getByRole("radio", { name: new RegExp(`^Quality ${q},`) }).getAttribute("aria-label");
  return Number(name!.match(/([\d,]+) bytes/)![1].replace(/,/g, ""));
}

const use = (proof: Locator, q: number) => proof.getByRole("button", { name: `Use quality ${q}`, exact: true });

test("a textured photo with small type: same region everywhere, and the picked file is the one that downloads", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  await cropSquare(page);
  await boxedText(page);
  const edited = await composite(page);
  const before = await documentState(page);
  const dialog = await openExport(page, "WebP");
  const proof = await openProof(page, dialog);

  // Every edge: the region keeps its size, and each tile is the edited
  // image's own pixels there, not a neighbor's.
  const overview = proof.getByTestId("quality-proof-overview");
  const o = (await overview.boundingBox())!;
  const mid = await sameRegion(proof);
  for (const [fx, fy, want] of [
    [0.02, 0.02, [0, 0]],
    [0.98, 0.98, [900 - mid[2], 900 - mid[3]]],
    [0.3, 0.35, null],
  ] as const) {
    await page.mouse.click(o.x + o.width * fx, o.y + o.height * fy);
    await expect.poll(async () => (want ? (await regionOf(proof, 50))!.startsWith(`${want.join()},`) : true)).toBe(true);
    await page.waitForTimeout(400);
    const r = await sameRegion(proof);
    expect(r.slice(2)).toEqual(mid.slice(2));
    for (const q of QUALITIES) expect(mean(await tilePixels(page, q), crop(edited, r)), `quality ${q}`).toBeLessThan(8);
  }

  // A drag and the keyboard move all four together.
  await page.mouse.move(o.x + o.width * 0.4, o.y + o.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(o.x + o.width * 0.6, o.y + o.height * 0.5, { steps: 12 });
  await page.mouse.up();
  await overview.focus();
  const at = await sameRegion(proof);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(async () => Number((await regionOf(proof, 90))!.split(",")[0])).toBeLessThan(at[0]);
  await page.waitForTimeout(400);
  const region = await sameRegion(proof);
  const tile = await tilePixels(page, 70);

  const stated = await tileBytes(proof, 70);
  await proof.getByRole("radio", { name: /^Quality 70,/ }).click();
  await page.screenshot({ path: test.info().outputPath("quality-proof.png") });
  await use(proof, 70).click();
  await expect(proof).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Compare qualities…" })).toBeFocused();
  await expect(dialog.locator("#export-summary")).toContainText(/KB · WebP · Quality 70/);
  await page.screenshot({ path: test.info().outputPath("quality-picked.png") });
  const { dl, bytes } = await download(page, () => dialog.getByRole("button", { name: "Download WebP" }).click());
  expect(dl.suggestedFilename()).toBe("noise-revised.webp");
  expect(bytes.length).toBe(stated);
  const file = await decode(page, bytes, "image/webp");
  expect({ w: file.w, h: file.h }).toEqual({ w: 900, h: 900 });
  expect(worst(tile, crop(file, region)), "the tile is this file").toBeLessThanOrEqual(1);
  expect(await documentState(page), "History and pixels are unchanged").toEqual(before);

  // The pick was that dialog's alone.
  const again = await openExport(page, "WebP");
  await expect(again.getByTestId("export-quality")).toHaveText("Quality 75");
});

test("a transparent image: WebP keeps the hole, JPEG fills it white", async ({ page }) => {
  await open(page);
  await upload(page, "hole.png", true);
  const dialog = await openExport(page, "WebP");
  const webp = await openProof(page, dialog);
  const center = async (q: number) => {
    const t = await tilePixels(page, q);
    const i = (Math.floor(t.h / 2) * t.w + Math.floor(t.w / 2)) * 4;
    return Array.from(t.px.subarray(i, i + 4));
  };
  for (const q of QUALITIES) expect((await center(q))[3]).toBe(0);
  await webp.getByRole("button", { name: "Cancel" }).click();
  await dialog.getByRole("radio", { name: "JPEG", exact: true }).click();
  await openProof(page, dialog);
  for (const q of QUALITIES) for (const c of await center(q)) expect(c).toBeGreaterThan(245);
});

test("camera info is in the measured file", async ({ page }) => {
  const tiff = readFileSync(join(__dirname, "../tests/fixtures/exif/source_a.tiff"));
  const jpeg = readFileSync(join(__dirname, "fixtures/dupes/lake-640.jpg"));
  const len = 8 + tiff.length;
  const withExif = Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1, len >> 8, len & 255]), Buffer.from("Exif\0\0", "latin1"), tiff, jpeg.subarray(2)]);
  await open(page);
  await page.locator('input[type="file"]').first().setInputFiles({ name: "lake.jpg", mimeType: "image/jpeg", buffer: withExif });
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("640");
  await page.waitForTimeout(1500);
  const sizes: number[] = [];
  for (const choice of ["Keep all", "Remove all"]) {
    const dialog = await openExport(page, "JPEG");
    const privacy = dialog.getByRole("button", { name: /^Privacy & Metadata/ });
    if ((await privacy.getAttribute("aria-expanded")) === "false") await privacy.click();
    await dialog.getByRole("radio", { name: choice }).click();
    const proof = await openProof(page, dialog);
    const stated = await tileBytes(proof, 80);
    await proof.getByRole("radio", { name: /^Quality 80,/ }).click();
    await use(proof, 80).click();
    const { bytes } = await download(page, () => dialog.getByRole("button", { name: "Download JPEG" }).click());
    expect(bytes.length).toBe(stated);
    expect(bytes.includes(Buffer.from("TestCam"))).toBe(choice === "Keep all");
    sizes.push(stated);
  }
  expect(sizes[0]).toBeGreaterThan(sizes[1]);
});

test("an undo retires the pick, and restarts an open sheet", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  await cropSquare(page);
  await boxedText(page);
  const dialog = await openExport(page, "WebP");
  const proof = await openProof(page, dialog);
  const first = await tileBytes(proof, 90);
  await proof.getByTestId("quality-proof-overview").focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => tileBytes(proof, 90).catch(() => first), { timeout: 30_000 }).not.toBe(first);
  await allPainted(proof);
  const undone = await composite(page);
  const r = await sameRegion(proof);
  expect(mean(await tilePixels(page, 90), crop(undone, r))).toBeLessThan(8);

  await proof.getByRole("radio", { name: /^Quality 50,/ }).click();
  await use(proof, 50).click();
  await expect(dialog.getByTestId("export-quality")).toHaveText("Quality 50");
  await dialog.getByRole("button", { name: "Download WebP" }).focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(dialog.getByTestId("export-quality")).toHaveText("Quality 75");
});

test("close midway, change format, retry a failed encode: nothing stale or stuck, every bitmap closed", async ({ page }) => {
  // The codec worker is blocked, so encodes run on the page's own canvas,
  // where the first try at JPEG 80 can be made to fail.
  await page.addInitScript(() => {
    const w = window as unknown as { __proofBitmaps: Promise<ImageBitmap>[]; __failed: boolean };
    w.__proofBitmaps = [];
    const real = window.createImageBitmap.bind(window);
    // Counted when asked for: one that lands after the sheet has closed is the
    // one most easily leaked.
    window.createImageBitmap = ((...a: Parameters<typeof createImageBitmap>) => {
      const bmp = real(...a);
      if (document.querySelector('[data-testid="quality-proof"]')) w.__proofBitmaps.push(bmp);
      return bmp;
    }) as typeof createImageBitmap;
    const encode = OffscreenCanvas.prototype.convertToBlob;
    OffscreenCanvas.prototype.convertToBlob = function (o) {
      if (o?.type === "image/jpeg" && o.quality === 0.8 && !w.__failed) {
        w.__failed = true;
        return Promise.reject(new Error("encoder"));
      }
      return encode.call(this, o);
    };
  });
  await open(page);
  await page.route(/codec\.worker/, (r) => r.abort());
  await upload(page, "noise.png");
  const dialog = await openExport(page, "WebP");
  const early = await openProof(page, dialog, false);
  await page.keyboard.press("Escape");
  await expect(early).toHaveCount(0);
  await expect(dialog).toBeVisible();

  await dialog.getByRole("radio", { name: "JPEG", exact: true }).click();
  const proof = await openProof(page, dialog, false);
  await expect(proof.getByText("Couldn't make quality 80.")).toBeVisible({ timeout: 30_000 });
  await allPainted(proof, [50, 70, 90]);
  await expect(proof.getByRole("radio", { name: /^Quality 80/ })).toHaveCount(0);
  await proof.getByRole("button", { name: "Try quality 80 again" }).click();
  await allPainted(proof);
  await sameRegion(proof);
  await proof.getByRole("button", { name: "Close" }).click();
  await expect(proof).toHaveCount(0);
  const open_ = await page.evaluate(async () => {
    const all = await Promise.allSettled((window as unknown as { __proofBitmaps: Promise<ImageBitmap>[] }).__proofBitmaps);
    await new Promise((r) => setTimeout(r, 300));
    return all.flatMap((b) => (b.status === "fulfilled" ? [b.value.width] : []));
  });
  expect(open_.length).toBeGreaterThanOrEqual(5);
  expect(open_.every((w) => w === 0), "closed").toBe(true);
});

test("Escape the instant a window opens over Export closes that window only", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  const dialog = await openExport(page, "WebP");
  for (const name of ["Compare qualities…", "Responsive set…", "Compare…"]) {
    if (name === "Compare…") {
      // The measured file's Compare, under Limit file size.
      await dialog.getByRole("switch", { name: "Limit file size" }).click();
      await expect(dialog.getByRole("button", { name, exact: true })).toBeVisible({ timeout: 60_000 });
    }
    // Pressed in the page as the second window lands, before any frame: a
    // press from here would always be too late to catch it.
    const left = await page.evaluate(async (label) => {
      const count = () => document.querySelectorAll('[role="dialog"]').length;
      const button = [...document.querySelectorAll("button")].find((b) => b.textContent?.trim() === label)!;
      const landed = new Promise<void>((done) => {
        const watch = new MutationObserver(() => {
          if (count() !== 2) return;
          watch.disconnect();
          done();
        });
        watch.observe(document.body, { childList: true, subtree: true });
      });
      button.click();
      await landed;
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      await new Promise((r) => setTimeout(r, 800));
      return count();
    }, name);
    expect(left, name).toBe(1);
  }
});

test("switching photos never carries a pick across", async ({ page }) => {
  await open(page);
  // Together: the empty editor's file input goes once a photo is open.
  await page.locator('input[type="file"]').first().setInputFiles(["paper-1200x900.png", "resize-1600x1200.png"].map((f) => join(__dirname, "fixtures", f)));
  await expect(page.locator(".photo-thumb")).toHaveCount(2, { timeout: 30_000 });
  await page.locator(".photo-thumb").first().click();
  await page.waitForTimeout(1500);
  let dialog = await openExport(page, "JPEG");
  const proof = await openProof(page, dialog);
  const one = await tileBytes(proof, 50);
  await proof.getByRole("radio", { name: /^Quality 50,/ }).click();
  await use(proof, 50).click();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.locator(".photo-thumb").nth(1).click();
  await page.waitForTimeout(1500);
  dialog = await openExport(page, "JPEG");
  await expect(dialog.getByTestId("export-quality")).toHaveText("Quality 75");
  expect(await tileBytes(await openProof(page, dialog), 50)).not.toBe(one);
});

for (const [name, width, height, tiles] of [
  ["wide", 1600, 1200, 4],
  ["laptop", 1366, 768, 4],
  ["short", 1024, 600, 4],
  ["docked", 640, 400, 2],
] as const) {
  for (const locale of ["en-US", "es-ES", "fr-FR"]) {
    test.describe(`${name} ${locale}`, () => {
      test.use({ locale });
      test(`${width}×${height} ${locale}: ${tiles} tiles, all reachable, nothing sideways`, async ({ page }) => {
        // Uploaded in a normal window; the editor's own short layouts are
        // other specs' business.
        await open(page);
        await upload(page, "noise.png");
        await page.getByRole("button", { name: /^(Export|Exportar|Exporter)$/ }).first().click();
        const dialog = page.getByRole("dialog");
        await dialog.getByRole("radio", { name: "WebP", exact: true }).click();
        await page.setViewportSize({ width, height });
        // A dock-width window greets once with a notice, over the dialog.
        if (width <= 1275) {
          // By attribute: the dialog underneath is hidden from role queries.
          const dialogs = page.locator('[role="dialog"]');
          await expect(dialogs).toHaveCount(2);
          await dialogs.last().getByRole("button").last().click();
          await expect(dialogs).toHaveCount(1);
        }
        await dialog.getByTestId("export-quality").locator("xpath=following-sibling::button").click();
        const proof = page.getByTestId("quality-proof");
        await allPainted(proof, QUALITIES.slice(0, tiles));
        if (tiles === 2) {
          await expect(proof.locator('[data-testid^="quality-proof-"] canvas').filter({ visible: true })).toHaveCount(3);
          const before = await sameRegion(proof, [50, 70]);
          await proof.getByRole("radio", { name: "80 · 90" }).click();
          await allPainted(proof, [80, 90]);
          expect(await sameRegion(proof, [80, 90]), "the same place").toEqual(before);
        }
        const r = await sameRegion(proof, tiles === 4 ? QUALITIES : [80, 90]);
        expect(r[2]).toBeGreaterThan(120);
        expect(r[3]).toBeGreaterThan(70);
        const bad = await proof.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return [...el.querySelectorAll<HTMLElement>("button, p, [data-testid=quality-proof-size]")]
            .map((n) => ({ t: n.textContent, r: n.getBoundingClientRect(), cut: n.scrollWidth > n.clientWidth + 1 && n.tagName !== "SPAN" }))
            .filter(({ r, cut }) => r.width > 1 && (cut || r.right > box.right + 1 || r.left < box.left - 1 || r.bottom > box.bottom + 1))
            .map((x) => x.t);
        });
        expect(bad).toEqual([]);
        await page.screenshot({ path: test.info().outputPath(`proof-${name}-${locale}.png`) });
      });
    });
  }
}
