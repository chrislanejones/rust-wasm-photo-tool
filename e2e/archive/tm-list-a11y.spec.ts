import { test, expect } from "../guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// The Time Machine list, axe and screenshots (ADR-113 §5.4), by hand only:
// axe-core is not a dependency of this repo, so it is loaded from a path.
//
//   AXE_PATH=<…/node_modules/axe-core/axe.min.js> SHOTS=<dir> \
//     pnpm exec playwright test --config <a config with testIgnore: []> e2e/archive/tm-list-a11y.spec.ts
//
// Three branches, History forks on, light and dark: axe on the Time Machine
// list and on the whole History section, the linear list above it included
// (expected: none in either), and a screenshot of the section.

test.setTimeout(180_000);
const AXE_PATH = process.env.AXE_PATH;
const SHOTS = process.env.SHOTS ?? "test-results/tm-list-a11y";
const FIXTURE_PNG = join(__dirname, "..", "fixtures", "checker.png");

const canvasPng = (page: Page) =>
  page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.toDataURL("image/png") ?? "");
const undoButton = (page: Page) => page.getByRole("button", { name: "Undo", exact: true }).first();
const rows = (page: Page) =>
  page.getByRole("group", { name: "Alternative history timelines" }).getByRole("button", { name: /^Branch \d/ });

async function preset(page: Page, name: string) {
  const before = await canvasPng(page);
  await page.getByRole("button", { name: new RegExp(`^Apply ${name} —`) }).first().click();
  await page.locator("canvas.main-canvas").hover({ position: { x: 5, y: 5 } });
  await expect.poll(() => canvasPng(page)).not.toBe(before);
}

test("Time Machine list, 3 branches: axe on the History section, light and dark", async ({ page }) => {
  if (!AXE_PATH) throw new Error("Set AXE_PATH to axe-core's axe.min.js");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem("ih_history_forks", "1"));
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
  await preset(page, "Vivid");
  for (const [n, next] of [[1, "Noir"], [2, "Warm"], [3, "Cool"]] as const) {
    await undoButton(page).click();
    await expect(undoButton(page)).toBeDisabled();
    await preset(page, next);
    await expect(rows(page)).toHaveCount(n);
  }
  // Open one from the keyboard so the live region has something to say.
  await rows(page).first().focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("history-branches-status")).toContainText("Opened Branch 2");
  await page.mouse.move(5, 5);

  await page.addScriptTag({ path: AXE_PATH });
  const section = page.locator("section.review-section", { has: page.getByTestId("history-branches") });
  await expect(section).toBeVisible();
  const report: Record<string, unknown> = {};
  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(theme === "dark");
    // Rows fade their colors (`transition: all`); axe reads them settled.
    await expect.poll(() => section.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    const axeOn = (loc: typeof section) => loc.evaluate(async (el) => {
      const axe = (window as unknown as { axe: { run(n: Element): Promise<{ violations: Array<{ id: string; impact: string; nodes: unknown[] }> }> } }).axe;
      const r = await axe.run(el);
      return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, where: (v.nodes as Array<{ target: string[]; failureSummary?: string }>).map((n) => `${n.target.join(" ")} :: ${(n.failureSummary ?? "").split("\n").slice(1, 2).join("")}`) }));
    });
    report[theme] = { timeMachine: await axeOn(page.getByTestId("history-branches")), historySection: await axeOn(section) };
    await section.screenshot({ path: `${SHOTS}/tm-list-${theme}.png` });
  }
  console.log("axe", JSON.stringify(report));
  for (const theme of ["light", "dark"] as const) {
    const r = report[theme] as { timeMachine: unknown[]; historySection: unknown[] };
    expect(r.timeMachine, `${theme}: the Time Machine list`).toEqual([]);
    expect(r.historySection, `${theme}: the whole History section`).toEqual([]);
  }
});
