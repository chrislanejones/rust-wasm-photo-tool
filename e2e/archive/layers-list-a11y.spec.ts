import { test, expect } from "../guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";
import { openReviewSections } from "../reviewSections";

// Hand-run, like tm-list-a11y.spec.ts (archive/ is outside the suite):
//   AXE_PATH=<…/node_modules/axe-core/axe.min.js> SHOTS=<dir> \
//     pnpm exec playwright test --config <a config with testIgnore: []> e2e/archive/layers-list-a11y.spec.ts
//
// The Review panel's Layers list (ReviewPanel.tsx, `ul.layers-list`): the
// photo plus two added layers, three rows, the top one active with its
// opacity slider. axe on the list and on the whole Layers section, light and
// dark, once the rows' color fades have settled, and on the list mid-rename.
// Expects none (12-22-2026: every row failed nested-interactive and the
// inactive ones color-contrast; fixed on fix/settings-lists-a11y).

test.setTimeout(180_000);
const PHOTO = join(__dirname, "..", "fixtures", "sky-building.png"); // 1200×800
const AXE_PATH = process.env.AXE_PATH!;
const SHOTS = process.env.SHOTS;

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

test("Layers list, 3 layers: axe, light and dark", async ({ page }) => {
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
  const rows = list.locator(":scope > .layer-row");
  for (const n of [2, 3]) {
    await add.click();
    await expect(rows).toHaveCount(n);
  }
  await expect(list.locator('[aria-current="step"], .is-selected')).toHaveCount(1);
  await page.mouse.move(5, 5);

  await page.addScriptTag({ path: AXE_PATH });
  const section = page.locator('section.review-section[data-section="layers"]');
  const out: Record<string, { list: Finding[]; section: Finding[] }> = {};
  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(theme === "dark");
    await expect.poll(() => section.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    out[theme] = { list: await axeOn(list), section: await axeOn(section) };
    if (SHOTS) await section.screenshot({ path: `${SHOTS}/layers-${theme}.png` });
  }
  // Mid-rename: the text box sits in the row, not in a button.
  await rows.nth(1).locator(".layer-name").dblclick();
  await expect(list.getByRole("textbox", { name: /^Rename / })).toBeFocused();
  out["renaming"] = { list: await axeOn(list), section: [] };
  if (SHOTS) await section.screenshot({ path: `${SHOTS}/layers-renaming.png` });
  await page.keyboard.press("Escape");
  console.log("axe layers", JSON.stringify(out, null, 1));
  for (const [k, v] of Object.entries(out)) {
    expect(v.list, `${k}: the list`).toEqual([]);
    expect(v.section, `${k}: the Layers section`).toEqual([]);
  }
});
