import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { readFileSync } from "node:fs";

// ─────────────────────────────────────────────────────────────────────────────
// UI Refinement Day 1 (12-09-2026): the five Enhance panels on the COMPACT
// density (docs/06.1-UI-Consistency.md §12). What only a browser can see:
//
//   • the compact grammar, measured: ToolPanel density="compact", its first
//     part at the top of the body, 12px between parts; inline rows whose
//     tracks start and end on the same x and whose label, track and value
//     share one centre line;
//   • Resize & Compress: W / H / lock on one row, one meter, the method's
//     disclosure saying its value while closed, Pass/Over in words;
//   • Adjustments: a typed value is ONE undo step, Escape is none;
//   • Levels: Midtones types as a decimal (1.50) and the engine gets ×100;
//     black stays below white when typed past it;
//   • Presets: twelve tiles, three columns; hover previews without a step,
//     a click is one;
//   • AI (keyless build): one column of full-width rows, no request leaves
//     the machine;
//   • the floating Tools card has no outer border; the docked box keeps its.
// ─────────────────────────────────────────────────────────────────────────────

const FIX = join(__dirname, "fixtures");

/** Every external request is aborted AND recorded, so a test can assert none. */
async function blockExternalNetwork(page: Page): Promise<string[]> {
  const external: string[] = [];
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    external.push(url);
    return route.abort();
  });
  return external;
}

async function importImage(page: Page): Promise<void> {
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([
    { name: "paper.png", mimeType: "image/png", buffer: readFileSync(join(FIX, "paper-1200x900.png")) },
  ]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
}

const options = (page: Page) => page.getByRole("region", { name: "Tool options" });

async function openTool(page: Page, sub: string): Promise<void> {
  await options(page).getByRole("button", { name: "Enhance", exact: true }).first().click();
  await options(page).getByRole("button", { name: sub, exact: true }).first().click();
  await expect(options(page).locator('[data-slot="tool-panel"]').first()).toBeVisible();
}

/** The engine through the React fiber tree, parked on `window.__ihTool`
 *  (same technique as oplog-adjustments-undo.spec.ts). */
async function exposeEngine(page: Page): Promise<void> {
  const found = () =>
    page.evaluate(() => {
      const root = document.querySelector("#root") as unknown as Record<string, unknown>;
      const key = Object.keys(root).find((k) => k.startsWith("__reactContainer"))!;
      type Fiber = { child?: Fiber; sibling?: Fiber; memoizedState?: unknown };
      const isTool = (v: unknown) =>
        !!v && typeof (v as { add_layer_mask_from?: unknown }).add_layer_mask_from === "function";
      let tool: unknown = null;
      const walk = (f: Fiber | undefined, d: number) => {
        if (!f || tool || d > 600) return;
        let s = f.memoizedState as { memoizedState?: unknown; next?: unknown } | null;
        while (s && !tool) {
          const v = s.memoizedState as { current?: unknown } | undefined;
          if (isTool(v)) tool = v;
          else if (v && isTool(v.current)) tool = v.current;
          s = s.next as typeof s;
        }
        walk(f.child, d + 1);
        walk(f.sibling, d + 1);
      };
      walk(root[key] as Fiber, 0);
      (window as unknown as { __ihTool: unknown }).__ihTool = tool;
      return !!tool;
    });
  await expect.poll(found, { message: "engine handle reachable", timeout: 30_000 }).toBe(true);
}

async function engine(page: Page): Promise<{ undo: number; hash: string }> {
  return page.evaluate(async () => {
    type T = { undo_count: () => Promise<number>; composite_hash_hex: () => Promise<string> };
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    return { undo: await t.undo_count(), hash: await t.composite_hash_hex() };
  });
}

const undoCount = async (page: Page) => (await engine(page)).undo;

/** The compact grammar of the open panel, measured in one evaluate. */
async function compactGrammar(page: Page) {
  return page.evaluate(() => {
    const region = document.querySelector('[role="region"][aria-label="Tool options"]')!;
    const body = region.querySelector<HTMLElement>(".overflow-y-auto")!;
    const r = (el: Element) => el.getBoundingClientRect();
    const vis = (el: Element) => r(el).width > 0 && r(el).height > 0;
    const bodyTop = r(body).top + parseFloat(getComputedStyle(body).paddingTop) - body.scrollTop;
    const frame = body.querySelector<HTMLElement>('[data-slot="tool-panel"]');
    const kids = frame ? [...frame.children].filter(vis) : [];
    const gaps = kids.slice(1).map((k, i) => Math.round(r(k).top - r(kids[i]).bottom));
    const rows = [...body.querySelectorAll('[data-slot="control-row"][data-layout="inline"]')].filter(vis);
    const tracks = rows.map((row) => row.querySelector('input[type="range"]')).filter(Boolean) as Element[];
    const values = rows.map((row) => row.querySelector("[data-scrub-field]")).filter(Boolean) as Element[];
    // Label, track and value box on one centre line, per row (±1px).
    const offCentre = rows
      .map((row) => {
        const cells = ['[data-slot="row-label"]', '[data-slot="control"]', '[data-slot="row-end"]']
          .map((s) => row.querySelector(s))
          .filter((c): c is Element => !!c && vis(c));
        const mids = cells.map((c) => r(c).top + r(c).height / 2);
        return Math.max(...mids) - Math.min(...mids);
      })
      .filter((d) => d > 1);
    const uniq = (xs: number[]) => [...new Set(xs.map((x) => Math.round(x)))];
    return {
      density: frame?.dataset.density ?? null,
      firstRow: kids[0] ? Math.round(r(kids[0]).top - bodyTop) : null,
      gaps: [...new Set(gaps)],
      inlineRows: rows.length,
      trackLefts: uniq(tracks.map((t) => r(t).left)),
      trackRights: uniq(tracks.map((t) => r(t).right)),
      valueRights: uniq(values.map((v) => r(v).right)),
      offCentre,
    };
  });
}

let external: string[] = [];

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  external = await blockExternalNetwork(page);
  await page.goto("/");
  await importImage(page);
});

// ── the compact grammar, every panel ────────────────────────────────────────

const INLINE_ROWS: Record<string, number> = {
  "Resize & Compress": 2,
  Adjustments: 7,
  Levels: 3,
  Presets: 0,
  AI: 0,
};

test("every Enhance panel measures on the compact grammar: frame, first part at 0, 12px parts, aligned inline rows", async ({
  page,
}) => {
  const off: string[] = [];
  for (const [sub, rows] of Object.entries(INLINE_ROWS)) {
    await openTool(page, sub);
    const m = await compactGrammar(page);
    const ok =
      m.density === "compact" &&
      m.firstRow === 0 &&
      m.gaps.every((g) => g === 12) &&
      m.inlineRows === rows &&
      m.trackLefts.length <= 1 &&
      m.trackRights.length <= 1 &&
      m.valueRights.length <= 1 &&
      m.offCentre.length === 0;
    if (!ok) off.push(`${sub}: ${JSON.stringify(m)}`);
  }
  expect(off, off.join("\n")).toEqual([]);
});

// ── Resize & Compress ───────────────────────────────────────────────────────

test("Resize & Compress: W / H / lock on one row, one meter, Pass/Over in words, the method says its value while closed", async ({
  page,
}) => {
  await openTool(page, "Resize & Compress");
  const panel = options(page);
  const w = panel.getByRole("spinbutton", { name: "width" });
  const h = panel.getByRole("spinbutton", { name: "height" });
  const lock = panel.getByRole("button", { name: /aspect ratio/i });
  const tops = await Promise.all([w, h, lock].map(async (l) => (await l.boundingBox())!));
  const mids = tops.map((b) => b.y + b.height / 2);
  expect(Math.max(...mids) - Math.min(...mids)).toBeLessThanOrEqual(1);

  const weight = panel.getByTestId("image-weight");
  await expect(weight.getByRole("img")).toHaveCount(1);
  await expect(weight).toContainText(/Pass|Over/);

  // Closed, the disclosure names the method it holds.
  const toggle = panel.locator('[data-slot="collapsible"] button[aria-expanded]').filter({ hasText: "Method & presets" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toContainText("Lanczos3");

  // Quality types to its full range in the value box and commits on Enter.
  const q = panel.getByRole("textbox", { name: "Quality value" }).or(panel.getByRole("spinbutton", { name: "Quality value" }));
  await q.click();
  await q.fill("100");
  await q.press("Enter");
  await expect(panel.getByRole("slider", { name: "Quality" })).toHaveAttribute("aria-valuetext", /100/);

  // The one-click pair is still one click each, named for what it does now.
  await expect(panel.getByRole("button", { name: /Resize Image.*applied now/i })).toBeVisible();
  await expect(panel.getByRole("button", { name: /Compress Image.*applied now/i })).toBeVisible();
});

// ── Adjustments ─────────────────────────────────────────────────────────────

test("Adjustments: a typed value is one undo step; Escape restores it with none; undo puts the pixels back", async ({ page }) => {
  await exposeEngine(page);
  await openTool(page, "Adjustments");
  const panel = options(page);
  const before = await engine(page);

  const box = panel.getByRole("textbox", { name: "Contrast value" }).or(panel.getByRole("spinbutton", { name: "Contrast value" }));
  // Escape: the draft goes, nothing is committed.
  await box.click();
  await box.fill("180");
  await box.press("Escape");
  await expect(box).toHaveValue("100");
  await page.waitForTimeout(400);
  expect(await undoCount(page)).toBe(before.undo);

  // Enter: one step, new pixels.
  await box.click();
  await box.fill("125");
  await box.press("Enter");
  await expect.poll(() => undoCount(page)).toBe(before.undo + 1);
  const after = await engine(page);
  expect(after.hash).not.toBe(before.hash);
  await expect(panel.getByRole("slider", { name: "Contrast", exact: true })).toHaveAttribute("aria-valuetext", /125/);

  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Control+z");
  await expect.poll(() => undoCount(page)).toBe(before.undo);
  expect((await engine(page)).hash).toBe(before.hash);
});

// ── Levels ──────────────────────────────────────────────────────────────────

test("Levels: Midtones reads and types as a decimal; black stays below white; Apply is one step", async ({ page }) => {
  await exposeEngine(page);
  await openTool(page, "Levels");
  const panel = options(page);
  const field = (name: string) =>
    panel.getByRole("textbox", { name: `${name} value` }).or(panel.getByRole("spinbutton", { name: `${name} value` }));

  await expect(field("Midtones")).toHaveValue("1.00");
  await field("Midtones").click();
  await field("Midtones").fill("1.5");
  await field("Midtones").press("Enter");
  await expect(field("Midtones")).toHaveValue("1.50");
  await expect(panel.getByRole("slider", { name: "Midtones" })).toHaveValue("150");

  await field("White point").click();
  await field("White point").fill("10");
  await field("White point").press("Enter");
  await field("Black point").click();
  await field("Black point").fill("50");
  await field("Black point").press("Enter");
  await expect(field("Black point")).toHaveValue("9");

  const before = await undoCount(page);
  await panel.getByRole("button", { name: "Apply", exact: true }).click();
  await expect.poll(() => undoCount(page)).toBe(before + 1);
  await expect(field("Midtones")).toHaveValue("1.00");
});

// ── Presets ─────────────────────────────────────────────────────────────────

const PRESETS = ["Enhance", "Vivid", "Fade", "Dark", "Warm", "Cool", "Mono", "Noir", "Airy", "Moody", "Recover", "Lift"];

test("Presets: twelve compact tiles in three columns; hover previews with no step; a click is one", async ({ page }) => {
  await exposeEngine(page);
  await openTool(page, "Presets");
  const panel = options(page);
  const tiles = await Promise.all(
    PRESETS.map(async (p) => (await panel.getByRole("button", { name: new RegExp(`^Apply ${p}\\b`) }).first().boundingBox())!),
  );
  expect(new Set(tiles.map((b) => Math.round(b.x))).size).toBe(3);
  expect(new Set(tiles.map((b) => Math.round(b.y))).size).toBe(4);
  // Accessible target: every tile stays at least 44px tall (06.1 §3, touch target).
  expect(Math.min(...tiles.map((b) => b.height))).toBeGreaterThanOrEqual(44);

  const before = await engine(page);
  const vivid = panel.getByRole("button", { name: /^Apply Vivid\b/ }).first();
  await vivid.hover();
  await expect.poll(async () => (await engine(page)).hash).not.toBe(before.hash);
  expect(await undoCount(page)).toBe(before.undo);
  await vivid.click();
  await expect.poll(() => undoCount(page)).toBe(before.undo + 1);

  // Keyboard reaches a tile and shows where it is.
  await vivid.focus();
  await page.keyboard.press("Tab");
  const ring = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const cs = getComputedStyle(el);
    return { name: el.textContent?.trim(), outline: cs.outlineStyle, shadow: cs.boxShadow };
  });
  expect(ring.name).toBe("Fade");
  expect(ring.outline !== "none" || ring.shadow !== "none").toBe(true);
});

// ── AI ──────────────────────────────────────────────────────────────────────

test("AI (no keys): one column of full-width action rows; nothing leaves the machine", async ({ page }) => {
  await openTool(page, "AI");
  const panel = options(page);
  const rows = panel.getByRole("button", { name: /Remove (Background|Object)/ });
  await expect(rows).toHaveCount(2);
  const boxes = await Promise.all([0, 1].map(async (i) => (await rows.nth(i).boundingBox())!));
  expect(Math.round(boxes[0].x)).toBe(Math.round(boxes[1].x));
  expect(Math.round(boxes[0].width)).toBe(Math.round(boxes[1].width));
  expect(boxes[1].y).toBeGreaterThan(boxes[0].y + boxes[0].height - 1);
  // The stacked tiles these replaced were taller than 44px; the rows keep that
  // touch target (06.1 §3) rather than drop to a 33px button.
  for (const b of boxes) expect(b.height).toBeGreaterThanOrEqual(44);
  await page.waitForTimeout(500);
  expect(external.filter((u) => /replicate|api\./i.test(u))).toEqual([]);
});

// ── the shell ───────────────────────────────────────────────────────────────

test("the floating Tools card draws no outer border; the docked box keeps its outline", async ({ page }) => {
  await openTool(page, "Adjustments");
  const border = () =>
    page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('[role="region"][aria-label="Tool options"]')!;
      const cs = getComputedStyle(el);
      return [cs.borderLeftWidth, cs.borderRightWidth, cs.borderBottomWidth];
    });
  expect(await border()).toEqual(["0px", "0px", "0px"]);

  // Dock mode greets with a one-time "Compact version" notice; Tools stays open.
  await page.setViewportSize({ width: 960, height: 700 });
  const notice = page.getByRole("dialog", { name: "Compact version" });
  await expect(notice).toBeVisible();
  await notice.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(notice).toHaveCount(0);
  await expect(options(page)).toBeVisible();
  await expect.poll(border).toEqual(["1px", "1px", "1px"]);
});

// The histogram footer keeps a 9rem floor, and so does the settings body: when
// pinning the footer would leave the settings under 9rem (a short window, or
// 200% zoom, where the pinned floor left a 22px window), the footer rides at
// the end of the body's scroll instead, still 144px and whole
// (docs/06.1-UI-Consistency.md §12.3).
test("the histogram footer unpins into the scroll when the settings would drop under 9rem, and pins again", async ({ page }) => {
  const read = () =>
    page.evaluate(() => {
      const region = document.querySelector<HTMLElement>('[role="region"][aria-label="Tool options"]')!;
      const body = region.querySelector<HTMLElement>(".overflow-y-auto")!;
      const hist = region.querySelector<HTMLElement>('[data-testid="histogram-footer"]')!;
      return {
        placement: hist.dataset.placement,
        inBody: body.contains(hist),
        body: body.clientHeight,
        hist: Math.round(hist.getBoundingClientRect().height),
      };
    });
  for (const tool of ["Adjustments", "Levels", "Presets"]) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openTool(page, tool);
    await expect.poll(read, { message: `${tool} at 800` }).toMatchObject({ placement: "pinned", inBody: false });
    expect((await read()).body, tool).toBeGreaterThanOrEqual(144);

    // Floating card at 500: pinned, the body would get 134px.
    await page.setViewportSize({ width: 1280, height: 500 });
    await expect.poll(read, { message: `${tool} at 500` }).toMatchObject({ placement: "inline", inBody: true, hist: 144 });
    const short = await read();
    expect(short.body, `${tool}: the settings get the height the chart gave up`).toBeGreaterThanOrEqual(144 + 100);
    // Scrolled to the end, the whole chart is in view inside the body.
    const whole = await page.evaluate(() => {
      const region = document.querySelector<HTMLElement>('[role="region"][aria-label="Tool options"]')!;
      const body = region.querySelector<HTMLElement>(".overflow-y-auto")!;
      body.scrollTop = body.scrollHeight;
      const h = region.querySelector<HTMLElement>('[data-testid="histogram-footer"]')!.getBoundingClientRect();
      const b = body.getBoundingClientRect();
      return h.top >= b.top - 0.5 && h.bottom <= b.bottom + 0.5;
    });
    expect(whole, `${tool}: chart whole at the end of the scroll`).toBe(true);
  }
  // Back to a tall window: pinned again.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(read).toMatchObject({ placement: "pinned", inBody: false });
});

// Resize & Compress's Apply bar is sticky to the bottom of the scrolling body
// (docs/06.1-UI-Consistency.md §12.3): where the panel fits it sits in its own
// place; where it doesn't (1280×650) Apply stays in view, flush with the edge,
// and a tabbed control is never left under it; where sticking would leave the
// settings under their 9rem floor (200% zoom) it is a plain footer again.
test("Resize & Compress: Apply sticks in view on a short window, stays put where it fits, steps aside at 200%", async ({ page }) => {
  const read = () =>
    page.evaluate(() => {
      const region = document.querySelector<HTMLElement>('[role="region"][aria-label="Tool options"]')!;
      const body = region.querySelector<HTMLElement>(".overflow-y-auto")!;
      const bar = body.querySelector<HTMLElement>("[data-sticky-bottom]")!;
      const apply = bar.querySelector("button")!.getBoundingClientRect();
      const b = body.getBoundingClientRect();
      const r = bar.getBoundingClientRect();
      return {
        position: getComputedStyle(bar).position,
        stickyOff: body.hasAttribute("data-sticky-off"),
        overflows: body.scrollHeight > body.clientHeight + 2,
        applyInView: apply.top >= b.top - 0.5 && apply.bottom <= b.bottom + 0.5,
        barToEdge: Math.round(b.bottom - r.bottom),
        applyToEdge: Math.round(b.bottom - apply.bottom),
        barTop: r.top,
        // The body keeps a tabbed control clear of the stuck bar.
        insetIsBar: body.style.scrollPaddingBottom === `${bar.offsetHeight}px`,
      };
    });

  // Fits: the bar is in its own place, 6px floor under Apply as before.
  await openTool(page, "Resize & Compress");
  const tall = await read();
  expect(tall.overflows).toBe(false);
  expect(tall.applyInView).toBe(true);

  // Short: the panel overflows and Apply is still in view, stuck flush.
  await page.setViewportSize({ width: 1280, height: 650 });
  await expect.poll(async () => (await read()).insetIsBar).toBe(true);
  const short = await read();
  expect(short).toMatchObject({ overflows: true, position: "sticky", stickyOff: false, applyInView: true, barToEdge: 0, applyToEdge: 6 });
  // Focusing the last control above the bar scrolls it clear of the bar.
  const compress = options(page).getByRole("button", { name: /^Compress Image/ }).first();
  await compress.focus();
  await expect
    .poll(async () => {
      const top = (await read()).barTop;
      const box = await compress.boundingBox();
      return box ? box.y + box.height <= top + 0.5 : false;
    })
    .toBe(true);

  // 200% zoom: a 95px body would be left 38px; the bar is a plain footer.
  await page.setViewportSize({ width: 640, height: 400 });
  const notice = page.getByRole("dialog", { name: "Compact version" });
  if (await notice.isVisible().catch(() => false)) await notice.getByRole("button", { name: "Continue", exact: true }).click();
  await expect.poll(async () => (await read()).stickyOff).toBe(true);
  expect(await read()).toMatchObject({ position: "static", insetIsBar: false });
});
