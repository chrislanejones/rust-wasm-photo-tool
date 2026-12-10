import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// A panel's commit at the Tools card's foot when there is room, inline when
// there is not (UI Refinement closeout, 12-10-2026; ADR-056 amendment;
// styles.css "Commit at the foot").
//
// For each eligible commit — Apply Crop, Levels' Reset/Apply, Perspective's
// Apply/Reset/Cancel, Canvas Size's Remove/Resize, a Batch run, Resize &
// Compress's Apply — measured in a real browser, not inferred from JSX order:
//   • tall (1440×1200): the row's lower edge is on the settings body's lower
//     content edge (the body's own 6px floor allowed), and it stands apart
//     from the control above it;
//   • short (1440×600): the same element follows the control above it by the
//     panel's own gap, and is reachable by scrolling the one body;
//   • the same DOM node in both (no remount), and a window resize between the
//     two commits nothing: undo history is unchanged and the draft stays.
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURES = [join(__dirname, "fixtures", "checker.png"), join(__dirname, "fixtures", "sky-building.png")];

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

async function settle(page: Page): Promise<void> {
  await expect(options(page).locator('[data-slot="tool-panel"]').first()).toBeVisible();
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"), null, { timeout: 3_000 })
    .catch(() => {});
  // The fit check's window closes (it may step the density down once).
  await expect(options(page).locator("[data-settings-body]")).not.toHaveAttribute("data-fit-settling", "true", {
    timeout: 3_000,
  });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function tile(page: Page, chap: string, name: string): Promise<void> {
  const row = page.getByRole("toolbar", { name: `${chap} sub-tools` });
  if (!(await row.isVisible().catch(() => false))) {
    await page.getByRole("button", { name: chap, exact: true }).first().click();
  }
  await expect(row).toBeVisible();
  await row.getByRole("button", { name, exact: true }).click();
  await settle(page);
}

async function resize(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await settle(page);
}

/** Where the panel's foot is, against the body and the element above it. */
async function footProbe(page: Page) {
  return page.evaluate(() => {
    const body = document.querySelector<HTMLElement>("[data-settings-body]")!;
    const foots = [...body.querySelectorAll<HTMLElement>("[data-panel-foot]")].filter((el) => el.getClientRects().length > 0);
    const foot = foots[0];
    if (!foot) return null;
    foot.dataset.probeFoot ??= String(Math.random());
    const cs = getComputedStyle(body);
    const saved = body.scrollTop;
    body.scrollTop = body.scrollHeight;
    const b = body.getBoundingClientRect();
    const f = foot.getBoundingClientRect();
    const contentBottom = b.bottom - parseFloat(cs.paddingBottom) - parseFloat(cs.borderBottomWidth || "0");
    const prev = foot.previousElementSibling as HTMLElement | null;
    const p = prev?.getBoundingClientRect();
    const out = {
      count: foots.length,
      mode: body.dataset.settingsBody,
      density: body.dataset.measuredDensity,
      band: body.dataset.heightBand,
      capped: body.dataset.fitCapped === "true",
      budget: Number(body.dataset.panelBudget ?? 0),
      overflows: body.scrollHeight > body.clientHeight + 1,
      // The "more below" cue (useScrollMore): set only while content is hidden.
      moreBelow: body.dataset.moreBelow === "true",
      // Lower edge of the foot to the body's lower content edge.
      toBottom: Math.round(contentBottom - f.bottom),
      // Gap from the element above it (null when the foot is first).
      gapAbove: p ? Math.round(f.top - p.bottom) : null,
      reachable: f.bottom <= b.bottom + 1 && f.top >= b.top - 1,
      sideways: body.scrollWidth > body.clientWidth,
      id: foot.dataset.probeFoot,
    };
    body.scrollTop = saved;
    return out;
  });
}

/** The shared Undo (top bar or compact master bar): off until something is
 *  committed, so "still off" after a resize means nothing was. */
const undo = (page: Page) => page.getByRole("button", { name: "Undo", exact: true }).first();

test.beforeEach(async ({ page }) => {
  await blockExternalNetwork(page);
  await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURES);
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
});

const CASES: [chapter: string, tile: string][] = [
  ["Enhance", "Resize & Compress"],
  ["Enhance", "Levels"],
  ["Edit", "Crop"],
  ["Edit", "Perspective"],
  ["Edit", "Distort"],
  ["Edit", "Skew"],
  ["Edit", "Canvas Size"],
  ["Batch", "Resize & Compress"],
  ["Batch", "Redact"],
];

test("a panel's commit sits on the card's lower edge when tall, inline when short, the same element in both", async ({ page }) => {
  test.setTimeout(180_000);
  const rows: string[] = [];
  for (const [chap, name] of CASES) {
    await resize(page, 1440, 1200);
    await tile(page, chap, name);
    const tall = await footProbe(page);
    expect(tall, `${name}: has one foot`).not.toBeNull();
    expect(tall!.count, `${name}: one foot`).toBe(1);
    await resize(page, 1440, 600);
    const short = await footProbe(page);
    rows.push(`${chap}/${name}\ttall ${JSON.stringify(tall)}\tshort ${JSON.stringify(short)}`);

    // Tall: on the lower edge, and only there because there was room.
    expect(tall!.mode, name).toBe("foot");
    expect(tall!.sideways, name).toBe(false);
    if (!tall!.overflows) {
      expect(Math.abs(tall!.toBottom), `${name} tall: on the body's lower edge`).toBeLessThanOrEqual(1);
    }
    // The space the foot holds open is room, not content: stretching a panel
    // to the body never makes the fit check step it down. (Batch's mode panel
    // slides in 12px; measured against the stretched box, that read as an
    // overflow and capped Batch at compact in a 898px body.)
    // ...nor does its entrance leave a "more below" cue on a panel that fits
    // (the 12px slide-in used to poke past the body's floor and latch it).
    if (!tall!.overflows) expect(tall!.moreBelow, `${name} tall: no "more below" cue`).toBe(false);
    if (chap === "Batch") expect(tall!.capped, `${name} tall: not stepped down by the foot`).toBe(false);
    // Short: the same node, reachable, and inline after the control above it.
    expect(short!.id, `${name}: same element, not remounted`).toBe(tall!.id);
    expect(short!.reachable, `${name} short: reachable by scrolling`).toBe(true);
    expect(short!.sideways, name).toBe(false);
    if (short!.overflows && short!.gapAbove != null) {
      expect(short!.gapAbove, `${name} short: inline, the panel's own gap above`).toBeLessThanOrEqual(24);
    }
  }
  console.log(rows.join("\n"));
});

test("a tall Crop's Apply stands apart from the ratios; a resize applies nothing and keeps the selection", async ({ page }) => {
  await resize(page, 1440, 1200);
  await tile(page, "Edit", "Crop");
  const p = await footProbe(page);
  expect(p!.overflows).toBe(false);
  expect(p!.gapAbove!, "detached from the ratio tiles").toBeGreaterThan(48);
  // A ratio draws a crop box: Apply Crop turns on.
  await options(page).getByRole("radio", { name: "1:1", exact: true }).click();
  const apply = options(page).getByRole("button", { name: "Apply Crop" });
  await expect(apply).toBeEnabled();
  await expect(undo(page)).toBeDisabled();
  const w0 = await page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")!.width);
  for (const h of [600, 1200, 650]) await resize(page, 1440, h);
  await expect(apply).toBeEnabled();
  await expect(undo(page)).toBeDisabled();
  expect(await page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")!.width)).toBe(w0);
});

test("Levels with its pinned histogram: Apply on the body's edge, the chart under it, both in view; a resize keeps the draft", async ({ page }) => {
  await resize(page, 1440, 1200);
  await tile(page, "Enhance", "Levels");
  const p = await footProbe(page);
  expect(p!.mode).toBe("foot");
  expect(Math.abs(p!.toBottom)).toBeLessThanOrEqual(1);
  const apply = options(page).getByRole("button", { name: "Apply", exact: true });
  const chart = options(page).getByTestId("histogram-footer");
  const [a, c] = await Promise.all([apply.boundingBox(), chart.boundingBox()]);
  expect(a!.y + a!.height, "Apply above the chart").toBeLessThanOrEqual(c!.y + 1);
  await expect(chart).toBeInViewport();
  await expect(apply).toBeInViewport();
  // A draft: Black point up one. Apply turns on; a resize leaves it on.
  const black = options(page).getByRole("slider", { name: "Black point" });
  await black.focus();
  await black.press("ArrowRight");
  await expect(apply).toBeEnabled();
  for (const h of [600, 1200]) {
    await resize(page, 1440, h);
    await expect(apply).toBeEnabled();
  }
  await expect(undo(page)).toBeDisabled();
});
