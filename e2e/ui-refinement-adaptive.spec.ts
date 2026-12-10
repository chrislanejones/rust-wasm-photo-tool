import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// UI Refinement Day 6 (12-09-2026): adaptive panel density.
//
// The Tools panels pick compact, regular or comfortable from the height their
// settings body really has (lib/panelDensity.ts), measured once by the
// sidebar. Pinned here, in a real browser:
//   • Resize & Compress at three heights: compact inline rows in a short
//     window; label and value over a full-width track taller; Method &
//     presets open only when comfortable; BOTH weight meters drawn and
//     reachable at every height; Apply at the body's foot when there is room
//     and reached by scrolling when there is not;
//   • a live resize both ways keeps the focused value box, its typed draft
//     and the slider (no remount), and a disclosure the person clicked keeps
//     their choice while an untouched one follows the window;
//   • Select's Refine: open in a tall window, shut in a short one;
//   • Resize Image / Compress Image are Select's stacked action tiles;
//   • 200% zoom (640×400 CSS px, docked): compact, every meter and Apply
//     reachable by scrolling, nothing sideways;
//   • every visible tile (5 + 6 + 13 + 10 + 8 = 42, read off the rail) at a
//     short and a tall window: the frame follows the body's band, nothing
//     scrolls sideways, and the last control is reachable. Select objects
//     stays off the rail.
// The compact grammar itself stays pinned by the five ui-refinement-* specs,
// now at a short window.
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURES = [join(__dirname, "fixtures", "checker.png"), join(__dirname, "fixtures", "sky-building.png")];

const CHAPTERS: Record<string, number> = { Enhance: 5, Select: 6, Create: 13, Edit: 10, Batch: 8 };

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
const body = (page: Page) => options(page).locator(".overflow-y-auto").first();

async function settle(page: Page): Promise<void> {
  await expect(options(page).locator('[data-slot="tool-panel"]').first()).toBeVisible();
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"), null, { timeout: 3_000 })
    .catch(() => {});
  // The observer reports on the next frame.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function chapter(page: Page, name: string): Promise<void> {
  const row = page.getByRole("toolbar", { name: `${name} sub-tools` });
  if (!(await row.isVisible().catch(() => false))) {
    await page.getByRole("button", { name, exact: true }).first().click();
  }
  await expect(row).toBeVisible();
}

async function tile(page: Page, chap: string, name: string): Promise<void> {
  await chapter(page, chap);
  await page.getByRole("toolbar", { name: `${chap} sub-tools` }).getByRole("button", { name, exact: true }).click();
  await settle(page);
}

async function resize(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await settle(page);
}

/** The body's measurement and the panel's layout, in one evaluate. */
async function probe(page: Page) {
  return page.evaluate(() => {
    const body = document.querySelector('[role="region"][aria-label="Tool options"] .overflow-y-auto') as HTMLElement;
    const frame = body.querySelector<HTMLElement>("[data-panel-density]");
    const r = (el: Element) => el.getBoundingClientRect();
    const focusables = [...body.querySelectorAll<HTMLElement>("button, input, select, textarea, [tabindex='0']")].filter(
      (el) => r(el).width > 0 && r(el).height > 0 && !el.closest("[hidden]"),
    );
    const first = focusables[0];
    const last = focusables.at(-1);
    // Reachable: scrolling the body as far as it goes puts the last control
    // inside the body's box.
    const saved = body.scrollTop;
    body.scrollTop = body.scrollHeight;
    const lastReachable = last ? r(last).bottom <= r(body).bottom + 1 && r(last).top >= r(body).top - 1 : true;
    body.scrollTop = saved;
    return {
      budget: Number(body.dataset.panelBudget ?? 0),
      measured: body.dataset.measuredDensity ?? null,
      frame: frame?.dataset.panelDensity ?? null,
      scrollHeight: body.scrollHeight,
      clientHeight: body.clientHeight,
      sideways: body.scrollWidth > body.clientWidth,
      firstTop: first ? Math.round(r(first).top - r(body).top) : null,
      lastReachable,
    };
  });
}

/** Label above the track (stacked) or beside it (inline), for one row. */
async function rowShape(page: Page, sliderName: string) {
  const row = options(page).locator('[data-slot="control-row"][data-layout="inline"]').filter({
    has: page.getByRole("slider", { name: sliderName, exact: true }),
  });
  return row.evaluate((el) => {
    const r = (s: string) => el.querySelector(s)!.getBoundingClientRect();
    const label = r('[data-slot="row-label"]');
    const track = r('[data-slot="control"]');
    const panel = el.closest('[data-slot="tool-panel"]')!.getBoundingClientRect();
    return {
      stacked: track.top >= label.bottom - 1,
      trackWidthShare: track.width / panel.width,
    };
  });
}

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

test("Resize & Compress: compact short, stacked taller, two meters and Apply at every height", async ({ page }) => {
  const rows: string[] = [];
  await tile(page, "Enhance", "Resize & Compress");
  const panel = options(page);
  const method = panel.locator('[data-slot="collapsible"] button[aria-expanded]').filter({ hasText: "Method" });
  // 900 is the regular band (646px body), but regular with the Scale and
  // Quality presets under their sliders (12-10-2026) overflows it, so the fit
  // check steps it down to compact: no presets, no scroll. Regular fits by a
  // 686px body (1440×940), so 960 is the regular case.
  for (const [h, want] of [[600, "compact"], [900, "compact"], [960, "regular"], [1200, "comfortable"]] as const) {
    await resize(page, 1440, h);
    const p = await probe(page);
    rows.push(`1440×${h}: ${JSON.stringify(p)}`);
    expect(p.frame, `1440×${h}`).toBe(want);
    expect(p.measured).toBe(want);
    expect(p.sideways).toBe(false);
    await expect(body(page), `1440×${h} capped`).toHaveAttribute("data-fit-capped", h === 900 ? "true" : "false");
    // Presets: none when compact; each row right under its slider otherwise.
    for (const label of ["Scale", "Quality"]) {
      const group = panel.getByRole("radiogroup", { name: `${label} presets` });
      if (want === "compact") {
        await expect(group, `1440×${h} ${label} presets`).toHaveCount(0);
      } else {
        const [slider, row] = await Promise.all([panel.getByRole("slider", { name: label, exact: true }).boundingBox(), group.boundingBox()]);
        expect(row!.y, `1440×${h} ${label} presets under the slider`).toBeGreaterThan(slider!.y + slider!.height - 1);
        expect(row!.y - (slider!.y + slider!.height), `1440×${h} right under it`).toBeLessThan(40);
      }
    }
    const quality = await rowShape(page, "Quality");
    expect(quality.stacked, `1440×${h} stacked`).toBe(want !== "compact");
    if (want !== "compact") expect(quality.trackWidthShare).toBeGreaterThan(0.9);
    await expect(method).toHaveAttribute("aria-expanded", want === "comfortable" ? "true" : "false");
    // Both meters, outside any disclosure, reachable by scrolling.
    for (const id of ["weight-meter-limit", "weight-meter-upload"]) {
      const track = panel.getByTestId(id).locator('[data-slot="meter-track"]');
      await track.scrollIntoViewIfNeeded();
      await expect(track, `${id} at ${h}`).toBeVisible();
      expect((await track.boundingBox())!.height).toBeGreaterThan(0);
    }
    const apply = panel.getByRole("button", { name: /^Apply/ });
    await apply.scrollIntoViewIfNeeded();
    await expect(apply).toBeVisible();
    // Tall: Apply sits at the body's foot, apart from the one-click tiles.
    if (want === "comfortable") {
      const [b, a, t] = await Promise.all([
        body(page).boundingBox(),
        apply.boundingBox(),
        panel.getByRole("button", { name: /^Compress Image/ }).boundingBox(),
      ]);
      expect(b!.y + b!.height - (a!.y + a!.height)).toBeLessThan(16);
      expect(a!.y - (t!.y + t!.height)).toBeGreaterThan(48);
    }
  }
  console.log(rows.join("\n"));
});

test("a live resize keeps the focused field, its draft and the slider; a clicked disclosure keeps its choice", async ({ page }) => {
  await resize(page, 1440, 1200);
  await tile(page, "Enhance", "Resize & Compress");
  const panel = options(page);
  const box = panel.getByRole("spinbutton", { name: "Quality value" });
  await box.evaluate((el) => el.setAttribute("data-probe", "same"));
  await panel.getByRole("slider", { name: "Quality" }).evaluate((el) => el.setAttribute("data-probe-range", "same"));
  await box.click();
  await box.fill("55");
  for (const h of [600, 1200, 650]) {
    await resize(page, 1440, h);
    expect(await page.evaluate(() => document.activeElement?.getAttribute("data-probe"))).toBe("same");
    await expect(box).toHaveValue("55");
    await expect(panel.locator('[data-probe-range="same"]')).toHaveCount(1);
  }
  await box.press("Escape");

  // Untouched: follows the window. Clicked: the person's choice wins.
  const method = panel.locator('[data-slot="collapsible"] button[aria-expanded]').filter({ hasText: "Method" });
  await resize(page, 1440, 1200);
  await expect(method).toHaveAttribute("aria-expanded", "true");
  await resize(page, 1440, 600);
  await expect(method).toHaveAttribute("aria-expanded", "false");
  await method.click();
  await expect(method).toHaveAttribute("aria-expanded", "true");
  await resize(page, 1440, 1200);
  await resize(page, 1440, 600);
  await expect(method).toHaveAttribute("aria-expanded", "true");
});

test("Select: Refine opens in a tall window, stays shut in a short one; the action grid is unchanged", async ({ page }) => {
  await tile(page, "Select", "Magic Wand");
  const refine = options(page).locator('[data-slot="collapsible"] button[aria-expanded]').filter({ hasText: "Refine" });
  await resize(page, 1440, 600);
  await expect(refine).toHaveAttribute("aria-expanded", "false");
  await resize(page, 1440, 900);
  await expect(refine).toHaveAttribute("aria-expanded", "true");
  const actions = options(page).getByRole("group").filter({ has: page.getByRole("button", { name: /^Deselect/ }) });
  for (const name of ["All", "Deselect", "Copy", "Cut", "Delete"]) {
    await expect(actions.getByRole("button", { name: new RegExp(`^${name}`) }).first()).toBeVisible();
  }
});

test("Resize Image / Compress Image are Select's stacked action tiles: icon above the words, equal, same density", async ({ page }) => {
  for (const h of [600, 1200]) {
    await resize(page, 1440, h);
    await tile(page, "Select", "Magic Wand");
    const all = options(page).getByRole("button", { name: /^All/ }).first();
    const ref = await all.evaluate((el) => ({ density: (el as HTMLElement).dataset.tileDensity, cls: el.className }));
    await tile(page, "Enhance", "Resize & Compress");
    const tiles = [/^Resize Image/, /^Compress Image/].map((n) => options(page).getByRole("button", { name: n }));
    const shapes = await Promise.all(
      tiles.map((t) =>
        t.evaluate((el) => {
          const svg = el.querySelector("svg")!.getBoundingClientRect();
          const text = el.querySelector("span")!.getBoundingClientRect();
          const box = el.getBoundingClientRect();
          return { density: (el as HTMLElement).dataset.tileDensity, iconAbove: svg.bottom <= text.top + 1, w: box.width, cls: el.className };
        }),
      ),
    );
    for (const s of shapes) {
      expect(s.density, `${h}`).toBe(ref.density);
      expect(s.iconAbove).toBe(true);
      // Same stacked tile geometry classes as Select's All.
      for (const c of ["flex-col", "rounded-md", "border"]) expect(s.cls).toContain(c);
    }
    expect(Math.abs(shapes[0].w - shapes[1].w)).toBeLessThanOrEqual(1);
  }
});

test("200% zoom (640×400 CSS px, docked): compact, both meters and Apply reachable, nothing sideways", async ({ page }) => {
  await resize(page, 640, 400);
  const notice = page.getByRole("button", { name: "Continue", exact: true });
  await notice.waitFor({ state: "visible", timeout: 3_000 }).catch(() => {});
  if (await notice.isVisible()) await notice.click();
  await tile(page, "Enhance", "Resize & Compress");
  const p = await probe(page);
  console.log(`640×400: ${JSON.stringify(p)}`);
  expect(p.frame).toBe("compact");
  expect(p.sideways).toBe(false);
  expect(p.lastReachable).toBe(true);
  for (const id of ["weight-meter-limit", "weight-meter-upload"]) {
    const track = options(page).getByTestId(id).locator('[data-slot="meter-track"]');
    await track.scrollIntoViewIfNeeded();
    await expect(track).toBeVisible();
  }
  const apply = options(page).getByRole("button", { name: /^Apply/ });
  await apply.scrollIntoViewIfNeeded();
  await expect(apply).toBeVisible();
});

test("every visible tile, short and tall: the frame follows the body, nothing sideways, the last control reachable", async ({ page }) => {
  test.setTimeout(240_000);
  const rows: string[] = [];
  const off: string[] = [];
  let total = 0;
  for (const h of [600, 1080]) {
    await resize(page, 1440, h);
    for (const [chap, count] of Object.entries(CHAPTERS)) {
      await chapter(page, chap);
      const names = await page
        .getByRole("toolbar", { name: `${chap} sub-tools` })
        .getByRole("button")
        .evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? e.textContent?.trim() ?? ""));
      expect(names, `${chap} tiles`).toHaveLength(count);
      if (chap === "Create") expect(names).not.toContain("Select objects");
      if (h === 600) total += names.length;
      for (const name of names) {
        await tile(page, chap, name);
        const p = await probe(page);
        rows.push(`${h}\t${chap}\t${name}\t${p.budget}\t${p.measured}\t${p.frame}\t${p.scrollHeight}/${p.clientHeight}\t${p.lastReachable}`);
        if (p.frame !== p.measured) off.push(`${h} ${name}: frame ${p.frame} ≠ body ${p.measured}`);
        if (p.sideways) off.push(`${h} ${name}: scrolls sideways`);
        if (!p.lastReachable) off.push(`${h} ${name}: last control unreachable`);
      }
    }
  }
  console.log(["height\tchapter\ttile\tbudget\tmeasured\tframe\tscroll/client\treachable", ...rows].join("\n"));
  expect(total).toBe(42);
  expect(off, off.join("\n")).toEqual([]);
});
