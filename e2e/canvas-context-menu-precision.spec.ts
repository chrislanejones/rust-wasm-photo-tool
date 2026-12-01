// The compact right-click menu — Night 3: scrubbable numbers, Escape that
// cancels an edit before it closes, precision sliders (toggle and momentary
// Alt), and a footer that stays reachable on a short window.
//
// Screenshots: CANVAS_MENU_SHOTS=<dir>.
import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

const FIXTURE_PNG = join(__dirname, "fixtures", "paper-1200x900.png");
const SHOTS = process.env.CANVAS_MENU_SHOTS;

async function open(page: Page, size = { width: 1280, height: 900 }) {
  await page.setViewportSize(size);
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
const field = (m: Locator, name: string) => m.getByRole("spinbutton", { name, exact: true });
const undo = (m: Locator) => m.getByRole("group", { name: "App-wide" }).getByRole("button", { name: "Undo" });

async function createTool(page: Page, name: string) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name, exact: true }).click();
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

/** A number row's drag surface — since Night 5 the whole field, found from
 *  its spinbutton. */
const handle = (m: Locator, name: string) =>
  field(m, name).locator("xpath=ancestor::*[@data-scrub-field][1]");

async function drag(page: Page, h: Locator, dx: number, opts: { release?: boolean } = {}) {
  const b = (await h.boundingBox())!;
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y, { steps: 10 });
  if (opts.release !== false) await page.mouse.up();
}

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

test("scrub: drag the handle, the sidebar follows, nothing paints and nothing is history", async ({ page }) => {
  await open(page);
  await createTool(page, "Brush");
  const before = await pixels(page);
  await rightClick(page);
  const m = menu(page);
  await expect(field(m, "Size")).toHaveValue("20");
  await shot(page, "night3-compact");

  // A click on the number focuses it for typing; it does not change it.
  await field(m, "Size").click();
  await expect(field(m, "Size")).toBeFocused();
  await expect(field(m, "Size")).toHaveValue("20");
  // While typing, a press in the text places the caret (Night 5): leave the
  // text, and the field is a drag surface again.
  await field(m, "Size").blur();

  // Right is up, left is down; clamped to the row's own range.
  await drag(page, handle(m, "Size"), 24);
  const up = Number(await field(m, "Size").inputValue());
  expect(up).toBeGreaterThan(20);
  await expect(panel(page).getByRole("slider", { name: "Brush Size" })).toHaveAttribute("aria-valuetext", String(up));
  await drag(page, handle(m, "Size"), -2000);
  await expect(field(m, "Size")).toHaveValue("1");
  await drag(page, handle(m, "Hardness"), 4000);
  await expect(field(m, "Hardness")).toHaveValue("100");

  // A tiny wobble under the threshold is a click, not a change.
  await drag(page, handle(m, "Opacity"), 2);
  await expect(field(m, "Opacity")).toHaveValue("100");

  await expect(m).toBeVisible();
  await expect(undo(m)).toBeDisabled();
  expect(await pixels(page)).toBe(before);
});

test("Escape cancels a scrub or a typed edit first; the next Escape closes", async ({ page }) => {
  await open(page);
  await createTool(page, "Brush");
  await rightClick(page);
  const m = menu(page);

  // Mid-drag Escape: back to where the drag started, menu still open.
  await drag(page, handle(m, "Size"), 40, { release: false });
  await expect(field(m, "Size")).not.toHaveValue("20");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(field(m, "Size")).toHaveValue("20");
  await expect(m).toBeVisible();

  // Typed: live while typing, Escape restores what it was on focus.
  await field(m, "Size").fill("33");
  await expect(panel(page).getByRole("slider", { name: "Brush Size" })).toHaveAttribute("aria-valuetext", "33");
  await page.keyboard.press("Escape");
  await expect(field(m, "Size")).toHaveValue("20");
  await expect(m).toBeVisible();
  // Enter commits: Escape after it no longer undoes the edit — it closes.
  await field(m, "Size").fill("12");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(m).toHaveCount(0);
  await rightClick(page);
  await expect(field(menu(page), "Size")).toHaveValue("12");

  // Garbage never reaches the store.
  await field(menu(page), "Size").fill("");
  await page.keyboard.press("Enter");
  await expect(field(menu(page), "Size")).toHaveValue("12");
});

test("precision sliders: the toggle, momentary Alt, and a focused slider that stays", async ({ page }) => {
  await open(page);
  await createTool(page, "Brush");
  await rightClick(page);
  const m = menu(page);
  const sliders = m.locator("[data-precision-slider]");
  const toggle = m.getByRole("button", { name: /Precision sliders/ });
  await expect(sliders).toHaveCount(0);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(sliders).toHaveCount(3); // Size, Opacity, Hardness — the number rows, nothing else
  await shot(page, "night3-precision");

  // One number, two views: the slider moves the field and the sidebar.
  const size = m.getByRole("slider", { name: "Size slider" });
  await size.focus();
  await page.keyboard.press("ArrowRight");
  await expect(field(m, "Size")).toHaveValue("21");
  await expect(panel(page).getByRole("slider", { name: "Brush Size" })).toHaveAttribute("aria-valuetext", "21");

  await toggle.click(); // off again
  await expect(sliders).toHaveCount(0);

  // Alt with focus in the menu shows them; letting go hides them …
  await field(m, "Opacity").focus();
  await page.keyboard.down("Alt");
  await expect(sliders).toHaveCount(3);
  await page.keyboard.up("Alt");
  await expect(sliders).toHaveCount(0);
  // … unless a slider has focus, which is never hidden from under the keyboard.
  await page.keyboard.down("Alt");
  await m.getByRole("slider", { name: "Hardness slider" }).focus();
  await page.keyboard.up("Alt");
  await expect(m.getByRole("slider", { name: "Hardness slider" })).toBeFocused();
  await field(m, "Size").focus();
  await expect(sliders).toHaveCount(0);

  // Alt outside the menu does nothing to it.
  await page.keyboard.press("Escape");
  await rightClick(page);
  await page.locator("#main-canvas").focus();
  await page.keyboard.down("Alt");
  await expect(menu(page).locator("[data-precision-slider]")).toHaveCount(0);
  await page.keyboard.up("Alt");
});

test("Pen: Enter and Escape in a number field never finish or commit the path", async ({ page }) => {
  await open(page);
  await createTool(page, "Pen");
  const box = (await canvas(page).boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.2);
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.25);
  await rightClick(page, 0.6, 0.6);
  const m = menu(page);
  await expect(m.locator("#canvas-menu-status")).toHaveText("Path in progress");
  await field(m, "Stroke width").fill("7");
  await page.keyboard.press("Enter");
  await field(m, "Stroke width").fill("9");
  await page.keyboard.press("Escape"); // cancels the 9
  await expect(field(m, "Stroke width")).toHaveValue("7");
  await page.keyboard.press("Escape"); // closes
  await expect(m).toHaveCount(0);
  await rightClick(page, 0.6, 0.6);
  await expect(menu(page).locator("#canvas-menu-status")).toHaveText("Path in progress");
});

test("a short window keeps the footer reachable: the body scrolls, the footer stays", async ({ page }) => {
  await open(page, { width: 1280, height: 520 });
  await createTool(page, "Text");
  await rightClick(page, 0.5, 0.2);
  const m = menu(page);
  await m.getByRole("button", { name: /Precision sliders/ }).click();
  const r = (await m.boundingBox())!;
  expect(r.y).toBeGreaterThanOrEqual(12);
  expect(r.y + r.height).toBeLessThanOrEqual(520 - 12 + 0.5);
  const u = (await undo(m).boundingBox())!;
  expect(u.y + u.height).toBeLessThanOrEqual(520);
  await expect(undo(m)).toBeInViewport();
  await shot(page, "night3-short-window");
});
