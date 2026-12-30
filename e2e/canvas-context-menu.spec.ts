import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// Compact canvas context menus, Night 1: Brush, Pen, Clone Stamp, Blur Brush
// and Eraser open a compact, tile-specific menu on right-click; every other
// tile keeps the long-standing menu.
//
// Pass means: the menu opens and closes cleanly, its values ARE the sidebar's
// values, typing in it never paints or triggers a global shortcut, a press
// that dismisses it never paints, the commands act on the point that was
// right-clicked, and the Pen's path actions exist only while a path does.
//
// CANVAS_MENU_SHOTS=<dir> writes one screenshot per tool, both themes.
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURE_PNG = join(__dirname, "fixtures", "paper-1200x900.png");
const SHOTS = process.env.CANVAS_MENU_SHOTS;

async function open(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue() : route.abort();
  });
  await page.addInitScript(() =>
    localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE_PNG);
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("1200");
}

const canvas = (page: Page) => page.locator("canvas.main-canvas");
const panel = (page: Page) => page.getByRole("region", { name: "Tool options" });
const menu = (page: Page) => page.getByRole("dialog");

async function createTool(page: Page, name: string) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name, exact: true }).click();
}

/** A point on the image, as a fraction of the canvas box. */
async function at(page: Page, fx: number, fy: number) {
  const box = (await canvas(page).boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
}

async function rightClick(page: Page, fx = 0.4, fy = 0.4) {
  const p = await at(page, fx, fy);
  await page.mouse.click(p.x, p.y, { button: "right" });
}

/** A cheap hash of every canvas pixel: changes iff something was drawn. */
const pixels = (page: Page) =>
  canvas(page).evaluate((c: HTMLCanvasElement) => {
    const copy = document.createElement("canvas");
    copy.width = c.width;
    copy.height = c.height;
    const ctx = copy.getContext("2d")!;
    ctx.drawImage(c, 0, 0);
    const bytes = ctx.getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    for (let i = 0; i < bytes.length; i += 7) sum = (Math.imul(sum, 31) + bytes[i]) | 0;
    return sum;
  });

const field = (m: Locator, name: string) => m.getByRole("spinbutton", { name, exact: true });

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
    await page.waitForTimeout(150);
    await page.screenshot({ path: join(SHOTS, `${name}-${theme}.png`) });
  }
}

test("Brush: opens compact, edits stay in sync with the sidebar, and never paint", async ({ page }) => {
  await open(page);
  await createTool(page, "Brush");
  const before = await pixels(page);

  await rightClick(page);
  const m = menu(page);
  await expect(m).toBeVisible();
  await expect(m.getByRole("heading", { name: "Brush" })).toBeVisible();
  await expect(m.getByText("Canvas · paint ready")).toBeVisible();
  // The long-standing Radix menu did NOT also open.
  await expect(page.getByRole("menu")).toHaveCount(0);
  await shot(page, "brush");

  // Shared footer, fixed order; Undo/Redo use the existing predicates.
  const footer = m.getByRole("group", { name: "App-wide" });
  // Undo/Redo/Zoom are the top bar's icon-only buttons: named, not labelled.
  await expect(footer.getByRole("button")).toHaveText([
    "", "", "", "", /Copy to Clipboard/, /Select Objects/, /Export /, /Command Palette/,
  ]);
  for (const [i, name] of ["Undo", "Redo", "Zoom out", "Zoom in"].entries()) {
    await expect(footer.getByRole("button").nth(i)).toHaveAccessibleName(name);
  }
  await expect(footer.getByRole("button", { name: "Undo" })).toBeDisabled();
  await expect(footer.getByRole("button", { name: "Redo" })).toBeDisabled();

  // Menu → sidebar: the same live value.
  // 24: inside the sidebar slider's own preset range (4–32), so the
  // keyboard step below can move it.
  await field(m, "Size").fill("24");
  await expect(m).toBeVisible(); // editing keeps it open
  await expect(panel(page).getByRole("slider", { name: "Brush Size" })).toHaveAttribute("aria-valuetext", "24");
  await field(m, "Opacity").fill("60");
  await m.getByRole("radio", { name: "Med" }).click();

  // Keys typed in the menu stay in the menu: V (Select Objects) and 5 (a
  // group digit) do nothing to the tool, and Escape is the only way out.
  await m.getByRole("radio", { name: "Med" }).focus();
  await page.keyboard.press("v");
  await page.keyboard.press("5");
  await expect(m.getByRole("heading", { name: "Brush" })).toBeVisible();

  // Settings edits are not pixel history and drew nothing.
  await expect(footer.getByRole("button", { name: "Undo" })).toBeDisabled();
  expect(await pixels(page)).toBe(before);

  await page.keyboard.press("Escape");
  await expect(m).toHaveCount(0);
  await expect(page.locator("#main-canvas")).toBeFocused();

  // Sidebar → menu.
  await expect(panel(page).getByRole("slider", { name: "Opacity" })).toHaveAttribute("aria-valuetext", "60%");
  await panel(page).getByRole("slider", { name: "Brush Size" }).focus();
  await page.keyboard.press("ArrowRight");
  await rightClick(page);
  await expect(field(menu(page), "Size")).toHaveValue("25");
  await expect(menu(page).getByRole("radio", { name: "Med" })).toHaveAttribute("aria-checked", "true");

  // Reset touches only the brush's own fields (the stabilizer is shared).
  await menu(page).getByRole("button", { name: "Reset brush settings" }).click();
  await expect(field(menu(page), "Size")).toHaveValue("20");
  await expect(menu(page).getByRole("radio", { name: "Med" })).toHaveAttribute("aria-checked", "true");

  // The press that dismisses it lands on the canvas — clear of the panel,
  // which opened at (0.4, 0.4) — and must not paint.
  const p = await at(page, 0.12, 0.15);
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(p.x + 60, p.y + 40, { steps: 8 });
  await page.mouse.up();
  await expect(menu(page)).toHaveCount(0);
  await page.waitForTimeout(300);
  expect(await pixels(page)).toBe(before);

  // A real stroke enables Undo; Undo from the footer keeps the panel open.
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(p.x + 60, p.y + 40, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => pixels(page)).not.toBe(before);
  await rightClick(page);
  const undo = menu(page).getByRole("group", { name: "App-wide" }).getByRole("button", { name: "Undo" });
  await expect(undo).toBeEnabled();
  await undo.click();
  await expect.poll(() => pixels(page)).toBe(before);
  await expect(menu(page)).toBeVisible();
});

test("Brush: Sample color here takes the right-clicked pixel", async ({ page }) => {
  await open(page);
  await createTool(page, "Brush");
  await rightClick(page, 0.5, 0.5);
  const m = menu(page);
  // The Color row is the app's swatch row (12-01-2026), the default red lit.
  const red = m.getByRole("radiogroup", { name: "Color" }).getByRole("radio", { name: "Color #ef4444" });
  await expect(red).toHaveAttribute("aria-checked", "true");
  await m.getByRole("button", { name: "Sample color here" }).click();
  // The fixture is paper: whatever the pixel is, it is not the default red.
  await rightClick(page, 0.5, 0.5);
  await expect(
    menu(page).getByRole("radiogroup", { name: "Color" }).getByRole("radio", { name: "Color #ef4444" }),
  ).toHaveAttribute("aria-checked", "false");
});

// Review of #555: the menu's color rows are the app's swatch row, "+" and all.
// Escape in that "+" dialog closes the dialog, not the whole menu.
test("Brush: the menu's color + opens the picker, and Escape there leaves the menu open", async ({ page }) => {
  await open(page);
  await createTool(page, "Brush");
  await rightClick(page, 0.5, 0.5);
  await menu(page).getByRole("button", { name: "Pick a custom color" }).click();
  const picker = page.getByRole("dialog", { name: /color/i }).last();
  await expect(picker).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(1); // the menu, still open
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Brush" })).toBeVisible();
});

test("Pen: idle has no path actions; a path in progress can be cancelled or closed", async ({ page }) => {
  await open(page);
  await createTool(page, "Pen");
  const before = await pixels(page);

  await rightClick(page);
  await expect(menu(page).getByRole("heading", { name: "Pen" })).toBeVisible();
  await expect(menu(page).getByRole("button", { name: /Finish path|Close path|Cancel path/ })).toHaveCount(0);
  await shot(page, "pen-idle");
  await page.keyboard.press("Escape");

  // Two anchors, then a right-click — which must NOT drop a third.
  const a = await at(page, 0.3, 0.3);
  const b = await at(page, 0.6, 0.35);
  await page.mouse.click(a.x, a.y);
  await page.mouse.click(b.x, b.y);
  await rightClick(page, 0.45, 0.6);
  const m = menu(page);
  await expect(m.getByText("Path in progress")).toBeVisible();
  await expect(m.getByRole("button", { name: "Finish path" })).toBeEnabled();
  await expect(m.getByRole("button", { name: "Close path" })).toBeEnabled();
  await shot(page, "pen-active");
  // Escape closes the MENU only. The Pen's own Escape commits the path, and
  // it must not hear this one.
  await page.keyboard.press("Escape");
  await expect(m).toHaveCount(0);
  await page.waitForTimeout(200);
  expect(await pixels(page)).toBe(before);
  await rightClick(page, 0.45, 0.6);
  await expect(m.getByText("Path in progress")).toBeVisible();
  await m.getByRole("button", { name: "Cancel path" }).click();
  await expect(m).toHaveCount(0);
  await page.waitForTimeout(300);
  expect(await pixels(page)).toBe(before);
  await rightClick(page);
  await expect(menu(page).getByRole("button", { name: "Cancel path" })).toHaveCount(0);
  await page.keyboard.press("Escape");

  // Same again, closed this time: it commits.
  await page.mouse.click(a.x, a.y);
  await page.mouse.click(b.x, b.y);
  await rightClick(page, 0.45, 0.6);
  await menu(page).getByRole("button", { name: "Close path" }).click();
  // Close keeps the closed path selected, exactly as Enter does, so it is
  // still the overlay's to style. Finish bakes it in and lets go.
  await rightClick(page, 0.45, 0.6);
  await expect(menu(page).getByText("Editing path")).toBeVisible();
  await expect(menu(page).getByRole("button", { name: "Close path" })).toHaveCount(0);
  await menu(page).getByRole("button", { name: "Finish path" }).click();
  await expect.poll(() => pixels(page)).not.toBe(before);
});

test("Clone Stamp: set the source at the right-clicked point, then clear it", async ({ page }) => {
  await open(page);
  await createTool(page, "Clone Stamp");
  await rightClick(page);
  const m = menu(page);
  await expect(m.getByText("Source not set")).toBeVisible();
  await expect(m.getByRole("button", { name: /Clear clone source/ })).toBeDisabled();
  await expect(m.getByText("No source is set")).toBeVisible();
  await shot(page, "clone-stamp");
  await m.getByRole("button", { name: "Set clone source here" }).click();
  await expect(m).toHaveCount(0);

  await rightClick(page, 0.7, 0.7);
  await expect(menu(page).getByText("Source set")).toBeVisible();
  await menu(page).getByRole("button", { name: "Clear clone source" }).click();
  await rightClick(page);
  await expect(menu(page).getByText("Source not set")).toBeVisible();

  // Stamp settings sync too (they live in their own store slice).
  // Enter commits it (Night 3: an Escape straight after typing would cancel
  // the edit first), then Escape closes.
  await field(menu(page), "Size").fill("40");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);
  await expect(panel(page).getByRole("slider", { name: "Brush Size" })).toHaveAttribute("aria-valuetext", "40");
});

test("Blur Brush: the effect picks its parameter, and the sidebar follows", async ({ page }) => {
  await open(page);
  await createTool(page, "Blur Brush");
  await rightClick(page);
  const m = menu(page);
  await expect(field(m, "Intensity")).toBeVisible();
  await shot(page, "blur-brush");
  await m.getByRole("radio", { name: "Pixelate" }).click();
  await expect(field(m, "Block size")).toBeVisible();
  await expect(field(m, "Intensity")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(panel(page).getByRole("radio", { name: "Pixelate" })).toHaveAttribute("aria-checked", "true");
  // The tool was not rerouted.
  await expect(panel(page).getByText("Blur Brush").first()).toBeVisible();
});

test("Eraser: Switch to Brush activates the Brush tile", async ({ page }) => {
  await open(page);
  await createTool(page, "Eraser");
  await rightClick(page);
  await expect(menu(page).getByRole("heading", { name: "Eraser" })).toBeVisible();
  await shot(page, "eraser");
  await menu(page).getByRole("button", { name: "Switch to Brush" }).click();
  await expect(menu(page).getByRole("heading", { name: "Brush" })).toBeVisible();
  await expect(
    page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name: "Brush", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("other tiles keep the long-standing menu, and its commands still work", async ({ page }) => {
  await open(page);
  // Every visible tile is compact since Night 4; Create's hidden Select
  // objects (V) keeps the long-standing menu.
  await createTool(page, "Brush");
  await page.locator("#main-canvas").focus();
  await page.keyboard.press("v");
  await rightClick(page);
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(menu(page)).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: /Delete image/ })).toBeVisible();
  await page.getByRole("menuitem", { name: /Command Palette/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible(); // the palette
});

test("pinch-zoomed until only 256 px show, the menu shrinks to fit them", async ({ page }) => {
  await open(page);
  await createTool(page, "Brush");
  // Desktop Chromium has no pinch to drive, so only the size it reports is set.
  await page.evaluate(() => Object.defineProperty(window.visualViewport!, "width", { value: 256 }));
  await rightClick(page);
  await expect(menu(page)).toBeVisible();
  expect((await menu(page).boundingBox())!.width).toBeLessThanOrEqual(256 - 24 + 0.5);
});

test("edges, keyboard invocation, and the secondary actions", async ({ page }) => {
  await open(page);
  await createTool(page, "Brush");

  // Bottom-right corner: the panel flips and stays inside the viewport.
  // The lowest-right point of the canvas the gallery strip does not cover.
  const main = (await page.locator("#main-canvas").boundingBox())!;
  const strip = await page.getByText("Compress Image").first().boundingBox();
  const bottom = Math.min(main.y + main.height, strip ? strip.y - 24 : 880) - 8;
  await page.mouse.click(main.x + main.width - 12, bottom, { button: "right" });
  await expect(menu(page)).toBeVisible();
  const r = (await menu(page).boundingBox())!;
  expect(r.x).toBeGreaterThanOrEqual(12);
  expect(r.y).toBeGreaterThanOrEqual(12);
  expect(r.x + r.width).toBeLessThanOrEqual(1280 - 12 + 0.5);
  expect(r.y + r.height).toBeLessThanOrEqual(900 - 12 + 0.5);

  // Delete image stays reachable, behind its confirmation.
  await menu(page).getByRole("button", { name: "More actions" }).click();
  await expect(menu(page).getByRole("button", { name: "Copy Selection" })).toBeDisabled();
  await menu(page).getByRole("button", { name: /Delete image/ }).click();
  await expect(page.getByRole("alertdialog").or(page.getByRole("dialog"))).toContainText(/Delete/);
  await page.keyboard.press("Escape");

  // Keyboard invocation on the focused canvas host.
  await page.locator("#main-canvas").focus();
  await page.keyboard.press("Shift+F10");
  await expect(menu(page).getByRole("heading", { name: "Brush" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu(page)).toHaveCount(0);
});
