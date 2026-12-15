import { test, expect } from "../guard/test";
import type { Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// imagehorse-qc, automated slice: 12-14-2026, against
// feat/export-size-compare-recipes (the export series merged onto master
// 2f8f1dd2, v10.0): Under N KB, Compare Edited and Export, export recipes
// with examples and Edit, and Batch file savings with Stop.
//
// Production build, logged out (placeholder Convex/Clerk, every off-localhost
// request blocked). Kept in archive/ as the record of the run, not part of
// the suite. Screenshots go to QC_SHOTS (default /tmp/qc1214/shots).
//
//   E1 (light, dark) the Export dialog end to end at 1280×800: a cropped photo
//      with text, WebP, Limit file size 150 KB → measured; Compare… (Split at
//      Fit); Download writes the measured bytes; then the recipe Article
//      image → what it changes, and its Edit sheet.
//   E2 a Batch Resize & Compress run on six photos, stopped after the first:
//      the summary and the file savings line.
//
// Run with a throwaway playwright.qc.config.ts at the repo root (as qc-1212):
//
//   import { devices } from "@playwright/test";
//   import base from "./playwright.config";
//   const launchOptions = process.env.PW_CHROMIUM_PATH
//     ? { executablePath: process.env.PW_CHROMIUM_PATH } : {};
//   export default {
//     ...base,
//     testDir: "./e2e/archive", testIgnore: [], testMatch: /qc-1214\.spec\.ts$/,
//     workers: 1,
//     projects: [{ name: "qc", use: { ...devices["Desktop Chrome"], launchOptions } }],
//   };
//
//   PW_CHROMIUM_PATH=… pnpm exec playwright test --config playwright.qc.config.ts
// ─────────────────────────────────────────────────────────────────────────────
test.setTimeout(600_000);

const SHOTS = process.env.QC_SHOTS ?? "/tmp/qc1214/shots";
mkdirSync(SHOTS, { recursive: true });
const CLERK_LOADER = /clerk/i;

async function boot(page: Page, theme: "light" | "dark") {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue()
      : route.abort();
  });
  await page.addInitScript((t) => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false, theme: t })), theme);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(theme === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/);
}

function pageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => {
    if (!CLERK_LOADER.test(String(e.message))) errors.push(String(e.message));
  });
  return errors;
}

/** A seeded 1200×900 noise photo, as export-limit-harness makes it. */
async function uploadNoise(page: Page) {
  const b64 = await page.evaluate(async () => {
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
      d.data[i * 4 + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    const blob = await c.convertToBlob({ type: "image/png" });
    return await new Promise<string>((res) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result).split(",")[1]);
      r.readAsDataURL(blob);
    });
  });
  await page.locator('input[type="file"]').first().setInputFiles({ name: "noise.png", mimeType: "image/png", buffer: Buffer.from(b64, "base64") });
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("1200");
}

async function cropSquare(page: Page) {
  const opts = page.getByRole("region", { name: "Tool options" });
  await opts.getByRole("button", { name: "Edit", exact: true }).first().click();
  await opts.getByRole("button", { name: "Crop", exact: true }).first().click();
  await page.getByRole("radiogroup", { name: "Ratio" }).getByRole("radio", { name: "1:1" }).click();
  await page.getByRole("button", { name: "Apply Crop" }).click();
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("900");
}

/** A picture of the settled screen: CSS transitions (the Download button
 *  eases from its disabled grey when a measurement lands) finished first. */
async function shot(page: Page, name: string) {
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  await page.screenshot({ path: join(SHOTS, `${name}.png`) });
}

for (const theme of ["light", "dark"] as const) {
  test(`E1 ${theme}: Under 150 KB → Compare → Download, then a recipe and its Edit sheet`, async ({ page }) => {
    const errors = pageErrors(page);
    await boot(page, theme);
    await uploadNoise(page);
    await cropSquare(page);

    await page.getByRole("button", { name: "Export", exact: true }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("radio", { name: "WebP", exact: true }).click();
    await dialog.getByRole("switch", { name: "Limit file size" }).click();
    await expect(dialog.getByLabel("Under")).toHaveValue("150");
    const result = dialog.getByTestId("export-limit-result");
    await expect(result).toHaveText(/^\d+ KB · WebP · Quality \d+ · Under limit$/, { timeout: 60_000 });
    const status = (await dialog.getByTestId("export-limit-status").textContent()) ?? "";
    const stated = Number(status.match(/([\d,]+) of 150,000 bytes/)![1].replace(/,/g, ""));
    const compressed = (await dialog.getByTestId("export-compressed").textContent()) ?? "";
    console.log(`[${theme}] ${await result.textContent()} · ${stated} bytes · footer "${compressed}"`);
    await expect(dialog.getByRole("button", { name: "Download WebP", exact: true })).toBeEnabled();
    await shot(page, `e1-${theme}-under-150kb`);

    await dialog.getByRole("button", { name: "Compare…" }).click();
    const cmp = page.getByRole("dialog", { name: "Compare Edited and Export" });
    await expect(cmp.getByTestId("export-compare-stage")).toHaveAttribute("data-ready", "true", { timeout: 60_000 });
    await expect(cmp.getByTestId("export-compare-stage")).toHaveAttribute("data-bytes", String(stated));
    await shot(page, `e1-${theme}-compare-split`);
    await cmp.getByRole("radiogroup", { name: "Show" }).getByRole("radio", { name: "Difference", exact: true }).click();
    await expect(cmp.getByTestId("export-compare-difference-note")).toBeVisible();
    await shot(page, `e1-${theme}-compare-difference`);
    await page.keyboard.press("Escape");
    await expect(cmp).toBeHidden();

    const [dl] = await Promise.all([
      page.waitForEvent("download"),
      dialog.getByRole("button", { name: "Download WebP", exact: true }).click(),
    ]);
    const bytes = readFileSync((await dl.path())!);
    expect(bytes.length, "Download wrote the measured file").toBe(stated);
    expect(bytes.length).toBeLessThanOrEqual(150_000);
    console.log(`[${theme}] downloaded ${dl.suggestedFilename()} ${bytes.length} bytes`);

    // A recipe: what it changes, and its Edit sheet (a built-in edits a copy).
    await page.getByRole("button", { name: "Export", exact: true }).first().click();
    const again = page.getByRole("dialog");
    await again.getByRole("combobox", { name: "Recipe" }).selectOption({ label: "Article image" });
    await expect(again.getByTestId("export-size-limit")).toHaveCount(0);
    const rows = await again.getByRole("definition").allTextContents();
    console.log(`[${theme}] Article image changes: ${rows.join(" | ")}`);
    await shot(page, `e1-${theme}-recipe-article`);
    await again.getByRole("button", { name: "Edit recipe" }).click();
    await expect(again.getByRole("form", { name: "New recipe" })).toBeVisible();
    await again.getByRole("form", { name: "New recipe" }).scrollIntoViewIfNeeded();
    await shot(page, `e1-${theme}-recipe-edit`);

    expect(errors, errors.join("\n")).toEqual([]);
  });
}

test("E2 dark: Batch Resize & Compress on six photos, stopped after the first", async ({ page }) => {
  const errors = pageErrors(page);
  await boot(page, "dark");
  await page.setViewportSize({ width: 1440, height: 1000 });
  const files = await page.evaluate(async () => {
    const out: string[] = [];
    for (let k = 0; k < 6; k++) {
      const w = 2000, h = 1500;
      const c = new OffscreenCanvas(w, h);
      const ctx = c.getContext("2d")!;
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#3a6ea5");
      g.addColorStop(1, "#f4c542");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      let seed = w * 31 + h + k;
      for (let i = 0; i < img.data.length; i += 4) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        const n = (seed % 48) - 24;
        img.data[i] += n;
        img.data[i + 1] += n;
        img.data[i + 2] += n;
      }
      ctx.putImageData(img, 0, 0);
      const bytes = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 0.95 })).arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      out.push(btoa(bin));
    }
    return out;
  });
  await page.locator('input[type="file"]').first().setInputFiles(
    files.map((b, i) => ({ name: `photo-${i + 1}.jpg`, mimeType: "image/jpeg", buffer: Buffer.from(b, "base64") })),
  );
  await expect(page.locator('[aria-label^="Select photo"]')).toHaveCount(6, { timeout: 60_000 });

  await page.getByRole("button", { name: "Batch", exact: true }).first().click();
  await page.getByRole("toolbar", { name: "Batch sub-tools" }).getByRole("button", { name: "Resize & Compress", exact: true }).click();
  await page.getByRole("button", { name: /^Resize All Images/ }).click();
  const list = page.getByRole("list", { name: "Resize results" }).locator("li");
  await expect(list.first()).toBeVisible({ timeout: 120_000 });
  await page.getByRole("button", { name: "Stop after this photo" }).click();
  const summary = page.getByTestId("batch-summary");
  await expect(summary).toHaveText(/^Stopped after \d of 6 · \d resized$/, { timeout: 120_000 });
  const savings = page.getByTestId("batch-file-savings");
  await expect(savings).toContainText(/File savings: \d+ images? · .+ → .+ · /);
  await expect(savings).toContainText("not processed");
  console.log(`[E2] ${await summary.textContent()} | ${await savings.textContent()}`);
  await savings.scrollIntoViewIfNeeded();
  await shot(page, "e2-dark-batch-stopped");
  expect(errors, errors.join("\n")).toEqual([]);
});
