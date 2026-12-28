import { test, expect } from "./guard/test";
import { readFileSync } from "node:fs";

// An empty clear canvas exports at the size it was made (12-18-2026 leftover).
// With nothing drawn there were no pixels to measure, so the file took the
// artboard's 10 px border too: a 500×500 canvas came out 520×520.

test("an empty 500×500 clear canvas exports as 500×500", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Blank|New Canvas|Canvas/i }).first().click();
  await page.getByLabel(/width/i).last().fill("500");
  await page.getByLabel(/height/i).last().fill("500");
  const clear = page.getByRole("switch", { name: /Transparent background/i });
  if ((await clear.getAttribute("aria-checked")) !== "true") await clear.click();
  await page.getByRole("button", { name: "Create Canvas" }).click();
  await expect(page.getByRole("button", { name: "Create Canvas" })).toHaveCount(0);
  // The page is loaded, whatever size it says it is.
  await expect(page.locator(".status-zoom", { hasText: "Photo:" }).first()).toHaveText(/Photo: 5\d0×5\d0/, { timeout: 30_000 });

  await page.getByRole("button", { name: "Export", exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radiogroup", { name: "Format" }).getByRole("radio", { name: "PNG", exact: true }).click();
  const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: /^Download/ }).last().click()]);
  const bytes = readFileSync((await download.path())!);
  expect(`${bytes.readUInt32BE(16)}×${bytes.readUInt32BE(20)}`).toBe("500×500");
  await expect(page.locator(".status-zoom", { hasText: "Photo:" }).first()).toHaveText("Photo: 500×500");
});
