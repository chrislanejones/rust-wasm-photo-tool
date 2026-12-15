import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// UI Refinement Day 5 (12-09-2026): the eight Batch tiles on the COMPACT
// density (docs/06.1-UI-Consistency.md §12.6), against the real app.
//
//   • the compact grammar in every tile: both ToolPanels compact, the tile's
//     parts 12px apart from the top of the body, the tile's own name as the one
//     title, nothing scrolling sideways
//   • the scope line: absent with no Exceptions; with them, the run's photos in
//     words right above the action ("Main only: …" for Logo, Text, Rename and
//     AI Rename; "One pass: …" for Crop, Strip info, Resize and Redact)
//   • nothing runs by itself: opening the tiles and changing settings leaves
//     every photo as it was; the guarded actions wait and say why; Strip info
//     asks first
//   • disclosures name their value while closed and open from the keyboard;
//     the inline placement grid is one radio group the arrows move
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURES = [join(__dirname, "fixtures", "checker.png"), join(__dirname, "fixtures", "sky-building.png")];
const TILES = ["Logo", "Text", "Crop", "Rename", "AI Rename", "Strip info", "Resize & Compress", "Redact"] as const;
const SHOWN = new Set(["Logo", "Text", "Rename", "AI Rename"]);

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

async function openBatch(page: Page): Promise<void> {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURES);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await photoOnCanvas(page);
  await page.getByRole("button", { name: "Batch", exact: true }).first().click();
  await expect(page.getByRole("radiogroup", { name: "Which photos" })).toBeVisible();
  // Batch renders <CanvasArea> in its own layout (AppShell's batch hero), so
  // opening it mounts a NEW canvas element, blank at 300×150 until the engine
  // re-blits the photo into it. Waiting only before the click left a window
  // where the "nothing runs by itself" test read 300×150 as its before size and
  // 276×276 as after, and failed though no photo changed (CI on fefb802 and on
  // #631's merge commit).
  await photoOnCanvas(page);
}

/** Wait until the main canvas holds the photo. 300×150 is a canvas element's
 *  own default size, before the engine sizes it (checker.png draws at
 *  276×276), and a width above 0 is already true then. */
async function photoOnCanvas(page: Page): Promise<void> {
  await expect
    .poll(() => page.locator("canvas.main-canvas").evaluate((c: HTMLCanvasElement) => `${c.width}×${c.height}`), { timeout: 30_000 })
    .not.toBe("300×150");
}

async function tile(page: Page, name: (typeof TILES)[number]): Promise<void> {
  await page.getByRole("toolbar", { name: "Batch sub-tools" }).getByRole("button", { name, exact: true }).click();
  await expect(options(page).locator("span.font-mono").first()).toHaveText(name);
  // The body swap animates: measure once the tile's own panel has stopped moving.
  let last = "";
  await expect
    .poll(async () => {
      const now = await options(page)
        .locator('[data-slot="tool-panel"]')
        .last()
        .evaluate((el) => `${Math.round(el.getBoundingClientRect().top)}:${el.childElementCount}:${getComputedStyle(el).opacity}`);
      const settled = now === last && now.endsWith(":1");
      last = now;
      return settled;
    })
    .toBe(true);
}

/** One evaluate: the two ToolPanels' density, the inner panel's part gaps and
 *  where its first part starts, the scope line, and sideways overflow. */
async function measure(page: Page) {
  return page.evaluate(() => {
    const region = document.querySelector('[role="region"][aria-label="Tool options"]')!;
    const body = region.querySelector<HTMLElement>(".overflow-y-auto")!;
    const r = (el: Element) => el.getBoundingClientRect();
    const vis = (el: Element) => r(el).width > 0 && r(el).height > 0;
    const panels = [...region.querySelectorAll<HTMLElement>('[data-slot="tool-panel"]')];
    const inner = panels[panels.length - 1];
    const parts = [...inner.children].filter(vis);
    // The panel's commit (data-panel-foot, ADR-056 12-10 amendment) takes
    // the body's spare height above itself, so ITS gap is 12px or more; every
    // other gap is the rhythm and stays exactly 12.
    const gapAbove = (k: Element, i: number) => Math.round(r(k).top - r(parts[i]).bottom);
    const scope = region.querySelector<HTMLElement>('[data-testid="batch-scope"]');
    const action = region.querySelector('[data-slot="batch-action"]');
    return {
      densities: panels.map((p) => p.dataset.density ?? null),
      gaps: [...new Set(parts.slice(1).flatMap((k, i) => (k.matches("[data-panel-foot]") ? [] : [gapAbove(k, i)])))],
      footGaps: parts.slice(1).flatMap((k, i) => (k.matches("[data-panel-foot]") ? [gapAbove(k, i)] : [])),
      scope: scope && vis(scope) ? { text: scope.textContent ?? "", kind: scope.dataset.scope ?? null, inAction: !!action?.contains(scope) } : null,
      sideways: body.scrollWidth - body.clientWidth,
    };
  });
}

/** What a run would change: the open photo's pixels and every photo's name. */
const sizes = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("canvas.main-canvas")!;
    const names = [...document.querySelectorAll('[aria-label^="Select photo"]')].map((e) => e.getAttribute("aria-label"));
    return `${c.width}×${c.height} ${names.join(" | ")}`;
  });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
});

test("all eight tiles are on the compact grammar, one title each, nothing sideways, no scope line without Exceptions", async ({ page }) => {
  // Compact is the SHORT-window contract since adaptive density (UI
  // Refinement Day 6, 12-09-2026): at 1280×800 most panels now resolve
  // regular. e2e/ui-refinement-adaptive.spec.ts pins the taller bands.
  await page.setViewportSize({ width: 1280, height: 600 });
  await openBatch(page);
  const off: string[] = [];
  for (const name of TILES) {
    await tile(page, name);
    const m = await measure(page);
    if (!m.densities.every((d) => d === "compact") || m.gaps.some((g) => g !== 12) || m.footGaps.some((g) => g < 12) || m.sideways > 0 || m.scope) {
      off.push(`${name}: ${JSON.stringify(m)}`);
    }
    // The tile's name is the panel's one title: the mode toggle adds no second heading.
    await expect(options(page).getByText(name, { exact: true }), name).toHaveCount(1);
  }
  expect(off, off.join("\n")).toEqual([]);
});

test("with an Exception, each tile says which photos its run takes, right above the action", async ({ page }) => {
  await openBatch(page);
  await page.getByRole("button", { name: "Exception", exact: true }).nth(1).click();
  await expect(page.getByRole("radio", { name: /^Exceptions/ })).toBeVisible();
  for (const name of TILES) {
    await tile(page, name);
    const m = await measure(page);
    expect(m.scope, name).not.toBeNull();
    expect(m.scope!.inAction, name).toBe(true);
    if (SHOWN.has(name)) {
      expect(m.scope!.kind, name).toBe("shown");
      expect(m.scope!.text, name).toBe("Main only: 1 of 2 photos. The 1 in Exceptions is left as it is.");
    } else {
      expect(m.scope!.kind, name).toBe("both");
      expect(m.scope!.text, name).toMatch(/^One pass: Main 1 and Exceptions 1, each with its own settings\./);
    }
  }
  // A shown-group tool follows the toggle; a both-group tool does not change its sentence.
  await tile(page, "Rename");
  await page.getByRole("radio", { name: /^Exceptions/ }).click();
  await expect(page.getByTestId("batch-scope")).toHaveText("Exceptions only: 1 of 2 photos. The 1 in Main is left as it is.");
  await expect(options(page).getByRole("button", { name: "Rename 1 image" })).toBeVisible();
  await tile(page, "Resize & Compress");
  await expect(page.getByTestId("batch-scope")).toHaveText(/^One pass: Main 1 and Exceptions 1/);
  // Strip info names a group it would leave alone: Exceptions start on Leave as is.
  await tile(page, "Strip info");
  await expect(page.getByTestId("batch-scope")).toContainText("Exceptions is on Leave as is.");
  await expect(options(page).getByRole("button", { name: "Remove location: 1 · Leave as is: 1" })).toBeVisible();
});

test("nothing runs by itself: guarded actions wait and say why, and Strip info asks first", async ({ page }) => {
  await openBatch(page);
  const before = await sizes(page);
  for (const name of TILES) {
    await tile(page, name);
    const tiles = options(page).getByRole("radio");
    // Change a setting where the panel has a tile to change.
    if ((await tiles.count()) > 1) await tiles.nth(1).click();
  }
  await tile(page, "Logo");
  await expect(options(page).getByRole("button", { name: "Apply Logo to All Images" })).toBeDisabled();
  await expect(options(page).getByText("Pick a logo first.")).toBeVisible();
  await tile(page, "Text");
  await expect(options(page).getByRole("button", { name: "Apply Text to All Images" })).toBeDisabled();
  await expect(options(page).getByText("Type the text first.")).toBeVisible();
  await tile(page, "Redact");
  await expect(options(page).getByRole("button", { name: "Draw a box on the photo first" })).toBeDisabled();
  await tile(page, "AI Rename");
  // AI Rename: the scan is local and names nothing; there is no Rename before it.
  await expect(options(page).getByRole("button", { name: /^Scan 2 images/ })).toContainText("Local");
  await expect(options(page).getByRole("button", { name: /^Rename \d/ })).toHaveCount(0);
  await tile(page, "Strip info");
  await options(page).getByRole("radio", { name: "Remove location", exact: true }).click();
  await expect(options(page).getByRole("note")).toContainText("no undo");
  await options(page).getByRole("button", { name: "Remove location from All Images" }).click();
  const dialog = page.getByRole("alertdialog").or(page.getByRole("dialog"));
  await expect(dialog).toContainText("orientation tag");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  expect(await sizes(page)).toBe(before);
});

test("disclosures name their value while closed and open from the keyboard; placement is one radio group", async ({ page }) => {
  await openBatch(page);
  await tile(page, "Crop");
  // The disclosure's own button (the lightbulb beside it is "Output width info").
  const width = options(page).locator("button[aria-expanded]").filter({ hasText: /^Output width/ });
  await expect(width).toHaveAttribute("aria-expanded", "false");
  await expect(width).toContainText("1080×1080");
  await width.focus();
  await page.keyboard.press("Enter");
  await expect(width).toHaveAttribute("aria-expanded", "true");
  // One slider since the presets rule (12-10-2026); 0 in its box is Keep.
  const box = options(page).getByRole("spinbutton", { name: "Output width value", exact: true });
  await box.click();
  await box.fill("0");
  await box.press("Enter");
  await width.click();
  await expect(width).toHaveAttribute("aria-expanded", "false");
  await expect(width).toContainText("Keep");

  await tile(page, "Rename");
  await expect(options(page).locator("button[aria-expanded]").filter({ hasText: /^Find & Replace/ })).toContainText("Off");
  await tile(page, "Redact");
  await expect(options(page).locator("button[aria-expanded]").filter({ hasText: /^Position/ })).toContainText("Same spot");

  await tile(page, "Logo");
  const place = options(page).getByRole("radiogroup", { name: "Placement" });
  await expect(place.getByRole("radio")).toHaveCount(9);
  const lit = place.getByRole("radio", { checked: true });
  const was = await lit.getAttribute("aria-label");
  await lit.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(place.getByRole("radio", { checked: true })).not.toHaveAttribute("aria-label", was!);
  // Each cell is at least WCAG 2.5.8's 24px (28px, docs/06.3 §6).
  for (const box of await place.getByRole("radio").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()))) {
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(24);
  }
});
