// The compact right-click menu — Night 4: Enhance, Select, Edit and Batch.
// One registry-driven adapter: the tile's name, a status line, the Tools
// panel's OWN one-click actions (features/tools/panelActions.ts), the way to
// its settings, and the shared footer. Opening never edits anything; Batch
// never runs from here.
//
// Screenshots: CANVAS_MENU_SHOTS=<dir>.
import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

const FIXTURE_PNG = join(__dirname, "fixtures", "paper-1200x900.png");
const SHOTS = process.env.CANVAS_MENU_SHOTS;

const clerkLoader = (u: string) =>
  /^https:\/\/clerk\.[a-z0-9-]+\.invalid\/npm\/@clerk\/clerk-js@[^/]+\/dist\/clerk\.browser\.js$/.test(u);

async function open(page: Page, files: string[] = [FIXTURE_PNG]) {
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
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(files);
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("1200");
  return { external };
}

const canvas = (page: Page) => page.locator("canvas.main-canvas");
const menu = (page: Page) => page.getByRole("dialog");
const footer = (m: Locator) => m.getByRole("group", { name: "App-wide" });

async function tile(page: Page, group: string, name: string) {
  await page.getByRole("button", { name: group, exact: true }).first().click();
  await page.getByRole("toolbar", { name: `${group} sub-tools` }).getByRole("button", { name, exact: true }).click();
}

async function rightClick(page: Page, fx = 0.3, fy = 0.3) {
  const box = (await canvas(page).boundingBox())!;
  await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy, { button: "right" });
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

const CHAPTERS: Record<string, string[]> = {
  Enhance: ["Resize & Compress", "Adjustments", "Levels", "Presets", "AI"],
  Select: ["Magic Wand", "Edge-aware", "Magnetic Lasso", "Color Range", "Rectangle", "Ellipse"],
  Edit: ["Crop", "Transform", "Perspective", "Distort", "Skew", "Color Picker", "Layers", "Canvas Size", "Guides", "Rulers and Grid"],
  Batch: ["Logo", "Text", "Crop", "Rename", "AI Rename", "Strip info", "Resize & Compress", "Redact"],
};

// Every one of the 29 tiles gets the compact menu, with its heading, status,
// chapter and footer: app/src/features/canvas/canvasMenu/chapterTiles.test.tsx
// checks all of them through the resolver and the menu component (moved
// there from here in Night 2: 9.8 s of browser for what that does in ms).
// Here, one tile per chapter, for what only the browser shows: a real
// right-click on the real canvas opens it, and opening edits nothing.
test("a tile of each chapter opens the compact menu from a real right-click, and opening edits nothing", async ({ page }) => {
  // Two photos: Batch is only on the rail with two or more.
  await open(page, [FIXTURE_PNG, FIXTURE_PNG]);
  const before = await pixels(page);
  for (const [group, names] of Object.entries(CHAPTERS)) {
    const name = names[0]!;
    await tile(page, group, name);
    await rightClick(page);
    const m = menu(page);
    await expect(m.getByRole("heading", { name }), `${group} › ${name}`).toBeVisible();
    await expect(m.locator("#canvas-menu-status")).not.toHaveText("");
    await expect(m.getByText(group, { exact: true }).first()).toBeVisible(); // the chapter marker
    await expect(page.getByRole("menu")).toHaveCount(0);
    // Undo/Redo/Zoom are the top bar's icon-only buttons: named, not labelled.
    await expect(footer(m).getByRole("button")).toHaveText([
      "", "", "", "", /Copy to Clipboard/, /Select Objects/, /Export /, /Command Palette/,
    ]);
    for (const [i, label] of ["Undo", "Redo", "Zoom out", "Zoom in"].entries()) {
      await expect(footer(m).getByRole("button").nth(i)).toHaveAccessibleName(label);
    }
    await shot(page, `n4-${group.toLowerCase()}`);
    await page.keyboard.press("Escape");
    await expect(m).toHaveCount(0);
  }
  expect(await pixels(page)).toBe(before);
  await rightClick(page);
  await expect(footer(menu(page)).getByRole("button", { name: "Undo" })).toBeDisabled();
});

test("AI: the panel's own Remove Background, gold key, explains — and nothing leaves", async ({ page }) => {
  const { external } = await open(page);
  await tile(page, "Enhance", "AI");
  await page.waitForTimeout(500);
  const loaded = external.length;
  await rightClick(page);
  const m = menu(page);
  const rembg = m.getByRole("button", { name: /^Remove Background/ });
  await expect(rembg).toBeEnabled();
  await expect(rembg).toContainText("Pro feature");
  await expect(m.getByRole("button", { name: /^Remove Object/ })).toContainText("Pro feature");
  await shot(page, "n4-ai");
  await rembg.click();
  await expect(page.getByText(/need sign-in and a Paid plan|Online features are off\. Turn them on/).first()).toBeVisible();
  await page.waitForTimeout(500);
  expect(external.slice(loaded)).toEqual([]);
});

test("Transform: a deliberate Rotate 90° from the menu is the panel's, and one undo step", async ({ page }) => {
  await open(page);
  await tile(page, "Edit", "Transform");
  await rightClick(page);
  await menu(page).getByRole("button", { name: "Rotate 90°" }).click();
  await expect(menu(page)).toHaveCount(0);
  await expect.poll(() => canvas(page).getAttribute("width")).toBe("900");
  await rightClick(page);
  await footer(menu(page)).getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => canvas(page).getAttribute("width")).toBe("1200");
});

// 12-01-2026: every Enhance, Select and Edit tile publishes its panel's own
// buttons (Batch on purpose does not). The first one each shows, by name.
const PUBLISHED: [group: string, tile: string, action: RegExp][] = [
  ["Enhance", "Presets", /^Enhance$/],
  ["Select", "Rectangle", /^Select all/],
  ["Select", "Magic Wand", /^Deselect/],
  ["Edit", "Perspective", /^(Apply|Place box)/],
  ["Edit", "Distort", /^(Apply|Place box)/],
  ["Edit", "Skew", /^(Apply|Place box)/],
  ["Edit", "Color Picker", /^(Activate Eyedropper|Stop picking)/],
  ["Edit", "Layers", /^Resize layer/],
  ["Edit", "Canvas Size", /^Fit canvas to image/],
  ["Edit", "Guides", /^Add horizontal guide/],
  ["Edit", "Rulers and Grid", /^(Show|Hide) rulers/],
];

test("every Enhance / Select / Edit tile offers its panel's own buttons", async ({ page }) => {
  await open(page);
  for (const [group, name, action] of PUBLISHED) {
    await tile(page, group, name);
    await rightClick(page);
    await expect(menu(page).getByRole("button", { name: action }).first(), `${group} › ${name}`).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu(page)).toHaveCount(0);
  }
});

test("Guides: Add horizontal guide from the menu adds one, Clear takes it away", async ({ page }) => {
  await open(page);
  await tile(page, "Edit", "Guides");
  await rightClick(page);
  await expect(menu(page).getByRole("button", { name: /^Clear guides/ })).toBeDisabled();
  await menu(page).getByRole("button", { name: "Add horizontal guide" }).click();
  await rightClick(page);
  await expect(menu(page).getByRole("button", { name: /^Clear guides/ })).toBeEnabled();
  await menu(page).getByRole("button", { name: /^Clear guides/ }).click();
  await rightClick(page);
  await expect(menu(page).getByRole("button", { name: /^Clear guides/ })).toBeDisabled();
});

test("Crop: Apply Crop waits for a crop box and says so", async ({ page }) => {
  await open(page);
  await tile(page, "Edit", "Crop");
  await rightClick(page);
  const apply = menu(page).getByRole("button", { name: /^Apply Crop/ });
  await expect(apply).toBeDisabled();
  await expect(menu(page).getByText("Drag a crop box first")).toBeVisible();
});

test("Select: Combine from the menu is the standing mode every gesture reads", async ({ page }) => {
  await open(page);
  await tile(page, "Select", "Magic Wand");
  await rightClick(page);
  const m = menu(page);
  await expect(m.locator("#canvas-menu-status")).toHaveText("Nothing selected");
  await m.getByRole("radio", { name: "Add" }).click();
  await page.keyboard.press("Escape");
  await rightClick(page);
  await expect(menu(page).getByRole("radio", { name: "Add" })).toHaveAttribute("aria-checked", "true");
  await shot(page, "n4-select");
});

test("Batch: the menu runs nothing, and points at the panel when it is shut", async ({ page }) => {
  await open(page, [FIXTURE_PNG, FIXTURE_PNG]);
  await tile(page, "Batch", "Rename");
  await page.keyboard.press("Alt+t"); // Tools off
  await rightClick(page);
  const m = menu(page);
  await expect(m.locator("#canvas-menu-status")).toHaveText("2 photos · runs from the Batch panel");
  const body = m.locator("[data-canvas-menu-body]");
  await expect(body.getByRole("button")).toHaveText(["Open Rename settings"]);
  await body.getByRole("button", { name: "Open Rename settings" }).click();
  await expect(page.getByRole("region", { name: "Tool options" })).toBeVisible();
});
