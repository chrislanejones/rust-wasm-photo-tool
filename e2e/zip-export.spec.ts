import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Download All / ZIP through the async grammar (Plan C §3): the archive holds
// every photo, and the flow ends in a "Zipped N photos" toast instead of
// closing the dialog onto silence.
const FIX = [join(__dirname, "fixtures", "checker.png"), join(__dirname, "fixtures", "sky-building.png")];

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) return route.continue();
    return route.abort();
  });
}

test("Download All makes a ZIP of every photo and says so", async ({ page }) => {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIX);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForTimeout(2500);

  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible({ timeout: 10_000 });
  await dialog.getByRole("radio", { name: /^All images/ }).click();
  const button = dialog.getByRole("button", { name: /^Download/ }).last();
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), button.click()]);
  expect(dl.suggestedFilename()).toBe("photos.zip");
  const zip = readFileSync((await dl.path())!).toString("latin1");
  expect(zip).toContain("checker");
  expect(zip).toContain("sky-building");
  await expect(page.getByText(/^Zipped 2 photos$/)).toBeVisible({ timeout: 15_000 });
});

// Photos ticked in the gallery are what Export is about (12-18-2026): the ZIP
// holds those and no others, and one ticked photo is the one exported even
// when a different photo is open.
test("ticked photos: two are zipped without the third, one is opened and exported", async ({ page }) => {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  const sky = readFileSync(FIX[1]!);
  await input.setInputFiles([
    { name: "alpha.png", mimeType: "image/png", buffer: readFileSync(FIX[0]!) },
    { name: "bravo.png", mimeType: "image/png", buffer: sky },
    { name: "charlie.png", mimeType: "image/png", buffer: Buffer.concat([sky, Buffer.from([0])]) },
  ]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.getByRole("button", { name: /^Select photo / })).toHaveCount(3, { timeout: 20_000 });
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Select photo alpha" }).click();
  await page.waitForTimeout(800);

  const tick = async (name: string) => {
    const thumb = page.getByRole("button", { name: `Select photo ${name}` });
    await thumb.hover();
    await thumb.locator("xpath=ancestor-or-self::*[.//*[@aria-label='Select image']][1]").getByLabel("Select image").click();
  };
  const openExport = () => page.getByRole("button", { name: /^Export \(\d+\) selected image/ }).click();
  const dialog = page.getByRole("dialog");

  // One ticked, another open: the ticked one is exported.
  await tick("bravo");
  await openExport();
  await expect(dialog.getByRole("radio", { name: "Selected image", exact: true })).toHaveAttribute("aria-checked", "true");
  await expect(dialog.locator("#export-summary")).toContainText("bravo");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  // Two ticked: those two.
  await tick("charlie");
  await openExport();
  await expect(dialog.getByRole("radio", { name: "Selected images (2)" })).toHaveAttribute("aria-checked", "true");
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    dialog.getByRole("button", { name: "Download ZIP (2)" }).click(),
  ]);
  const zip = readFileSync((await dl.path())!).toString("latin1");
  expect(zip).toContain("bravo");
  expect(zip).toContain("charlie");
  expect(zip).not.toContain("alpha");
  await expect(page.getByText(/^Zipped 2 photos$/)).toBeVisible({ timeout: 15_000 });
});
