import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// Batch › Resize & Compress: the Size box holds a four-digit width and its
// unit, at every panel width (12-18-2026).
//
// The inline slider's value box is 48 px (size-slider.tsx): room for "-100",
// "100%" and "5.00", the values every other inline row shows. Size is a width
// in pixels, 16 to 16384, so it is the one row whose box has to hold four or
// five digits AND "px". At 48 px a four-digit width scrolled inside its box
// (filed: 1600 read "160").
//
// Measured in the real app, at the window widths that change the panel: the
// desktop card, the compact master bar, and the narrowest the editor docks at.
// ─────────────────────────────────────────────────────────────────────────────

// Batch needs two photos (it is disabled with one).
const FIXTURES = [join(__dirname, "fixtures", "sky-building.png"), join(__dirname, "fixtures", "checker.png")];
const WIDTHS = [1600, 1280, 1100, 1024, 900] as const;

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

const options = (page: Page) => page.getByRole("region", { name: "Tool options" });

async function openResize(page: Page, width: number): Promise<void> {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURES);
  await expect
    .poll(() => page.locator("canvas.main-canvas").evaluate((c: HTMLCanvasElement) => `${c.width}×${c.height}`), { timeout: 30_000 })
    .not.toBe("300×150");
  // The compact (dock) layout, under about 1000 px, greets once with a notice.
  if (width < 1000) {
    const notice = page.getByRole("dialog", { name: "Compact version" });
    await expect(notice).toBeVisible();
    await notice.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(notice).toHaveCount(0);
  }
  // Enabled once both photos are in (the gallery starts closed below 1000 px).
  const batch = page.getByRole("button", { name: "Batch", exact: true }).first();
  await expect(batch).toBeEnabled();
  await batch.click();
  await page.getByRole("toolbar", { name: "Batch sub-tools" }).getByRole("button", { name: "Resize & Compress", exact: true }).click();
  await expect(options(page).locator("span.font-mono").first()).toHaveText("Resize & Compress");
}

/** The Size box after typing: what the input shows against what it has room
 *  for, and whether its unit is inside the box. */
function fit(page: Page) {
  return options(page)
    .getByRole("spinbutton", { name: "Output size value", exact: true })
    .evaluate((el: HTMLInputElement) => {
      const box = el.closest("[data-scrub-field]")!.getBoundingClientRect();
      const unit = el.nextElementSibling!.getBoundingClientRect(); // the "px" beside the number
      return {
        value: el.value,
        scrolls: el.scrollWidth > el.clientWidth,
        unitInside: unit.right <= box.right + 0.5 && unit.left >= box.left - 0.5,
      };
    });
}

for (const width of WIDTHS) {
  test(`Resize & Compress: Size holds 4096 px in a ${width} px window`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openResize(page, width);
    const size = options(page).getByRole("spinbutton", { name: "Output size value", exact: true });
    await size.click();
    await size.fill("4096");
    await size.press("Enter");
    await expect.poll(() => fit(page), { message: "four digits and the unit, nothing cut" }).toEqual({
      value: "4096",
      scrolls: false,
      unitInside: true,
    });
  });
}
