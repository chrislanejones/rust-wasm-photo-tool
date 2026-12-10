import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// Closeout (12-10-2026): a panel's commit sits at the foot when there is room
// (ADR-056 amendment, docs/06.1 §12.14).
//
// In a tall window (1440×1200, a regular or comfortable body) every eligible
// panel's `PanelFoot` touches the body's floor, the body does not scroll, and
// the panel did not step down to compact to get there. In a short window
// (1440×600, compact) the same foot sits right after the panel's last
// control, and scrolling reaches it. Normal flow both ways: no `fixed`, no
// `sticky`, and the foot is a child of the one scrolling body.
//
// The "Scroll for more" cue must be gone when nothing is hidden: once the
// commit sits on the floor, a cue left over from the slide-in covers it.
//
// Batch › Rename is in the list on purpose: TextField's row-shaped `flex-1`
// once took the spare height inside the foot's column and stepped the whole
// panel down to compact at 1080 tall.
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURES = [join(__dirname, "fixtures", "checker.png"), join(__dirname, "fixtures", "sky-building.png")];

const FOOT_TILES: [chapter: string, tile: string][] = [
  ["Enhance", "Resize & Compress"],
  ["Enhance", "Levels"],
  ["Edit", "Crop"],
  ["Edit", "Perspective"],
  ["Edit", "Canvas Size"],
  ["Batch", "Logo"],
  ["Batch", "Text"],
  ["Batch", "Crop"],
  ["Batch", "Resize & Compress"],
  ["Batch", "Rename"],
  ["Batch", "Redact"],
  ["Batch", "Strip info"],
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

const body = (page: Page) => page.locator("[data-tools-body]");

async function tile(page: Page, chap: string, name: string): Promise<void> {
  const row = page.getByRole("toolbar", { name: `${chap} sub-tools` });
  if (!(await row.isVisible().catch(() => false))) {
    await page.getByRole("button", { name: chap, exact: true }).first().click();
  }
  await expect(row).toBeVisible();
  await row.getByRole("button", { name, exact: true }).click();
  await expect(page.locator("[data-panel-foot]")).toHaveCount(1);
  // The panel's slide-in has finished: the foot holds still across two
  // frames (a moving row is not a placed one; a loading pulse elsewhere on
  // the page never stops, so "no animations" cannot be the test)...
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<boolean>((done) => {
            const top = () => document.querySelector("[data-panel-foot]")?.getBoundingClientRect().top ?? NaN;
            const a = top();
            requestAnimationFrame(() => requestAnimationFrame(() => done(Math.abs(top() - a) < 0.5)));
          }),
      ),
    )
    .toBe(true);
  // ...and the fit check's window is closed: the band is final.
  await expect(body(page)).toHaveAttribute("data-fit-settling", "false");
}

/** Where the foot sits against the body's floor and its previous sibling. */
const footGeometry = (page: Page) =>
  page.evaluate(() => {
    const b = document.querySelector<HTMLElement>("[data-tools-body]")!;
    const foot = b.querySelector<HTMLElement>("[data-panel-foot]")!;
    const br = b.getBoundingClientRect();
    const floor = br.top + b.clientHeight - parseFloat(getComputedStyle(b).paddingBottom);
    // The nearest box above the foot in its own column.
    let prev: Element | null = foot.previousElementSibling;
    for (let el: HTMLElement | null = foot; !prev && el && el !== b; el = el.parentElement) prev = el.previousElementSibling;
    const fr = foot.getBoundingClientRect();
    const position = getComputedStyle(foot).position;
    return {
      density: b.dataset.measuredDensity,
      capped: b.dataset.fitCapped,
      overflows: b.scrollHeight > b.clientHeight + 1,
      toFloor: Math.round((floor - fr.bottom) * 10) / 10,
      fromPrev: prev ? Math.round(fr.top - prev.getBoundingClientRect().bottom) : null,
      position,
      inBody: b.contains(foot),
    };
  });

test.beforeEach(async ({ page }) => {
  await blockExternalNetwork(page);
  await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.setViewportSize({ width: 1440, height: 1200 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURES);
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
  const notice = page.getByRole("button", { name: "Continue", exact: true });
  if (await notice.isVisible().catch(() => false)) await notice.click();
});

test("tall window: every eligible commit sits on the body's floor, in normal flow, without stepping down", async ({ page }) => {
  const rows: string[] = [];
  for (const [chap, name] of FOOT_TILES) {
    await tile(page, chap, name);
    const g = await footGeometry(page);
    rows.push(`${chap} › ${name}: ${JSON.stringify(g)}`);
    expect(g.density, `${name}: band`).toMatch(/^(regular|comfortable)$/);
    expect(g.capped, `${name}: did not step down`).toBe("false");
    expect(g.overflows, `${name}: no scroll`).toBe(false);
    expect(Math.abs(g.toFloor), `${name}: on the floor`).toBeLessThanOrEqual(1.5);
    expect(g.position, `${name}: normal flow`).toBe("static");
    expect(g.inBody).toBe(true);
    // Nothing is hidden, so no "Scroll for more" cue: a stale one sat on the
    // floor-anchored Run button and ate its clicks (useScrollMore, 12-10-2026).
    await expect(page.getByTitle("Scroll for more"), `${name}: no stale cue`).toHaveCount(0);
  }
  console.log(rows.join("\n"));
});

test("short window: the same commits follow their last control and are reached by scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 600 });
  const rows: string[] = [];
  for (const [chap, name] of FOOT_TILES) {
    await tile(page, chap, name);
    const g = await footGeometry(page);
    rows.push(`${chap} › ${name}: ${JSON.stringify(g)}`);
    expect(g.density, `${name}: band`).toBe("compact");
    // Inline: the panel's own gap above it (12px compact rhythm), no more.
    expect(g.fromPrev, `${name}: right after its controls`).not.toBeNull();
    expect(g.fromPrev!, `${name}: right after its controls`).toBeLessThanOrEqual(16);
    expect(g.position, `${name}: normal flow`).toBe("static");
    // Scroll the one scrolling body to its end: the foot, last, is in view.
    await body(page).evaluate((b) => (b.scrollTop = b.scrollHeight));
    await expect(page.locator("[data-panel-foot]"), `${name}: reachable`).toBeInViewport();
  }
  console.log(rows.join("\n"));
});
