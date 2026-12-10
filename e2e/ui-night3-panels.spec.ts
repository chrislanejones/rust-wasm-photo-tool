import { test, expect } from "./guard/test";
import { settleBand } from "./panel-band";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { readFileSync } from "node:fs";

// ─────────────────────────────────────────────────────────────────────────────
// UI Night 3: the tool-panel grammar in a real browser. The unit tests
// (components/ui/tool-panel-grammar.test.ts) pin the slots, names and the
// reason wiring in jsdom; this spec pins what jsdom cannot see:
//
//   • the accessibility tree (what getByRole reads) exposes each preset row
//     and the color swatches as a named radio group — the swatch group sits
//     on a `display: contents` element, and only Chromium can say whether the
//     role survives that;
//   • each of those groups is ONE Tab stop in the real tab order;
//   • a range input paints the house focus ring on keyboard focus (it painted
//     only a 15%-alpha thumb halo before Night 3);
//   • Apply Crop, disabled, is described by the visible reason, and the reason
//     goes away once there is something to crop.
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURE_PNG = join(__dirname, "fixtures", "checker.png");

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (
      /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) ||
      url.startsWith("blob:") ||
      url.startsWith("data:")
    ) {
      return route.continue();
    }
    return route.abort();
  });
}

async function importImage(page: Page): Promise<void> {
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles({ name: "checker.png", mimeType: "image/png", buffer: readFileSync(FIXTURE_PNG) });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(1200);
}

async function openTool(page: Page, group: string, sub: string): Promise<void> {
  const opts = page.getByRole("region", { name: "Tool options" });
  await opts.getByRole("button", { name: group, exact: true }).first().click();
  await opts.getByRole("button", { name: sub, exact: true }).first().click();
}

/** The focused element's painted outline. */
async function focusRing(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const cs = getComputedStyle(el);
    return {
      focusVisible: el.matches(":focus-visible"),
      style: cs.outlineStyle,
      width: parseFloat(cs.outlineWidth),
    };
  });
}

test.beforeEach(async ({ page }) => {
  await blockExternalNetwork(page);
  await page.goto("/");
  await importImage(page);
});

test("Paint: preset rows and swatches are named radio groups, one Tab stop each", async ({ page }) => {
  await openTool(page, "Create", "Brush");
  const panel = page.getByRole("region", { name: "Tool options" });

  // The preset rows sit under their sliders in a roomy body (12-10-2026);
  // a short one draws none.
  await settleBand(page, "roomy");
  const opacity = panel.getByRole("radiogroup", { name: "Opacity presets" });
  await expect(opacity.getByRole("radio")).toHaveCount(4);
  const color = panel.getByRole("radiogroup", { name: "Color" });
  await expect(color.getByRole("radio", { checked: true })).toHaveCount(1);

  // Keyboard into the Opacity group: it lands on the checked preset, and ONE
  // Tab leaves the group for the next control, the Hardness slider under it.
  // Hardness defaults to 80, between its presets, so no radio is checked
  // there: its group still keeps a single tab stop.
  const checked = opacity.getByRole("radio", { checked: true });
  await checked.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(checked).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(opacity.locator(":focus")).toHaveCount(0);
  await expect(panel.getByRole("slider", { name: "Hardness", exact: true })).toBeFocused();
  const hardness = panel.getByRole("radiogroup", { name: "Hardness presets" });
  await expect(hardness.locator('[role="radio"][tabindex="0"]')).toHaveCount(1);

  // Same for the swatches: one stop, then the "+" action.
  const swatch = color.getByRole("radio", { checked: true });
  await swatch.focus();
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("button", { name: "Pick a custom color" })).toBeFocused();
});

test("A slider shows the house focus ring on keyboard focus", async ({ page }) => {
  await openTool(page, "Create", "Brush");
  const slider = page.getByRole("region", { name: "Tool options" }).getByRole("slider", { name: "Hardness" });
  // Keyboard focus, not .focus(): Shift+Tab back from the slider, then Tab.
  await slider.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(slider).toBeFocused();
  const r = await focusRing(page);
  expect(r.focusVisible).toBe(true);
  expect(r.style, "an outline is drawn, not only the thumb halo").not.toBe("none");
  expect(r.width).toBeGreaterThanOrEqual(2);
});

test("Eraser: the stabilizer is visible in the panel, Off by default, and nothing hides it", async ({ page }) => {
  // #283 (v9.7) reversed Night 3's "stabilizer in a collapsed Advanced": people
  // should see it, so it sits in the panel and Advanced now holds Placement on
  // Shapes and Text only. The Eraser has no Advanced section at all.
  await openTool(page, "Create", "Eraser");
  const panel = page.getByRole("region", { name: "Tool options" });
  const stabilizer = panel.getByRole("radiogroup", { name: "Stroke Stabilizer" });
  await expect(stabilizer).toBeVisible();
  await expect(stabilizer.getByRole("radio", { name: "Off" })).toBeChecked();
  await expect(panel.getByRole("button", { name: /^Advanced/ })).toHaveCount(0);
  await stabilizer.getByRole("radio", { name: "Med" }).click();
  await expect(stabilizer.getByRole("radio", { name: "Med" })).toBeChecked();
});

test("Crop: a disabled Apply Crop says why, and stops saying it once there is a crop", async ({ page }) => {
  await openTool(page, "Edit", "Crop");
  const apply = page.getByRole("button", { name: "Apply Crop" });
  await expect(apply).toBeDisabled();
  await expect(apply).toHaveAccessibleDescription("Drag a crop box on the canvas, or pick a ratio.");
  await expect(page.getByText("Drag a crop box on the canvas, or pick a ratio.")).toBeVisible();

  await page.getByRole("radiogroup", { name: "Ratio" }).getByRole("radio", { name: "1:1" }).click();
  await expect(apply).toBeEnabled();
  await expect(apply).toHaveAccessibleDescription("");
  await expect(page.getByText("Drag a crop box on the canvas, or pick a ratio.")).toHaveCount(0);
});
