// The compact right-click menu — Night 2: the eight remaining Create tiles,
// OCR's and Magic Eraser's gates, object targets that go stale, and paste
// placement left alone. Night 1's five live in canvas-context-menu.spec.ts.
//
// Screenshots of every new menu in both themes: CANVAS_MENU_SHOTS=<dir>.
import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

const FIXTURE_PNG = join(__dirname, "fixtures", "paper-1200x900.png");
const SHOTS = process.env.CANVAS_MENU_SHOTS;

/** Opens the editor on the fixture. Every request that leaves localhost is
 *  aborted AND counted, so a test can prove nothing was uploaded. */
const clerkLoader = (u: string) =>
  /^https:\/\/clerk\.[a-z0-9-]+\.invalid\/npm\/@clerk\/clerk-js@[^/]+\/dist\/clerk\.browser\.js$/.test(u);

async function open(page: Page, init?: () => void) {
  const external: string[] = [];
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)) {
      return route.continue();
    }
    // The build's placeholder auth script (clerk.*.invalid) loads on its own
    // schedule and sometimes lands after a test's `loaded` mark. It is still
    // blocked, just not counted as something the menu sent (pair-send.spec.ts).
    if (!clerkLoader(url.href)) external.push(url.href);
    return route.abort();
  });
  await page.addInitScript(() =>
    localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  if (init) await page.addInitScript(init);
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE_PNG);
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("1200");
  return { external };
}

const canvas = (page: Page) => page.locator("canvas.main-canvas");
const panel = (page: Page) => page.getByRole("region", { name: "Tool options" });
const menu = (page: Page) => page.getByRole("dialog");
const footer = (m: Locator) => m.getByRole("group", { name: "App-wide" });

async function createTool(page: Page, name: string) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name, exact: true }).click();
}

async function at(page: Page, fx: number, fy: number) {
  const box = (await canvas(page).boundingBox())!;
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
}

async function rightClick(page: Page, fx = 0.4, fy = 0.35) {
  const p = await at(page, fx, fy);
  await page.mouse.click(p.x, p.y, { button: "right" });
}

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
  const box = (await menu(page).boundingBox())!;
  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
    await page.waitForTimeout(150);
    await page.screenshot({
      path: join(SHOTS, `${name}-${theme}.png`),
      clip: { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 },
    });
  }
}

/** Each new tile: its title, status, the rows it shows and the commands it
 *  offers — and the long-standing menu did not open under it. */
const TILES = [
  { tile: "Magic Eraser", status: "Canvas · removal ready", rows: ["Brush size", "Hardness"], commands: ["Reset brush settings"] },
  { tile: "Text", status: "Click the image to place text", rows: ["Font", "Font size", "Text color", "Weight"], commands: ["Reset text style"] },
  { tile: "OCR", status: "Online features off", rows: [], commands: ["Extract Text"] },
  { tile: "Shapes", status: "Drag on the image to draw a shape", rows: ["Shape", "Fill", "Stroke", "Stroke width"], commands: ["Reset fill and stroke"] },
  { tile: "Pins", status: /Click the image to drop pin 1/, rows: ["Color", "Size", "Next label"], commands: ["Renumber pins"] },
  { tile: "Arrows & Diagram Shapes", status: "Drag on the image to draw", rows: ["Shape", "Stroke", "Width"], commands: [] },
  { tile: "Emoji", status: /^(Click the image to place .+|No emoji chosen yet)$/, rows: ["Size"], commands: [] },
  { tile: "Stamps", status: "Click the image to place a stamp", rows: ["Stamp", "Word", "Color", "Size"], commands: ["Reset stamp"] },
] as const;

test("each of the eight new tiles opens its own compact menu, and opening changes nothing", async ({ page }) => {
  await open(page);
  const before = await pixels(page);
  for (const t of TILES) {
    await createTool(page, t.tile);
    await rightClick(page);
    const m = menu(page);
    await expect(m.getByRole("heading", { name: t.tile })).toBeVisible();
    await expect(m.locator("#canvas-menu-status")).toHaveText(t.status);
    await expect(page.getByRole("menu")).toHaveCount(0);
    for (const row of t.rows) await expect(m.getByLabel(row, { exact: true }), `${t.tile} › ${row}`).toBeVisible();
    for (const c of t.commands) await expect(m.getByRole("button", { name: new RegExp(`^${c}`) })).toBeVisible();
    // The one footer, unchanged.
    // Undo/Redo/Zoom are the top bar's icon-only buttons: named, not labelled.
    await expect(footer(m).getByRole("button")).toHaveText([
      "", "", "", "", /Copy to Clipboard/, /Select Objects/, /Export /, /Command Palette/,
    ]);
    for (const [i, name] of ["Undo", "Redo", "Zoom out", "Zoom in"].entries()) {
      await expect(footer(m).getByRole("button").nth(i)).toHaveAccessibleName(name);
    }
    await shot(page, t.tile.toLowerCase().replace(/[^a-z]+/g, "-"));
    await page.keyboard.press("Escape");
    await expect(m).toHaveCount(0);
  }
  // No placement, stroke or history from opening eight menus.
  expect(await pixels(page)).toBe(before);
  await rightClick(page);
  await expect(footer(menu(page)).getByRole("button", { name: "Undo" })).toBeDisabled();
});

test("Text: menu edits are the sidebar's, survive dismissal, and reset only text style", async ({ page }) => {
  await open(page);
  await createTool(page, "Text");
  await rightClick(page);
  const m = menu(page);
  await field(m, "Font size").fill("48");
  await m.getByLabel("Weight", { exact: true }).selectOption("bold");
  await m.getByRole("radio", { name: "Bubble" }).click();
  await expect(m).toBeVisible();
  await expect(panel(page).getByRole("slider", { name: "Font Size" })).toHaveAttribute("aria-valuetext", "48");
  await page.keyboard.press("Escape");

  await rightClick(page);
  await expect(field(menu(page), "Font size")).toHaveValue("48");
  await expect(menu(page).getByLabel("Weight", { exact: true })).toHaveValue("bold");
  await menu(page).getByRole("button", { name: "Reset text style" }).click();
  await rightClick(page);
  await expect(field(menu(page), "Font size")).not.toHaveValue("48");
  await expect(menu(page).getByRole("radio", { name: "None" })).toHaveAttribute("aria-checked", "true");
});

test("Shapes: shape and fill from the menu light the sidebar; the line shows its stroke instead", async ({ page }) => {
  await open(page);
  await createTool(page, "Shapes");
  await rightClick(page);
  const m = menu(page);
  await m.getByLabel("Shape", { exact: true }).selectOption("star");
  await expect(panel(page).getByRole("radio", { name: "Star" })).toHaveAttribute("aria-checked", "true");
  // The menu's Fill is the app's swatch row (12-01-2026): pick the blue swatch.
  await m.getByRole("radiogroup", { name: "Fill" }).getByRole("radio", { name: "Color #3b82f6" }).click();
  await expect(panel(page).getByRole("radio", { name: "Color #3b82f6" }).first()).toHaveAttribute("aria-checked", "true");
  await m.getByLabel("Shape", { exact: true }).selectOption("line");
  await expect(m.getByLabel("Fill", { exact: true })).toHaveCount(0);
  await expect(m.getByLabel("Stroke width", { exact: true })).toBeVisible();
});

test("OCR: the key-badged Extract Text explains, and nothing is uploaded", async ({ page }) => {
  const { external } = await open(page);
  await createTool(page, "OCR");
  // Whatever the page itself asked for while loading (fonts, analytics —
  // all aborted) is not ours; count only what happens from here.
  await page.waitForTimeout(500);
  const loaded = external.length;
  await rightClick(page);
  const m = menu(page);
  const extract = m.getByRole("button", { name: /^Extract Text/ });
  // Pressable with online features off (v9.85), with the gold key.
  await expect(extract).toBeEnabled();
  await expect(extract).toContainText("Pro feature");
  expect(external.slice(loaded)).toEqual([]); // opening sent nothing
  await extract.click();
  await expect(page.getByText(/^(OCR needs sign-in and a Paid plan\.|Online features are off\. Turn them on)/)).toBeVisible();
  await page.waitForTimeout(500);
  expect(external.slice(loaded)).toEqual([]); // pressing sent nothing either
});

test("OCR: with the Tools panel shut, Extract waits for it and Open OCR settings opens it", async ({ page }) => {
  await open(page);
  await createTool(page, "OCR");
  await page.keyboard.press("Alt+t"); // Tools off
  await expect(panel(page)).toHaveCount(0);
  await rightClick(page);
  const m = menu(page);
  await expect(m.getByRole("button", { name: /^Extract Text/ })).toBeDisabled();
  await expect(m.getByText("Open OCR settings first")).toBeVisible();
  await m.getByRole("button", { name: "Open OCR settings", exact: true }).click();
  await expect(panel(page)).toBeVisible();
});

test("Magic Eraser: with PatchMatch switched off, no controls and no promise", async ({ page }) => {
  await open(page, () => localStorage.setItem("ih_patchmatch", "0"));
  await createTool(page, "Magic Eraser");
  await rightClick(page);
  const m = menu(page);
  await expect(m.locator("#canvas-menu-status")).toHaveText("Not available in this version");
  await expect(m.getByLabel("Brush size", { exact: true })).toHaveCount(0);
  await expect(m.getByRole("button", { name: "Reset brush settings" })).toHaveCount(0);
});

test("Pins: the next label is the sequence's, and Renumber says why it can't", async ({ page }) => {
  await open(page);
  await createTool(page, "Pins");
  await rightClick(page);
  const m = menu(page);
  await expect(m.getByLabel("Next label", { exact: true })).toHaveValue("1");
  await expect(m.getByRole("button", { name: /Renumber pins/ })).toBeDisabled();
  await expect(m.getByText("No gaps to close")).toBeVisible();
  await m.getByRole("radio", { name: "Letters" }).click();
  await expect(m.getByLabel("Next label", { exact: true })).toHaveValue("A");
});

test("Emoji and Stamps: menu values are the panel's", async ({ page }) => {
  await open(page);
  await createTool(page, "Stamps");
  await rightClick(page);
  let m = menu(page);
  await m.getByLabel("Stamp", { exact: true }).selectOption("draft");
  await expect(m.getByLabel("Word", { exact: true })).toHaveValue("DRAFT");
  await expect(panel(page).getByRole("textbox", { name: "Word" })).toHaveValue("DRAFT");
  await page.keyboard.press("Escape");

  await createTool(page, "Emoji");
  await rightClick(page);
  m = menu(page);
  await field(m, "Size").fill("96");
  await expect(panel(page).getByRole("slider", { name: "Size" })).toHaveAttribute("aria-valuetext", "96");
});

test("a shape under the pointer leads with its stacking moves, which go away when Undo removes it", async ({ page }) => {
  await open(page);
  await createTool(page, "Shapes");
  // Draw a rectangle, then commit it by picking another tile and back.
  const a = await at(page, 0.3, 0.3);
  const b = await at(page, 0.5, 0.5);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 8 });
  await page.mouse.up();
  await createTool(page, "Pins");
  await createTool(page, "Shapes");

  await rightClick(page, 0.4, 0.4);
  const m = menu(page);
  const shape = m.getByRole("group", { name: "Shape" });
  await expect(shape).toBeVisible();
  await expect(m.locator("#canvas-menu-status")).toHaveText("Shape under pointer");
  await shot(page, "object-actions");
  // Undo from the footer keeps the panel open; the target is gone, and so
  // are its moves — never a move offered on a stale id.
  await footer(m).getByRole("button", { name: "Undo" }).click();
  await expect(shape).toHaveCount(0);
});

test("a pasted image being placed keeps the long-standing menu, and its Enter/Escape", async ({ page }) => {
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
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(page.locator("[data-canvas-menu]")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  // The placement is still live: the menu did not commit or cancel it.
  await expect(page.locator("svg[data-paste-overlay]")).toBeVisible();
});
