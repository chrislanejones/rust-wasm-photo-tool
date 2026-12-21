import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// The linear History list against the two axe rules it failed (12-20-2026,
// found beside the Time Machine list): no button inside a row's button
// (`nested-interactive`, the undo rows' "Delete entry" ✕), and the "Current
// State" label readable, ≥ 4.5:1, in both themes (`color-contrast`: the accent
// as text was 2.73:1 in light). Colors are read from computed styles, as the
// browser painted them, not from the tokens.

test.setTimeout(120_000);
const FIXTURE_PNG = join(__dirname, "fixtures", "checker.png");

async function boot(page: Page) {
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) || ["blob:", "data:"].includes(url.protocol)
      ? route.continue() : route.abort();
  });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(FIXTURE_PNG);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Presets", exact: true }).first().click();
  if ((await page.getByText("History", { exact: true }).count()) === 0) {
    await page.getByRole("button", { name: "Review", exact: true }).first().click();
  }
  for (const name of ["Vivid", "Noir"]) {
    await page.getByRole("button", { name: new RegExp(`^Apply ${name} —`) }).first().click();
    await page.locator("canvas.main-canvas").hover({ position: { x: 5, y: 5 } });
  }
}

/** The linear History list (not the Time Machine's, which has its own spec). */
const historyList = (page: Page) =>
  page.locator('section.review-section[data-section="history"] > .history-list').first();

/** Transitions still running in the History section. */
const settling = (page: Page) =>
  page.evaluate(() => document.querySelector('[data-section="history"]')!.getAnimations({ subtree: true }).length);

/** Contrast of the current row's label against what is painted behind it. */
function currentLabelContrast(page: Page): Promise<{ fg: string; bg: string; ratio: number }> {
  return page.evaluate(() => {
    const label = document.querySelector<HTMLElement>(
      'section.review-section[data-section="history"] > .history-list [aria-current="step"] .large-badge',
    )!;
    const rgba = (c: string) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 1;
      const g = cv.getContext("2d")!;
      g.fillStyle = c;
      g.fillRect(0, 0, 1, 1);
      const [r, gr, b, a] = g.getImageData(0, 0, 1, 1).data;
      return [r, gr, b, a / 255] as const;
    };
    let bgEl: HTMLElement | null = label;
    let bg = rgba("rgba(0,0,0,0)");
    while (bgEl && bg[3] === 0) {
      bg = rgba(getComputedStyle(bgEl).backgroundColor);
      bgEl = bgEl.parentElement;
    }
    const fg = rgba(getComputedStyle(label).color);
    const lum = ([r, g, b]: readonly number[]) => {
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    // Row opacity is 1 for the current row; the label is drawn as computed.
    const [l1, l2] = [lum(fg), lum(bg)].sort((a, b) => b - a);
    return { fg: getComputedStyle(label).color, bg: `rgb(${bg.slice(0, 3).join(",")})`, ratio: +((l1 + 0.05) / (l2 + 0.05)).toFixed(2) };
  });
}

test("the History list: no button inside a row's button", async ({ page }) => {
  await boot(page);
  await expect(historyList(page).locator('[aria-current="step"]')).toHaveCount(1);
  await expect(historyList(page).locator(".type-undo")).toHaveCount(2);
  const nested = await historyList(page).evaluate(
    (list) => [...list.querySelectorAll('[role="button"]')].filter((b) => b.querySelector('button, [role="button"]')).length,
  );
  expect(nested, "rows whose button holds another button").toBe(0);
  // The ✕ is still there, and still deletes from the keyboard's reach.
  await expect(historyList(page).getByRole("button", { name: "Delete entry" })).toHaveCount(2);
});

for (const theme of ["light", "dark"] as const) {
  test(`the History list: "Current State" reads at 4.5:1 or better, ${theme}`, async ({ page }) => {
    await boot(page);
    await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(theme === "dark");
    // The rows fade their colors (`transition: all`): read them once the
    // section has nothing still animating, not mid-fade.
    await expect.poll(() => settling(page)).toBe(0);
    const c = await currentLabelContrast(page);
    console.log(`current label, ${theme}:`, JSON.stringify(c));
    expect(c.ratio, `${c.fg} on ${c.bg}`).toBeGreaterThanOrEqual(4.5);
  });
}
