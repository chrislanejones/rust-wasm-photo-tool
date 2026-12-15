import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { cropSquare, decode, download, open, openExport, result, statedBytes } from "./export-limit-harness";

// ─────────────────────────────────────────────────────────────────────────────
// The export series together (12-14): Under N KB, Compare Edited and Export,
// recipes and Batch file savings landed as one PR. These check that the
// numbers the Export dialog shows are the bytes Download writes, across
// formats, photos and limits, and that Compare shows those same bytes.
//
//   • 3 photos × JPEG / WebP / AVIF × 50, 200, 1000 KB: a fit downloads a file
//     whose length is the stated length and at most N × 1,000 bytes; a miss
//     keeps Download off and says it measured more than the limit.
//   • PNG (one encode) at the same limits either fits or says it can't, and why.
//   • The unit is 1 KB = 1,000 bytes, at the boundary: a file that a 1,024-byte
//     reading would let through is over.
//   • Compare decodes the very bytes Download writes (SHA-256 of both).
//   • The footer's "compressed" is the measured file against the upload.
//   • A recipe on Selected after a crop: its Size row starts from the edited
//     image, the size Download writes from (QC 12-14).
//
// Photos are made in the page, seeded, so every run measures the same bytes.
// ─────────────────────────────────────────────────────────────────────────────

type Kind = "noise" | "smooth" | "small";
const PHOTOS: Record<Kind, { w: number; h: number; amp: number }> = {
  // Heavy: ~140 KB as WebP even at Quality 10 (export-size-limit.spec.ts).
  noise: { w: 1200, h: 900, amp: 90 },
  // Light: a gradient with a little grain, which compresses far.
  smooth: { w: 1600, h: 1000, amp: 6 },
  // Small and busy.
  small: { w: 640, h: 480, amp: 60 },
};

/** Upload a generated PNG; returns its byte length (the gallery's upload size). */
async function uploadPhoto(page: Page, kind: Kind): Promise<number> {
  const spec = PHOTOS[kind];
  const b64 = await page.evaluate(async ({ w, h, amp }) => {
    let s = 4242;
    const rnd = () => (s = (s * 1103515245 + 12345) >>> 0) / 2 ** 32;
    const c = new OffscreenCanvas(w, h);
    const x = c.getContext("2d")!;
    const d = x.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      const px = i % w, py = (i / w) | 0, n = rnd() * amp;
      d.data[i * 4] = (px / w) * 200 + n;
      d.data[i * 4 + 1] = (py / h) * 180 + n;
      d.data[i * 4 + 2] = 120 + n * 0.5;
      d.data[i * 4 + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    const blob = await c.convertToBlob({ type: "image/png" });
    return await new Promise<string>((res) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result).split(",")[1]);
      r.readAsDataURL(blob);
    });
  }, spec);
  const buffer = Buffer.from(b64, "base64");
  await page.locator('input[type="file"]').first().setInputFiles({ name: `${kind}.png`, mimeType: "image/png", buffer });
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe(String(spec.w));
  return buffer.length;
}

const MAGIC = {
  JPEG: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  WebP: (b: Buffer) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP",
  AVIF: (b: Buffer) => b.subarray(4, 8).toString() === "ftyp" && b.subarray(8, 12).toString() === "avif",
  PNG: (b: Buffer) => b.subarray(1, 4).toString() === "PNG",
} as const;
type Fmt = keyof typeof MAGIC;

/** Set the limit and wait for the measurement OF THAT LIMIT (the status line
 *  names its byte count), so a result for an earlier value is never read. */
async function measureAt(dialog: Locator, kb: number) {
  await dialog.getByLabel("Under").fill(String(kb));
  await expect(dialog.getByTestId("export-limit-status")).toContainText(` of ${(kb * 1000).toLocaleString("en-US")} bytes`, {
    timeout: 60_000,
  });
  await expect(result(dialog)).toHaveText(/(Under limit|Over by [\d,]+ KB)$/);
  return { fits: /Under limit$/.test((await result(dialog).textContent()) ?? ""), stated: await statedBytes(dialog) };
}

async function limitOn(page: Page, format: Fmt) {
  const dialog = await openExport(page, format);
  const sw = dialog.getByRole("switch", { name: "Limit file size" });
  if ((await sw.getAttribute("aria-checked")) !== "true") await sw.click();
  return dialog;
}

const sha = (b: Buffer | Uint8Array) => createHash("sha256").update(b).digest("hex");

// ── 3 photos × 3 lossy formats × 3 limits ───────────────────────────────────

for (const kind of Object.keys(PHOTOS) as Kind[]) {
  for (const format of ["JPEG", "WebP", "AVIF"] as const) {
    test(`${kind} photo, ${format}: Under 1000, 200 and 50 KB write at most N × 1,000 bytes, or say they can't`, async ({ page }) => {
      await open(page);
      await uploadPhoto(page, kind);
      const outcomes: string[] = [];
      for (const kb of [1000, 200, 50]) {
        const dialog = await limitOn(page, format);
        const { fits, stated } = await measureAt(dialog, kb);
        const button = dialog.getByRole("button", { name: `Download ${format}`, exact: true });
        if (fits) {
          await expect(button).toBeEnabled();
          const { dl, bytes } = await download(page, () => button.click());
          expect(bytes.length, `${kind} ${format} ${kb} KB: the file is the measured one`).toBe(stated);
          expect(bytes.length, `${kind} ${format} ${kb} KB`).toBeLessThanOrEqual(kb * 1000);
          expect(MAGIC[format](bytes), `${kind} ${format}: the bytes are ${format}`).toBe(true);
          expect(dl.suggestedFilename()).toMatch(format === "JPEG" ? /\.jpe?g$/ : new RegExp(`\\.${format.toLowerCase()}$`));
          outcomes.push(`${kb}:fit ${stated}`);
        } else {
          // Every quality down to the floor was tried; nothing is written.
          await expect(result(dialog)).toHaveText(new RegExp(`· ${format} · Quality 10 · Over by [\\d,]+ KB$`));
          await expect(button).toBeDisabled();
          expect(stated).toBeGreaterThan(kb * 1000);
          await expect(dialog.getByRole("button", { name: "Resize…" })).toBeVisible();
          outcomes.push(`${kb}:over ${stated}`);
          await page.keyboard.press("Escape");
          await expect(dialog).toBeHidden();
        }
      }
      // Every photo here fits a 1 MB limit in a lossy format; a test that only
      // ever saw misses would prove nothing about the bytes.
      console.log(`${kind} ${format}: ${outcomes.join(", ")}`);
      expect(outcomes[0], `${kind} ${format} at 1000 KB`).toMatch(/^1000:fit /);
    });
  }
}

// ── PNG: fits, or says it can't and why ─────────────────────────────────────

for (const kind of Object.keys(PHOTOS) as Kind[]) {
  test(`${kind} photo, PNG at 1000, 200 and 50 KB: fits, or says it is lossless and offers a limit it meets`, async ({ page }) => {
    await open(page);
    await uploadPhoto(page, kind);
    const outcomes: string[] = [];
    for (const kb of [1000, 200, 50]) {
      const dialog = await limitOn(page, "PNG");
      const { fits, stated } = await measureAt(dialog, kb);
      const button = dialog.getByRole("button", { name: "Download PNG", exact: true });
      if (fits) {
        const { bytes } = await download(page, () => button.click());
        expect(bytes.length).toBe(stated);
        expect(bytes.length).toBeLessThanOrEqual(kb * 1000);
        expect(MAGIC.PNG(bytes)).toBe(true);
        outcomes.push(`${kb}:fit ${stated}`);
      } else {
        // Why: quality cannot move a PNG, so it was measured once; and what to
        // do instead: a limit the file meets, or another format, or Resize.
        await expect(result(dialog)).toHaveText(/^[\d,]+ KB · PNG · Over by [\d,]+ KB$/);
        await expect(dialog.getByTestId("export-limit-status")).toContainText("PNG is lossless");
        await expect(button).toBeDisabled();
        expect(stated).toBeGreaterThan(kb * 1000);
        const need = Math.ceil(stated / 1000);
        await expect(dialog.getByRole("button", { name: `Use ${need.toLocaleString("en-US")} KB` })).toBeVisible();
        outcomes.push(`${kb}:over ${stated}`);
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
      }
    }
    console.log(`${kind} PNG: ${outcomes.join(", ")}`);
  });
}

// ── The unit, at the boundary ───────────────────────────────────────────────

test("1 KB = 1,000 bytes at the boundary: a file a 1,024-byte KB would pass is over", async ({ page }) => {
  await open(page);
  await uploadPhoto(page, "noise");
  const dialog = await limitOn(page, "PNG");
  await expect(dialog.getByText("(1 KB = 1,000 bytes)")).toBeVisible();
  // PNG is one deterministic encode: measure it with room to spare.
  const { stated: size } = await measureAt(dialog, 100_000);
  const n = Math.floor(size / 1000);
  expect(size % 1000, "the file is not a whole number of KB").not.toBe(0);
  expect(n * 1024, "read as KiB, N would let this file through").toBeGreaterThanOrEqual(size);

  // N KB = N × 1,000 bytes < the file: over, by 1 KB, and Download stays off.
  const atN = await measureAt(dialog, n);
  expect(atN).toEqual({ fits: false, stated: size });
  await expect(result(dialog)).toHaveText(/· PNG · Over by 1 KB$/);
  await expect(dialog.getByRole("button", { name: "Download PNG", exact: true })).toBeDisabled();

  // N + 1 fits, and the file is at most (N + 1) × 1,000 bytes.
  const atN1 = await measureAt(dialog, n + 1);
  expect(atN1).toEqual({ fits: true, stated: size });
  const { bytes } = await download(page, () => dialog.getByRole("button", { name: "Download PNG", exact: true }).click());
  expect(bytes.length).toBe(size);
  expect(bytes.length).toBeLessThanOrEqual((n + 1) * 1000);
});

// ── Compare shows the bytes Download writes ─────────────────────────────────

for (const format of ["WebP", "JPEG"] as const) {
  test(`${format}: Compare decodes exactly the file Download writes (same SHA-256)`, async ({ page }) => {
    // Hash every Blob that is decoded while Compare is on screen.
    await page.addInitScript(() => {
      const seen: string[] = [];
      (window as unknown as { __compareDecodedSha: string[] }).__compareDecodedSha = seen;
      const real = window.createImageBitmap.bind(window);
      window.createImageBitmap = (async (...args: Parameters<typeof createImageBitmap>) => {
        const src = args[0];
        if (src instanceof Blob && document.querySelector('[data-testid="export-compare"]')) {
          const digest = await crypto.subtle.digest("SHA-256", await src.arrayBuffer());
          seen.push(Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join(""));
        }
        return real(...args);
      }) as typeof createImageBitmap;
    });
    await open(page);
    await uploadPhoto(page, "noise");
    const dialog = await limitOn(page, format);
    const { fits, stated } = await measureAt(dialog, 300);
    expect(fits).toBe(true);

    await dialog.getByRole("button", { name: "Compare…" }).click();
    const cmp = page.getByTestId("export-compare");
    const stage = cmp.getByTestId("export-compare-stage");
    await expect(stage).toHaveAttribute("data-ready", "true");
    await expect(stage).toHaveAttribute("data-bytes", String(stated));
    const decoded = await page.evaluate(() => (window as unknown as { __compareDecodedSha: string[] }).__compareDecodedSha.slice());
    expect(decoded.length, "Compare decoded the export").toBeGreaterThan(0);

    await page.keyboard.press("Escape");
    await expect(cmp).toBeHidden();
    await expect(dialog).toBeVisible();
    const { bytes } = await download(page, () => dialog.getByRole("button", { name: `Download ${format}`, exact: true }).click());
    expect(bytes.length).toBe(stated);
    expect(decoded, "the bytes Compare showed are the bytes Download wrote").toEqual([sha(bytes)]);
  });
}

// ── The footer's number is the measured file's ──────────────────────────────

test("with a measured file, the footer's 'compressed' is that file against the upload", async ({ page }) => {
  await open(page);
  const upload = await uploadPhoto(page, "noise");
  const dialog = await limitOn(page, "WebP");
  const { fits, stated } = await measureAt(dialog, 200);
  expect(fits).toBe(true);
  const pct = Math.round((1 - stated / upload) * 100);
  await expect(dialog.getByTestId("export-compressed")).toHaveText(`${pct}% compressed`);
  const { bytes } = await download(page, () => dialog.getByRole("button", { name: "Download WebP", exact: true }).click());
  expect(Math.round((1 - bytes.length / upload) * 100)).toBe(pct);
});

// ── A recipe's Size row is the edited image's ───────────────────────────────

test("a recipe on Selected after a crop: the Size row starts from the edited image, and the file agrees", async ({ page }) => {
  await open(page);
  await uploadPhoto(page, "noise");
  await cropSquare(page); // 1200×900 → 900×900, not yet saved to the gallery
  const dialog = await openExport(page, "WebP");
  const recipe = dialog.getByRole("combobox", { name: "Recipe" });
  const sizeRow = dialog.locator('dl[aria-label="Image settings"] dt:text-is("Size") + dd');

  // Exact 1080×1350: from the 900×900 edit, not the 1200×900 upload. No
  // built-in has an exact size (the Instagram one was removed), so save one.
  await dialog.getByRole("button", { name: "Save recipe" }).click();
  const form = dialog.getByRole("form", { name: "New recipe" });
  await form.getByLabel("Recipe name").fill("Portrait 1080×1350");
  await form.getByRole("radio", { name: "JPEG", exact: true }).click();
  await form.getByRole("radio", { name: "Exact", exact: true }).click();
  await form.getByLabel("Width (px)").fill("1080");
  await form.getByLabel("Height (px)").fill("1350");
  await form.getByRole("button", { name: "Save recipe" }).click();
  await expect(recipe).toHaveValue(/^r-/);
  await expect(sizeRow).toHaveText("900×900 → 1080×1350");
  const { bytes: insta } = await download(page, () => dialog.getByRole("button", { name: "Download JPEG", exact: true }).click());
  const a = await decode(page, insta, "image/jpeg");
  expect({ w: a.w, h: a.h }).toEqual({ w: 1080, h: 1350 });

  // 1200 px wide, never upscaled: the 900×900 edit stays 900×900.
  const again = await openExport(page, "WebP");
  await again.getByRole("combobox", { name: "Recipe" }).selectOption({ label: "Article image" });
  await expect(again.locator('dl[aria-label="Image settings"] dt:text-is("Size") + dd')).toHaveText("900×900");
  const { bytes: article } = await download(page, () => again.getByRole("button", { name: "Download WebP", exact: true }).click());
  const b = await decode(page, article, "image/webp");
  expect({ w: b.w, h: b.h }).toEqual({ w: 900, h: 900 });
});
