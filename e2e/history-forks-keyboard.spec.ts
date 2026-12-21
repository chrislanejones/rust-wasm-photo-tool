import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// The Time Machine list from the keyboard and a screen reader (ADR-113 §5.4),
// against the PRODUCTION build in logged-out demo mode, History forks on.
// HistoryBranches.test.tsx pins the rules; this drives them in the real app:
// three branches, one tab stop, arrows, Enter opens one and says so, Escape
// leaves for the canvas. Every wait is on state (ADR-121).

test.setTimeout(120_000);
const FIXTURE_PNG = join(__dirname, "fixtures", "checker.png");

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

const canvasPng = (page: Page) =>
  page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.toDataURL("image/png") ?? "");
const undoButton = (page: Page) => page.getByRole("button", { name: "Undo", exact: true }).first();
const list = (page: Page) => page.getByRole("group", { name: "Alternative history timelines" });
const rows = (page: Page) => list(page).getByRole("button", { name: /^Branch \d/ });
/** The focused element: the canvas by its id, a row by its name. */
const focusedName = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el.id === "main-canvas") return el?.id ?? "";
    // A row is named by its text, the hidden step count left out.
    const c = el.cloneNode(true) as HTMLElement;
    c.querySelectorAll("[aria-hidden='true']").forEach((n) => n.remove());
    return (c.textContent ?? "").trim();
  });

/** One preset applied: the photo changes. */
async function preset(page: Page, name: string): Promise<void> {
  const before = await canvasPng(page);
  await page.getByRole("button", { name: new RegExp(`^Apply ${name} —`) }).first().click();
  await page.locator("canvas.main-canvas").hover({ position: { x: 5, y: 5 } });
  await expect.poll(() => canvasPng(page), { message: `${name} applied` }).not.toBe(before);
}

/** Back to the original photo: nothing left to undo. */
async function undoAll(page: Page): Promise<void> {
  await undoButton(page).click();
  await expect(undoButton(page)).toBeDisabled();
}

/** Three branches, each one preset, all forked at the original photo. */
async function threeBranches(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem("ih_history_forks", "1"));
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURE_PNG);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Presets", exact: true }).first().click();
  if ((await page.getByText("History", { exact: true }).count()) === 0) {
    await page.getByRole("button", { name: "Review", exact: true }).first().click();
  }
  await preset(page, "Vivid");
  for (const [n, next] of [[1, "Noir"], [2, "Warm"], [3, "Cool"]] as const) {
    await undoAll(page);
    await preset(page, next);
    await expect(rows(page)).toHaveCount(n);
  }
}

test("the Time Machine list: one tab stop, arrows, Enter opens and says so, Escape leaves", async ({ page }) => {
  await threeBranches(page);

  await expect(rows(page)).toHaveCount(3);
  for (let i = 0; i < 3; i++) await expect(rows(page).nth(i)).toHaveAccessibleName(`Branch ${i + 1}, Preset, 1 step`);
  expect(await rows(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).tabIndex))).toEqual([0, -1, -1]);

  await rows(page).first().focus();
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => focusedName(page)).toBe("Branch 2, Preset, 1 step");
  await page.keyboard.press("End");
  await expect.poll(() => focusedName(page)).toBe("Branch 3, Preset, 1 step");
  await page.keyboard.press("Home");
  await expect.poll(() => focusedName(page)).toBe("Branch 1, Preset, 1 step");
  await page.keyboard.press("ArrowDown");

  const showing = await canvasPng(page);
  await page.keyboard.press("Enter");
  await expect.poll(() => canvasPng(page), { message: "Enter opened the branch" }).not.toBe(showing);
  await expect(list(page).locator("..").getByRole("status")).toHaveText(
    "Opened Branch 2, Preset, 1 step. Where you were is kept as a timeline.",
  );
  await expect(rows(page), "the timeline left is a branch now").toHaveCount(3);
  await expect.poll(() => focusedName(page), { message: "focus stays in the list" }).toMatch(/^Branch \d/);

  await page.keyboard.press("Escape");
  await expect.poll(() => focusedName(page)).toBe("main-canvas");
});
