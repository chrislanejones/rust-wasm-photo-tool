import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";
import { openReviewSections } from "./reviewSections";

// The Review panel's Layers list against the axe rules it failed on
// 12-22-2026: the row's controls (eye, up, down, merge, duplicate, delete, and
// the active row's opacity slider) sat inside the row's button
// (`nested-interactive`), and every inactive layer was drawn at the 0.45
// "redo" fade, 2.07:1 light and 2.73:1 dark (`color-contrast`). Also: while a
// layer is renamed, its text box must not sit inside a button. Colors are
// read as painted, once the rows' fades have settled. The full axe run is the
// hand-run e2e/archive/layers-list-a11y.spec.ts.

test.setTimeout(120_000);
const PHOTO = join(__dirname, "fixtures", "sky-building.png"); // 1200×800

async function threeLayers(page: Page): Promise<Locator> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    return /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")
      ? route.continue() : route.abort();
  });
  await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(PHOTO);
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), { timeout: 30_000 })
    .toBe(1200);
  const add = page.getByRole("button", { name: "Add layer", exact: true }).first();
  // Review starts with no sections (#707): Layers is added, as a user would.
  await openReviewSections(page, "Layers");
  const list = page.locator("ul.layers-list");
  for (const n of [2, 3]) {
    await add.click();
    await expect(list.locator(":scope > .layer-row")).toHaveCount(n);
  }
  await page.mouse.move(5, 5);
  return list;
}

/** Row buttons that hold another control. */
const nested = (list: Locator) =>
  list.evaluate((el) =>
    [...el.querySelectorAll('[role="button"]')].filter((b) => b.querySelector('button, input, [role="button"], [role="slider"], a[href]')).length,
  );

/** The lowest contrast of a layer name against what is painted behind it,
 *  with every ancestor's opacity applied (a faded row). */
const worstNameContrast = (list: Locator) =>
  list.evaluate((el) => {
    const rgba = (c: string) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 1;
      const g = cv.getContext("2d")!;
      g.fillStyle = c;
      g.fillRect(0, 0, 1, 1);
      const d = g.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratios: number[] = [];
    for (const name of el.querySelectorAll<HTMLElement>(".layer-name")) {
      let bg = [0, 0, 0, 0];
      let alpha = 1;
      for (let e: HTMLElement | null = name; e; e = e.parentElement) {
        alpha *= parseFloat(getComputedStyle(e).opacity);
        if (bg[3] === 0) {
          const c = rgba(getComputedStyle(e).backgroundColor);
          if (c[3] > 0) bg = c;
        }
      }
      const fg = rgba(getComputedStyle(name).color);
      const a = fg[3] * alpha;
      const seen = [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a));
      const [hi, lo] = [lum(seen), lum(bg)].sort((x, y) => y - x);
      ratios.push((hi + 0.05) / (lo + 0.05));
    }
    return +Math.min(...ratios).toFixed(2);
  });

test("Layers: no control inside a row's button; every layer name readable, light and dark", async ({ page }) => {
  const list = await threeLayers(page);
  expect.soft(await nested(list), "rows whose button holds another control").toBe(0);
  // The controls are still there, one set per row, named for themselves.
  await expect.soft(list.getByRole("button", { name: /^Duplicate / })).toHaveCount(3);
  await expect.soft(list.getByRole("slider", { name: /opacity$/ })).toHaveCount(1);
  const section = page.locator('section.review-section[data-section="layers"]');
  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(theme === "dark");
    await expect.poll(() => section.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect.soft(await worstNameContrast(list), `${theme}: the faintest layer name`).toBeGreaterThanOrEqual(4.5);
  }
});

test("Layers: renaming puts the text box in no button, and Enter brings focus back to the row", async ({ page }) => {
  const list = await threeLayers(page);
  const row = list.locator(":scope > .layer-row").nth(1);
  await row.locator(".layer-name").dblclick();
  const box = list.getByRole("textbox", { name: /^Rename / });
  await expect(box).toBeFocused();
  expect.soft(await box.evaluate((el) => !!el.closest('[role="button"]')), "the rename box sits inside a button").toBe(false);
  await box.fill("Sky");
  await page.keyboard.press("Enter");
  await expect(box).toHaveCount(0);
  await expect(row.locator(".layer-name")).toHaveText("Sky");
  // Focus is back on the row's own button, so the keyboard keeps its place.
  await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute("title"))).toBe("Select Sky");
});

// The rename box stays in the name's space: it used to keep the input's
// default width and run under the eye, arrows and merge buttons, which sat
// on top of it (12-22-2026). Measured at the row's real width.
test("Layers: the rename box ends before the row's buttons", async ({ page }) => {
  const list = await threeLayers(page);
  const row = list.locator(":scope > .layer-row").nth(1);
  await row.locator(".layer-name").dblclick();
  const box = list.getByRole("textbox", { name: /^Rename / });
  await expect(box).toBeFocused();
  const boxRight = await box.evaluate((el) => el.getBoundingClientRect().right);
  const firstButtonLeft = await row.locator(".row-actions button").first().evaluate((el) => el.getBoundingClientRect().left);
  expect(boxRight, "the rename box's right edge, against the first button's left").toBeLessThanOrEqual(firstButtonLeft);
  // And it still holds the name, wide enough to read.
  await expect(box).toHaveValue("Layer 2");
  expect(await box.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(60);
});

// An Enter or Escape that only confirms an input-method conversion (Japanese,
// Chinese, Korean) belongs to the IME, not the rename: it must not save or
// cancel. Browsers send it two ways: Chromium with `isComposing` set, Safari
// after compositionend with keyCode 229. Both are dispatched as the browser
// would; a real Enter afterwards still saves (12-22-2026).
test("Layers: Enter or Escape that confirms an IME conversion keeps the rename open", async ({ page }) => {
  const list = await threeLayers(page);
  const row = list.locator(":scope > .layer-row").nth(1);
  await row.locator(".layer-name").dblclick();
  const box = list.getByRole("textbox", { name: /^Rename / });
  await expect(box).toBeFocused();
  await box.fill("空");
  for (const key of ["Enter", "Escape"]) {
    for (const ime of [{ isComposing: true }, { keyCode: 229 }]) {
      await box.evaluate((el, [k, init]) => {
        const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...(init as KeyboardEventInit) });
        if ("keyCode" in (init as object)) Object.defineProperty(e, "keyCode", { get: () => 229 });
        el.dispatchEvent(e);
      }, [key, ime] as const);
      await expect(box, `${key} ${JSON.stringify(ime)} ended the rename`).toBeFocused();
      await expect(box).toHaveValue("空");
    }
  }
  await page.keyboard.press("Enter");
  await expect(box).toHaveCount(0);
  await expect(row.locator(".layer-name")).toHaveText("空");
});
