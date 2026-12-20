import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { blockExternalNetwork } from "./gallery-skeleton-harness";
import { installAnnotationProbe } from "./annotation-benchmark-harness";

// Adaptive Review (12-19-2026). The Review body shares its height by DEMAND
// (styles.css "ADAPTIVE REVIEW"; ReviewPanel `reviewTracks`): every open
// section keeps a floor (its head and about two readable rows; the Histogram
// its 9rem chart; Combine its mode strip, readout and a row), then takes an
// equal share of what is left, up to its own content. Empty sections take only
// their message. When the floors do not fit, the body scrolls.
//
// Baseline on master 0f9f8b5f, same document (11 steps, 6 shapes, 5 layers):
// equal thirds, so at 1000×640 Layers showed one whole row of five, Combine's
// list 36px and the Histogram chart 97px; at 1440×1200 History showed 8 of 11
// steps beside a Reselect with 100px to spare.
//
// Geometry is asserted, not classes. And a resize is LAYOUT ONLY: the same
// section and row elements, no section opened or closed, the same layer
// selected, a rename and the opacity slider keep focus, the histogram keeps
// its channel, and no Undo step or layer change.

test.setTimeout(240_000);
const PNG = join(__dirname, "fixtures", "paper-1200x900.png");

async function dismiss(page: Page): Promise<void> {
  for (let i = 0; i < 6; i++) {
    const ok = page.getByRole("dialog").getByRole("button", { name: /^(Got it|Continue)$/ });
    if (!(await ok.isVisible().catch(() => false))) {
      if (i > 0) return;
      await page.waitForTimeout(300);
      continue;
    }
    await ok.click();
    await page.waitForTimeout(300);
  }
}

const panel = (page: Page) => page.locator('aside[aria-label="Review"]');
const toggle = (page: Page, name: string) =>
  panel(page).locator(".review-toggles").getByRole("button", { name, exact: true });

/** Resize; in the dock, Review is a master-bar tab, so open it if needed. */
async function resize(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(400);
  await dismiss(page);
  for (let i = 0; i < 4 && !(await panel(page).isVisible().catch(() => false)); i++) {
    await page.getByRole("button", { name: "Review", exact: true }).filter({ visible: true }).first().click({ timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(400);
    await dismiss(page);
  }
  await expect(panel(page)).toBeVisible();
  await page.waitForTimeout(300);
}

async function sections(page: Page, want: string[]): Promise<void> {
  for (const n of ["History", "Layers", "Reselect", "Histogram", "Combine"]) {
    if ((await toggle(page, n).getAttribute("aria-pressed")) === "true") await toggle(page, n).click();
  }
  for (const n of want) await toggle(page, n).click();
  await page.waitForTimeout(250);
}

/** The photo, then four layers and six squares through the real UI: History
 *  11 steps, Layers 5, Reselect 6. */
async function setup(page: Page, opts: { objects: boolean } = { objects: true }): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await blockExternalNetwork(page);
  await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(PNG);
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width"), { timeout: 60_000 }).toBe("1200");
  await resize(page, 1440, 900);
  await installAnnotationProbe(page);
  for (let i = 0; i < 4; i++) {
    await panel(page).getByRole("button", { name: "Add layer", exact: true }).click();
    await page.waitForTimeout(250);
  }
  if (!opts.objects) return;
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Shapes", exact: true }).first().click();
  await page.waitForTimeout(400);
  const at = (x: number, y: number) =>
    page.evaluate(([px, py]) => {
      const c = document.querySelector<HTMLCanvasElement>("canvas.main-canvas")!;
      const r = c.getBoundingClientRect();
      return { x: r.left + (px / c.width) * r.width, y: r.top + (py / c.height) * r.height };
    }, [x, y] as const);
  for (let i = 0; i < 6; i++) {
    const a = await at(60 + i * 180, 80);
    const b = await at(180 + i * 180, 200);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(250);
    const off = await at(600, 800);
    await page.mouse.click(off.x, off.y);
    await page.waitForTimeout(250);
  }
  await expect(panel(page).locator(".review-section-count")).toHaveText(["11", "6", "5"]);
}

type Sec = {
  key: string;
  top: number;
  bottom: number;
  h: number;
  headBottom: number;
  /** The section's floor token, resolved to px. */
  floor: number;
  /** content: scrollHeight, so it says only whether the list overflows.
   *  extent: how far its rows really reach (the last row's bottom, its margin
   *  and the list's bottom padding), which is what shows slack in a list with
   *  room. */
  list: { h: number; content: number; extent: number } | null;
  rows: number;
  whole: number;
  currentWhole: boolean | null;
  chart: number | null;
  strip: { top: number; bottom: number } | null;
  stripVisible: boolean;
};

const measure = (page: Page) =>
  page.evaluate(() => {
    const p = document.querySelector('aside[aria-label="Review"]')!;
    const body = p.querySelector<HTMLElement>("[data-review-body]")!;
    const secs = [...p.querySelectorAll<HTMLElement>("section.review-section")].map((s) => {
      const b = s.getBoundingClientRect();
      const list = s.querySelector<HTMLElement>(":scope > .history-list");
      const lb = list?.getBoundingClientRect();
      const rows = list ? [...list.querySelectorAll<HTMLElement>(":scope > .full-width-badge")] : [];
      const inView = (el: Element) => {
        const r = el.getBoundingClientRect();
        return !!lb && r.top >= lb.top - 1 && r.bottom <= lb.bottom + 1;
      };
      const current = list?.querySelector('[aria-current="step"]');
      const chart = s.querySelector("canvas")?.parentElement?.getBoundingClientRect();
      const strip = s.querySelector(".combine-mode")?.getBoundingClientRect();
      const coverage = s.querySelector('[data-testid="combine-coverage"]')?.getBoundingClientRect();
      return {
        key: s.dataset.section!,
        top: b.top,
        bottom: b.bottom,
        h: b.height,
        headBottom: s.querySelector(".review-section-head")!.getBoundingClientRect().bottom,
        floor: (() => {
          // Out of the grid's flow (absolute), so it takes no track.
          const probe = document.createElement("div");
          probe.style.cssText = `position:absolute;visibility:hidden;height:var(--review-floor-${s.dataset.section})`;
          body.appendChild(probe);
          const f = probe.getBoundingClientRect().height;
          probe.remove();
          return f;
        })(),
        list: list
          ? {
              h: list.clientHeight,
              content: list.scrollHeight,
              extent: list.lastElementChild
                ? Math.ceil(
                    list.lastElementChild.getBoundingClientRect().bottom -
                      lb!.top +
                      list.scrollTop +
                      parseFloat(getComputedStyle(list.lastElementChild).marginBottom) +
                      parseFloat(getComputedStyle(list).paddingBottom),
                  )
                : 0,
            }
          : null,
        rows: rows.length,
        whole: rows.filter(inView).length,
        currentWhole: current ? inView(current) : null,
        chart: chart ? chart.height : null,
        strip: strip ? { top: strip.top, bottom: strip.bottom } : null,
        stripVisible: !!strip && !!coverage && coverage.bottom <= b.bottom + 1 && strip.top >= b.top,
      };
    });
    return { secs, bodyH: body.clientHeight, overflow: body.scrollHeight - body.clientHeight, bodyTop: body.getBoundingClientRect().top };
  });

test("each open section keeps a usable floor, and the rest goes where the content is", async ({ page }) => {
  await setup(page);
  // [w, h, dock?]
  const SIZES: [number, number][] = [
    [1440, 600], [1280, 650], [1366, 768], [1440, 900], [1440, 1200], [1080, 1920],
    [1200, 800], [1001, 768], [1000, 768], [960, 1080], [800, 1200], [800, 650], [1000, 640],
  ];
  for (const [w, h] of SIZES) {
    await resize(page, w, h);
    const at = `${w}×${h}`;

    // ── History, Reselect, Layers: the three that open first. They fit at
    // every size, the shortest dock included: no body scroll.
    await sections(page, ["History", "Layers", "Reselect"]);
    let m = await measure(page);
    expect(m.secs.map((s) => s.key), at).toEqual(["history", "reselect", "layers"]);
    expect(m.overflow, `${at}: the default three fit`).toBeLessThanOrEqual(1);
    const [hist, rese, lay] = m.secs;
    expect(hist.whole, `${at}: History shows a row and its current step`).toBeGreaterThanOrEqual(1);
    expect(hist.currentWhole, `${at}: the current step is whole in view`).toBe(true);
    expect(rese.whole, `${at}: two whole Reselect rows`).toBeGreaterThanOrEqual(2);
    expect(lay.whole, `${at}: the selected layer and one more`).toBeGreaterThanOrEqual(2);
    // Demand, not thirds: a section never holds more than its content while
    // another one is cut short.
    const cut = m.secs.some((s) => s.list && s.list.content > s.list.h + 1);
    for (const s of m.secs) {
      if (!s.list) continue;
      if (cut) expect(s.list.h, `${at}: ${s.key} holds no slack while another scrolls`).toBeLessThanOrEqual(s.list.extent + 1);
      // And with room to spare, a section above its floor is only as tall as
      // its rows: the room left over stays below the last section.
      else if (s.h > s.floor + 1) expect(s.list.h, `${at}: ${s.key} is stretched past its rows`).toBeLessThanOrEqual(s.list.extent + 1);
    }
    if (w >= 1080 && h >= 1200) expect(hist.whole, `${at}: all 11 steps`).toBe(11);

    // ── Histogram for Reselect: the chart keeps its 9rem.
    await sections(page, ["History", "Layers", "Histogram"]);
    m = await measure(page);
    const chart = m.secs.find((s) => s.key === "histogram")!;
    expect(chart.chart!, `${at}: the chart keeps 9rem`).toBeGreaterThanOrEqual(143);

    // ── Combine: the strip and its readout are whole, and a row under them.
    await sections(page, ["History", "Layers", "Combine"]);
    m = await measure(page);
    const comb = m.secs.find((s) => s.key === "combine")!;
    expect(comb.stripVisible, `${at}: Combine's mode strip and readout`).toBe(true);
    expect(comb.whole, `${at}: a whole Combine row`).toBeGreaterThanOrEqual(1);

    // ── Short: when the floors do not fit, the body scrolls and the last
    // section is reachable whole. Nothing was closed to make room.
    if (m.overflow > 1) {
      await panel(page).locator("[data-review-body]").evaluate((b) => (b.scrollTop = b.scrollHeight));
      const end = await measure(page);
      const last = end.secs.at(-1)!;
      expect(last.bottom, `${at}: the last section scrolls into view`).toBeLessThanOrEqual(end.bodyTop + end.bodyH + 1);
      await panel(page).locator("[data-review-body]").evaluate((b) => (b.scrollTop = 0));
    }
    for (const n of ["History", "Layers", "Combine"]) await expect(toggle(page, n), `${at}: ${n} still open`).toHaveAttribute("aria-pressed", "true");
  }

  // The open toggles read as open in both themes: the raised pill and a rule
  // under the glyph.
  await sections(page, ["History", "Layers", "Reselect"]);
  for (const dark of [true, false]) {
    await page.evaluate((d) => document.documentElement.classList.toggle("dark", d), dark);
    const shadow = await toggle(page, "Layers").evaluate((b) => getComputedStyle(b).boxShadow);
    const off = await toggle(page, "Histogram").evaluate((b) => getComputedStyle(b).boxShadow);
    expect(shadow, dark ? "dark" : "light").toContain("inset");
    expect(off).not.toContain("inset");
  }
});

test("a resize is layout only: same elements, same open sections, focus and state kept", async ({ page }) => {
  await setup(page);
  await resize(page, 1440, 900);
  await sections(page, ["History", "Layers", "Histogram"]);
  // Luma, so a reflow that remounted the chart would show RGB again.
  await panel(page).getByRole("radio", { name: "Luma" }).click();

  const tag = () =>
    page.evaluate(() => {
      const p = document.querySelector('aside[aria-label="Review"]')!;
      p.querySelectorAll<HTMLElement>("section.review-section, section.review-section .full-width-badge, canvas").forEach((el, i) => (el.dataset.e2eTag = String(i)));
      return p.querySelectorAll("[data-e2e-tag]").length;
    });
  const untagged = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('aside[aria-label="Review"] section.review-section, aside[aria-label="Review"] section.review-section .full-width-badge, aside[aria-label="Review"] canvas')].filter((e) => !e.dataset.e2eTag).length,
    );
  const engine = () =>
    page.evaluate(async () => ({
      undo: await window.__annotationTool.undo_count(),
      layers: await window.__annotationTool.get_layers(),
      shapes: await window.__annotationTool.get_shape_annotations(),
    }));

  const tagged = await tag();
  expect(tagged).toBeGreaterThan(10);
  const before = await engine();
  const activeName = () => panel(page).locator(".layer-active .layer-name").textContent();
  const active = await activeName();

  // Wide → short → dock → tall, with the opacity slider focused.
  const slider = panel(page).getByRole("slider", { name: /opacity/ });
  await slider.focus();
  for (const [w, h] of [[1440, 600], [1280, 650], [1440, 1200], [1440, 900]] as const) {
    await resize(page, w, h);
    await expect(slider, `${w}×${h}: the slider keeps focus`).toBeFocused();
  }
  // Mid-rename: the draft and the caret survive the resize.
  await panel(page).locator(".layer-active .layer-name").dblclick();
  const input = panel(page).locator(".layer-rename-input");
  await input.fill("Kept through a resize");
  for (const [w, h] of [[1440, 600], [1366, 768]] as const) {
    await resize(page, w, h);
    await expect(input, `${w}×${h}: rename keeps focus`).toBeFocused();
    await expect(input).toHaveValue("Kept through a resize");
  }
  await page.keyboard.press("Escape"); // cancel: the rename was the probe, not the point

  expect(await untagged(), "no section, row or chart remounted").toBe(0);
  for (const n of ["History", "Layers", "Histogram"]) await expect(toggle(page, n)).toHaveAttribute("aria-pressed", "true");
  for (const n of ["Reselect", "Combine"]) await expect(toggle(page, n)).toHaveAttribute("aria-pressed", "false");
  await expect(panel(page).getByRole("radio", { name: "Luma" })).toHaveAttribute("aria-checked", "true");
  expect(await activeName()).toBe(active);
  expect(await engine(), "no Undo step, no layer or shape change").toEqual(before);

  // History's current step stays in view as its section shrinks.
  await sections(page, ["History", "Layers", "Combine"]);
  for (const [w, h] of [[1440, 1200], [1000, 640], [1440, 600]] as const) {
    await resize(page, w, h);
    const m = await measure(page);
    expect(m.secs[0].currentWhole, `${w}×${h}: the current step`).toBe(true);
  }
});

test("empty sections take only their message, and the toggle rules are unchanged", async ({ page }) => {
  await setup(page, { objects: false });
  await resize(page, 1000, 640);
  await sections(page, ["History", "Layers", "Reselect"]);
  const m = await measure(page);
  const rese = m.secs.find((s) => s.key === "reselect")!;
  // Head (40) and its one-line message, and the space went to the others.
  expect(rese.h, "the empty Reselect").toBeLessThan(120);
  expect(m.overflow).toBeLessThanOrEqual(1);
  // Layers takes what Reselect did not need: more than its floor (173).
  const lay = m.secs.find((s) => s.key === "layers")!;
  expect(lay.h, "Layers over its floor").toBeGreaterThan(174);

  // A fourth toggle evicts Reselect; closing one frees a slot.
  await toggle(page, "Histogram").click();
  await expect(toggle(page, "Reselect")).toHaveAttribute("aria-pressed", "false");
  await toggle(page, "Layers").click();
  await toggle(page, "Combine").click();
  for (const [n, on] of [["History", "true"], ["Histogram", "true"], ["Combine", "true"], ["Layers", "false"], ["Reselect", "false"]] as const) {
    await expect(toggle(page, n), n).toHaveAttribute("aria-pressed", on);
  }
  // Nothing open: the message, no section.
  await sections(page, []);
  await expect(panel(page).getByText("Toggle a section above")).toBeVisible();
});
