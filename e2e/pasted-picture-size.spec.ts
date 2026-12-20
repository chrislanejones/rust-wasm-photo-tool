import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";

// A picture pasted on a new clear canvas is the PICTURE's size everywhere
// (Chris, 12-18-2026). The panel sized and weighed the empty 520×520 page
// behind a 311×452 paste: "42 KB" for a file nobody would get, "11879% bigger"
// than an upload that never happened, beside a 349 B status bar.

const photoReadout = (page: Page) => page.locator(".status-zoom", { hasText: "Photo:" }).first().innerText();
const width = (page: Page) => page.getByLabel("width", { exact: true });
const height = (page: Page) => page.getByLabel("height", { exact: true });

/** Export as PNG and return the file's real size. */
async function exportedPng(page: Page) {
  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radiogroup", { name: "Format" }).getByRole("radio", { name: "PNG", exact: true }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: /^Download/ }).last().click()]);
  const bytes = readFileSync((await download.path())!);
  return { size: `${bytes.readUInt32BE(16)}×${bytes.readUInt32BE(20)}`, bytes: bytes.length };
}

test("the panel, the status bar and the file agree on a pasted picture", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Blank|New Canvas|Canvas/i }).first().click();
  await page.getByLabel(/width/i).last().fill("500");
  await page.getByLabel(/height/i).last().fill("500");
  const clear = page.getByRole("switch", { name: /Transparent background/i });
  if ((await clear.getAttribute("aria-checked")) !== "true") await clear.click();
  await page.getByRole("button", { name: "Create Canvas" }).click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  // The canvas element shows before the page is loaded into it, and a paste
  // before that is dropped. (520: the empty page with its 10 px border.)
  await expect.poll(() => photoReadout(page), { timeout: 30_000 }).toBe("Photo: 520×520");
  // The New window listens for a paste too, until it has faded out.
  await expect(page.getByRole("button", { name: "Create Canvas" })).toHaveCount(0);

  // A 311×452 picture with enough detail that stretching it changes its weight.
  await page.evaluate(async () => {
    const c = new OffscreenCanvas(311, 452);
    const x = c.getContext("2d")!;
    for (let i = 0; i < 311; i += 4) for (let j = 0; j < 452; j += 4) { x.fillStyle = `rgb(${(i * 37 + j * 11) % 256},${(i * 5 + j * 53) % 256},${(i * j) % 256})`; x.fillRect(i, j, 4, 4); }
    const dt = new DataTransfer();
    dt.items.add(new File([await c.convertToBlob({ type: "image/png" })], "image.png", { type: "image/png" }));
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true }));
  });
  await page.getByRole("dialog", { name: "Add this image" }).getByRole("button", { name: /Add to Layer/ }).click();
  await expect(page.getByRole("dialog", { name: "Add this image" })).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect.poll(() => photoReadout(page)).toBe("Photo: 311×452");
  // With Resize & Compress closed the bar shows the saved file, which is still
  // the blank page: its 349 B is not this picture's size.
  await page.getByRole("button", { name: "Select", exact: true }).first().click();
  await expect(page.getByTestId("status-file-size")).toHaveText("— KB");

  const file = await exportedPng(page);
  expect(file.size).toBe("311×452");

  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Resize & Compress", exact: true }).first().click();
  await expect(width(page)).toHaveValue("311");
  await expect(height(page)).toHaveValue("452");
  // The PNG it weighs is the PNG Export just wrote, and the bar repeats it.
  const weight = `${Math.round(file.bytes / 1000)} KB`;
  await expect(page.getByTestId("weight-meter-limit")).toContainText(`${weight} / `);
  await expect(page.getByTestId("status-file-size")).toHaveText(weight);
  await expect(page.getByTestId("weight-meter-upload")).toContainText("—");

  // Half the width is half the picture, and the blank page's few hundred bytes
  // never refuse it.
  await width(page).fill("156");
  await page.getByRole("button", { name: /^Apply Resize/ }).click();
  await expect.poll(() => photoReadout(page)).toBe("Photo: 156×227");
  expect((await exportedPng(page)).size).toBe("156×227");
});
