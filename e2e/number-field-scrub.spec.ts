// The shared scrub number field — Night 5. One field in the sidebar (the
// Brush pilot: Size, Opacity, Hardness) and in the canvas menu: hover is
// cosmetic, drag past 4px scrubs, a click types, the page wheel is never
// captured, and both places show one value.
//
// State screenshots (idle, hover, drag, typing, precision): CANVAS_MENU_SHOTS=<dir>.
import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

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
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name: "Brush", exact: true }).click();
}

const panel = (page: Page) => page.getByRole("region", { name: "Tool options" });
const sideField = (page: Page, name: string) => panel(page).getByRole("spinbutton", { name: `${name} value` });
const box = (f: Locator) => f.locator("xpath=ancestor::*[@data-scrub-field][1]");

async function shotOf(page: Page, el: Locator, name: string) {
  if (!SHOTS) return;
  const b = (await el.boundingBox())!;
  for (const theme of ["dark", "light"] as const) {
    await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
    await page.waitForTimeout(150);
    await page.screenshot({
      path: join(SHOTS, `n5-${name}-${theme}.png`),
      clip: { x: b.x - 12, y: b.y - 10, width: b.width + 24, height: b.height + 20 },
    });
  }
}

test("sidebar and menu are one field: drag one, the other shows it; hover changes nothing", async ({ page }) => {
  await open(page);
  const size = sideField(page, "Brush Size");
  const row = size.locator("xpath=ancestor::*[@data-slot='control-row'][1]");
  await expect(size).toHaveValue("20");
  await shotOf(page, row, "idle");

  // Hover: the glyph and the accent, and nothing else.
  const b = (await box(size).boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.move(b.x + b.width / 2 + 30, b.y + b.height / 2); // no button: not a drag
  await expect(size).toHaveValue("20");
  await expect(box(size)).toHaveCSS("cursor", "ew-resize");
  await shotOf(page, row, "hover");

  // Drag: right is up, the slider under it and the menu follow.
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 40, b.y + b.height / 2, { steps: 8 });
  await shotOf(page, row, "drag");
  await page.mouse.up();
  const dragged = await size.inputValue();
  expect(Number(dragged)).toBeGreaterThan(20);
  await expect(panel(page).getByRole("slider", { name: "Brush Size" })).toHaveAttribute("aria-valuetext", dragged);

  const c = (await page.locator("canvas.main-canvas").boundingBox())!;
  await page.mouse.click(c.x + c.width * 0.4, c.y + c.height * 0.4, { button: "right" });
  const m = page.getByRole("dialog");
  await expect(m.getByRole("spinbutton", { name: "Size", exact: true })).toHaveValue(dragged);

  // And back: the menu's field moves the sidebar's.
  await m.getByRole("spinbutton", { name: "Size", exact: true }).fill("9");
  await expect(size).toHaveValue("9");
  await m.getByRole("button", { name: /Precision sliders/ }).click();
  await shotOf(page, m.getByRole("spinbutton", { name: "Size", exact: true }).locator("xpath=ancestor::div[2]"), "precision");
});

test("click to type: Enter applies, Escape cancels; the wheel never edits", async ({ page }) => {
  await open(page);
  const hard = sideField(page, "Hardness");
  const b = (await box(hard).boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(hard).toBeFocused();
  await expect(hard).toHaveValue("80"); // a click types; it doesn't change anything
  await page.keyboard.type("4");
  await shotOf(page, hard.locator("xpath=ancestor::*[@data-slot='control-row'][1]"), "typing");
  await page.keyboard.press("Escape");
  await expect(hard).toHaveValue("80");
  await hard.fill("45");
  await page.keyboard.press("Enter");
  await expect(panel(page).getByRole("slider", { name: "Hardness" })).toHaveAttribute("aria-valuetext", "45%");

  // Wheel over a focused field: the value stays, nothing is hijacked.
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.wheel(0, -300);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(200);
  await expect(hard).toHaveValue("45");
});

test("canvas stays untouched by every field interaction", async ({ page }) => {
  await open(page);
  const pixels = () =>
    page.locator("canvas.main-canvas").evaluate((c: HTMLCanvasElement) => {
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
  const before = await pixels();
  for (const name of ["Brush Size", "Opacity", "Hardness"]) {
    const b = (await box(sideField(page, name)).boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 - 60, b.y + b.height / 2, { steps: 6 });
    await page.mouse.up();
  }
  expect(await pixels()).toBe(before);
});
