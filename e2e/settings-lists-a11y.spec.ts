import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

// The two settings lists built from ReselectBar rows, against the axe rules
// they failed on 12-21-2026: the Guides list (Edit › Guides) and Recent
// Colors (Edit › Color Picker). No button inside a row's button (the ✕ was
// inside: `nested-interactive`), and an unselected row's text readable,
// ≥ 4.5:1, in both themes (rows were drawn at the 0.45 "redo" fade: 2.07:1
// light, 2.73:1 dark — `color-contrast`). Colors are read as painted, once
// the rows' color fades have settled. The full axe run is the hand-run
// e2e/archive/settings-lists-a11y.spec.ts.

test.setTimeout(120_000);
const PHOTO = join(__dirname, "fixtures", "sky-building.png"); // 1200×800

const options = (page: Page) => page.getByRole("region", { name: "Tool options" });

async function tile(page: Page, name: string) {
  const row = page.getByRole("toolbar", { name: "Edit sub-tools" });
  if (!(await row.isVisible().catch(() => false))) {
    await page.getByRole("button", { name: "Edit", exact: true }).first().click();
  }
  await row.getByRole("button", { name, exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    return /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")
      ? route.continue() : route.abort();
  });
  await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(PHOTO);
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), { timeout: 30_000 })
    .toBe(1200);
});

async function guidesList(page: Page): Promise<Locator> {
  await tile(page, "Guides");
  const panel = options(page);
  await panel.getByRole("button", { name: "H", exact: true }).click();
  await panel.getByRole("button", { name: "V", exact: true }).click();
  await expect(panel.getByText("Guides · 2")).toBeVisible();
  return panel.locator('[data-panel="guides"] .history-list');
}

async function recentColorsList(page: Page): Promise<Locator> {
  await tile(page, "Color Picker");
  const panel = options(page);
  const canvas = page.locator("canvas.main-canvas");
  const forget = panel.getByRole("button", { name: "Forget this color", exact: true });
  // Pick across the photo until two different colors are listed (the same
  // color twice is one row).
  for (const [x, y] of [[0.2, 0.15], [0.5, 0.85], [0.8, 0.6], [0.3, 0.7], [0.6, 0.4]] as const) {
    if ((await forget.count()) >= 2) break;
    const pick = panel.getByRole("button", { name: /^(Activate Eyedropper|Click image to pick)/ });
    if ((await pick.getAttribute("aria-pressed")) !== "true") await pick.click();
    await expect(pick).toHaveAttribute("aria-pressed", "true");
    const before = await forget.count();
    const box = (await canvas.boundingBox())!;
    await canvas.click({ position: { x: box.width * x, y: box.height * y } });
    await expect.poll(async () => (await forget.count()) > before || (await pick.getAttribute("aria-pressed")) !== "true").toBe(true);
  }
  await expect(forget).toHaveCount(2);
  return panel.locator(".history-list", { has: page.getByRole("button", { name: "Forget this color", exact: true }) });
}

/** Rows whose button holds another focusable control. */
const nested = (list: Locator) =>
  list.evaluate((el) => [...el.querySelectorAll('[role="button"]')].filter((b) => b.querySelector('button, [role="button"], a[href], [tabindex]')).length);

/** Every row label's contrast, unrounded: a label's text against what is
 *  painted behind it, with every ancestor's opacity applied to the text (a
 *  faded row). */
const labelContrasts = (list: Locator) =>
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
    for (const label of el.querySelectorAll<HTMLElement>(".large-badge")) {
      const text = label.querySelector<HTMLElement>(".font-mono") ?? label;
      let bg = [0, 0, 0, 0];
      let alpha = 1;
      for (let e: HTMLElement | null = text; e; e = e.parentElement) {
        alpha *= parseFloat(getComputedStyle(e).opacity);
        if (bg[3] === 0) {
          const c = rgba(getComputedStyle(e).backgroundColor);
          if (c[3] > 0) bg = c;
        }
      }
      const fg = rgba(getComputedStyle(text).color);
      const a = fg[3] * alpha;
      const seen = [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a));
      const [hi, lo] = [lum(seen), lum(bg)].sort((x, y) => y - x);
      ratios.push((hi + 0.05) / (lo + 0.05));
    }
    return ratios;
  });

async function inTheme(page: Page, theme: "light" | "dark") {
  await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
  await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(theme === "dark");
  await expect.poll(() => options(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
}

for (const [name, build, del] of [
  ["Guides", guidesList, "Delete guide"],
  ["Recent Colors", recentColorsList, "Forget this color"],
] as const) {
  test(`${name}: no button inside a row's button; every row readable, light and dark`, async ({ page }) => {
    const list = await build(page);
    await page.mouse.move(5, 5);
    expect.soft(await nested(list), "rows whose button holds another control").toBe(0);
    // The ✕ is still there, one per row, named for itself alone.
    await expect.soft(list.getByRole("button", { name: del, exact: true })).toHaveCount(2);
    for (const theme of ["light", "dark"] as const) {
      await inTheme(page, theme);
      const ratios = await labelContrasts(list);
      expect.soft(ratios, `${name}, ${theme}: one label per row was measured`).toHaveLength(2);
      expect.soft(Math.min(...ratios), `${name}, ${theme}: the faintest row label`).toBeGreaterThanOrEqual(4.5);
    }
  });
}
