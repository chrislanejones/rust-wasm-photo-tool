import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { blockExternalNetwork } from "./gallery-skeleton-harness";

// Adaptive Gallery (12-19-2026). The Gallery fits the room it actually gets,
// by CSS alone (styles.css, "ADAPTIVE GALLERY"; GalleryBar):
//
//   docked column  a SIZE container; its own height picks the band:
//                  tall ≥ 800 (icon over label), normal 560–799 (icon beside
//                  label), short < 560 (one row of icons).
//   bottom strip   ≤ 700px window: 80px tiles and a 12px rhythm; the header
//                  is one row (icons under 58.5rem), two only under 41.5rem.
//
// Baseline on master 4112c7ae, same 12 photos: an 800×650 or 1000×640 window
// showed NO whole photo in the docked Gallery (the chrome took 287px), and the
// strip at 1440×600 was 186px tall over a 112px canvas reservation.
//
// Geometry is asserted, not class names. And a resize is LAYOUT ONLY: the same
// tile elements (no remount, no new decode), the same focus, ticks, compare
// picks, open photo and first photo in view, and no Undo step.

test.setTimeout(240_000);

const fx = (p: string) => join(__dirname, "fixtures", p);
const TWELVE = [0, 1, 2, 3, 4, 5, 6, 7, 8]
  .map((n) => fx(`phone/p${n}.png`))
  .concat([fx("sky-building.png"), fx("checker.png"), fx("paper-1200x900.png")]);

async function dismissNotices(page: Page): Promise<void> {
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

const card = (page: Page) => page.locator("[data-gallery-card]:visible").first();

/** Resize, clear the compact-version notice, and open the docked Gallery tab
 *  when the window is in the dock. */
async function resize(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(500);
  await dismissNotices(page);
  for (let i = 0; i < 4 && !(await card(page).count()); i++) {
    await page.getByRole("button", { name: "Gallery", exact: true }).filter({ visible: true }).first().click({ timeout: 5_000 }).catch(() => {});
    await page.waitForTimeout(500);
    await dismissNotices(page);
  }
  await expect(card(page)).toBeVisible();
  await page.waitForTimeout(400); // enter animations; the boxes are layout, not paint
}

/** Both side panels open, so the strip is at its narrowest (the window less
 *  568 px). At 1275 px and under the dock takes over, so this is the only way
 *  the strip gets under 936 px. */
async function dockBothPanels(page: Page): Promise<void> {
  const bar = page.getByRole("toolbar", { name: "Editor controls" });
  for (const name of ["Tools", "Review"]) {
    const b = bar.getByRole("button", { name, exact: true });
    if ((await b.getAttribute("aria-pressed")) !== "true") await b.click();
    await expect(b).toHaveAttribute("aria-pressed", "true");
  }
  await page.waitForTimeout(500); // the strip's own width springs
}

async function importTwelve(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(TWELVE);
  await dismissNotices(page);
  await resize(page, width, height);
  await expect
    .poll(() => page.evaluate(() => document.querySelectorAll("[data-gallery-card] [data-gallery-strip] [data-id] img").length), { timeout: 60_000 })
    .toBeGreaterThanOrEqual(12);
}

type Box = { l: number; t: number; r: number; b: number; w: number; h: number };

/** Everything the bands change, measured in the page. */
const measure = (page: Page) =>
  page.evaluate(() => {
    const box = (el: Element): Box => {
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
    };
    const card = [...document.querySelectorAll<HTMLElement>("[data-gallery-card]")].find((e) => e.offsetParent !== null)!;
    const strip = card.querySelector<HTMLElement>("[data-gallery-strip]")!;
    const chrome = card.querySelector<HTMLElement>("[data-gallery-chrome]")!;
    const s = box(strip);
    const tiles = [...strip.querySelectorAll<HTMLElement>("[data-id]")].map(box);
    const whole = tiles.filter((t) => t.l >= s.l - 1 && t.r <= s.r + 1 && t.t >= s.t - 1 && t.b <= s.b + 1).length;
    const buttons = [...chrome.querySelectorAll<HTMLButtonElement>("button")]
      .filter((b) => b.offsetParent !== null && !b.closest("[role=menu]"))
      .map((b) => {
        const label = [...b.querySelectorAll<HTMLElement>("span")].find((sp) => sp.textContent?.trim() && !sp.querySelector("span"));
        const icon = b.querySelector("svg");
        return {
          name: b.getAttribute("aria-label") || b.textContent?.trim() || "",
          title: b.getAttribute("title") ?? "",
          ...box(b),
          labelShown: label ? label.getBoundingClientRect().width > 2 : false,
          iconAboveLabel: label && icon ? icon.getBoundingClientRect().bottom <= label.getBoundingClientRect().top + 1 : false,
        };
      });
    return {
      card: box(card),
      chrome: box(chrome),
      strip: s,
      tile: tiles[0]!,
      tiles,
      whole,
      buttons,
      pageOverflowX: document.documentElement.scrollWidth > window.innerWidth,
    };
  });

function overlaps(tiles: Box[]): string[] {
  const hits: string[] = [];
  for (let i = 0; i < tiles.length; i++)
    for (let j = i + 1; j < tiles.length; j++) {
      const a = tiles[i]!;
      const b = tiles[j]!;
      if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5) hits.push(`${i}×${j}`);
    }
  return hits;
}

/** Tag every tile and its image, so a remount (a new element) is caught. */
const tagTiles = (page: Page) =>
  page.evaluate(() => {
    for (const t of document.querySelectorAll<HTMLElement>("[data-gallery-card] [data-gallery-strip] [data-id]")) {
      (t as unknown as { __adaptiveTag: string }).__adaptiveTag = t.dataset.id!;
      const img = t.querySelector("img");
      if (img) (img as unknown as { __adaptiveTag: string }).__adaptiveTag = img.src;
    }
  });
const untagged = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("[data-gallery-card] [data-gallery-strip] [data-id]")].filter((t) => {
      const img = t.querySelector("img") as unknown as { __adaptiveTag?: string; src: string } | null;
      return (t as unknown as { __adaptiveTag?: string }).__adaptiveTag !== t.dataset.id || !img || img.__adaptiveTag !== img.src;
    }).length,
  );

/** Select ▾ opens with every rule on screen and under the pointer, and
 *  Escape closes it. In the dock it used to open UP, off the window: 0 of 10
 *  items reachable at every docked height on master 4112c7ae. */
async function expectSelectMenuReachable(page: Page, at: string, opts: { larger?: boolean } = {}): Promise<void> {
  await card(page).getByRole("button", { name: "Select by" }).click();
  const menu = page.getByRole("menu", { name: "Select by" });
  await expect(menu).toBeVisible();
  // With "Larger than…" open the size form is in the list too.
  if (opts.larger) {
    // It stays open across a close (the menu keeps its state), so only a
    // collapsed one is clicked.
    const it = menu.getByRole("menuitem", { name: "Larger than…" });
    if ((await it.getAttribute("aria-expanded")) !== "true") await it.click();
    await expect(menu.getByRole("textbox", { name: "File size" })).toBeVisible();
  }
  // Reachable: on screen and under the pointer once the MENU is scrolled to
  // it (a short dock holds the menu to its room and it scrolls inside
  // itself). Only the menu is scrolled here, never an ancestor, so a clipped
  // item still fails.
  const reach = await menu.evaluate((m) =>
    [...m.querySelectorAll<HTMLElement>('[role="menuitem"], input, button[type="submit"]')].map((i) => {
      m.scrollTop = Math.max(0, Math.min(i.offsetTop, i.offsetTop + i.offsetHeight - m.clientHeight));
      const b = i.getBoundingClientRect();
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return {
        name: i.textContent?.trim() || i.getAttribute("aria-label"),
        ok: b.top >= 0 && b.left >= 0 && b.bottom <= innerHeight && b.right <= innerWidth && !!hit && i.contains(hit),
      };
    }),
  );
  expect(reach.filter((r) => !r.ok).map((r) => r.name), `Select by items off screen or covered at ${at}`).toEqual([]);
  expect(reach.length).toBeGreaterThan(opts.larger ? 11 : 9);
  // Docked, the menu spans the actions column, wherever Select's tile sits:
  // from the right column (Pair on) a menu anchored to the tile ran off the
  // 252px dock and was clipped.
  const span = await menu.evaluate((m) => {
    const col = m.closest(".gallery-dock-actions");
    if (!col) return null;
    const c = col.getBoundingClientRect();
    const b = m.getBoundingClientRect();
    return { left: b.left - c.left, right: c.right - b.right };
  });
  if (span) expect(span, `the menu spans the docked column at ${at}`).toEqual({ left: 0, right: 0 });
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
}

/** The chevrons say exactly what the strip can do. */
async function expectArrowsTruthful(page: Page, vertical: boolean): Promise<void> {
  const state = await page.evaluate((v) => {
    const card = [...document.querySelectorAll<HTMLElement>("[data-gallery-card]")].find((e) => e.offsetParent !== null)!;
    const el = card.querySelector<HTMLElement>("[data-gallery-strip]")!;
    const back = card.querySelector<HTMLButtonElement>(`button[aria-label="${v ? "Scroll up" : "Scroll left"}"]`)!;
    const fwd = card.querySelector<HTMLButtonElement>(`button[aria-label="${v ? "Scroll down" : "Scroll right"}"]`)!;
    const pos = v ? el.scrollTop : el.scrollLeft;
    const room = v ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth;
    return { canBack: pos > 1, canFwd: pos < room - 1, backDisabled: back.disabled, fwdDisabled: fwd.disabled };
  }, vertical);
  expect(state.backDisabled, `back chevron ${JSON.stringify(state)}`).toBe(!state.canBack);
  expect(state.fwdDisabled, `forward chevron ${JSON.stringify(state)}`).toBe(!state.canFwd);
}

test("docked Gallery: each height band shows whole photos and every action, named", async ({ page }) => {
  await importTwelve(page, 1000, 640);
  const rows: Record<string, unknown> = {};
  for (const [w, h, band] of [
    [1000, 640, "short"],
    [800, 650, "short"],
    [1000, 768, "normal"],
    [960, 1080, "tall"],
    [800, 1200, "tall"],
  ] as const) {
    await resize(page, w, h);
    const m = await measure(page);
    rows[`${w}x${h}`] = { band, card: Math.round(m.card.h), chrome: Math.round(m.chrome.h), strip: Math.round(m.strip.h), tile: Math.round(m.tile.w), whole: m.whole };
    const at = `${w}×${h} (${band})`;

    // Two usable columns, square tiles, nothing overlapping or sideways.
    expect(m.tile.w, `tile width at ${at}`).toBeGreaterThanOrEqual(80);
    expect(Math.abs(m.tile.w - m.tile.h), `square tile at ${at}`).toBeLessThan(1.5);
    expect(new Set(m.tiles.map((t) => Math.round(t.l))).size, `two tile columns at ${at}`).toBe(2);
    expect(overlaps(m.tiles), `overlapping tiles at ${at}`).toEqual([]);
    expect(m.pageOverflowX, `page scrolls sideways at ${at}`).toBe(false);
    // Whole photos: the baseline showed 0 at both short windows, 2 at 1000×768
    // and 8 at 960×1080.
    expect(m.whole, `whole photos at ${at}`).toBeGreaterThanOrEqual(band === "tall" ? 8 : 4);

    const names = m.buttons.map((b) => b.name);
    for (const want of [/^Select by$/, /^Compare two photos$/, /^Export/, /^Delete All$/, /^Compress Image$/, /^Compress All$/])
      expect(names.some((n) => want.test(n)), `${want} reachable at ${at}: ${names.join(", ")}`).toBe(true);
    // Every action keeps a name and a tooltip, and a hit target. (The
    // lightbulbs are the app-wide InfoTooltip, untouched here.)
    for (const b of m.buttons.filter((x) => !/info$/.test(x.name))) {
      expect(b.name, `button name at ${at}`).not.toBe("");
      expect(Math.min(b.w, b.h), `${b.name} hit target at ${at}`).toBeGreaterThanOrEqual(30);
      // Signed out, Full screen says why in the app's tooltip, not a title.
      if (!b.labelShown && !/sign in to use$/.test(b.name)) expect(b.title, `${b.name} icon-only needs a tooltip at ${at}`).not.toBe("");
    }
    // Delete is the last action, apart from the rest.
    const actions = m.buttons.filter((b) => !/^Compress|info$|^Scroll/.test(b.name));
    expect(actions.at(-1)!.name, `Delete last at ${at}`).toBe("Delete All");

    const exportBtn = m.buttons.find((b) => /^Export/.test(b.name))!;
    const selectBtn = m.buttons.find((b) => b.name === "Select by")!;
    const compress = m.buttons.filter((b) => /^Compress (Image|All|Selected)$/.test(b.name));
    // Compress labels are never hidden (the scope IS the label); short and
    // normal set the pair side by side, tall stacks it.
    expect(compress.every((b) => b.labelShown), `Compress labels at ${at}`).toBe(true);
    expect(Math.round(compress[0]!.t) === Math.round(compress[1]!.t), `Compress side by side at ${at}`).toBe(band !== "tall");
    if (band === "short") {
      // One row of icons; the names stay for screen readers.
      expect(new Set(actions.map((b) => Math.round(b.t))).size, `one action row at ${at}`).toBe(1);
      expect(exportBtn.labelShown, `Export icon-only at ${at}`).toBe(false);
    } else if (band === "normal") {
      expect(exportBtn.labelShown && !exportBtn.iconAboveLabel, `Export icon beside label at ${at}`).toBe(true);
      expect(selectBtn.h, `normal rows are rows at ${at}`).toBeLessThan(40);
    } else {
      expect(exportBtn.iconAboveLabel, `Export icon over label at ${at}`).toBe(true);
    }
    await expectSelectMenuReachable(page, at);
  }
  console.log(JSON.stringify(rows));
});

test("bottom strip: a short window gets 80px tiles, a narrow card keeps one header row", async ({ page }) => {
  await importTwelve(page, 1440, 900);
  const rows: Record<string, unknown> = {};
  for (const [w, h, tile, headerRows, labels] of [
    [1440, 900, 96, 1, true],
    [1440, 600, 80, 1, true],
    [1280, 650, 80, 1, true],
    [1366, 768, 96, 1, true],
    [1440, 1200, 96, 1, true],
    [1276, 768, 96, 1, false],
    [1300, 1920, 96, 1, false],
  ] as const) {
    await resize(page, w, h);
    if (!labels) await dockBothPanels(page);
    const m = await measure(page);
    rows[`${w}x${h}`] = { card: Math.round(m.card.h), chrome: Math.round(m.chrome.h), tile: Math.round(m.tile.w), whole: m.whole };
    const at = `${w}×${h}`;
    expect(Math.round(m.tile.w), `tile at ${at}`).toBe(tile);
    expect(Math.round(m.tile.h), `square tile at ${at}`).toBe(tile);
    // Always ONE row of photos.
    expect(new Set(m.tiles.map((t) => Math.round(t.t))).size, `one photo row at ${at}`).toBe(1);
    expect(overlaps(m.tiles)).toEqual([]);
    expect(m.pageOverflowX).toBe(false);
    // One header row is about one button tall (34px); two would be 72.
    expect(m.chrome.h, `header rows at ${at}`).toBeLessThan(headerRows === 1 ? 45 : 90);
    // The card is the baseline's 186px, or 154 in a short window.
    expect(m.card.h, `card height at ${at}`).toBeLessThanOrEqual(tile === 80 ? 156 : 188);
    const exportBtn = m.buttons.find((b) => /^Export/.test(b.name))!;
    expect(exportBtn.labelShown, `Export label at ${at}`).toBe(labels);
    if (!labels) expect(exportBtn.title).not.toBe("");
    // The icon-only Full screen button in the corner is as tall as its neighbours.
    const fullscreen = m.buttons.find((b) => /^Full-screen gallery/.test(b.name))!;
    expect(Math.abs(fullscreen.h - exportBtn.h), `Full screen height at ${at}`).toBeLessThan(0.5);
    // Nothing in the header squeezed to a dot.
    expect(await page.evaluate(() => [...document.querySelectorAll("[data-gallery-card] [data-gallery-chrome] button svg")].filter((s) => (s as SVGElement).getBoundingClientRect().width > 0 && (s as SVGElement).getBoundingClientRect().width < 10).length)).toBe(0);
    await expectArrowsTruthful(page, false);
    if (w === 1440 && h === 900) {
      // Signed out: off, but a keyboard reaches it and reads why.
      const off = page.getByRole("button", { name: "Full-screen gallery: sign in to use" });
      await off.focus();
      await expect(off).toBeFocused();
      await expect(page.getByRole("tooltip")).toContainText("Sign in to open the gallery full screen");
      await off.blur();
    }
    if (w === 1440 && h === 600) await expectSelectMenuReachable(page, at);
  }
  console.log(JSON.stringify(rows));
});

test("a resize is layout only: same tiles, focus, ticks, open photo and first photo in view", async ({ page }) => {
  // 1300 and 1276 wide with both panels docked: the strip has room to scroll at both tile sizes, so
  // the first photo in view is a real anchor (at 1440 the strip rests at its
  // end and any anchor is clamped there).
  await importTwelve(page, 1300, 900);
  await dockBothPanels(page);
  const undo = page.getByRole("button", { name: "Undo", exact: true }).first();
  const undoBefore = await undo.isDisabled().catch(() => null);
  const tiles = card(page).locator("[data-gallery-strip] [data-id]");

  // Open photo 3; tick 5, then Shift-tick 7 (a range of three).
  await tiles.nth(2).click();
  await tiles.nth(4).hover();
  await tiles.nth(4).getByRole("button", { name: "Select image" }).click();
  await tiles.nth(6).hover();
  await tiles.nth(6).getByRole("button", { name: "Select image" }).click({ modifiers: ["Shift"] });
  const selected = () => card(page).locator("[data-gallery-strip] [data-id].selected").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.id));
  const ticked = await selected();
  expect(ticked).toHaveLength(3);
  const openId = await tiles.nth(2).getAttribute("data-id");

  // Scroll so the fourth photo is the first in view, and park focus on the
  // fifth, the ticked one.
  await page.evaluate(() => {
    const s = [...document.querySelectorAll<HTMLElement>("[data-gallery-card] [data-gallery-strip]")].find((e) => e.offsetParent)!;
    const t = s.querySelectorAll<HTMLElement>("[data-id]")[3]!;
    s.scrollLeft += t.getBoundingClientRect().left - s.getBoundingClientRect().left;
  });
  await page.waitForTimeout(200);
  const focusId = await tiles.nth(4).getAttribute("data-id");
  await tiles.nth(4).focus();
  await tagTiles(page);
  const firstInView = () =>
    page.evaluate(() => {
      const s = [...document.querySelectorAll<HTMLElement>("[data-gallery-card] [data-gallery-strip]")].find((e) => e.offsetParent)!;
      const left = s.getBoundingClientRect().left;
      return [...s.querySelectorAll<HTMLElement>("[data-id]")].find((t) => t.getBoundingClientRect().right > left + 1)?.dataset.id;
    });
  let anchor = await firstInView();
  expect(anchor).toBe(await tiles.nth(3).getAttribute("data-id"));

  // 96 → 80px in the same strip width, a narrower strip, both, then back.
  for (const [w, h] of [[1300, 650], [1276, 768], [1276, 650], [1300, 900], [1440, 600], [1440, 1200]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(500);
    const at = `${w}×${h}`;
    expect(await untagged(page), `remounted or re-decoded tiles at ${at}`).toBe(0);
    expect(await selected(), `ticks at ${at}`).toEqual(ticked);
    expect(await card(page).locator("[data-gallery-strip] [data-id][aria-pressed=true]").getAttribute("data-id"), `open photo at ${at}`).toBe(openId);
    expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.id), `focus at ${at}`).toBe(focusId);
    // The first photo in view is the same photo, unless the strip now has
    // more room than photos past it and rests at its end; from there the
    // photo at the start is the new anchor.
    const now = await firstInView();
    const atEnd = await page.evaluate(() => {
      const s = [...document.querySelectorAll<HTMLElement>("[data-gallery-card] [data-gallery-strip]")].find((e) => e.offsetParent)!;
      return s.scrollLeft >= s.scrollWidth - s.clientWidth - 1;
    });
    if (atEnd) anchor = now;
    else expect(now, `first photo in view at ${at}`).toBe(anchor);
    await expectArrowsTruthful(page, false);
    await expect(page.getByRole("button", { name: "Unselect" })).toBeVisible();
  }
  if (undoBefore !== null) expect(await undo.isDisabled(), "a resize made an Undo step").toBe(undoBefore);
});

test("docked: compare picks, ticks and the open photo survive every height band", async ({ page }) => {
  await importTwelve(page, 1000, 768);
  const tiles = card(page).locator("[data-gallery-strip] [data-id]");
  await tiles.nth(1).click();
  const openId = await tiles.nth(1).getAttribute("data-id");
  await tiles.nth(3).hover();
  await tiles.nth(3).getByRole("button", { name: "Select image" }).click();
  await tagTiles(page);

  for (const [w, h] of [[1000, 640], [960, 1080], [800, 650], [1000, 768]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(500);
    await dismissNotices(page);
    expect(await untagged(page), `remounted tiles at ${w}×${h}`).toBe(0);
    expect(await card(page).locator("[data-gallery-strip] [data-id].selected").count()).toBe(1);
    expect(await card(page).locator("[data-gallery-strip] [data-id][aria-pressed=true]").getAttribute("data-id")).toBe(openId);
    // One photo ticked: the scoped labels and Unselect are there in every band.
    await expect(card(page).getByRole("button", { name: "Unselect" })).toBeVisible();
    await expect(card(page).getByRole("button", { name: "Export (1) selected image", exact: true })).toBeVisible();
    await expect(card(page).getByRole("button", { name: "Delete (1) selected image", exact: true })).toBeVisible();
    await expect(card(page).getByRole("button", { name: "Compress Selected" })).toBeVisible();
    await expectArrowsTruthful(page, true);
  }

  // Compare mode: the picks are their own list, and a resize keeps it.
  await card(page).getByRole("button", { name: "Compare two photos" }).click();
  await tiles.nth(5).hover();
  await tiles.nth(5).getByRole("button", { name: "Compare" }).click();
  const picked = await tiles.nth(5).getAttribute("class");
  expect(picked).toContain("selected");
  for (const [w, h] of [[1000, 640], [960, 1080]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(500);
    await dismissNotices(page);
    await expect(tiles.nth(5)).toHaveClass(/selected/);
    // The selection's actions stand down while compare is picking.
    await expect(card(page).getByRole("button", { name: "Unselect" })).toHaveCount(0);
  }
});

test("docked, very short (200% zoom of 1440×900): the whole card scrolls and everything is reachable", async ({ page }) => {
  // CSS pixels, as real 200% zoom gives them: 720×450. Emulated by size; the
  // master bar and the panel are px-sized, so the layout is the zoomed one.
  await importTwelve(page, 720, 450);
  const m = await page.evaluate(() => {
    const card = [...document.querySelectorAll<HTMLElement>("[data-gallery-card]")].find((e) => e.offsetParent !== null)!;
    const c = card.getBoundingClientRect();
    const inCard = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.top >= c.top - 1 && r.bottom <= c.bottom + 1;
    };
    const tiles = [...card.querySelectorAll("[data-gallery-strip] [data-id]")];
    const chevrons = [...card.querySelectorAll<HTMLElement>('button[aria-label^="Scroll"]')].filter((b) => b.offsetParent !== null);
    return { card: c.height, scrolls: card.scrollHeight > card.clientHeight + 1, whole: tiles.filter(inCard).length, chevrons: chevrons.length };
  });
  expect(m.card, "a very short docked column").toBeLessThan(360);
  expect(m.scrolls, "the card is the scroll region").toBe(true);
  expect(m.whole, "a whole row of photos in view").toBeGreaterThanOrEqual(2);
  expect(m.chevrons, "no chevrons with nothing to scroll").toBe(0);
  // The count at the bottom and the last photo are reached by scrolling.
  // No room on the stage here, so the count carries the photo arrows too.
  const count = card(page).getByTestId("photo-nav-bar");
  await expect(count).toContainText(/1\s*of\s*12\s*·\s*12\s*max/);
  await count.scrollIntoViewIfNeeded();
  await expect(count).toBeInViewport();
  const last = card(page).locator("[data-gallery-strip] [data-id]").last();
  await last.focus();
  await expect(last).toBeInViewport();
  await expect(card(page).getByRole("button", { name: "Delete All" })).toBeVisible();
});

/** The first photo in view, in whichever element scrolls the photos now: the
 *  grid, or, in the very short band, the whole card. */
const firstInView = (page: Page) =>
  page.evaluate(() => {
    const card = [...document.querySelectorAll<HTMLElement>("[data-gallery-card]")].find((e) => e.offsetParent !== null)!;
    const strip = card.querySelector<HTMLElement>("[data-gallery-strip]")!;
    const sc = getComputedStyle(strip).overflowY === "visible" ? card : strip;
    const top = sc.getBoundingClientRect().top;
    const tile = [...strip.querySelectorAll<HTMLElement>("[data-id]")].find((t) => t.getBoundingClientRect().bottom > top + 1);
    return { id: tile?.dataset.id, card: sc === card, atEnd: sc.scrollTop >= sc.scrollHeight - sc.clientHeight - 1 };
  });

test("docked: the first photo in view crosses the very short band both ways", async ({ page }) => {
  await importTwelve(page, 720, 450);
  const ids = await card(page).locator("[data-gallery-strip] [data-id]").evaluateAll((ts) => ts.map((t) => (t as HTMLElement).dataset.id!));
  // Very short: the CARD scrolls. Put the seventh photo first in view.
  await page.evaluate((id) => {
    const card = [...document.querySelectorAll<HTMLElement>("[data-gallery-card]")].find((e) => e.offsetParent !== null)!;
    const t = card.querySelector<HTMLElement>(`[data-id="${id}"]`)!;
    card.scrollTop += t.getBoundingClientRect().top - card.getBoundingClientRect().top;
  }, ids[6]);
  await page.waitForTimeout(200);
  const before = await firstInView(page);
  expect(before.card).toBe(true);
  expect(before.id).toBe(ids[6]);

  // Taller: the grid scrolls now, and it holds the same photo first.
  await resize(page, 1000, 768);
  const taller = await firstInView(page);
  expect(taller.card, "the grid scrolls in the normal band").toBe(false);
  expect(taller.id === ids[6] || taller.atEnd, `first photo after growing: ${JSON.stringify(taller)}`).toBe(true);

  // And back: scroll the grid to the ninth photo, then shrink.
  await page.evaluate((id) => {
    const strip = [...document.querySelectorAll<HTMLElement>("[data-gallery-card] [data-gallery-strip]")].find((e) => e.offsetParent !== null)!;
    const t = strip.querySelector<HTMLElement>(`[data-id="${id}"]`)!;
    strip.scrollTop += t.getBoundingClientRect().top - strip.getBoundingClientRect().top;
  }, ids[8]);
  await page.waitForTimeout(200);
  const grid = await firstInView(page);
  await resize(page, 720, 450);
  const shorter = await firstInView(page);
  expect(shorter.card, "the card scrolls again").toBe(true);
  expect(shorter.id === grid.id || shorter.atEnd, `first photo after shrinking: ${JSON.stringify({ grid, shorter })}`).toBe(true);
});

test("docked, short dock (1000×540): the Select menu scrolls inside itself, the size form too", async ({ page }) => {
  // Baseline c138021: at 1000×540 (a 367px column) the menu opened down past
  // the card's clipping edge: "Paste look to selected" out of reach, and
  // "Copy look" too with "Larger than…" open.
  await importTwelve(page, 1000, 540);
  await expectSelectMenuReachable(page, "1000×540");
  await expectSelectMenuReachable(page, "1000×540, Larger than… open", { larger: true });
  await resize(page, 720, 450);
  await expectSelectMenuReachable(page, "720×450, Larger than… open", { larger: true });
});

test("the first photo in view crosses the dock's width, strip to dock and back", async ({ page }) => {
  // The same strip turns from a row into a two-column grid. Baseline c138021:
  // the anchor was read on the new axis (at 0) and lost, so both ways the
  // strip restarted at the first photo.
  // The dock's Gallery tab is open, so crossing 1275px keeps the SAME bar
  // mounted (AppShell renders one GalleryBar, `vertical={bp.dock}`).
  await importTwelve(page, 1275, 900);
  await resize(page, 1276, 900);
  await dockBothPanels(page);
  await tagTiles(page);
  const ids = await card(page).locator("[data-gallery-strip] [data-id]").evaluateAll((ts) => ts.map((t) => (t as HTMLElement).dataset.id!));
  const strip = () => card(page).locator("[data-gallery-strip]");
  /** How far the photo sits from the scrolling edge, and whether the strip rests at its end. */
  const offset = (id: string) =>
    strip().evaluate((s, id) => {
      const v = s.scrollHeight > s.clientHeight + 1;
      const box = s.getBoundingClientRect();
      const t = s.querySelector<HTMLElement>(`[data-id="${id}"]`)!.getBoundingClientRect();
      const atEnd = v ? s.scrollTop >= s.scrollHeight - s.clientHeight - 1 : s.scrollLeft >= s.scrollWidth - s.clientWidth - 1;
      return { v, off: Math.round(v ? t.top - box.top : t.left - box.left), atEnd };
    }, id);
  // A user's scroll: the wheel first (the anchor follows only the user once
  // the axis has changed), then the exact offset.
  const scrollTo = (id: string) =>
    strip().evaluate((s, id) => {
      s.dispatchEvent(new WheelEvent("wheel", { bubbles: true }));
      const t = s.querySelector<HTMLElement>(`[data-id="${id}"]`)!.getBoundingClientRect();
      const box = s.getBoundingClientRect();
      if (s.scrollHeight > s.clientHeight + 1) s.scrollTop += t.top - box.top;
      else s.scrollLeft += t.left - box.left;
    }, id);

  await scrollTo(ids[5]!);
  await page.waitForTimeout(200);
  expect((await offset(ids[5]!)).off).toBe(0);
  await resize(page, 1275, 900);
  const docked = await offset(ids[5]!);
  expect(docked.v, "docked: the grid scrolls").toBe(true);
  expect(Math.abs(docked.off) <= 1 || docked.atEnd, `photo 6 first in view, docked: ${JSON.stringify(docked)}`).toBe(true);

  // Back: up a row, to the third photo (a real scroll: photos 5 and 6 share
  // the row in view).
  await scrollTo(ids[2]!);
  await page.waitForTimeout(200);
  expect((await offset(ids[2]!)).off, "photo 3 first in view, docked").toBe(0);
  await resize(page, 1276, 900);
  const back = await offset(ids[2]!);
  expect(back.v, "the bottom strip scrolls sideways").toBe(false);
  expect(await untagged(page), "the same tiles: the bar was not remounted").toBe(0);
  expect(Math.abs(back.off) <= 1 || back.atEnd, `photo 3 first in view, strip: ${JSON.stringify(back)}`).toBe(true);
});
