import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { blockExternalNetwork } from "./gallery-skeleton-harness";
import { installAnnotationProbe, screenPoint } from "./annotation-benchmark-harness";

// The desktop Gallery's Previous / Next photo (12-23-2026, PhotoNav.tsx), on
// the real app: the right photo opens, the ticks and Undo stay put, both ends
// stop, and the pair never sits on the picture at any width.
//
// Every photo is its own width, so the canvas says which one is open.

const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};
function png(w: number, h: number, seed: number): Buffer {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const row = Buffer.alloc(1 + w * 3);
  for (let x = 0; x < w; x++) row.set([(seed * 47) % 256, (seed * 91 + 40) % 256, 160], 1 + x * 3);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}
type Size = readonly [w: number, h: number];
/** Landscape, portrait and square, none wider than 3:2. */
const NINE: Size[] = [[1200, 800], [800, 1201], [1001, 1000], [1203, 802], [805, 1200], [1006, 1006], [1207, 804], [808, 1202], [1209, 806]];
const names = ["one", "two", "three", "four", "five", "six", "seven", "eight", "a-very-long-file-name-that-goes-on-and-on-for-the-ninth-photo"];
const file = ([w, h]: Size, i: number) => ({ name: `${names[i]}.png`, mimeType: "image/png", buffer: png(w, h, i + 1) });

const thumbs = (page: Page) => page.locator("[data-gallery-strip] [data-id]");
const next = (page: Page) => page.getByRole("button", { name: "Next photo", exact: true });
const prev = (page: Page) => page.getByRole("button", { name: "Previous photo", exact: true });
const canvasWidth = (page: Page) => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0);
/** Photo `i` is on the canvas and the lock is off. */
async function shows(page: Page, sizes: Size[], i: number) {
  await expect.poll(() => canvasWidth(page), { timeout: 30_000 }).toBe(sizes[i]![0]);
  await expect(page.locator(".canvas-wrapper")).not.toHaveAttribute("inert");
  await expect(thumbs(page).nth(i)).toHaveAttribute("aria-pressed", "true");
}
const ticked = (page: Page) =>
  thumbs(page).evaluateAll((els) => els.flatMap((el, i) => (el.querySelector('[aria-label="Select image"]')?.getAttribute("aria-pressed") === "true" ? [i] : [])));
const tick = async (page: Page, i: number) => {
  await thumbs(page).nth(i).hover();
  await thumbs(page).nth(i).getByLabel("Select image").click();
};
const undo = (page: Page) => page.evaluate(() => window.__annotationTool.undo_count());

async function open(page: Page, sizes: Size[], viewport = { width: 1440, height: 900 }, reduced = false, prefs = {}) {
  if (reduced) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((p) => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false, ...p })), prefs);
  await blockExternalNetwork(page);
  await page.setViewportSize(viewport);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(sizes.map(file));
  await expect(thumbs(page)).toHaveCount(sizes.length, { timeout: 60_000 });
  await shows(page, sizes, 0);
  await installAnnotationProbe(page);
}

/** The pair, the picture and the stage, in window px. */
const layout = (page: Page) =>
  page.evaluate(() => {
    const box = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) };
    };
    return {
      mode: document.querySelector("[data-testid=photo-nav-stage]")?.getAttribute("data-placement") ?? (document.querySelector("[data-testid=photo-nav-bar]") ? "bar" : "none"),
      prev: box(document.querySelector("[data-photo-nav=prev]")),
      next: box(document.querySelector("[data-photo-nav=next]")),
      canvas: box(document.querySelector("canvas.main-canvas")),
      stage: box(document.querySelector("#main-canvas")),
      card: box(document.querySelector("[data-gallery-card]")),
      chrome: box(document.querySelector("[data-gallery-chrome]")),
      arrows: document.querySelectorAll("[data-photo-nav]").length,
    };
  });
/** The layout once nothing moves: the Gallery card springs in beside the
 *  Tools panel, and its last pixel can land after the first photo is ready. */
async function settled(page: Page) {
  let last = "";
  await expect.poll(async () => {
    const now = JSON.stringify(await layout(page));
    const still = now === last;
    last = now;
    return still;
  }, { intervals: [200] }).toBe(true);
  return layout(page);
}
type Box = { l: number; t: number; r: number; b: number };
const overlap = (a: Box | null, b: Box | null) => !!a && !!b && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;

test.setTimeout(120_000);

test("nine photos, three ticked: every step opens the right photo, both ends stop, ticks and Undo stay; Export is the three", async ({ page }) => {
  await open(page, NINE);
  // Every thumbnail fits, so the strip's own chevrons are both spent.
  await page.setViewportSize({ width: 1600, height: 900 });
  await expect(page.getByRole("button", { name: "Scroll right" })).toBeDisabled();
  for (const i of [0, 2, 7]) await tick(page, i);
  await thumbs(page).nth(4).click();
  await shows(page, NINE, 4);
  const spot = await settled(page);
  expect(spot.mode).toBe("gutter");

  const order = [5, 6, 7, 8];
  for (const i of order) {
    await next(page).click();
    await shows(page, NINE, i);
    const now = await layout(page);
    expect([now.prev, now.next], `photo ${i + 1}: the arrows did not move`).toEqual([spot.prev, spot.next]);
    expect(overlap(now.prev, now.canvas) || overlap(now.next, now.canvas), `photo ${i + 1}: clear of the picture`).toBe(false);
  }
  await expect(next(page)).toBeDisabled();
  await next(page).click({ force: true });
  await page.waitForTimeout(400);
  await shows(page, NINE, 8);

  // From the keyboard, to the other end: focus stays on the arrow throughout.
  await prev(page).focus();
  for (let i = 7; i >= 0; i--) {
    await page.keyboard.press("Enter");
    await shows(page, NINE, i);
    await expect(prev(page)).toBeFocused();
  }
  await expect(prev(page)).toBeDisabled();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  await shows(page, NINE, 0);
  await expect(prev(page)).toBeFocused();

  expect(await ticked(page)).toEqual([0, 2, 7]);
  expect(await undo(page)).toBe(0);

  // PgUp still wraps round, as it always has.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press("PageUp");
  await shows(page, NINE, 8);
  await page.keyboard.press("PageDown");
  await shows(page, NINE, 0);

  // Export (3): Cancel keeps the ticks; the ZIP holds those three and no other.
  const openExport = () => page.getByRole("button", { name: "Export (3) selected images" }).click();
  await openExport();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Download ZIP (3)" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  expect(await ticked(page)).toEqual([0, 2, 7]);
  await openExport();
  const [dl] = await Promise.all([
    page.waitForEvent("download", { timeout: 60_000 }),
    dialog.getByRole("button", { name: "Download ZIP (3)" }).click(),
  ]);
  const zip = readFileSync((await dl.path())!).toString("latin1");
  const held = names.filter((n) => zip.includes(`${n}.`));
  expect(held).toEqual(["one", "three", "eight"]);
});

test("the pair fits every window and never covers the photo, the panels or the header", async ({ page }) => {
  await open(page, NINE);
  const check = async (what: string, mode?: string) => {
    let m!: Awaited<ReturnType<typeof layout>>;
    await expect(async () => {
      m = await settled(page);
      expect(m.arrows, `${what}: one pair`).toBe(2);
      if (mode) expect(m.mode, what).toBe(mode);
      for (const arrow of [m.prev!, m.next!]) {
        const inside = (box: Box) => arrow.l >= box.l && arrow.r <= box.r && arrow.t >= box.t && arrow.b <= box.b;
        if (m.mode === "bar") {
          expect(inside(m.card!), `${what}: in the card`).toBe(true);
          continue;
        }
        expect(overlap(arrow, m.canvas), `${what}: off the picture`).toBe(false);
        expect(overlap(arrow, m.card), `${what}: off the strip`).toBe(false);
        expect(arrow.r - arrow.l, `${what}: 44px`).toBe(44);
        expect(inside(m.stage!), `${what}: on the stage`).toBe(true);
      }
    }).toPass({ timeout: 10_000 });
    return m;
  };
  /** The header's columns never run into each other. */
  const headerClear = async (what: string) => {
    const kids = await page.evaluate(() =>
      [...document.querySelector("[data-gallery-chrome]")!.children].map((c) => {
        const r = c.getBoundingClientRect();
        return { l: r.left, t: r.top, r: r.right, b: r.bottom };
      }));
    for (let i = 0; i < kids.length; i++)
      for (let j = i + 1; j < kids.length; j++) expect(overlap(kids[i]!, kids[j]!), `${what}: header ${i}×${j}`).toBe(false);
  };
  await check("1440×900, Tools", "gutter");
  await page.setViewportSize({ width: 1280, height: 600 });
  await check("1280×600", "gutter");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Review", exact: true }).first().click();
  const both = await check("1440×900, both sidebars", "bar");
  expect(both.chrome!.b - both.chrome!.t, "one-row header keeps its 34px").toBe(34);
  await headerClear("both sidebars");
  for (const i of [0, 1, 2]) await tick(page, i);
  for (const width of [1440, 1280, 1001]) {
    await page.setViewportSize({ width, height: 768 });
    await check(`${width}, both sidebars, three ticked`, "bar");
    await headerClear(`${width}, three ticked`);
    await expect(page.getByTestId("photo-nav-position")).toHaveText("Photo1of9");
    await expect(page.getByTestId("photo-nav-ticked")).toContainText("3");
  }
  // The dock: the Gallery is beside the stage, and its count is the fallback.
  await page.setViewportSize({ width: 1000, height: 640 });
  await page.waitForTimeout(600);
  const notice = page.getByRole("dialog").getByRole("button", { name: /^(Got it|Continue)$/ });
  if (await notice.isVisible().catch(() => false)) await notice.click();
  await page.getByRole("button", { name: "Gallery", exact: true }).filter({ visible: true }).first().click();
  await check("1000×640", "bar");
  await next(page).click();
  await shows(page, NINE, 1);
});

test("zoomed over the gutters, the pair moves to the count area and keeps focus; Fit brings it back", async ({ page }) => {
  await open(page, NINE, { width: 1440, height: 900 }, true);
  await expect(page.getByTestId("photo-nav-stage")).toHaveAttribute("data-placement", "gutter");
  const before = await settled(page);
  await next(page).focus();
  // The top bar's own button, without taking focus off the arrow.
  const zoomIn = page.getByRole("button", { name: "Zoom in", exact: true }).filter({ visible: true }).first();
  for (let i = 0; i < 6; i++) await zoomIn.evaluate((b: HTMLElement) => b.click());
  await expect(page.getByTestId("photo-nav-bar")).toBeVisible();
  await expect(next(page)).toBeFocused();
  await expect(next(page)).toHaveCount(1);
  await page.keyboard.press("Alt+0"); // back to Fit
  await expect(page.getByTestId("photo-nav-stage")).toHaveAttribute("data-placement", "gutter");
  expect(await settled(page)).toEqual(before);
  expect(await undo(page)).toBe(0);
});

test("a half-drawn shape: Enter on an arrow leaves it alone; a click places it on its own photo, then moves", async ({ page }) => {
  await open(page, NINE.slice(0, 3));
  await page.getByRole("button", { name: "Create", exact: true }).first().click();
  await page.getByRole("button", { name: "Shapes", exact: true }).first().click();
  await settled(page); // the panel slide moves the canvas
  const a = await screenPoint(page, 300, 300);
  const b = await screenPoint(page, 500, 450);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  const pending = page.locator("svg[data-draw-overlay]");
  await expect(pending).toBeVisible();
  for (const key of ["Enter", "Space"]) {
    await next(page).focus();
    await page.keyboard.press(key);
    await expect(page.getByText("Place or cancel what you're editing first")).toBeVisible();
    await expect(pending).toBeVisible();
    await shows(page, NINE, 0);
    expect(await undo(page)).toBe(0);
  }
  await next(page).click();
  await shows(page, NINE, 1);
  await expect(pending).toHaveCount(0);
  expect(await undo(page), "nothing came along").toBe(0);
  await prev(page).click();
  await shows(page, NINE, 0);
  await expect.poll(() => undo(page)).toBe(1);
  expect(JSON.parse(await page.evaluate(() => window.__annotationTool.get_shape_annotations()))).toHaveLength(1);
});

test("rapid presses land on the last one asked for; the old photo is locked meanwhile", async ({ page }) => {
  await open(page, NINE);
  await page.evaluate(() => {
    window.__ihHolds = { "load-committed": { armed: true, reached: false } };
  });
  await next(page).click();
  await expect.poll(() => page.evaluate(() => window.__ihHolds?.["load-committed"]?.reached === true)).toBe(true);
  await expect(page.locator(".canvas-wrapper")).toHaveAttribute("inert");
  await expect(page.getByTestId("switch-loading-veil")).toContainText("Loading two");
  for (let i = 0; i < 4; i++) await next(page).click();
  await prev(page).click();
  await page.evaluate(() => window.__ihHolds?.["load-committed"]?.release?.());
  await shows(page, NINE, 4);
  expect(await undo(page)).toBe(0);
});

test("a photo that won't load: the error names it, and the arrows still lead away and back", async ({ page }) => {
  await open(page, NINE.slice(0, 3));
  // Lose the second photo's stored bytes. The rows keep their file name.
  const lost = await page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const req = indexedDB.open("image-horse-dexie");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const store = req.result.transaction("originals", "readwrite").objectStore("originals");
          let n = 0;
          store.openCursor().onsuccess = (e) => {
            const cur = (e.target as IDBRequest<IDBCursorWithValue | null>).result;
            if (!cur) return resolve(n);
            if ((cur.value as { width: number }).width === 800) {
              cur.delete();
              n++;
            }
            cur.continue();
          };
        };
      }),
  );
  expect(lost).toBe(1);
  // The decoded copy is still in memory; a reload is what makes it gone.
  await page.reload();
  const resume = page.getByRole("button", { name: /Resume/ });
  await expect(thumbs(page).first().or(resume.first())).toBeVisible({ timeout: 30_000 });
  if (await resume.first().isVisible()) await resume.first().click();
  await expect(thumbs(page)).toHaveCount(3);
  await shows(page, NINE, 0);
  await next(page).click();
  await expect(page.getByText(/^Couldn't open two/).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator(".canvas-wrapper")).toHaveAttribute("inert");
  await next(page).click();
  await shows(page, NINE, 2);
  await prev(page).click();
  await expect(page.getByText(/^Couldn't open two/).first()).toBeVisible({ timeout: 30_000 });
  await prev(page).click();
  await shows(page, NINE, 0);
});

test("removing photos: the place follows, and one photo has no arrows; Batch keeps its Exceptions", async ({ page }) => {
  await open(page, NINE.slice(0, 3));
  await page.getByRole("button", { name: "Batch", exact: true }).first().click();
  await expect(page.getByTestId("photo-nav-bar")).toBeVisible();
  await thumbs(page).nth(2).hover();
  await thumbs(page).nth(2).getByLabel("Exception").click();
  await next(page).click();
  await shows(page, NINE, 1);
  await expect(thumbs(page).nth(2).getByLabel("Exception")).toHaveAttribute("aria-pressed", "true");
  await expect(thumbs(page).nth(1).getByLabel("Exception")).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  const remove = async (i: number) => {
    await thumbs(page).nth(i).hover();
    await thumbs(page).nth(i).getByLabel("Remove image").click();
    await page.getByRole("dialog").getByRole("button", { name: /^(Remove|Delete)/ }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  };
  await remove(1);
  await expect(thumbs(page)).toHaveCount(2);
  await expect(next(page)).toBeDisabled();
  await prev(page).click();
  await shows(page, NINE, 0);
  await remove(1);
  await expect(thumbs(page)).toHaveCount(1);
  await expect(next(page)).toHaveCount(0);
  await expect(prev(page)).toHaveCount(0);
});

test("wide photos: the pair sits under the picture around its place, clear of it and the strip", async ({ page }) => {
  const WIDE: Size[] = [[1600, 500], [1601, 500], [1602, 500]];
  await open(page, WIDE);
  const stage = page.getByTestId("photo-nav-stage");
  await expect(stage).toHaveAttribute("data-placement", "below");
  await expect(stage.getByTestId("photo-nav-position")).toHaveText(/1\s*of\s*3/);
  const before = await settled(page);
  for (const arrow of [before.prev, before.next]) {
    expect(arrow!.t).toBeGreaterThanOrEqual(before.canvas!.b);
    expect(arrow!.b).toBeLessThanOrEqual(before.card!.t);
  }
  await next(page).click();
  await shows(page, WIDE, 1);
  await expect(stage.getByTestId("photo-nav-position")).toHaveText(/2\s*of\s*3/);
  expect((await layout(page)).next).toEqual(before.next);
});

test("rulers on: the pair keeps off them", async ({ page }) => {
  // These 3:2 photos leave the arrows room, but not the 20px ruler as well.
  await open(page, NINE.slice(0, 3), undefined, false, { rulers: true });
  const strips = page.locator("[data-canvas-rulers] > rect");
  await expect(strips).toHaveCount(3);
  for (const i of [0, 1]) {
    if (i) await next(page).click();
    await shows(page, NINE, i);
    expect((await settled(page)).mode, "the same place for each photo").toBe("bar");
  }
});
