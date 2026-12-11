import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// UI Refinement Day 4 (12-09-2026): the ten Edit tiles on the COMPACT density
// (docs/06.1-UI-Consistency.md §12.7–12.9), against the real engine.
//
//   • each of the ten tiles opens its own panel under its own title, on the
//     compact grammar (12px between parts, first part at the top of the
//     body), with nothing scrolling sideways
//   • Crop: the ratio's state is a value beside "Ratio", and picking a ratio
//     changes no pixels and adds no undo step
//   • Perspective / Distort / Skew: one layout. Title, Target and the status
//     line sit at the same y in all three; only the title and the gesture
//     line change. Esc leaves Place box
//   • Layers: Color Overlay is a named disclosure whose summary says the
//     overlay; Add mask keeps its four sources and its reason; painting a
//     mask keeps Hide/Reveal, Size (4–200 px), Feather (0–100%) and X on
//     screen; only Apply (which deletes what the mask hides) is destructive
//   • Rulers and Grid: each layout shows only its own numbers, with the
//     same bounds; Guides says Locked; Canvas Size keeps W / H and Scale
//   • short windows: the actions people came for are in view at 1280×600,
//     and the docked card does not scroll sideways at 960×650
// ─────────────────────────────────────────────────────────────────────────────

const PHOTO = join(__dirname, "fixtures", "sky-building.png"); // 1200×800

const TILES: [tile: string, title: string][] = [
  ["Crop", "Crop"],
  ["Transform", "Transform"],
  ["Perspective", "Perspective"],
  ["Distort", "Distort"],
  ["Skew", "Skew"],
  ["Color Picker", "Color Picker"],
  ["Layers", "Layers"],
  ["Canvas Size", "Canvas Size"],
  ["Guides", "Guides"],
  ["Rulers and Grid", "Rulers and Grid"],
];

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

/** The engine through the React fiber tree (ui-refinement-select.spec.ts). */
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

const undoCount = (page: Page) =>
  page.evaluate(async () => {
    const t = (window as unknown as { __ihTool: { undo_snapshot_count: () => Promise<number> } }).__ihTool;
    return t.undo_snapshot_count();
  });

const options = (page: Page) => page.getByRole("region", { name: "Tool options" });

async function tile(page: Page, name: string): Promise<void> {
  const row = page.getByRole("toolbar", { name: "Edit sub-tools" });
  if (!(await row.isVisible().catch(() => false))) {
    await page.getByRole("button", { name: "Edit", exact: true }).first().click();
  }
  await row.getByRole("button", { name, exact: true }).click();
  // The title is the first mono heading in the body; wait for it to settle.
  await expect(options(page).locator(".overflow-y-auto span.font-mono").first()).toBeVisible();
  await page.waitForTimeout(250);
}

/** The compact grammar of the panel on screen, measured in the body. */
async function grammar(page: Page) {
  return page.evaluate(() => {
    const body = document.querySelector('[role="region"][aria-label="Tool options"] .overflow-y-auto') as HTMLElement;
    const r = (el: Element) => el.getBoundingClientRect();
    const vis = (el: Element) => r(el).width > 0 && r(el).height > 0;
    const top = r(body).top + parseFloat(getComputedStyle(body).paddingTop) - body.scrollTop;
    const frame = body.querySelector<HTMLElement>('[data-slot="tool-panel"]')!;
    // A LayerSettings / TransformCropSettings frame holds ONE section; its
    // parts are that section's children.
    let parts = [...frame.children].filter(vis);
    if (parts.length === 1 && parts[0].children.length > 1) parts = [...parts[0].children].filter(vis);
    // The panel's commit (data-panel-foot, ADR-056 12-10 amendment) takes
    // the body's spare height above itself, so ITS gap is 12px or more; every
    // other gap is the rhythm and stays exactly 12.
    const gapAbove = (k: Element, i: number) => Math.round(r(k).top - r(parts[i]).bottom);
    const gaps = parts.slice(1).flatMap((k, i) => (k.matches("[data-panel-foot]") ? [] : [gapAbove(k, i)]));
    const footGaps = parts.slice(1).flatMap((k, i) => (k.matches("[data-panel-foot]") ? [gapAbove(k, i)] : []));
    return {
      density: frame.dataset.density ?? null,
      title: body.querySelector("span.font-mono")?.textContent ?? null,
      firstRow: Math.round(r(parts[0]).top - top),
      gaps: [...new Set(gaps)],
      footGaps,
      sideways: body.scrollWidth > body.clientWidth,
    };
  });
}

/** The bottom of `el` against the body's visible height: in view without scrolling? */
async function inView(page: Page, name: RegExp | string): Promise<boolean> {
  const body = options(page).locator(".overflow-y-auto").first();
  const el = options(page).getByRole("button", { name }).first();
  const [b, e] = await Promise.all([body.boundingBox(), el.boundingBox()]);
  return !!b && !!e && e.y + e.height <= b.y + b.height + 0.5 && e.y >= b.y - 0.5;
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
  await exposeEngine(page);
});

test("every Edit tile opens its own panel, on the compact grammar, and nothing scrolls sideways", async ({ page }) => {
  // Compact is the SHORT-window contract since adaptive density (UI
  // Refinement Day 6, 12-09-2026): at 1280×800 most panels now resolve
  // regular. e2e/ui-refinement-adaptive.spec.ts pins the taller bands.
  await page.setViewportSize({ width: 1280, height: 600 });
  const rows: string[] = [];
  for (const [name, title] of TILES) {
    await tile(page, name);
    const g = await grammar(page);
    rows.push(`${name}: ${JSON.stringify(g)}`);
    expect.soft(g.title, name).toBe(title);
    expect.soft(g.density, name).toBe("compact");
    expect.soft(g.firstRow, name).toBe(0);
    // Transform is a title and one grid; Rulers with both off is a title and
    // one row: one gap each, still 12.
    expect.soft(g.gaps, name).toEqual([12]);
    for (const f of g.footGaps) expect.soft(f, `${name}: the commit's gap`).toBeGreaterThanOrEqual(12);
    expect.soft(g.sideways, name).toBe(false);
  }
  console.log(rows.join("\n"));
});

test("Crop: the ratio's state sits beside its label, and picking a ratio changes nothing", async ({ page }) => {
  await tile(page, "Crop");
  const state = options(page).getByTestId("crop-ratio-state");
  await expect(state).toHaveText("Free");
  const before = await undoCount(page);
  await options(page).getByRole("radio", { name: "16:9", exact: true }).click();
  await expect(state).toHaveText("16:9 · locked");
  await expect(options(page).getByRole("radio", { name: "16:9", exact: true })).toHaveAttribute("aria-checked", "true");
  // A ratio makes a crop box: Apply is live, and nothing was cropped.
  await expect(options(page).getByRole("button", { name: "Apply Crop" })).toBeEnabled();
  expect(await undoCount(page)).toBe(before);
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width")).toBe("1200");
  await options(page).getByRole("radio", { name: "Free", exact: true }).click();
  await expect(state).toHaveText("Free");
  await expect(options(page).getByRole("button", { name: "Apply Crop" })).toBeDisabled();
  expect(await undoCount(page)).toBe(before);
});

test("Perspective, Distort and Skew share one layout; only the title and the gesture line change", async ({ page }) => {
  const seen: { title: number; target: number; status: number; gesture: string }[] = [];
  for (const mode of ["Perspective", "Distort", "Skew"]) {
    await tile(page, mode);
    const m = await page.evaluate(() => {
      const panel = document.querySelector('[data-panel="perspective"]')!;
      const y = (el: Element | null) => Math.round(el!.getBoundingClientRect().top);
      return {
        title: y(panel.querySelector("span.font-mono")),
        target: y(panel.querySelector('[role="radiogroup"]')),
        status: y(panel.querySelector('[data-testid="perspective-status"]')),
        gesture: panel.querySelector('[data-testid="perspective-gesture"]')!.textContent ?? "",
      };
    });
    seen.push(m);
    // Target is above the status line, so a long name never pushes it down.
    expect(m.target).toBeLessThan(m.status);
  }
  expect(new Set(seen.map((s) => `${s.title}|${s.target}|${s.status}`)).size).toBe(1);
  expect(seen.map((s) => s.gesture)).toEqual([
    "Drag a corner: its neighbour mirrors it.",
    "Drag any corner anywhere.",
    "Drag an edge: opposite edges stay parallel.",
  ]);
  // The status names the layer, as before.
  await expect(options(page).getByTestId("perspective-status")).toContainText(/Warping layer/);
  // Nothing to apply on an untouched box; Esc takes the box off and leaves
  // one way back.
  await expect(options(page).getByRole("button", { name: "Apply", exact: true })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(options(page).getByRole("button", { name: /Place box/ })).toBeVisible();
  await expect(options(page).getByTestId("perspective-status")).toHaveText(/No box on the canvas/);
});

test("Layers: Color Overlay is a named disclosure that says the overlay while shut", async ({ page }) => {
  await tile(page, "Layers");
  const disclosure = options(page).locator('[data-slot="collapsible"] button[aria-expanded]').filter({ hasText: "Color Overlay" });
  await expect(disclosure).toHaveAttribute("aria-expanded", "false");
  await expect(options(page).getByTestId("overlay-summary")).toHaveText("Off");
  const before = await undoCount(page);
  await disclosure.click();
  await options(page).getByRole("radio", { name: /^Color #/ }).first().click();
  // Strength keeps its name; it is the shared inline row now.
  const strength = options(page).getByRole("slider", { name: "Color overlay strength", exact: true });
  await expect(strength).toHaveValue("100");
  await strength.fill("40");
  await strength.dispatchEvent("change");
  await disclosure.click();
  await expect(options(page).getByTestId("overlay-summary")).toHaveText("40%");
  // The overlay and its strength are one undo step (the engine snaps once).
  expect(await undoCount(page)).toBe(before + 1);
});

test("Layers: Add mask keeps its four sources; painting keeps the brush on screen; X swaps", async ({ page }) => {
  await tile(page, "Layers");
  await options(page).getByRole("button", { name: /^Add mask/ }).click();
  const choices = ["Show entire layer", "Hide entire layer", "Reveal selection", "Hide selection"];
  for (const c of choices) await expect(options(page).getByRole("button", { name: c, exact: true })).toBeVisible();
  // Nothing is selected, so the selection sources are off, and say why.
  await expect(options(page).getByRole("button", { name: "Reveal selection", exact: true })).toBeDisabled();
  await expect(options(page).getByTestId("add-mask-reason")).toBeVisible();
  await expect(options(page).getByRole("button", { name: /Select subject/ })).toBeEnabled();

  await options(page).getByRole("button", { name: "Show entire layer", exact: true }).click();
  const section = options(page).getByTestId("layer-mask-section");
  await expect(section).toContainText("Painting");
  const hide = section.getByRole("radio", { name: "Hide", exact: true });
  await expect(hide).toHaveAttribute("aria-checked", "true");
  const size = section.getByRole("slider", { name: "Size", exact: true });
  await expect(size).toHaveAttribute("min", "4");
  await expect(size).toHaveAttribute("max", "200");
  const feather = section.getByRole("slider", { name: "Feather", exact: true });
  await expect(feather).toHaveAttribute("min", "0");
  await expect(feather).toHaveAttribute("max", "100");
  await expect(section.getByTestId("mask-brush-keys")).toContainText("X");
  // X swaps Hide and Reveal (the keyboard hook, not the panel).
  await hide.blur();
  await page.keyboard.press("x");
  await expect(section.getByRole("radio", { name: "Reveal", exact: true })).toHaveAttribute("aria-checked", "true");
  // Apply deletes what the mask hides: the destructive mark. Remove keeps
  // every pixel: no mark.
  await expect(section.getByRole("button", { name: "Apply", exact: true })).toHaveAttribute("data-destructive", "");
  await expect(section.getByRole("button", { name: "Remove", exact: true })).not.toHaveAttribute("data-destructive", "");
  // Stopping the brush keeps the actions, and says so.
  await options(page).getByRole("button", { name: /Painting mask/ }).click();
  await expect(section).toContainText("Not painting");
  await expect(section.getByRole("button", { name: "Invert", exact: true })).toBeVisible();
  await expect(section.getByRole("slider", { name: "Size", exact: true })).toHaveCount(0);
});

test("Rulers and Grid: each layout shows only its own numbers, with the same bounds", async ({ page }) => {
  await tile(page, "Rulers and Grid");
  const panel = options(page);
  const toggle = async (name: string) => {
    const b = panel.getByRole("button", { name, exact: true });
    if ((await b.getAttribute("aria-pressed")) !== "true") await b.click();
  };
  await toggle("Rulers");
  await toggle("Grid");
  await expect(panel.getByRole("radio", { name: "Pixels", exact: true })).toBeVisible();
  const sliders = async () =>
    panel.getByRole("slider").evaluateAll((els) =>
      els.map((e) => `${e.getAttribute("aria-label")}:${e.getAttribute("min")}-${e.getAttribute("max")}/${e.getAttribute("step")}`),
    );
  await panel.getByRole("radio", { name: "Square", exact: true }).click();
  expect(await sliders()).toEqual(["Spacing:8-200/2", "Opacity:5-100/5"]);
  await panel.getByRole("radio", { name: "Golden", exact: true }).click();
  expect(await sliders()).toEqual(["Opacity:5-100/5"]);
  await panel.getByRole("radio", { name: "Grid", exact: true }).click();
  expect(await sliders()).toEqual(["Columns:1-16/1", "Rows:1-16/1", "Opacity:5-100/5"]);
  // Fourteen fixed colors, no custom "+", no transparent.
  await expect(panel.getByRole("radiogroup", { name: "Color" }).getByRole("radio")).toHaveCount(14);
});

test("Guides says Locked; Canvas Size keeps W / H and Scale", async ({ page }) => {
  await tile(page, "Guides");
  const panel = options(page);
  await panel.getByRole("button", { name: "H", exact: true }).click();
  await panel.getByRole("button", { name: "Lock", exact: true }).click();
  await expect(panel.getByRole("button", { name: "Lock", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(panel.locator('[data-panel="guides"]')).toContainText("Locked");
  await expect(panel.getByText("Guides · 1")).toBeVisible();

  await tile(page, "Canvas Size");
  const w = panel.getByLabel("width", { exact: true });
  await expect(w).toHaveValue("1200");
  await expect(panel.getByLabel("height", { exact: true })).toHaveValue("800");
  // Scale is kept as its slider. At 1280×720 (a laptop's Tools body, regular)
  // its quick values are not drawn: the presets rule shows them only in a
  // tall window (usePresetsShown, §12.14, 12-11-2026).
  await expect(panel.getByRole("slider", { name: "Scale", exact: true })).toBeVisible();
  await expect(panel.getByRole("radio", { name: /^Scale 50/ })).toHaveCount(0);
  await expect(panel.getByRole("button", { name: "Resize canvas", exact: true })).toBeDisabled();
  await w.fill("1500");
  await expect(panel.getByRole("button", { name: /^Resize canvas to 1500×1000/ })).toBeEnabled();
});

test("short windows: the actions are in view at 1280×600; the docked card never scrolls sideways", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  const want: [tile: string, action: RegExp | string][] = [
    ["Crop", "Apply Crop"],
    ["Transform", /Rotate −90°/],
    ["Perspective", "Cancel"],
    ["Layers", /^Add mask/],
    ["Canvas Size", "Resize canvas"],
    ["Guides", "Lock"],
  ];
  const off: string[] = [];
  for (const [name, action] of want) {
    await tile(page, name);
    if (!(await inView(page, action))) off.push(`${name}: ${String(action)}`);
  }
  expect(off, "actions out of view at 1280×600").toEqual([]);

  await page.setViewportSize({ width: 960, height: 650 });
  // The first narrow window says once that the layout is the compact one.
  const notice = page.getByRole("button", { name: "Continue", exact: true });
  await notice.waitFor({ state: "visible", timeout: 3_000 }).catch(() => {});
  if (await notice.isVisible()) await notice.click();
  for (const [name] of TILES) {
    await tile(page, name);
    const g = await grammar(page);
    expect.soft(g.sideways, `${name} docked`).toBe(false);
  }
});
