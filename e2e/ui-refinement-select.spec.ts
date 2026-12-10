import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// UI Refinement Day 2 (12-09-2026): the six Select modes on the COMPACT
// density (docs/06.1-UI-Consistency.md §12.4), against the real engine.
//
//   • the compact grammar in every mode: ToolPanel density="compact", first
//     part at the top of the body, 12px between parts; the title and the
//     coverage readout at the SAME y in all six modes (a mode switch moves
//     nothing above the mode's own controls); nothing scrolls sideways
//   • each mode shows only what it uses: Tolerance (Wand, Color Range),
//     Tolerance + Edge threshold (Edge-aware), a gesture hint (Lasso,
//     Rectangle, Ellipse)
//   • the gestures, in the engine: a marquee needs a drag (a click selects
//     nothing), the ellipse is inside its box, the lasso closes on a
//     double-click and Esc cancels it, Color Range takes at least what the
//     wand takes, Shift adds and Alt subtracts for one gesture
//   • Edge threshold's direction is the engine's: lower stops sooner
//   • the actions' gates and their engine effect; Refine behind its
//     disclosure, Feather changing nothing to apply
// ─────────────────────────────────────────────────────────────────────────────

const PHOTO = join(__dirname, "fixtures", "sky-building.png"); // 1200×800, sky over a building
const MODES = ["Magic Wand", "Edge-aware", "Magnetic Lasso", "Color Range", "Rectangle", "Ellipse"] as const;

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

/** The engine through the React fiber tree, parked on `window.__ihTool`
 *  (the technique select-refine-mask.spec.ts uses). */
async function exposeEngine(page: Page): Promise<void> {
  await expect
    .poll(
      () =>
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
        }),
      { message: "engine handle reachable", timeout: 30_000 },
    )
    .toBe(true);
}

async function engine(page: Page): Promise<{ selected: number; undo: number; layers: number }> {
  return page.evaluate(async () => {
    type T = {
      selection_coverage: () => Promise<Uint32Array>;
      undo_snapshot_count: () => Promise<number>;
      layer_count: () => Promise<number>;
    };
    const t = (window as unknown as { __ihTool: T }).__ihTool;
    return {
      selected: (await t.selection_coverage())[0],
      undo: await t.undo_snapshot_count(),
      layers: await t.layer_count(),
    };
  });
}
const selected = async (page: Page) => (await engine(page)).selected;
const total = (page: Page) =>
  page.evaluate(async () => {
    const t = (window as unknown as { __ihTool: { selection_coverage: () => Promise<Uint32Array> } }).__ihTool;
    return (await t.selection_coverage())[1];
  });

const options = (page: Page) => page.getByRole("region", { name: "Tool options" });
const readout = (page: Page) => page.getByTestId("selection-coverage");
/** A row's value box (ScrubNumberField: a number input, named "<row> value"). */
const valueBox = (page: Page, row: string) =>
  options(page).getByRole("spinbutton", { name: `${row} value`, exact: true }).or(
    options(page).getByRole("textbox", { name: `${row} value`, exact: true }),
  );

/** Deselect through the panel's tile. (Not Alt+D: with nothing selected that
 *  shortcut falls back to Delete All, which asks first — useKeyboardShortcuts.) */
async function deselect(page: Page): Promise<void> {
  const tile = options(page).getByRole("group", { name: "Selection actions" }).getByRole("button", { name: "Deselect", exact: true });
  if (await tile.isEnabled()) await tile.click();
  await expect(readout(page)).toHaveText("Nothing selected");
}

async function mode(page: Page, name: (typeof MODES)[number]): Promise<void> {
  await page.getByRole("toolbar", { name: "Select sub-tools" }).getByRole("button", { name, exact: true }).click();
  await expect(options(page).locator("span.font-mono").first()).toHaveText(name);
  // The body swap animates (exit, then enter): measure once only the new body
  // is left after the fixed header, fully faded in, and its box has stopped.
  const header = options(page).locator('[data-panel="select"] [data-slot="mode-header"]');
  let last = "";
  await expect.poll(async () => {
    const now = await header.evaluate((h) => {
      const bodies: Element[] = [];
      for (let n = h.nextElementSibling; n; n = n.nextElementSibling) bodies.push(n);
      if (bodies.length !== 1) return "swapping";
      const r = bodies[0].getBoundingClientRect();
      return `${getComputedStyle(bodies[0]).opacity}|${Math.round(r.y)}|${Math.round(r.height)}`;
    });
    const settled = now.startsWith("1|") && now === last;
    last = now;
    return settled;
  }, { intervals: [50] }).toBe(true);
}

/** Image pixel → page point on the canvas. */
async function at(page: Page, x: number, y: number): Promise<[number, number]> {
  const canvas = page.locator("canvas.main-canvas");
  const box = (await canvas.boundingBox())!;
  const [cw, ch] = await canvas.evaluate((c: HTMLCanvasElement) => [c.width, c.height]);
  return [box.x + (x * box.width) / cw, box.y + (y * box.height) / ch];
}

async function drag(page: Page, from: [number, number], to: [number, number], mods: ("Shift" | "Alt")[] = []) {
  const [x0, y0] = await at(page, ...from);
  const [x1, y1] = await at(page, ...to);
  for (const m of mods) await page.keyboard.down(m);
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, { steps: 4 });
  await page.mouse.move(x1, y1, { steps: 4 });
  await page.mouse.up();
  for (const m of mods) await page.keyboard.up(m);
}

test.beforeEach(async ({ page }) => {
  await blockExternalNetwork(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(PHOTO);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
  await exposeEngine(page);
  await page.locator('button[aria-label="Select"]').first().click();
});

test("every mode measures on the compact grammar; title and readout never move", async ({ page }) => {
  // Compact is the SHORT-window contract since adaptive density (UI
  // Refinement Day 6, 12-09-2026): at 1280×800 most panels now resolve
  // regular. e2e/ui-refinement-adaptive.spec.ts pins the taller bands.
  await page.setViewportSize({ width: 1280, height: 600 });
  const rows: string[] = [];
  let anchor: { title: number; coverage: number } | null = null;
  for (const m of MODES) {
    await mode(page, m);
    const g = await page.evaluate(() => {
      const body = document.querySelector('[role="region"][aria-label="Tool options"] .overflow-y-auto') as HTMLElement;
      const r = (el: Element) => el.getBoundingClientRect();
      const vis = (el: Element) => r(el).width > 0 && r(el).height > 0;
      const top = r(body).top + parseFloat(getComputedStyle(body).paddingTop) - body.scrollTop;
      const frame = body.querySelector<HTMLElement>('[data-slot="tool-panel"]')!;
      const kids = [...frame.children].filter(vis);
      const ranges = [...body.querySelectorAll<HTMLInputElement>('input[type="range"]')]
        .filter((el) => vis(el) && !el.closest('[data-slot="collapsible"]'))
        .map((el) => el.getAttribute("aria-label"));
      const tracks = [...body.querySelectorAll('[data-slot="control-cluster"] input[type="range"]')].filter(vis);
      return {
        density: frame.dataset.density ?? null,
        firstRow: Math.round(r(kids[0]!).top - top),
        gaps: [...new Set(kids.slice(1).map((k, i) => Math.round(r(k).top - r(kids[i]!).bottom)))],
        title: Math.round(r(body.querySelector("span.font-mono")!).top - top),
        coverage: Math.round(r(body.querySelector('[data-testid="selection-coverage"]')!).top - top),
        ranges,
        hint: body.querySelector('[data-testid="select-gesture-hint"]')?.textContent ?? null,
        trackLefts: [...new Set(tracks.map((t) => Math.round(r(t).left)))],
        sideways: body.scrollWidth > body.clientWidth,
      };
    });
    rows.push(`${m}: ${JSON.stringify(g)}`);
    expect.soft(g.density, m).toBe("compact");
    expect.soft(g.firstRow, m).toBe(0);
    expect.soft(g.gaps, m).toEqual([12]);
    expect.soft(g.sideways, m).toBe(false);
    expect.soft(g.trackLefts.length, `${m}: one left edge for every track`).toBeLessThanOrEqual(1);
    anchor ??= { title: g.title, coverage: g.coverage };
    expect.soft({ title: g.title, coverage: g.coverage }, `${m}: title and readout where Magic Wand put them`).toEqual(anchor);
    const want =
      m === "Edge-aware" ? ["Tolerance", "Edge threshold"] : m === "Magic Wand" || m === "Color Range" ? ["Tolerance"] : [];
    expect.soft(g.ranges, m).toEqual(want);
    expect.soft(g.hint === null, `${m}: a hint exactly where there is no setting`).toBe(want.length > 0);
  }
  console.log(rows.join("\n"));
});

test("Rectangle: a click selects nothing, a drag selects its box; Shift adds, Alt subtracts", async ({ page }) => {
  await mode(page, "Rectangle");
  const [cx, cy] = await at(page, 300, 300);
  await page.mouse.click(cx, cy);
  await expect(readout(page)).toHaveText("Nothing selected");
  expect(await selected(page)).toBe(0);

  await drag(page, [100, 100], [300, 300]);
  await expect(readout(page)).toHaveText(/^Selected/);
  const one = await selected(page);
  // 200×200 image px, give or take the edge pixel on each side.
  expect(Math.abs(one - 200 * 200)).toBeLessThan(2 * 202 * 2);

  // The modifiers reach the canvas gesture; nothing in the panel took them.
  await drag(page, [600, 100], [700, 200], ["Shift"]);
  await expect.poll(() => selected(page)).toBeGreaterThan(one);
  const two = await selected(page);
  await drag(page, [100, 100], [200, 200], ["Alt"]);
  await expect.poll(() => selected(page)).toBeLessThan(two);
});

test("Ellipse: the drag's inscribed ellipse, about π/4 of its box", async ({ page }) => {
  await mode(page, "Ellipse");
  const [cx, cy] = await at(page, 300, 300);
  await page.mouse.click(cx, cy);
  expect(await selected(page)).toBe(0);
  await drag(page, [100, 100], [500, 500]);
  await expect(readout(page)).toHaveText(/^Selected/);
  const ratio = (await selected(page)) / (400 * 400);
  expect(ratio).toBeGreaterThan(0.74);
  expect(ratio).toBeLessThan(0.83);
});

test("Magnetic Lasso: Esc cancels the anchors; a double-click closes the loop", async ({ page }) => {
  await mode(page, "Magnetic Lasso");
  for (const p of [[150, 150], [450, 150], [450, 450]] as const) {
    const [x, y] = await at(page, ...p);
    await page.mouse.click(x, y);
  }
  await page.keyboard.press("Escape");
  expect(await selected(page), "Esc leaves nothing selected").toBe(0);
  await expect(readout(page)).toHaveText("Nothing selected");

  for (const p of [[150, 150], [450, 150], [450, 450]] as const) {
    const [x, y] = await at(page, ...p);
    await page.mouse.click(x, y);
  }
  const [x, y] = await at(page, 150, 450);
  await page.mouse.dblclick(x, y);
  await expect(readout(page)).toHaveText(/^Selected/, { timeout: 15_000 });
  expect(await selected(page)).toBeGreaterThan(0);
});

test("Color Range takes at least what the wand takes; Edge threshold lower stops sooner", async ({ page }) => {
  const [sx, sy] = await at(page, 200, 300);
  await mode(page, "Magic Wand");
  await page.mouse.click(sx, sy);
  await expect(readout(page)).toHaveText(/^Selected/);
  const wand = await selected(page);
  await deselect(page);

  await mode(page, "Color Range");
  await page.mouse.click(sx, sy);
  await expect(readout(page)).toHaveText(/^Selected/);
  expect(await selected(page), "every matching pixel, not only the connected patch").toBeGreaterThanOrEqual(wand);
  await deselect(page);

  // Edge-aware: the same click with a low and a high threshold. The engine
  // walls the fill where edge strength EXCEEDS the value, so lower = tighter.
  await mode(page, "Edge-aware");
  const box = valueBox(page, "Edge threshold");
  const count = async (v: number) => {
    await deselect(page);
    await box.fill(String(v));
    await box.press("Enter");
    await page.mouse.click(sx, sy);
    await expect(readout(page)).toHaveText(/^Selected/);
    return selected(page);
  };
  const low = await count(10);
  const high = await count(255);
  expect(low, `Edge threshold 10 selects ${low}, 255 selects ${high}`).toBeLessThanOrEqual(high);
});

test("actions: All without a selection, the rest gated; Copy adds a layer", async ({ page }) => {
  await mode(page, "Magic Wand");
  const group = options(page).getByRole("group", { name: "Selection actions" });
  const tile = (name: string) => group.getByRole("button", { name, exact: true });
  await expect(tile("All")).toBeEnabled();
  for (const n of ["Deselect", "Copy", "Cut", "Delete"]) await expect(tile(n), n).toBeDisabled();

  const before = await engine(page);
  await tile("All").click();
  const all = await total(page);
  await expect.poll(() => selected(page), "the whole document").toBe(all);
  for (const n of ["Deselect", "Copy", "Cut", "Delete"]) await expect(tile(n), n).toBeEnabled();

  await tile("Deselect").click();
  await expect(readout(page)).toHaveText("Nothing selected");

  const [sx, sy] = await at(page, 200, 300);
  await page.mouse.click(sx, sy);
  await expect(readout(page)).toHaveText(/^Selected/);
  await tile("Copy").click();
  await expect.poll(async () => (await engine(page)).layers).toBe(before.layers + 1);
});

test("Refine: closed by default, opened by its name; Feather alone has nothing to apply", async ({ page }) => {
  // Closed by default in a SHORT window; a tall one opens it (Day 6,
  // e2e/ui-refinement-adaptive.spec.ts).
  await page.setViewportSize({ width: 1280, height: 600 });
  await mode(page, "Magic Wand");
  const disclosure = options(page).locator('[data-slot="collapsible"] button[aria-expanded]');
  await expect(disclosure).toHaveAttribute("aria-expanded", "false");
  await expect(disclosure).toContainText("Needs a selection");

  const [sx, sy] = await at(page, 200, 300);
  await page.mouse.click(sx, sy);
  await expect(readout(page)).toHaveText(/^Selected/);
  await disclosure.focus();
  await page.keyboard.press("Enter");
  await expect(disclosure).toHaveAttribute("aria-expanded", "true");

  // Zero the four selection operations, then move Feather only.
  const ops = options(page).getByRole("radiogroup", { name: "Refine operation" });
  for (const op of ["Islands", "Holes", "Smooth", "Expand", "Feather"]) {
    await ops.getByRole("radio", { name: op, exact: true }).click();
    const box = valueBox(page, op);
    await box.fill(op === "Feather" ? "4" : "0");
    await box.press("Enter");
  }
  const before = await engine(page);
  await expect(options(page).getByText(/The selection itself stays as it is/)).toBeVisible();
  await expect(options(page).getByRole("button", { name: /^Apply/ })).toBeDisabled();
  await page.waitForTimeout(500);
  expect(await engine(page), "feather moved neither the selection nor history").toEqual(before);
});
