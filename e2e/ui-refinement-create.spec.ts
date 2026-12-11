import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// UI Refinement Day 3 (12-09-2026): the Create tiles on the COMPACT density
// (docs/06.1-UI-Consistency.md §12.10–12.12), against the real build.
//
//   • each of the thirteen rail tiles, and Select objects (reached by its
//     route), opens a compact panel: 12px between parts, the first part at
//     the top of the body, nothing scrolling sideways
//   • the brushes (Brush, Clone Stamp, Eraser, Magic Eraser) put their numbers
//     in ONE inline cluster and keep the Stroke Stabilizer as compact tiles.
//     The presets rule (12-10-2026): a short window draws no preset circles
//     at all; a tall one draws each slider's directly over its track, the
//     radios keeping their names ("Brush Size 16") and still setting the
//     value. There is no "… presets" disclosure any more.
//   • the slider's value text is unchanged ("16", not "16px"): the canvas
//     menu, voice and older specs read it
//   • Emoji says its pick in one status line, not a tinted card
//   • Shapes: Points and Sloppiness presets sit over their own tracks when
//     there is room; Points only for the star
//   • short windows: the brushes, Pen, Blur Brush and OCR fit whole at
//     1366×768, and the docked card
//     never scrolls sideways at 960×650
// ─────────────────────────────────────────────────────────────────────────────

const PHOTO = join(__dirname, "fixtures", "sky-building.png"); // 1200×800

const TILES = [
  "Brush",
  "Pen",
  "Clone Stamp",
  "Blur Brush",
  "Eraser",
  "Magic Eraser",
  "Text",
  "OCR",
  "Shapes",
  "Pins",
  "Arrows & Diagram Shapes",
  "Emoji",
  "Stamps",
] as const;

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

async function tile(page: Page, name: string): Promise<void> {
  const row = page.getByRole("toolbar", { name: "Create sub-tools" });
  if (!(await row.isVisible().catch(() => false))) {
    await page.getByRole("button", { name: "Create", exact: true }).first().click();
  }
  await row.getByRole("button", { name, exact: true }).click();
  await settle(page);
}

/** The panel on screen, with its mode-switch transition finished: Pen after
 *  Brush, or Pins after Shapes, is the same panel sliding to a new mode, and
 *  a measurement mid-slide reads 1–2px off. */
async function settle(page: Page): Promise<void> {
  await expect(options(page).locator('[data-slot="tool-panel"]').first()).toBeVisible();
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"), null, { timeout: 3_000 })
    .catch(() => {});
  await page.waitForTimeout(100);
}

/** The compact grammar of the panel on screen, measured in the body. */
async function grammar(page: Page) {
  return page.evaluate(() => {
    const body = document.querySelector('[role="region"][aria-label="Tool options"] .overflow-y-auto') as HTMLElement;
    const r = (el: Element) => el.getBoundingClientRect();
    const vis = (el: Element) => r(el).width > 0 && r(el).height > 0;
    const top = r(body).top + parseFloat(getComputedStyle(body).paddingTop) - body.scrollTop;
    const frame = body.querySelector<HTMLElement>('[data-slot="tool-panel"]')!;
    let parts = [...frame.children].filter(vis);
    // A frame holding ONE section: its parts are that section's children. A
    // lone title (Select objects) is not a section: it holds no controls.
    if (parts.length === 1 && parts[0].children.length > 1 && parts[0].querySelector("[data-slot]")) {
      parts = [...parts[0].children].filter(vis);
    }
    const gaps = parts.slice(1).map((k, i) => Math.round(r(k).top - r(parts[i]).bottom));
    return {
      density: frame.dataset.density ?? null,
      firstRow: parts[0] ? Math.round(r(parts[0]).top - top) : null,
      gaps: [...new Set(gaps)],
      sideways: body.scrollWidth > body.clientWidth,
      fits: body.scrollHeight <= body.clientHeight + 1,
    };
  });
}

test.beforeEach(async ({ page }) => {
  await blockExternalNetwork(page);
  await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(PHOTO);
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), {
      timeout: 30_000,
    })
    .toBe(1200);
});

test("every Create tile, and Select objects, opens a compact panel that never scrolls sideways", async ({ page }) => {
  // Compact is the SHORT-window contract since adaptive density (UI
  // Refinement Day 6, 12-09-2026): at 1280×800 most panels now resolve
  // regular. e2e/ui-refinement-adaptive.spec.ts pins the taller bands.
  await page.setViewportSize({ width: 1280, height: 600 });
  const rows: string[] = [];
  const check = async (name: string) => {
    const g = await grammar(page);
    rows.push(`${name}: ${JSON.stringify(g)}`);
    expect.soft(g.density, name).toBe("compact");
    expect.soft(g.firstRow, name).toBe(0);
    if (g.gaps.length) expect.soft(g.gaps, name).toEqual([12]);
    expect.soft(g.sideways, name).toBe(false);
  };
  for (const name of TILES) {
    await tile(page, name);
    await check(name);
  }
  // Select objects is off the rail (hiddenFromRail); its route still opens it.
  await page.evaluate(() => (location.hash = "#/tool/create/select-objects"));
  await settle(page);
  await check("Select objects");
  console.log(rows.join("\n"));
});

test("the brushes: one inline cluster, compact Stabilizer; short, no presets; tall, presets over each track", async ({ page }) => {
  const brushes: [tile: string, size: string, others: string[]][] = [
    ["Brush", "Brush Size", ["Opacity", "Hardness"]],
    ["Clone Stamp", "Brush Size", ["Hardness", "Opacity"]],
    ["Eraser", "Eraser Size", ["Opacity", "Hardness"]],
    ["Magic Eraser", "Brush Size", ["Hardness"]],
  ];
  // Short: compact, so the presets rule draws no circles.
  await page.setViewportSize({ width: 1280, height: 600 });
  for (const [name, size, others] of brushes) {
    await tile(page, name);
    const panel = options(page);
    await expect(panel.locator('[data-slot="tool-panel"][data-panel-density]').first(), `${name}: compact`).toHaveAttribute("data-panel-density", "compact");
    // Every number of the brush in ONE cluster, each an inline row.
    const cluster = panel.locator('[data-slot="control-cluster"]').filter({ has: page.getByRole("slider", { name: size, exact: true }) });
    await expect(cluster, `${name}: one cluster`).toHaveCount(1);
    for (const label of [size, ...others]) {
      await expect(cluster.getByRole("slider", { name: label, exact: true }), `${name}: ${label} in the cluster`).toHaveCount(1);
    }
    expect(await cluster.locator('[data-layout="inline"]').count(), `${name}: inline rows`).toBe(1 + others.length);
    // A typed value takes the canvas menu's range, not the presets' ends
    // (25–100): Opacity 1–100, Hardness 0–100.
    for (const label of others) {
      const field = cluster.getByRole("spinbutton", { name: `${label} value`, exact: true });
      await expect(field, `${name}: ${label} min`).toHaveAttribute("min", label === "Opacity" ? "1" : "0");
      await expect(field, `${name}: ${label} max`).toHaveAttribute("max", "100");
    }
    // The Stabilizer keeps its four levels, as compact tiles.
    await expect(panel.getByText("Stroke Stabilizer", { exact: true }), `${name}: Stabilizer`).toBeVisible();
    // No circles anywhere in the panel, and no presets disclosure.
    await expect(panel.locator('[role="radiogroup"][aria-label$=" presets"]'), `${name}: no presets`).toHaveCount(0);
    await expect(panel.getByRole("button", { name: / presets/ }), `${name}: no presets disclosure`).toHaveCount(0);
  }

  // Tall: each slider's presets sit directly over its own track.
  await page.setViewportSize({ width: 1440, height: 1200 });
  for (const [name, size, others] of brushes) {
    await tile(page, name);
    const panel = options(page);
    for (const label of [size, ...others]) {
      const group = panel.getByRole("radiogroup", { name: `${label} presets`, exact: true });
      await expect(group, `${name}: ${label} presets`).toBeVisible();
      const [g, t] = await Promise.all([
        group.boundingBox(),
        panel.getByRole("slider", { name: label, exact: true }).boundingBox(),
      ]);
      expect(t!.y - (g!.y + g!.height), `${name}: ${label} presets right over the track`).toBeGreaterThanOrEqual(0);
      expect(t!.y - (g!.y + g!.height), `${name}: ${label} presets right over the track`).toBeLessThanOrEqual(12);
    }
  }

  // The radios keep their names and still set the value, and the value text
  // is unchanged ("16", not "16px").
  await tile(page, "Brush");
  const panel = options(page);
  await panel.getByRole("radio", { name: "Brush Size 16", exact: true }).click();
  await expect(panel.getByRole("slider", { name: "Brush Size", exact: true })).toHaveAttribute("aria-valuetext", "16");
  await panel.getByRole("radio", { name: "Opacity 50%", exact: true }).click();
  await expect(panel.getByRole("slider", { name: "Opacity", exact: true })).toHaveAttribute("aria-valuetext", "50%");
});

test("Emoji says its pick in one status line, not a tinted card", async ({ page }) => {
  await tile(page, "Emoji");
  const status = options(page).getByTestId("emoji-picked");
  await expect(status).toHaveAttribute("role", "status");
  await expect(status).toContainText(/Selected · click the canvas to place it|Pick an emoji, then click the canvas/);
  // With a pick, the line names it: the emoji is an image, not hidden.
  if ((await status.textContent())?.includes("Selected")) {
    await expect(status.getByRole("img", { name: /^Emoji / })).toHaveCount(1);
  }
  // A line of text, not a bordered card.
  expect(await status.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe("0px");
  // No "Size presets" disclosure: Size's presets ride on its own slider.
  await expect(options(page).getByRole("button", { name: /^Size presets/ })).toHaveCount(0);
});

test("Shapes: Points and Sloppiness presets sit over their own tracks when tall; Points only for the star", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await tile(page, "Shapes");
  const panel = options(page);
  await expect(panel.getByRole("button", { name: /^Shape presets/ })).toHaveCount(0);
  await expect(panel.getByRole("radiogroup", { name: "Sloppiness presets" })).toBeVisible();
  await expect(panel.getByRole("radiogroup", { name: "Points presets" })).toHaveCount(0);

  await panel.getByRole("radiogroup", { name: "Shape" }).getByRole("radio", { name: /Star/ }).click();
  await expect(panel.getByRole("radiogroup", { name: "Points presets" })).toBeVisible();
  await panel.getByRole("radio", { name: "Points 8", exact: true }).click();
  await expect(panel.getByRole("radio", { name: "Points 8", exact: true })).toHaveAttribute("aria-checked", "true");

  // Short: the same sliders, no circles. The circle just clicked still has
  // focus, so its row is not pulled from under the keyboard (12-10-2026
  // addendum): it stays until focus leaves it, then the compact rule applies.
  await page.setViewportSize({ width: 1280, height: 600 });
  const points = panel.getByRole("slider", { name: "Points", exact: true });
  await expect(points).toBeVisible();
  await expect(panel.getByRole("radio", { name: "Points 8", exact: true })).toBeFocused();
  await expect(panel.locator('[role="radiogroup"][aria-label$=" presets"]')).toHaveCount(1);
  await points.focus();
  await expect(panel.locator('[role="radiogroup"][aria-label$=" presets"]')).toHaveCount(0);
});

test("short windows: the brushes fit whole at 1366×768; the docked card never scrolls sideways", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const off: string[] = [];
  for (const name of ["Brush", "Pen", "Clone Stamp", "Blur Brush", "Eraser", "Magic Eraser", "OCR"]) {
    await tile(page, name);
    const g = await grammar(page);
    if (!g.fits) off.push(name);
  }
  expect(off, "panels that scroll at 1366×768").toEqual([]);

  await page.setViewportSize({ width: 960, height: 650 });
  const notice = page.getByRole("button", { name: "Continue", exact: true });
  await notice.waitFor({ state: "visible", timeout: 3_000 }).catch(() => {});
  if (await notice.isVisible()) await notice.click();
  for (const name of TILES) {
    await tile(page, name);
    const g = await grammar(page);
    expect.soft(g.sideways, `${name} docked`).toBe(false);
  }
});
