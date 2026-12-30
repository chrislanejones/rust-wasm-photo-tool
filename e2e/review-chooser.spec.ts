import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { blockExternalNetwork } from "./gallery-skeleton-harness";
import { installAnnotationProbe, screenPoint } from "./annotation-benchmark-harness";
import { openReviewSections } from "./reviewSections";

// Review's Add section and chooser (Night 2, 12-22-2026): the buttons are the
// Tools rail's tiles, in every arrangement, and their keys are their own.
// Painted values and boxes are asserted, compared with a live Tools tile.

const PNG = join(__dirname, "fixtures", "paper-1200x900.png");
const SKY = join(__dirname, "fixtures", "sky-building.png");
const review = (page: Page) => page.getByRole("complementary", { name: "Review" });
const addButton = (page: Page) => review(page).getByRole("button", { name: "Add section", exact: true });
const chooser = (page: Page) => review(page).locator(".review-picker");
const choice = (page: Page, key: string) => chooser(page).locator(`[data-choice="${key}"]`);
const pending = (page: Page) => page.locator("svg[data-draw-overlay]");

async function open(page: Page, photos: string[] = [PNG]) {
  // A recognizer that listens and hears nothing: the bubble stays up.
  await page.addInitScript(() => {
    localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false, reviewSections: [] }));
    localStorage.setItem("image-horse-voice-online-note", "1");
    class Listening {
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      start() { this.onstart?.(); }
      stop() {}
      abort() { this.onend?.(); }
    }
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = Listening;
  });
  await blockExternalNetwork(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator('input[type="file"]').first().setInputFiles(photos);
  await expect.poll(() => page.locator("canvas.main-canvas").getAttribute("width"), { timeout: 60_000 }).toBe("1200");
  await installAnnotationProbe(page);
  await openReviewSections(page);
}

const engine = (page: Page) =>
  page.evaluate(async () => ({
    undo: await window.__annotationTool.undo_count(),
    layers: await window.__annotationTool.get_layers(),
    shapes: await window.__annotationTool.get_shape_annotations(),
  }));

/** Draw a square and leave it in its edit box, not yet in the engine. */
async function pendingSquare(page: Page) {
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Shapes", exact: true }).first().click();
  await page.waitForTimeout(900); // the panel slide moves the canvas
  const a = await screenPoint(page, 300, 300);
  const b = await screenPoint(page, 500, 450);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  await expect(pending(page)).toBeVisible();
}

test("the buttons are painted as Tools tiles, in both themes, and selection is a whole border", async ({ page }) => {
  await open(page);
  await openReviewSections(page, "Layers");
  await addButton(page).focus();
  await page.keyboard.press("Enter");
  await expect(choice(page, "history")).toBeFocused();
  for (const theme of ["light", "dark"] as const) {
    await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
    await page.waitForTimeout(400);
    const paint = await page.evaluate(() => {
      const read = (el: Element) => {
        const s = getComputedStyle(el);
        return {
          bg: s.backgroundColor,
          sides: [s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor],
          widths: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth],
          color: s.color,
          // An underline cue would be a painted ::after or ::before.
          bars: ["::before", "::after"].map((p) => getComputedStyle(el, p).content),
          line: s.textDecorationLine,
        };
      };
      const rail = [...document.querySelectorAll("button.aspect-square.rounded-2xl:not(:disabled)")];
      return {
        idleTool: read(rail.find((b) => b.getAttribute("aria-pressed") === "false")!),
        litTool: read(rail.find((b) => b.getAttribute("aria-pressed") === "true")!),
        idle: read(document.querySelector('[data-choice="reselect"]')!),
        open: read(document.querySelector('[data-choice="layers"]')!),
      };
    });
    expect(paint.idle, `${theme}: an available choice is an idle tile`).toEqual(paint.idleTool);
    // The same border and surface; its ink is the quieter one.
    expect({ ...paint.open, color: "" }, `${theme}: an open section is a selected tile`).toEqual({ ...paint.litTool, color: "" });
    expect(new Set(paint.open.sides).size, `${theme}: one color all the way round`).toBe(1);
    expect(paint.open.bars).toEqual(["none", "none"]);
  }
  await expect(choice(page, "layers")).toBeDisabled();
  await expect(choice(page, "layers")).toHaveAccessibleName("Layers, already open");

  // Hover paints the halo and does not move or resize anything.
  const at = await choice(page, "combine").boundingBox();
  await choice(page, "combine").hover();
  await expect.poll(() => choice(page, "combine").evaluate((e) => getComputedStyle(e).boxShadow)).toContain("4px");
  expect(await choice(page, "combine").boundingBox()).toEqual(at);
});

test("the arrangement follows the slot at 183/184 and 231/232, keeping focus and clipping no halo", async ({ page }) => {
  await open(page);
  await openReviewSections(page, "History");
  await addButton(page).click();
  await choice(page, "reselect").focus();
  const before = await engine(page);
  const fit = async (width: number, height: number) => {
    await chooser(page).evaluate((el, [w, h]) => {
      Object.assign(el.style, { flex: "none", width: `${w}px`, height: `${h}px` });
    }, [width, height] as const);
    return chooser(page).evaluate((el) => {
      const body = el.querySelector(".review-picker-body")!;
      const b = body.getBoundingClientRect();
      const tiles = [...el.querySelectorAll<HTMLElement>(".review-choice")].map((t) => {
        const r = t.getBoundingClientRect();
        const label = t.querySelector<HTMLElement>(".review-choice-label")!;
        return { top: Math.round(r.top), left: r.left, right: r.right, bottom: r.bottom, w: r.width, h: r.height,
          labelled: label.offsetWidth > 0, cut: label.scrollWidth > t.clientWidth };
      });
      return { box: { top: b.top, left: b.left, right: b.right, bottom: b.bottom }, tiles, rows: new Set(tiles.map((t) => t.top)).size,
        scrolls: body.scrollHeight > body.clientHeight + 1, wide: body.scrollWidth > body.clientWidth + 1 };
    });
  };
  for (const [w, h, rows, labelled] of [
    [258, 184, 2, true], [258, 183, 1, false], [258, 116, 1, false],
    [232, 184, 2, true], [231, 184, 5, true], [218, 400, 5, true], [218, 116, 5, true], [258, 400, 2, true],
  ] as const) {
    const m = await fit(w, h);
    const at = `${w}×${h}`;
    expect(m.rows, `${at}: rows`).toBe(rows);
    expect(m.wide, `${at}: no sideways overflow`).toBe(false);
    for (const t of m.tiles) {
      expect(t.labelled, `${at}: labels`).toBe(labelled);
      expect(t.cut, `${at}: no cut label`).toBe(false);
      expect(Math.min(t.w, t.h), `${at}: target`).toBeGreaterThanOrEqual(39);
      // 4px round a tile is where its halo and focus outline land.
      expect(t.left - m.box.left, `${at}: left halo`).toBeGreaterThanOrEqual(4);
      expect(m.box.right - t.right, `${at}: right halo`).toBeGreaterThanOrEqual(4);
    }
    if (!m.scrolls) {
      expect(Math.min(...m.tiles.map((t) => t.top)) - m.box.top, `${at}: top halo`).toBeGreaterThanOrEqual(3.5);
      expect(m.box.bottom - Math.max(...m.tiles.map((t) => t.bottom)), `${at}: bottom halo`).toBeGreaterThanOrEqual(4);
    } else {
      expect(rows, `${at}: only the list scrolls`).toBe(5);
      await choice(page, "combine").scrollIntoViewIfNeeded();
      await expect(choice(page, "combine")).toBeInViewport({ ratio: 0.95 });
    }
    await expect(choice(page, "reselect"), `${at}: focus kept`).toBeFocused();
  }
  // The narrowest two rows, at rest (the tiles' padding animates, so the loop
  // above may measure on the way). Where fonts round to whole pixels, as in CI,
  // "Histogram" is 58px and not 56.6: a label with no room wraps, and the list
  // scrolls.
  await fit(232, 184);
  const room = () => chooser(page).evaluate((el) => {
    if (el.getAnimations({ subtree: true }).length) return null;
    return Math.min(...[...el.querySelectorAll<HTMLElement>(".review-choice")].map((t) => {
      const s = getComputedStyle(t);
      const text = document.createRange();
      text.selectNodeContents(t.querySelector(".review-choice-label")!);
      return t.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - text.getBoundingClientRect().width;
    }));
  });
  await expect.poll(room, "every label has room to spare").toBeGreaterThanOrEqual(2);
  expect(await engine(page), "a reflow did nothing").toEqual(before);
});

test("at 220px every section name is whole and every button is reachable", async ({ page }) => {
  await open(page);
  await page.addStyleTag({ content: ".review-panel{width:220px !important}" });
  for (const set of [["Layers", "History", "Reselect"], ["Histogram", "Combine"]] as const) {
    await openReviewSections(page, ...set);
    for (const name of set) {
      const h = review(page).getByRole("heading", { name, exact: true });
      expect(await h.evaluate((e) => e.scrollWidth - e.clientWidth), `${name} is not cut`).toBeLessThanOrEqual(0);
      await expect(h).toHaveAttribute("title", name);
    }
    const out = await review(page).evaluate((r) => {
      const edge = r.getBoundingClientRect().right;
      return [...r.querySelectorAll(".review-section-head button")].filter((b) => b.getBoundingClientRect().right > edge - 4).length;
    });
    expect(out, "no head button past the edge").toBe(0);
    for (const name of set) await review(page).getByRole("button", { name: `Close ${name}`, exact: true }).click();
  }
  await expect(addButton(page)).toBeVisible();
});

test("Enter on Review's controls is theirs: a pending shape stays pending; on the canvas it commits", async ({ page }) => {
  await open(page);
  await pendingSquare(page);
  const before = await engine(page);
  const still = async (what: string) => {
    await expect(pending(page), what).toBeVisible();
    expect(await engine(page), what).toEqual(before);
  };
  await addButton(page).focus();
  await page.keyboard.press("Enter");
  await expect(chooser(page)).toBeVisible();
  await still("Add section");
  await page.keyboard.press("Enter"); // the first choice, History
  await expect(review(page).getByRole("heading", { name: "History", exact: true })).toBeFocused();
  await still("a choice");
  await addButton(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(chooser(page)).toHaveCount(0);
  await still("cancel");
  await review(page).getByRole("button", { name: "Close History", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(review(page).getByRole("heading", { name: "History", exact: true })).toHaveCount(0);
  await still("close");
  // Off Review's controls, Enter is the canvas's again: one shape, one step.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("Enter");
  await expect(pending(page)).toHaveCount(0);
  const after = await engine(page);
  expect(after.undo).toBe(before.undo + 1);
  expect(JSON.parse(after.shapes)).toHaveLength(1);
});

/** Add History, cancel a chooser, close History: every layout press there is. */
async function clickThroughLayout(page: Page, still: (what: string) => Promise<void>) {
  await addButton(page).click();
  await expect(chooser(page)).toBeVisible();
  await still("Add section");
  await choice(page, "history").click();
  await still("a choice");
  await addButton(page).click();
  await chooser(page).getByRole("button", { name: "Cancel adding a section" }).click();
  await expect(chooser(page)).toHaveCount(0);
  await still("cancel");
  await review(page).getByRole("button", { name: "Close History", exact: true }).click();
  await expect(review(page).locator('[data-section="history"]')).toHaveCount(0);
  await still("close");
}

test("a click on Review's layout controls leaves a pending shape pending; a click elsewhere commits it", async ({ page }) => {
  await open(page);
  await pendingSquare(page);
  const before = await engine(page);
  await clickThroughLayout(page, async (what) => {
    await expect(pending(page), what).toBeVisible();
    expect(await engine(page), what).toEqual(before);
  });
  await review(page).locator(".review-empty").click();
  await expect(pending(page)).toHaveCount(0);
  await expect.poll(async () => (await engine(page)).undo).toBe(before.undo + 1);
});

test("a click on Review's layout controls leaves open text open", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Text", exact: true }).first().click();
  await page.waitForTimeout(900); // the panel slide moves the canvas
  const at = await screenPoint(page, 300, 300);
  await page.mouse.click(at.x, at.y);
  const box = page.locator("[data-text-overlay] textarea, textarea[data-text-overlay]").first();
  await expect(box).toBeVisible();
  await page.keyboard.type("hold");
  const before = await engine(page);
  await clickThroughLayout(page, async (what) => {
    await expect(box, what).toHaveValue("hold");
    expect(await engine(page), what).toEqual(before);
  });
});

test("Escape in the chooser closes it, not Voice; the next Escape closes Voice", async ({ page }) => {
  await open(page);
  await page.locator("body").press("Alt+m");
  const bubble = page.getByTestId("voice-bubble");
  await expect(bubble).toBeVisible();
  await addButton(page).click();
  await expect(choice(page, "history")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(chooser(page)).toHaveCount(0);
  await expect(addButton(page)).toBeFocused();
  await expect(bubble).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(bubble).toHaveCount(0);
});

for (const reduced of [false, true]) {
  test(`rapid add, choose, cancel and close settle to the same layout${reduced ? " with reduced motion" : ""}`, async ({ page }) => {
    if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    const before = await engine(page);
    // Real clicks in one task each, no waiting for a spring between them.
    await page.evaluate(async () => {
      const frame = () => new Promise((r) => requestAnimationFrame(r));
      const hit = async (sel: string) => {
        document.querySelector<HTMLElement>(sel)!.click();
        document.querySelector<HTMLElement>(sel)?.click(); // and a double click
        await frame();
        await frame();
      };
      for (let i = 0; i < 3; i++) {
        await hit(".review-add");
        await hit('[data-choice="layers"]');
        await hit(".review-add");
        await hit('[aria-label="Cancel adding a section"]');
        await hit(".review-add");
        await hit('[data-choice="history"]');
        await hit('[aria-label="Close Layers"]');
        await hit(".review-add");
        await hit('[data-choice="combine"]');
        if (i < 2) for (const n of ["History", "Combine"]) await hit(`[aria-label="Close ${n}"]`);
      }
    });
    const sections = review(page).locator("section[data-section]");
    await expect.poll(() => sections.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.section))).toEqual(["history", "combine"]);
    // At rest: opaque, unscaled, one under the other.
    await expect.poll(() => sections.evaluateAll((els) => els.every((e) => {
      const s = getComputedStyle(e);
      return s.opacity === "1" && (s.transform === "none" || s.transform === "matrix(1, 0, 0, 1, 0, 0)");
    }))).toBe(true);
    const [a, b] = await sections.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON() as DOMRect));
    expect(Math.abs(a.bottom - b.top)).toBeLessThanOrEqual(1);
    expect(await engine(page)).toEqual(before);
  });
}

test("a photo switch with the chooser open keeps the sections and the chooser, and touches neither photo", async ({ page }) => {
  await open(page, [PNG, SKY]);
  await openReviewSections(page, "Layers", "History");
  await addButton(page).click();
  // 1200×900 and 1200×800.
  const height = () => page.locator("canvas.main-canvas").getAttribute("height");
  const first = await height();
  const before = await engine(page);
  const tiles = page.locator('[aria-label^="Select photo"]:visible');
  const keys = () => review(page).locator("section[data-section]").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.section));
  await expect(tiles).toHaveCount(2);
  await tiles.and(page.locator('[aria-pressed="false"]')).first().click();
  await expect.poll(height, { timeout: 30_000 }).not.toBe(first);
  expect(await keys()).toEqual(["layers", "history"]);
  await expect(chooser(page)).toBeVisible();
  await choice(page, "histogram").click();
  expect(await keys()).toEqual(["layers", "history", "histogram"]);
  await expect(review(page).locator('[data-section="history"] .review-section-count')).toHaveText("1");
  await tiles.and(page.locator('[aria-pressed="false"]')).first().click();
  await expect.poll(height, { timeout: 30_000 }).toBe(first);
  expect(await keys()).toEqual(["layers", "history", "histogram"]);
  await expect.poll(() => engine(page)).toEqual(before);
});
