import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";

// /design-system (UI Night 21). Run against the production build:
//   pnpm -C marketing run build && pnpm -C marketing exec playwright test
// SHOTS=<dir> also writes screenshots at 1440, 960 and 390 wide.

async function go(page: Page, path = "/design-system") {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1, name: "Design System" })).toBeVisible();
}

test("direct load and refresh both render the page", async ({ page }) => {
  await go(page);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Design System" })).toBeVisible();
  expect(await page.title()).toContain("Design System");
});

test("Learn → Design System navigates, and the feature panel follows hover", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Primary" });
  // Learn opens on hover (a click on an open menu closes it again).
  await nav.getByRole("button", { name: "Learn" }).hover();
  const card = page.locator(".nav-mega__learn-grid").getByRole("link", { name: /Design System/ });
  await card.hover();
  // The feature panel swaps to the hovered page's lines.
  await expect(page.locator(".nav-mega__learn .nav-mega__feat")).toContainText("How the editor looks and behaves");
  // Nine cards: five on the first row, four on the second (the ninth is the
  // .ihorse project file's page).
  const tops = await page.locator(".nav-mega__learn-grid > a").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(tops.length).toBe(9);
  expect(tops.filter((t) => t === tops[0]).length, "five on the first row").toBe(5);
  await card.click();
  await expect(page).toHaveURL(/\/design-system$/);
  await expect(page.getByRole("heading", { level: 1, name: "Design System" })).toBeVisible();
});

test("the phone menu has it, and it works", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("link", { name: /Design System/ }).first().click();
  await expect(page).toHaveURL(/\/design-system$/);
});

test("the Command Palette finds it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: /Search this site/ }).click();
  const input = page.getByPlaceholder("Search pages, sections, source…");
  await input.fill("design system");
  await expect(page.getByRole("option", { name: /^Design System/ })).toBeVisible();
  await input.press("Enter");
  await expect(page).toHaveURL(/\/design-system$/);
});

test("two tabs: Editor opens first, Marketing switches the panel, arrows move between them", async ({ page }) => {
  await go(page);
  const editor = page.getByRole("tab", { name: /Image Horse Editor/ });
  const marketing = page.getByRole("tab", { name: /Image Horse Marketing/ });
  await expect(editor).toHaveAttribute("aria-selected", "true");
  await expect(marketing).toHaveAttribute("aria-selected", "false");
  await expect(page.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "ds-tab-editor");
  await marketing.click();
  await expect(marketing).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "ds-tab-marketing");
  await expect(page).toHaveURL(/#marketing$/);
  await expect(page.getByRole("heading", { level: 2, name: "Motion" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Loading and interaction states" })).toBeHidden();
  // Arrow keys move the selection and the focus together.
  await page.keyboard.press("ArrowLeft");
  await expect(editor).toBeFocused();
  await expect(editor).toHaveAttribute("aria-selected", "true");
});

test("the two tabs are one even row, like the Trail Log's tiles", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page);
  const boxes = await page.getByRole("tab").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) })));
  expect(boxes).toHaveLength(2);
  expect(boxes[0].top).toBe(boxes[1].top);
  expect(Math.abs(boxes[0].w - boxes[1].w)).toBeLessThanOrEqual(1);
  expect(boxes[0].h).toBeGreaterThanOrEqual(44);
});

test("a link to a Marketing section opens the Marketing tab on it", async ({ page }) => {
  await page.goto("/design-system#m-color");
  await expect(page.getByRole("tab", { name: /Image Horse Marketing/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { level: 2, name: "Colors", exact: true })).toBeInViewport();
});

// #marketing and #editor name a TAB, not a section (qc-1113): the tab
// switched, but nothing on the page had that id, so the page stayed scrolled
// where it was (scrollY 3000 in the QC). Each tab's top now carries the id,
// and the one hash handler scrolls it in, on load and on an in-page change.
// "Top" = the tab's section bar, which must clear the floating nav (the
// scroll-margin lands it ~150px down) and sit near the top of the view.
const tabTop = (page: Page, tab: "editor" | "marketing") =>
  page.locator(`#ds-panel-${tab} .ds-topbar`).evaluate((el) => Math.round(el.getBoundingClientRect().top));

test("a fresh load of #marketing lands on the Marketing tab's top", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/design-system#marketing");
  await expect(page.getByRole("tab", { name: /Image Horse Marketing/ })).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => tabTop(page, "marketing")).toBeGreaterThan(100);
  await expect.poll(() => tabTop(page, "marketing")).toBeLessThan(220);
});

test("an in-page #marketing or #editor from lower down scrolls to that tab's top", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page);
  for (const tab of ["marketing", "editor"] as const) {
    await page.evaluate(() => window.scrollTo(0, 3000));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(3000);
    await page.evaluate((h) => { window.location.hash = h; }, tab);
    await expect(page.getByRole("tab", { name: tab === "marketing" ? /Image Horse Marketing/ : /Image Horse Editor/ }))
      .toHaveAttribute("aria-selected", "true");
    await expect.poll(() => tabTop(page, tab), { message: `#${tab}` }).toBeGreaterThan(100);
    await expect.poll(() => tabTop(page, tab), { message: `#${tab}` }).toBeLessThan(220);
  }
});

test("with Reduce Motion the in-page jump is instant, not smooth", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page);
  await page.evaluate(() => window.scrollTo(0, 3000));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(3000);
  // Two scroll readings one frame apart once the tab has switched: a smooth
  // scroll would still be moving.
  const [a, b] = await page.evaluate(async () => {
    window.location.hash = "marketing";
    const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));
    const panel = document.getElementById("ds-panel-marketing")!;
    for (let i = 0; i < 60 && panel.hidden; i++) await frame();
    await frame();
    await frame();
    const first = window.scrollY;
    await frame();
    return [first, window.scrollY];
  });
  expect(b).toBe(a);
  expect(a).toBeLessThan(3000);
  const top = await tabTop(page, "marketing");
  expect(top).toBeGreaterThan(100);
  expect(top).toBeLessThan(220);
});

test("the Marketing tab shows the site's real token values", async ({ page }) => {
  await page.goto("/design-system#marketing");
  const swatch = page.locator(".ds-swatch").filter({ hasText: "--color-accent-ink" });
  await expect(swatch).toContainText("oklch(15% 0.040 50)");
  // Ink is measured against the page background, and passes AA.
  const ink2 = page.locator("#ds-panel-marketing .ds-swatch").filter({ hasText: /--color-ink-2/ });
  const ratio = Number((await ink2.innerText()).match(/([\d.]+):1/)![1]);
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});

test("component cards line up across a row", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page);
  // The first row of Actions (Button, IconButton, and ToolButton when the
  // column is wide enough for three; beside the section index it holds two).
  // Button's picture wraps to two lines; the names under every card in the
  // row still share one line.
  const row = page.locator("#components .ds-comps").first().locator("> .ds-comp");
  const cardTops = await row.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  const perRow = cardTops.filter((t) => t === cardTops[0]).length;
  expect(perRow, "cards in the first row").toBeGreaterThanOrEqual(2);
  const read = (sel: string) => row.locator(sel).evaluateAll((els, n) => els.slice(0, n).map((e) => Math.round(e.getBoundingClientRect().top)), perRow);
  for (const sel of [".ds-comp__name", ".ds-comp__what", ".ds-comp__src", '.ds-ed[data-theme="dark"]']) {
    const tops = await read(sel);
    expect(tops, sel).toHaveLength(perRow);
    expect(new Set(tops).size, `${sel} tops ${tops.join(", ")}`).toBe(1);
  }
});

test("each tab ends with its Figma file and its source", async ({ page }) => {
  await go(page);
  const editor = page.locator("#ds-panel-editor .arch-coda");
  await expect(editor.getByRole("link", { name: /Open the Figma file/ })).toHaveAttribute("href", /figma\.com\/design\/FDdCTUAv9LPdVy5lHwCwtA/);
  await expect(editor.getByRole("link", { name: /Read the UI consistency doc/ })).toBeVisible();
  await page.getByRole("tab", { name: /Image Horse Marketing/ }).click();
  const site = page.locator("#ds-panel-marketing .arch-coda");
  await expect(site.getByRole("link", { name: /Open the Figma file/ })).toHaveAttribute("href", /figma\.com\/design\/u596SNiguDyjqlXObV2BZi/);
  await expect(site.getByRole("link", { name: /Read tokens\.css/ })).toBeVisible();
});

test("section links land on their sections", async ({ page }) => {
  await go(page);
  await page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: "Typography" }).click();
  await expect(page).toHaveURL(/#type$/);
  await expect(page.getByRole("heading", { level: 2, name: "Typography" })).toBeInViewport();
});

test("the specimens show the editor's real light and dark values, and the preview switches", async ({ page }) => {
  await go(page);
  const swatch = page.locator(".ds-swatch").filter({ hasText: "--bg-primary" });
  await expect(swatch).toContainText("#f3efe8");
  await expect(swatch).toContainText("#121212");
  const group = page.getByRole("radiogroup", { name: "Editor theme in the examples" });
  await group.getByRole("radio", { name: "Light" }).click();
  await expect(swatch).toContainText("#f3efe8");
  await expect(swatch).not.toContainText("#121212");
  await expect(page.locator('.ds-ed[data-theme="dark"]')).toHaveCount(0);
  const bg = await page.locator('.ds-ed[data-theme="light"]').first().evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg, "--bg-secondary, light").toBe("rgb(251, 249, 245)");
});

test("headings: one h1, and no level is skipped", async ({ page }) => {
  await go(page);
  const levels = await page.locator("main h1, main h2, main h3, main h4").evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
  expect(levels.filter((l) => l === 1)).toHaveLength(1);
  for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `heading ${i}`).toBeLessThanOrEqual(1);
});

test("Reduce Motion stops the skeleton shimmer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await go(page);
  const anim = await page.locator(".ds-skel").first().evaluate((el) => getComputedStyle(el, "::after").animationName);
  expect(anim).toBe("none");
});

test("a fast load never shows a skeleton", async ({ page }) => {
  await go(page);
  await page.getByRole("button", { name: "Load in 150 ms" }).click();
  await expect(page.locator("#states .ds-demo")).toContainText("No skeleton was shown.");
  await expect(page.locator(".ds-thumbs .ds-skel")).toHaveCount(0);
});

test("keyboard focus is visible on the page's controls", async ({ page }) => {
  await go(page);
  await page.getByRole("tab", { name: /Image Horse Editor/ }).focus();
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(outline).not.toBe("none");
});

test("body text has enough contrast", async ({ page }) => {
  await go(page);
  // WCAG AA, 4.5:1, for the page's own small text on its own background.
  const ratio = await page.locator(".ds-note").first().evaluate((el) => {
    const c = document.createElement("canvas").getContext("2d")!;
    const rgb = (css: string) => { c.fillStyle = css; c.fillRect(0, 0, 1, 1); return Array.from(c.getImageData(0, 0, 1, 1).data).slice(0, 3); };
    const lum = (v: number[]) => v.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
    let bgEl: Element | null = el;
    let bg = "rgba(0, 0, 0, 0)";
    while (bgEl && (bg = getComputedStyle(bgEl).backgroundColor) === "rgba(0, 0, 0, 0)") bgEl = bgEl.parentElement;
    const a = lum(rgb(getComputedStyle(el).color)), b = lum(rgb(bg));
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});

test("small text on a raised surface has enough contrast", async ({ page }) => {
  // Captions and swatch values sit on paper-2, where the faintest ink falls
  // just short of 4.5:1. Measured in the browser, on both tabs.
  const measure = (sel: string) => page.locator(sel).first().evaluate((el) => {
    const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const rgb = (css: string) => { c.clearRect(0, 0, 1, 1); c.fillStyle = css; c.fillRect(0, 0, 1, 1); return Array.from(c.getImageData(0, 0, 1, 1).data).slice(0, 3); };
    const lum = (v: number[]) => v.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
    let bgEl: Element | null = el;
    let bg = "rgba(0, 0, 0, 0)";
    while (bgEl && (bg = getComputedStyle(bgEl).backgroundColor) === "rgba(0, 0, 0, 0)") bgEl = bgEl.parentElement;
    const a = lum(rgb(getComputedStyle(el).color)), b = lum(rgb(bg));
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  await page.goto("/design-system#marketing");
  for (const sel of ["#ds-panel-marketing .ds-live__cap", "#ds-panel-marketing .ds-swatch__vals"]) {
    expect(await measure(sel), sel).toBeGreaterThanOrEqual(4.5);
  }
  await go(page);
  for (const sel of ["#ds-panel-editor .ds-card__meta", "#ds-panel-editor .ds-swatch__vals"]) {
    expect(await measure(sel), sel).toBeGreaterThanOrEqual(4.5);
  }
});

// ── Day 1 companion: grouped index, panel patterns, short windows ────────

const NEW_ANCHORS = ["panel-anatomy", "panel-density", "short-window-layouts", "enhance-panels", "select-panels", "create-panels", "create-short-windows", "edit-panels", "edit-short-windows", "batch-panels", "top-bar", "number-fields", "known-gaps"];
const OLD_ANCHORS = ["principles", "color", "components", "states", "context-menus", "a11y"];

test("every new and old Editor anchor opens the Editor tab and clears the floating nav", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const id of [...NEW_ANCHORS, ...OLD_ANCHORS]) {
    await page.goto(`/design-system#${id}`);
    await expect(page.getByRole("tab", { name: /Image Horse Editor/ }), id).toHaveAttribute("aria-selected", "true");
    const target = page.locator(`#${id}`);
    await expect(target, id).toBeInViewport();
    // The nav floats ~94–134px down; scroll-margin must land the target below it.
    await expect.poll(() => target.evaluate((el) => Math.round(el.getBoundingClientRect().top)), { message: id }).toBeGreaterThan(100);
  }
});

test("the index is grouped, and on a wide window it is an open sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page);
  const nav = page.locator("#ds-panel-editor").getByRole("navigation", { name: "On this page" });
  await expect(nav.locator(".ds-index__label")).toHaveText(["Foundations", "Components", "Panel patterns", "Guidelines"]);
  for (const g of ["Foundations", "Components", "Panel patterns", "Guidelines"]) await expect(nav.getByRole("list", { name: g })).toBeVisible();
  await expect(nav.locator("details")).toHaveAttribute("open", "");
  await expect(nav.locator("summary")).toBeHidden();
  for (const name of ["Panel anatomy", "Density and sizing", "Adaptive density & short windows", "Enhance chapter", "Select chapter", "Top bar"]) {
    await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
  }
  // It stays in view while the page scrolls (sticky on a tall, wide window).
  await page.locator("#enhance-panels").scrollIntoViewIfNeeded();
  await expect(nav.getByRole("link", { name: "Enhance chapter", exact: true })).toBeInViewport();
});

test("the index highlights where you are without writing the hash", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page);
  await page.locator("#short-window-layouts").evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 140));
  const link = page.locator("#ds-panel-editor").getByRole("navigation", { name: "On this page" }).getByRole("link", { name: "Adaptive density & short windows" });
  await expect(link).toHaveAttribute("aria-current", "location");
  expect(new URL(page.url()).hash).toBe("");
});

test("on a phone the index is a closed disclosure that closes again after a jump", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await go(page);
  const nav = page.locator("#ds-panel-editor").getByRole("navigation", { name: "On this page" });
  const summary = nav.locator("summary");
  await expect(summary).toBeVisible();
  await expect(nav.locator("details")).not.toHaveAttribute("open", "");
  await summary.click();
  await expect(nav.locator("details")).toHaveAttribute("open", "");
  await nav.getByRole("link", { name: "Enhance chapter" }).click();
  await expect(page).toHaveURL(/#enhance-panels$/);
  await expect(nav.locator("details")).not.toHaveAttribute("open", "");
  await expect(page.getByRole("heading", { level: 2, name: "Enhance chapter" })).toBeInViewport();
});

test("back and forward walk the section jumps; a tab switch adds no entry", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page);
  const nav = page.locator("#ds-panel-editor").getByRole("navigation", { name: "On this page" });
  await nav.getByRole("link", { name: "Panel anatomy" }).click();
  await expect(page).toHaveURL(/#panel-anatomy$/);
  await nav.getByRole("link", { name: "Contextual right-click menus" }).click();
  await expect(page).toHaveURL(/#context-menus$/);
  await page.goBack();
  await expect(page).toHaveURL(/#panel-anatomy$/);
  await expect(page.locator("#panel-anatomy")).toBeInViewport();
  await page.goForward();
  await expect(page).toHaveURL(/#context-menus$/);
  await expect(page.locator("#context-menus")).toBeInViewport();
  // Picking a tab replaces the entry (it is shareable, not a step): Back from
  // the Marketing tab returns to the jump before it, on the Editor tab.
  await page.getByRole("tab", { name: /Image Horse Marketing/ }).click();
  await expect(page).toHaveURL(/#marketing$/);
  await page.goBack();
  await expect(page).toHaveURL(/#panel-anatomy$/);
  await expect(page.getByRole("tab", { name: /Image Horse Editor/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#panel-anatomy")).toBeInViewport();
});

test("no sideways scroll at wide, short and phone sizes, on both tabs", async ({ page }) => {
  for (const [w, h] of [[1440, 900], [1280, 650], [390, 844]] as const) {
    await page.setViewportSize({ width: w, height: h });
    for (const path of ["/design-system", "/design-system#marketing"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle").catch(() => {});
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(sw, `${w}×${h} ${path}`).toBeLessThanOrEqual(cw);
    }
  }
});

test("the Enhance chapter draws all five tools, each with its states, in both themes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/design-system#enhance-panels");
  const sec = page.locator("#enhance-panels");
  await expect(sec.getByText("Shipped in v9.97 · drawn with v9.98's presets rule").first()).toBeVisible();
  const tools = sec.getByRole("radiogroup", { name: "Tool" }).getByRole("radio");
  await expect(tools).toHaveText(["Resize & Compress", "Adjustments", "Levels", "Presets", "AI"]);
  for (const name of ["Resize & Compress", "Adjustments", "Levels", "Presets", "AI"]) {
    await sec.getByRole("radiogroup", { name: "Tool" }).getByRole("radio", { name, exact: true }).click();
    await expect(sec.getByRole("heading", { level: 3, name, exact: true })).toBeVisible();
    // "Both" preview: one light and one dark drawing, each at the card's true 260px.
    const cards = sec.locator(".ds-ed .ds-pp-card");
    await expect(cards).toHaveCount(2);
    for (const w of await cards.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)))) expect(w, name).toBe(260);
    const states = sec.getByRole("radiogroup", { name: "State" }).getByRole("radio");
    const n = await states.count();
    expect(n, name).toBeGreaterThanOrEqual(2);
    await states.nth(n - 1).click();
    await expect(states.nth(n - 1)).toHaveAttribute("aria-checked", "true");
  }
  // Arrow keys move the tool picker like a radio group.
  const first = sec.getByRole("radiogroup", { name: "Tool" }).getByRole("radio", { name: "Resize & Compress" });
  await first.click();
  await page.keyboard.press("ArrowRight");
  await expect(sec.getByRole("radiogroup", { name: "Tool" }).getByRole("radio", { name: "Adjustments" })).toBeFocused();
  // The theme preview applies here too.
  await page.getByRole("radiogroup", { name: "Editor theme in the examples" }).getByRole("radio", { name: "Dark" }).click();
  await expect(sec.locator('.ds-ed[data-theme="light"]')).toHaveCount(0);
  await expect(sec.locator('.ds-ed[data-theme="dark"]')).toHaveCount(1);
});

test("the Select chapter draws all six tiles and their states, in both themes, and says what is measured", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/design-system#select-panels");
  const sec = page.locator("#select-panels");
  await expect(sec.getByText("Shipped in v9.97 · drawn with v9.98's presets rule").first()).toBeVisible();
  await expect(sec.getByText(/simulated examples/)).toBeVisible();
  const tiles = sec.getByRole("radiogroup", { name: "Select tile" });
  const names = ["Magic Wand", "Edge-aware", "Magnetic Lasso", "Color Range", "Rectangle", "Ellipse"];
  await expect(tiles.getByRole("radio")).toHaveText(names);
  const states = sec.getByRole("radiogroup", { name: "Select state" });
  await expect(states.getByRole("radio")).toHaveText(["Nothing selected", "Selected", "Refine open", "Preview, Refine closed", "Refining", "PatchMatch off", "No image"]);
  const cards = sec.locator(".ds-ed .ds-pp-card");
  for (const name of names) {
    await tiles.getByRole("radio", { name, exact: true }).click();
    await expect(sec.getByRole("heading", { level: 3, name, exact: true })).toBeVisible();
    await expect(cards).toHaveCount(2);
    for (const w of await cards.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)))) expect(w, name).toBe(260);
    // Only the tiles that use Tolerance draw it; the others draw their gesture line.
    const rows = await cards.first().locator(".ds-crow__label").allTextContents();
    expect(rows.includes("Tolerance"), name).toBe(["Magic Wand", "Edge-aware", "Color Range"].includes(name));
    expect(rows.includes("Edge threshold"), name).toBe(name === "Edge-aware");
  }
  // Six actions, three destructive; PatchMatch off drops Remove.
  await states.getByRole("radio", { name: "Selected", exact: true }).click();
  await expect(cards.first().locator(".ds-pp-acts .ds-pp-tile")).toHaveText(["All", "Deselect", "Copy", "Cut", "Delete", "Remove"]);
  await expect(cards.first().locator(".ds-pp-acts .is-danger")).toHaveText(["Cut", "Delete", "Remove"]);
  await states.getByRole("radio", { name: "PatchMatch off" }).click();
  await expect(cards.first().locator(".ds-pp-acts .ds-pp-tile")).toHaveCount(5);
  // Closed Refine says why; open Refine shows Clean Up, the five operations and Apply.
  await states.getByRole("radio", { name: "Preview, Refine closed" }).click();
  await expect(cards.first().locator(".ds-pp-disc__sum")).toHaveText("Preview not applied");
  await states.getByRole("radio", { name: "Refine open" }).click();
  await expect(cards.first().locator(".ds-pp-segs > span")).toHaveCount(5);
  await expect(cards.first().getByText("Clean Up")).toBeVisible();
  // The measured table: a row per window, apart from the drawings.
  await expect(sec.locator("table tbody tr")).toHaveCount(5);
  await expect(sec.getByText(/Combine/).first()).toBeVisible();
});

test("the Create chapter draws every Create tile and its states, in both themes, and says what is measured", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/design-system#create-panels");
  const sec = page.locator("#create-panels");
  await expect(sec.getByText("Shipped in v9.97 · drawn with v9.98's presets rule").first()).toBeVisible();
  await expect(sec.getByText(/simulated examples/)).toBeVisible();
  const tiles = sec.getByRole("radiogroup", { name: "Create tile" });
  const names = [
    "Brush", "Pen", "Clone Stamp", "Blur Brush", "Eraser", "Magic Eraser", "Text", "OCR", "Shapes", "Pins",
    "Arrows & Diagram Shapes", "Select objects", "Emoji", "Stamps",
  ];
  await expect(tiles.getByRole("radio")).toHaveText(names);
  const states = sec.getByRole("radiogroup", { name: "Create state" });
  // The tile gallery's drawing; the section's other specimens sit below it.
  const cards = sec.locator(".ds-pp-gallery .ds-ed .ds-pp-card");
  for (const name of names) {
    await tiles.getByRole("radio", { name, exact: true }).click();
    await expect(sec.getByRole("heading", { level: 3, name, exact: true })).toBeVisible();
    for (const s of await states.getByRole("radio").allTextContents()) {
      await states.getByRole("radio", { name: s, exact: true }).click();
      await expect(cards).toHaveCount(2);
      for (const w of await cards.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)))) expect(w, `${name} · ${s}`).toBe(260);
      expect(await cards.first().locator(".ds-pp-head span").first().textContent(), `${name} · ${s}`).toBe(name);
      // Nothing in a drawing spills sideways out of its card.
      expect(await cards.first().evaluate((el) => el.scrollWidth <= el.clientWidth + 1), `${name} · ${s}`).toBe(true);
    }
  }
  // The brushes under the presets rule (12-10-2026): compact is one cluster
  // and the Stabilizer, no presets; tall puts each slider's presets over it.
  await tiles.getByRole("radio", { name: "Brush", exact: true }).click();
  await states.getByRole("radio", { name: "Laptop or shorter: no presets", exact: true }).click();
  await expect(cards.first().locator(".ds-cluster .ds-crow__label")).toHaveText(["Brush Size", "Opacity", "Hardness"]);
  await expect(cards.first().getByText("Stroke Stabilizer")).toBeVisible();
  await expect(cards.first().locator(".ds-pp-presets__row")).toHaveCount(0);
  await states.getByRole("radio", { name: "Tall: presets over each track", exact: true }).click();
  await expect(cards.first().locator(".ds-pp-roomy .ds-ctl .ds-t-label")).toHaveText(["Brush Size", "Opacity", "Hardness"]);
  await expect(cards.first().locator(".ds-pp-roomy .ds-pp-presets__row")).toHaveCount(3);
  // The measured tables: one row per state, and the short-window table.
  await expect(sec.locator("table").first().locator("tbody tr")).toHaveCount(17);
  await expect(sec.locator("#create-short-windows")).toBeVisible();
});

test("the Batch chapter draws all eight tiles, says which photos each run takes, and keeps measured apart", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/design-system#batch-panels");
  const sec = page.locator("#batch-panels");
  await expect(sec.getByText("Shipped in v9.97 · drawn with v9.98's presets rule").first()).toBeVisible();
  await expect(sec.getByText(/simulated examples/)).toBeVisible();
  const tiles = sec.getByRole("radiogroup", { name: "Batch tile" });
  const names = ["Logo", "Text", "Crop", "Rename", "AI Rename", "Strip info", "Resize & Compress", "Redact"];
  await expect(tiles.getByRole("radio")).toHaveText(names);
  const states = sec.getByRole("radiogroup", { name: "Batch state" });
  const cards = sec.locator(".ds-ed .ds-pp-card");
  for (const name of names) {
    await tiles.getByRole("radio", { name, exact: true }).click();
    await expect(sec.getByRole("heading", { level: 3, name, exact: true })).toBeVisible();
    // Both themes, at the card's true width, with Main | Exceptions on top.
    await expect(cards).toHaveCount(2);
    for (const w of await cards.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)))) expect(w, name).toBe(260);
    await expect(cards.first().locator(".ds-bt-groups > span")).toHaveCount(2);
    // No Exceptions: no scope line. With them: the editor's own sentence.
    await expect(cards.first().locator(".ds-bt-scope"), name).toHaveCount(0);
    await states.getByRole("radio", { name: "With Exceptions" }).click();
    const both = ["Crop", "Strip info", "Resize & Compress", "Redact"].includes(name);
    await expect(cards.first().locator(".ds-bt-scope"), name).toHaveText(both ? /^One pass: Main 3 and Exceptions 2/ : /^Main only: 3 of 5 photos/);
  }
  // Strip info: the warning is always there, and it asks first.
  await tiles.getByRole("radio", { name: "Strip info" }).click();
  await states.getByRole("radio", { name: "Idle" }).click();
  await expect(cards.first().locator(".ds-bt-warn")).toContainText("no undo");
  await states.getByRole("radio", { name: "Asking first" }).click();
  await expect(cards.first().locator(".ds-bt-dialog")).toContainText("orientation tag");
  // Resize: the results are counted and say what was kept.
  await tiles.getByRole("radio", { name: "Resize & Compress" }).click();
  await states.getByRole("radio", { name: "Results" }).click();
  await expect(cards.first().locator(".ds-bt-summary")).toContainText("kept (would have grown)");
  // The scope table, then the two measured tables.
  await expect(sec.locator("table")).toHaveCount(3);
  await expect(sec.locator("table").nth(1).locator("tbody tr")).toHaveCount(8);
  await expect(sec.locator("table").nth(2).locator("tbody tr")).toHaveCount(4);
  await expect(sec.getByText(/runs from the Batch panel/)).toBeVisible();
});

test("the Edit chapter draws all ten tiles and their states, in both themes, and says what is measured", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/design-system#edit-panels");
  const sec = page.locator("#edit-panels");
  await expect(sec.getByText("Shipped in v9.97 · drawn with v9.98's presets rule").first()).toBeVisible();
  await expect(sec.getByText(/simulated examples/)).toBeVisible();
  const tiles = sec.getByRole("radiogroup", { name: "Edit tile" });
  const names = ["Crop", "Transform", "Perspective", "Distort", "Skew", "Color Picker", "Layers", "Canvas Size", "Guides", "Rulers and Grid"];
  await expect(tiles.getByRole("radio")).toHaveText(names);
  const states = sec.getByRole("radiogroup", { name: "Edit state" });
  // The tile gallery's drawing; "All ten at a glance" sits below it.
  const cards = sec.locator(".ds-pp-gallery .ds-ed .ds-pp-card");
  for (const name of names) {
    await tiles.getByRole("radio", { name, exact: true }).click();
    await expect(sec.getByRole("heading", { level: 3, name, exact: true })).toBeVisible();
    // Every state of every tile draws one card per theme, at the card's own width.
    for (const s of await states.getByRole("radio").allTextContents()) {
      await states.getByRole("radio", { name: s, exact: true }).click();
      await expect(cards).toHaveCount(2);
      for (const w of await cards.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)))) expect(w, `${name} · ${s}`).toBe(260);
      expect(await cards.first().locator(".ds-pp-head span").first().textContent(), `${name} · ${s}`).toBeTruthy();
    }
  }
  // Perspective, Distort and Skew are one drawing: only the title and the gesture line differ.
  const warp: string[] = [];
  for (const name of ["Perspective", "Distort", "Skew"]) {
    await tiles.getByRole("radio", { name, exact: true }).click();
    await states.getByRole("radio", { name: "Layer", exact: true }).click();
    warp.push(await cards.first().locator(".ds-t-help").first().innerText());
    await expect(cards.first().getByText("Target")).toBeVisible();
  }
  expect(new Set(warp).size).toBe(3);
  // Layers: painting a mask keeps its brush; Apply alone is destructive.
  await tiles.getByRole("radio", { name: "Layers", exact: true }).click();
  await states.getByRole("radio", { name: "Painting mask", exact: true }).click();
  await expect(cards.first().locator(".ds-crow__label")).toHaveText(["Size", "Feather"]);
  await expect(cards.first().locator(".ds-pp-tile.is-danger")).toHaveText(["Apply"]);
  await expect(cards.first().locator(".ds-pp-disc__sum")).toHaveText("Off");
  // The measured tables: one row per state, and the short-window table.
  await expect(sec.locator("table").first().locator("tbody tr")).toHaveCount(20);
  await expect(sec.locator("#edit-short-windows")).toBeVisible();
});

test("the Top bar section draws the order, labeled and compact, in both themes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/design-system#top-bar");
  const sec = page.locator("#top-bar");
  await expect(sec.locator(".ds-pp-key-list li b")).toHaveText(["History.", "Zoom.", "Panels.", "File.", "You."]);
  await expect(sec.locator(".ds-ed .ds-tb")).toHaveCount(2);
  await expect(sec.locator(".ds-ed .ds-tb__pct")).toHaveCount(2);
  // Zoom sits right after History: the first cluster holds both pills.
  await expect(sec.locator(".ds-ed").first().locator(".ds-tb__side").first().locator(".ds-tb__pill")).toHaveCount(2);
  await sec.getByRole("radiogroup", { name: "Bar width" }).getByRole("radio", { name: /Compact/ }).click();
  await expect(sec.locator(".ds-ed .ds-tb.is-compact")).toHaveCount(2);
  await expect(sec.locator(".ds-ed .ds-tb__pct")).toHaveCount(0);
  await expect(sec.locator("table tbody tr")).toHaveCount(6);
});

test("the short-window drawing follows its height picker and says it is an illustration", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/design-system#short-window-layouts");
  const sec = page.locator("#short-window-layouts");
  await expect(sec.getByText(/An interactive illustration/)).toBeVisible();
  const status = sec.getByRole("status");
  const heights = sec.getByRole("radiogroup", { name: "Window height (CSS px)" });
  await heights.getByRole("radio", { name: "900" }).click();
  await expect(status).toContainText("Everything fits");
  await heights.getByRole("radio", { name: "600" }).click();
  await expect(status).toContainText("scroll");
  // The measured height budget is apart from the drawing: a row per viewport and tool.
  await expect(sec.locator("table").filter({ has: page.locator("caption", { hasText: "Height budget" }) }).locator("tbody tr")).toHaveCount(30);
});

test("screenshots at desktop, dock and phone", async ({ page }) => {
  const dir = process.env.SHOTS;
  test.skip(!dir, "set SHOTS=<dir> to write screenshots");
  mkdirSync(dir!, { recursive: true });
  for (const [name, w, h] of [["desktop-1440", 1440, 900], ["dock-960", 960, 800], ["phone-390", 390, 844]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await go(page);
    await page.screenshot({ path: `${dir}/${name}-top.png` });
    await page.locator("#color").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${dir}/${name}-colors.png`, fullPage: false });
    await page.locator("#components").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${dir}/${name}-components.png` });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await go(page);
  const group = page.getByRole("radiogroup", { name: "Editor theme in the examples" });
  for (const t of ["Light", "Dark"]) {
    await group.getByRole("radio", { name: t }).click();
    await page.locator("#components").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${dir}/editor-${t.toLowerCase()}-components.png` });
  }
  // The Marketing tab, and the closing row of each tab.
  for (const [name, w, h] of [["desktop-1440", 1440, 900], ["phone-390", 390, 844]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/design-system#marketing");
    await expect(page.getByRole("tab", { name: /Image Horse Marketing/ })).toHaveAttribute("aria-selected", "true");
    await page.screenshot({ path: `${dir}/${name}-marketing-top.png` });
    for (const id of ["m-color", "m-type", "m-space", "m-components", "m-motion"]) {
      await page.locator(`#${id}`).scrollIntoViewIfNeeded();
      await page.locator(`#${id}`).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 120));
      await page.screenshot({ path: `${dir}/${name}-${id}.png` });
    }
    await page.locator("#ds-panel-marketing .arch-coda").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${dir}/${name}-marketing-coda.png` });
    await page.goto("/design-system");
    await page.locator("#ds-panel-editor .arch-coda").scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${dir}/${name}-editor-coda.png` });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/trail-log");
  await page.screenshot({ path: `${dir}/trail-tiles-1440.png` });
  await page.goto("/");
  await page.getByRole("navigation", { name: "Primary" }).getByRole("button", { name: "Learn" }).hover();
  await page.locator(".nav-mega__learn-grid").getByRole("link", { name: /Design System/ }).hover();
  await page.screenshot({ path: `${dir}/learn-menu-1440.png` });
});
