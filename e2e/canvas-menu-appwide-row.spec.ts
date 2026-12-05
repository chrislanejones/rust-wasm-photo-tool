import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// The long-standing (fallback) right-click menu's App-wide row, in the real
// editor: Undo · Redo pinned to the menu's left padding, Zoom out · % · Zoom
// in pinned to its right, the same two groups as the top bar. Zoom keeps the
// menu open; Escape closes it.
//
// The fallback opens for a tile with no compact menu (Create's hidden Select
// objects, V) and while a pasted image is being placed. With no document it
// opens too; that is the same component, covered in FallbackCanvasMenu.test.tsx.
//
// APPWIDE_SHOTS=<dir> writes a screenshot of each, both themes.
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURE_PNG = join(__dirname, "fixtures", "paper-1200x900.png");
const SHOTS = process.env.APPWIDE_SHOTS;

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

async function createTool(page: Page, name: string) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name, exact: true }).click();
}

async function rightClick(page: Page, fx: number, fy: number) {
  const box = (await canvas(page).boundingBox())!;
  await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy, { button: "right" });
}

async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(theme === "dark");
    await page.getByRole("menu").screenshot({ path: join(SHOTS, `${name}-${theme}.png`) });
  }
}

/** The row's layout against the menu's own box: History flush with the left
 *  padding, Zoom flush with the right, the same inset on both sides. */
async function expectPinned(menu: Locator) {
  const row = menu.getByRole("group", { name: "App-wide" });
  await expect(row).toBeVisible();
  const box = (await menu.boundingBox())!;
  const padding = await menu.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { left: parseFloat(cs.paddingLeft), right: parseFloat(cs.paddingRight) };
  });
  const history = (await row.getByRole("group", { name: "History" }).boundingBox())!;
  const zoom = (await row.getByRole("group", { name: "Zoom" }).boundingBox())!;
  const leftInset = history.x - (box.x + padding.left);
  const rightInset = box.x + box.width - padding.right - (zoom.x + zoom.width);
  // Pinned: each group sits against its side of the padding box, ±2 px past
  // the row's own small inset, and the two insets match.
  expect(Math.abs(leftInset - rightInset)).toBeLessThanOrEqual(2);
  expect(leftInset).toBeLessThanOrEqual(6);
  expect(history.x + history.width).toBeLessThan(zoom.x);
  // Same row.
  expect(Math.abs(history.y + history.height / 2 - (zoom.y + zoom.height / 2))).toBeLessThanOrEqual(2);
}

/** Zoom in ×3 from the menu: each press zooms, and the menu stays open. */
async function zoomThreeTimes(page: Page, menu: Locator) {
  const readout = menu.getByRole("group", { name: "Zoom" }).getByText(/^\d+%$/);
  let last = parseInt((await readout.textContent())!, 10);
  for (let i = 0; i < 3; i++) {
    await menu.getByRole("menuitem", { name: "Zoom in" }).click();
    await expect.poll(async () => parseInt((await readout.textContent())!, 10)).toBeGreaterThan(last);
    last = parseInt((await readout.textContent())!, 10);
    await expect(page.getByRole("menu")).toBeVisible();
  }
}

test("Select objects (no compact menu): History left, Zoom right, Zoom in ×3 keeps it open, Escape closes", async ({ page }) => {
  await open(page);
  await createTool(page, "Brush");
  await page.locator("#main-canvas").focus();
  await page.keyboard.press("v");
  await rightClick(page, 0.4, 0.4);
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expect(page.locator("[data-canvas-menu]")).toHaveCount(0); // not the compact one
  await expectPinned(menu);
  await expect(menu.getByRole("menuitem", { name: /^Zoom In/ })).toHaveCount(0); // the old rows are gone
  await shot(page, "appwide-fallback");
  await zoomThreeTimes(page, menu);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("paste placement: the same row, Zoom in ×3 by Enter, and the placement survives the menu", async ({ page }) => {
  await open(page);
  await createTool(page, "Text");
  await page.evaluate(async () => {
    const oc = new OffscreenCanvas(200, 120);
    const ctx = oc.getContext("2d")!;
    ctx.fillStyle = "#d33";
    ctx.fillRect(0, 0, 200, 120);
    const blob = await oc.convertToBlob({ type: "image/png" });
    const dt = new DataTransfer();
    dt.items.add(new File([blob], "image.png", { type: "image/png" }));
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true }));
  });
  const add = page.getByRole("dialog", { name: "Add this image" });
  await add.waitFor({ state: "visible" });
  await add.getByRole("button", { name: /Add to Layer/ }).click();
  await add.waitFor({ state: "hidden" });
  await expect(page.locator("svg[data-paste-overlay]")).toBeVisible();

  await rightClick(page, 0.85, 0.85);
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  await expectPinned(menu);
  // From the keyboard: a CLICK anywhere outside the placement commits it (any
  // pointerdown does, usePastePlacementTool; the old Zoom In row did too), so
  // here Zoom in is pressed with Enter, three times, and the menu stays open.
  const readout = menu.getByRole("group", { name: "Zoom" }).getByText(/^\d+%$/);
  let last = parseInt((await readout.textContent())!, 10);
  await menu.getByRole("menuitem", { name: "Zoom in" }).focus();
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Enter");
    await expect.poll(async () => parseInt((await readout.textContent())!, 10)).toBeGreaterThan(last);
    last = parseInt((await readout.textContent())!, 10);
    await expect(menu).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.locator("svg[data-paste-overlay]")).toBeVisible();
});

test("keyboard: the arrow keys reach Undo, Redo, Zoom out, Zoom in in screen order", async ({ page }) => {
  await open(page);
  // One step of history, so Undo is enabled (Radix skips disabled items).
  await createTool(page, "Brush");
  const box = (await canvas(page).boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.35, { steps: 4 });
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Undo" }).first()).toBeEnabled();
  await page.locator("#main-canvas").focus();
  await page.keyboard.press("v");
  await rightClick(page, 0.6, 0.6);
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent?.trim());
  await page.keyboard.press("ArrowDown");
  await expect.poll(focused).toBe("Undo");
  // Redo is disabled (nothing undone yet), so the next stop is Zoom out.
  await page.keyboard.press("ArrowDown");
  await expect.poll(focused).toBe("Zoom out");
  await page.keyboard.press("ArrowDown");
  await expect.poll(focused).toBe("Zoom in");
  await page.keyboard.press("Enter");
  await expect(menu).toBeVisible(); // Enter on Zoom in zooms and keeps it open
});
