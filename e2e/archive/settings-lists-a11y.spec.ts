import { test, expect } from "../guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

// Hand-run, like tm-list-a11y.spec.ts (archive/ is outside the suite):
//   AXE_PATH=<…/node_modules/axe-core/axe.min.js> SHOTS=<dir> \
//     pnpm exec playwright test --config <a config with testIgnore: []> e2e/archive/settings-lists-a11y.spec.ts
//
// The two other lists built from ReselectBar rows in a `.history-list`: the
// Guides list (Edit › Guides, LayerSettings) and Recent Colors (Edit › Color
// Picker, TransformCropSettings). axe on each list and on the whole Tool
// options panel around it, light and dark, once the rows' color fades have
// settled. Expects none anywhere (12-21-2026: both lists failed
// nested-interactive and color-contrast, the Guides panel's swatch-row
// buttons label-content-name-mismatch; fixed on fix/settings-lists-a11y).

test.setTimeout(180_000);
const PHOTO = join(__dirname, "..", "fixtures", "sky-building.png"); // 1200×800
const AXE_PATH = process.env.AXE_PATH!;
const SHOTS = process.env.SHOTS;

const options = (page: Page) => page.getByRole("region", { name: "Tool options" });

async function tile(page: Page, name: string) {
  const row = page.getByRole("toolbar", { name: "Edit sub-tools" });
  if (!(await row.isVisible().catch(() => false))) {
    await page.getByRole("button", { name: "Edit", exact: true }).first().click();
  }
  await row.getByRole("button", { name, exact: true }).click();
}

type Finding = { id: string; impact: string; nodes: string[] };
function axeOn(loc: Locator): Promise<Finding[]> {
  return loc.evaluate(async (el) => {
    const axe = (window as unknown as { axe: { run(n: Element): Promise<{ violations: Array<{ id: string; impact: string; nodes: Array<{ target: string[]; failureSummary?: string }> }> }> } }).axe;
    const r = await axe.run(el);
    return r.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => `${n.target.join(" ")} :: ${(n.failureSummary ?? "").split("\n").slice(1, 2).join("")}`),
    }));
  });
}

async function eachTheme(page: Page, list: Locator, name: string) {
  const out: Record<string, { list: Finding[]; panel: Finding[] }> = {};
  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(theme === "dark");
    await expect.poll(() => options(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    out[theme] = { list: await axeOn(list), panel: await axeOn(options(page)) };
    if (SHOTS) {
      await list.locator("..").screenshot({ path: `${SHOTS}/${name}-${theme}.png` });
      await options(page).screenshot({ path: `${SHOTS}/${name}-panel-${theme}.png` });
    }
  }
  console.log(`axe ${name}`, JSON.stringify(out, null, 1));
  for (const theme of ["light", "dark"] as const) {
    expect(out[theme].list, `${name}, ${theme}: the list`).toEqual([]);
    expect(out[theme].panel, `${name}, ${theme}: the Tool options panel`).toEqual([]);
  }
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
  await page.addScriptTag({ path: AXE_PATH });
});

test("Guides list: axe, light and dark", async ({ page }) => {
  await tile(page, "Guides");
  const panel = options(page);
  await panel.getByRole("button", { name: "H", exact: true }).click();
  await panel.getByRole("button", { name: "V", exact: true }).click();
  await expect(panel.getByText("Guides · 2")).toBeVisible();
  const list = panel.locator('[data-panel="guides"] .history-list');
  await expect(list.getByRole("button", { name: "Delete guide", exact: true })).toHaveCount(2);
  await page.mouse.move(5, 5);
  await eachTheme(page, list, "guides-list");
});

test("Recent Colors list: axe, light and dark", async ({ page }) => {
  await tile(page, "Color Picker");
  const panel = options(page);
  const canvas = page.locator("canvas.main-canvas");
  const rows = panel.getByRole("button", { name: "Forget this color", exact: true });
  // Pick across the photo until two different colors are in the list (two
  // picks of the same color are one row).
  for (const [x, y] of [[0.2, 0.15], [0.5, 0.85], [0.8, 0.6], [0.3, 0.7], [0.6, 0.4]] as const) {
    if ((await rows.count()) >= 2) break;
    const pick = panel.getByRole("button", { name: /^(Activate Eyedropper|Click image to pick)/ });
    if ((await pick.getAttribute("aria-pressed")) !== "true") await pick.click();
    await expect(pick).toHaveAttribute("aria-pressed", "true");
    const box = (await canvas.boundingBox())!;
    const before = await rows.count();
    await canvas.click({ position: { x: box.width * x, y: box.height * y } });
    await expect.poll(async () => (await rows.count()) > before || (await pick.getAttribute("aria-pressed")) !== "true").toBe(true);
  }
  await expect(rows).toHaveCount(2);
  await expect(panel.getByText("Recent Colors", { exact: true })).toBeVisible();
  const list = panel.locator(".history-list", { has: page.getByRole("button", { name: "Forget this color", exact: true }) });
  await page.mouse.move(5, 5);
  await eachTheme(page, list, "recent-colors-list");
});

// The same RowModeButton under Corner Radius (Create › Shapes): once a corner
// is picked its small print reads that corner ("Top Right · Alt"), and its
// name must hold those words too (12-22-2026). axe on the button before and
// after a pick; the rest of the Shapes panel is reported, not asserted.
test("Corner Radius small print: axe before and after a corner is picked, light and dark", async ({ page }) => {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name: "Shapes", exact: true }).click();
  const small = options(page).getByRole("button", { name: /^Corner Radius: / });
  await expect(small).toHaveText("One corner");
  const out: Record<string, Finding[]> = {};
  const check = async (state: string) => {
    for (const theme of ["light", "dark"] as const) {
      await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
      await expect.poll(() => options(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
      out[`${state} ${theme} button`] = await axeOn(small);
      out[`${state} ${theme} panel`] = await axeOn(options(page));
    }
  };
  await check("before");
  await small.click();
  const corners = options(page).getByRole("radiogroup", { name: "Corner", exact: true });
  await corners.getByRole("radio", { name: /^Top Right/ }).click();
  await expect(corners).toHaveCount(0);
  await expect(small).toHaveText("Top Right");
  await check("picked");
  if (SHOTS) await small.locator("..").screenshot({ path: `${SHOTS}/corner-radius-picked.png` });
  console.log("axe corner-radius", JSON.stringify(out, null, 1));
  for (const [k, v] of Object.entries(out)) if (k.endsWith("button")) expect(v, k).toEqual([]);
});
