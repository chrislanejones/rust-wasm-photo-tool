import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// Resize & Compress's Scale × Quality grid, in a real browser with the real
// encoder: one pick is one undoable edit; the grid is offered only where it
// fits, and taking it away or bringing it back moves no draft, remounts no
// field and settles; nothing scrolls sideways.
// ─────────────────────────────────────────────────────────────────────────────

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

const options = (page: Page) => page.getByRole("region", { name: "Tool options" });
const cell = (page: Page, name: string) => options(page).getByRole("gridcell", { name, exact: true });
const photo = (page: Page) => page.locator(".status-zoom", { hasText: "Photo:" }).first();
const view = (page: Page) => options(page).getByRole("radiogroup", { name: "Quick values" });

async function resize(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await expect(page.locator("[data-fit-settling]")).toHaveAttribute("data-fit-settling", "false");
}

const probe = (page: Page) =>
  page.evaluate(() => {
    const body = document.querySelector("[data-panel-budget]") as HTMLElement;
    const foot = body.querySelector<HTMLElement>("[data-panel-foot]");
    return {
      frame: body.querySelector<HTMLElement>("[data-panel-density]")!.dataset.panelDensity,
      sideways: body.scrollWidth > body.clientWidth,
      over: body.scrollHeight - body.clientHeight - (foot ? parseFloat(getComputedStyle(foot).marginTop) || 0 : 0),
    };
  });

const WORDS: Record<string, { enhance: string; panel: string; grid: string }> = {
  "en-US": { enhance: "Enhance", panel: "Resize & Compress", grid: "Grid" },
  "es-ES": { enhance: "Mejorar", panel: "Tamaño y compresión", grid: "Cuadrícula" },
  "fr-FR": { enhance: "Améliorer", panel: "Redimensionner et compresser", grid: "Grille" },
};

test.beforeEach(async ({ page, locale }) => {
  const words = WORDS[locale ?? "en-US"];
  await blockExternalNetwork(page);
  await page.setViewportSize({ width: 1600, height: 1200 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(join(__dirname, "fixtures", "resize-1600x1200.png"));
  await expect(page.locator(".status-zoom", { hasText: "1600×1200" }).last()).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: words.enhance, exact: true }).first().click();
  await page.getByRole("button", { name: words.panel, exact: true }).first().click();
  await resize(page, 1600, 1200);
});

test("one pick, one Apply, one undo", async ({ page }) => {
  const panel = options(page);
  const undo = page.getByRole("button", { name: /^Undo/ }).first();
  await expect(undo).toBeDisabled();
  await view(page).getByRole("radio", { name: "Grid" }).click();
  await cell(page, "50 percent scale, quality 70, 800 by 600 pixels").click();
  await cell(page, "75 percent scale, quality 70, 1200 by 900 pixels").click();
  await expect(panel.getByLabel("width", { exact: true })).toHaveValue("1200");
  await page.keyboard.press("Escape");
  await expect(undo, "picking and Escape record nothing").toBeDisabled();

  // The keyboard: back up a row, then Enter.
  await page.keyboard.press("ArrowUp");
  await expect(panel.getByTestId("resize-grid-readout")).toHaveText("800×600 · Quality 70%");
  await expect(panel.getByLabel("width", { exact: true })).toHaveValue("1200");
  await page.keyboard.press("Enter");
  await expect(panel.getByLabel("width", { exact: true })).toHaveValue("800");
  await expect(panel.getByLabel("height", { exact: true })).toHaveValue("600");
  const weight = panel.getByTestId("resize-grid-weight");
  await expect(weight).toHaveText(/^PNG [\d.,]+ [KM]B$/);

  await panel.getByRole("button", { name: "Apply Resize & Compression", exact: true }).click();
  await expect(photo(page)).toHaveText("Photo: 800×600");
  await expect(view(page).getByRole("radio", { name: "Grid" }), "Apply keeps the view").toBeChecked();
  await undo.click();
  await expect(photo(page)).toHaveText("Photo: 1600×1200");
  await expect(undo, "it was one step").toBeDisabled();
});

test("tall, short, tall: same field and draft, no scroll, and it settles", async ({ page }) => {
  const panel = options(page);
  const before = await probe(page);
  expect(before.frame).toBe("comfortable");
  await view(page).getByRole("radio", { name: "Grid" }).click();
  const after = await probe(page);
  expect(after.over, "the grid fits where it is offered").toBeLessThanOrEqual(1);
  expect(Math.round(after.over - before.over), "no taller than GRID_PX says").toBeLessThanOrEqual(104);
  expect(after.sideways).toBe(false);
  await expect(panel.getByRole("radiogroup", { name: / presets$/ })).toHaveCount(0);
  await cell(page, "50 percent scale, quality 70, 800 by 600 pixels").click();

  const box = panel.getByRole("spinbutton", { name: "Quality value" });
  await box.evaluate((el) => el.setAttribute("data-probe", "same"));
  await box.click();
  await box.fill("55");
  // Every height on the way: never both sets of presets, never sideways, and a
  // switch that is drawn always has room.
  const seen: string[] = [];
  for (const h of [1140, 1080, 1040, 900, 768, 600, 900, 1060, 1120, 1200]) {
    await resize(page, 1600, h);
    const p = await probe(page);
    const grid = await panel.getByRole("grid").count();
    const circles = await panel.getByRole("radiogroup", { name: / presets$/ }).count();
    seen.push(`${h}: ${p.frame} grid ${grid} circles ${circles} over ${Math.round(p.over)}`);
    expect(p.sideways, `${h}`).toBe(false);
    expect(grid, `${h}`).toBe(await view(page).count());
    expect(circles, `${h}`).toBe(p.frame === "comfortable" && !grid ? 2 : 0);
    if (p.frame === "comfortable") expect(p.over, `${h}`).toBeLessThanOrEqual(1);
    // Settled means settled: no flip a moment later.
    await page.waitForTimeout(300);
    expect(await panel.getByRole("grid").count(), `${h} holds`).toBe(grid);
    expect(await page.evaluate(() => document.activeElement?.getAttribute("data-probe")), `${h}`).toBe("same");
    await expect(box).toHaveValue("55");
  }
  console.log(seen.join("\n"));
  await expect(panel.getByRole("grid")).toBeVisible();
  await expect(panel.getByLabel("width", { exact: true })).toHaveValue("800");

  // Focus in the grid when the room goes: on to Scale, still in the panel.
  await cell(page, "50 percent scale, quality 80, 800 by 600 pixels").click();
  await resize(page, 1600, 768);
  await expect(panel.getByRole("slider", { name: "Scale", exact: true })).toBeFocused();
  await expect(panel.getByLabel("width", { exact: true })).toHaveValue("800");
});

for (const [w, h] of [[1366, 768], [1024, 600], [640, 400]] as const) {
  test(`${w}×${h}: today's sliders, Apply reachable, nothing sideways`, async ({ page }) => {
    await view(page).getByRole("radio", { name: "Grid" }).click();
    await page.setViewportSize({ width: w, height: h });
    const notice = page.getByRole("button", { name: "Continue", exact: true });
    await notice.click({ timeout: 2_000 }).catch(() => {});
    const panel = options(page);
    await expect(panel.getByRole("slider", { name: "Quality", exact: true })).toBeAttached();
    await expect(view(page)).toHaveCount(0);
    await expect(panel.getByRole("grid")).toHaveCount(0);
    expect((await probe(page)).sideways).toBe(false);
    const apply = panel.getByRole("button", { name: /^Apply/ });
    await apply.scrollIntoViewIfNeeded();
    await expect(apply).toBeInViewport();
  });
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`${colorScheme}: the grid with a pick and a hover`, async ({ page }) => {
    await page.evaluate((dark) => document.documentElement.classList.toggle("dark", dark), colorScheme === "dark");
    await view(page).getByRole("radio", { name: "Grid" }).click();
    await cell(page, "50 percent scale, quality 70, 800 by 600 pixels").click();
    await expect(options(page).getByTestId("resize-grid-weight")).toHaveText(/[KM]B$/);
    await options(page).screenshot({ path: `test-results/resize-grid-${colorScheme}.png` });
    await cell(page, "75 percent scale, quality 90, 1200 by 900 pixels").hover();
    await expect(options(page).getByTestId("resize-grid-readout")).toHaveText("1200×900 · Quality 90%");
  });
}

// Longer words wrap a tile's label and cost the panel a line: at 1200 the French
// grid fits with under 3px to spare, and another machine's fonts take that.
for (const locale of ["es-ES", "fr-FR"]) {
  test.describe(locale, () => {
    test.use({ locale });
    test(`${locale}: the grid fits, nothing cut off`, async ({ page }) => {
      await resize(page, 1600, 1240);
      await page.getByRole("radio", { name: WORDS[locale].grid, exact: true }).click();
      await page.getByRole("gridcell").nth(5).click();
      const cut = await page
        .getByTestId("resize-view")
        .evaluate((el) => [...el.querySelectorAll("p, p *, button")].filter((n) => n.scrollWidth > n.clientWidth + 1 && n.clientWidth > 1).length);
      expect(cut).toBe(0);
      const p = await probe(page);
      expect(p.over).toBeLessThanOrEqual(1);
      expect(p.sideways).toBe(false);
    });
  });
}
