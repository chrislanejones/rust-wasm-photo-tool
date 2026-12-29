import { test, expect } from "../guard/test";
import type { Locator, Page } from "@playwright/test";
import { join } from "node:path";

// QC 12-23-2026 (docs/qc/qc-1223.md): photos imported while the app is still
// starting, logged out. By hand, not in the suite. Run on v10.11 (`3b542c9d`)
// and on a local merge with the two Gallery branches (#726, #724).
//
// Start-up reads the saved gallery list from IndexedDB once. Every import saves
// a new list over it. What happens depends on which comes first, so each test
// holds the read instead of racing it. Only the phone layout has a road in
// while the app starts (its picker is mounted from the first render), and it
// reopens the saved gallery without asking:
//
//   G1  A saved, the list read, then B imported, then the read answers.
//   G2  An earlier session's X: read, then A imported, then the read answers.
//   G3  An earlier session's X: A imported and saved BEFORE the read runs.
//   D1  Desktop: no picker, no drop and no paste gets in while it starts.
//   D1b A drop is taken once the editor is open, so D1 can fail.
//   D2  Desktop, nothing held: A and B at the first chance, then a reload.
//
// And two things v10.10 and v10.11 changed that the suite asks differently:
//
//   R1  Review's three default sections fill the panel at 720, 800 and 1080 px
//       tall, and Tab reaches them in the order they are shown.
//   I1  Every tool tile, light and dark: an SVG of its own that is painted and
//       hidden from a screen reader, on a button that has a name.
//   P1  #724 only (skipped where the arrows don't exist): the arrows stay put
//       while the mouse is held on one, and through a drag on the picture.

test.setTimeout(120_000);
const fx = (p: string) => join(__dirname, "..", "fixtures", p);
const X = fx("checker.png");
const A = fx("sky-building.png");
const B = fx("resize-256.png");

type Gate = { asked: boolean; read: () => Promise<void>; answer: () => void };
declare global { interface Window { __qcGate: Gate } }

/** Hold start-up's one read of the saved list. Nothing is read until
 *  `readNow`, and the app gets that answer only at `answer`. A save's own read
 *  is not held. */
async function holdRead(page: Page) {
  await page.addInitScript(() => {
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (this: IDBObjectStore, key: IDBValidKey) {
      if (this.name !== "manifest" || this.transaction.mode !== "readonly" || window.__qcGate.asked) return get.call(this, key);
      const db = this.transaction.db;
      const fake = { result: undefined as unknown, onsuccess: null as null | (() => void) };
      window.__qcGate = {
        asked: true,
        read: () => new Promise((resolve, reject) => {
          const r = get.call(db.transaction("manifest").objectStore("manifest"), key);
          r.onsuccess = () => { fake.result = r.result; resolve(); };
          r.onerror = () => reject(r.error);
        }),
        answer: () => fake.onsuccess?.(),
      };
      return fake as unknown as IDBRequest;
    };
    window.__qcGate = { asked: false, read: async () => {}, answer: () => {} };
  });
}
const asked = (page: Page) => page.waitForFunction(() => window.__qcGate.asked);
const readNow = (page: Page) => page.evaluate(() => window.__qcGate.read());
const answer = (page: Page) => page.evaluate(() => window.__qcGate.answer());

// `fallback`, not `continue`: the backend guard still has the last word.
async function offline(page: Page) {
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(u.hostname) || ["blob:", "data:"].includes(u.protocol) ? route.fallback() : route.abort();
  });
}
const pick = async (page: Page, files: Parameters<ReturnType<Page["locator"]>["setInputFiles"]>[0]) => {
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(files);
};
/** Names in the saved list, as a reload would find them. */
const saved = (page: Page) =>
  page.evaluate(() => new Promise<string[]>((resolve) => {
    const req = indexedDB.open("image-horse-gallery");
    req.onupgradeneeded = () => req.transaction!.abort(); // read-only: never create it
    req.onerror = () => resolve([]);
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("manifest")) { db.close(); resolve([]); return; }
      const c = db.transaction("manifest").objectStore("manifest").openCursor();
      c.onsuccess = () => { db.close(); resolve((c.result?.value?.photos ?? []).map((p: { name: string }) => p.name).sort()); };
    };
  }));
const thumbs = (page: Page) => page.locator("[data-gallery-strip] [data-id]");
const resume = (page: Page) => page.getByRole("button", { name: "Resume editing" });

/** Start-up is over: the splash is gone. */
const started = async (page: Page) => {
  await expect(page.getByLabel("Loading Image Horse").or(thumbs(page)).or(resume(page)).first()).toBeVisible();
  await expect(page.getByLabel("Loading Image Horse")).toHaveCount(0, { timeout: 30_000 });
};

/** Close the page and come back with nothing held: the photos in the gallery. */
async function comeBack(page: Page, width: number): Promise<number> {
  const next = await page.context().newPage();
  await next.setViewportSize({ width, height: 844 });
  await offline(next);
  await page.close();
  await next.goto("/");
  await started(next);
  if (width > 600) await resume(next).click();
  await expect(thumbs(next).first()).toBeVisible();
  const n = (await saved(next)).length;
  await expect(thumbs(next)).toHaveCount(n);
  return n;
}
/** Start-up on a phone with its read of the list held, X already saved or not. */
async function phone(first: Page, earlier: boolean): Promise<Page> {
  let page = first;
  await page.setViewportSize({ width: 390, height: 844 });
  await offline(page);
  if (earlier) {
    await page.goto("/");
    await pick(page, [X]);
    await expect(thumbs(page)).toHaveCount(1, { timeout: 30_000 });
    await expect.poll(() => saved(page)).toEqual(["checker"]);
    page = await first.context().newPage();
    await page.setViewportSize({ width: 390, height: 844 });
    await offline(page);
    await first.close();
  }
  await holdRead(page);
  await page.goto("/");
  await asked(page);
  return page;
}

test("G1 phone: B imported after the list was read: B stays", async ({ page: first }) => {
  const page = await phone(first, false);
  await pick(page, [A]);
  await expect.poll(() => saved(page)).toEqual(["sky-building"]);
  await readNow(page); // finds this session's own [A]
  await pick(page, [B]);
  await expect.poll(() => saved(page)).toEqual(["resize-256", "sky-building"]);
  await answer(page);
  await started(page);
  await expect(thumbs(page)).toHaveCount(2);
  expect(await comeBack(page, 390)).toBe(2);
});

test("G2 phone: an earlier gallery, read before A was imported: both stay", async ({ page: first }) => {
  const page = await phone(first, true);
  await readNow(page); // finds [X]
  await pick(page, [A]);
  await expect.poll(() => saved(page)).toContain("sky-building");
  await answer(page);
  await started(page);
  await expect(thumbs(page)).toHaveCount(2);
  expect(await comeBack(page, 390)).toBe(2);
});

test("G3 phone: an earlier gallery, A imported and saved before the read: both stay", async ({ page: first }) => {
  const page = await phone(first, true);
  await pick(page, [A]);
  await expect.poll(() => saved(page)).toContain("sky-building");
  await readNow(page);
  await answer(page);
  await started(page);
  await expect(thumbs(page)).toHaveCount(2);
  expect(await comeBack(page, 390)).toBe(2);
});

test("D1 desktop: nothing can be imported while the app starts", async ({ page }) => {
  await offline(page);
  await holdRead(page);
  await page.goto("/");
  await asked(page);
  await expect(page.getByLabel("Loading Image Horse").first()).toBeVisible();
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  const taken = await page.evaluate(() => {
    const dt = new DataTransfer();
    // Two files: a drop of one asks first, two go straight into the gallery.
    for (const n of ["a.png", "b.png"]) dt.items.add(new File(["x"], n, { type: "image/png" }));
    const drag = new DragEvent("dragover", { dataTransfer: dt, bubbles: true, cancelable: true });
    const paste = new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true });
    const drop = new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true });
    // Whoever takes one of these calls preventDefault on it.
    return { drag: !window.dispatchEvent(drag), drop: !document.body.dispatchEvent(drop), paste: !document.body.dispatchEvent(paste) };
  });
  expect(taken).toEqual({ drag: false, drop: false, paste: false });
});

test("D1b desktop: a drop is taken once the editor is open", async ({ page }) => {
  await editor(page, 900);
  await expect.poll(() => page.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(["x"], "a.txt", { type: "text/plain" })); // not an image: taken, then refused
    return !document.body.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
  })).toBe(true);
});

test("D2 desktop: two photos at the first chance, then a reload: both", async ({ page }) => {
  await offline(page);
  await page.goto("/");
  await pick(page, [A, B]);
  await expect(thumbs(page)).toHaveCount(2);
  await expect.poll(() => saved(page)).toHaveLength(2);
  expect(await comeBack(page, 1280)).toBe(2);
});

const review = (page: Page) => page.getByRole("complementary", { name: "Review" });
async function editor(page: Page, height: number, photos = 1) {
  await offline(page);
  await page.setViewportSize({ width: 1440, height });
  await page.goto("/");
  await pick(page, [fx("paper-1200x900.png"), A].slice(0, photos));
  await expect(page.locator("canvas.main-canvas")).toBeVisible({ timeout: 60_000 });
  await expect(thumbs(page)).toHaveCount(photos);
}

for (const height of [720, 800, 1080]) {
  test(`R1 Review at ${height} px: three sections fill the panel, Tab goes down it`, async ({ page }) => {
    await editor(page, height);
    if (!(await review(page).isVisible())) await page.getByRole("button", { name: "Review", exact: true }).first().click();
    await expect(review(page).locator("section[data-section]")).toHaveCount(3);
    const layout = () => review(page).evaluate((p) => {
      const body = p.querySelector("[data-review-body]")!;
      const b = body.getBoundingClientRect();
      const secs = [...p.querySelectorAll<HTMLElement>("section[data-section]")];
      return {
        keys: secs.map((s) => s.dataset.section),
        heights: secs.map((s) => Math.round(s.getBoundingClientRect().height)),
        gap: Math.round(b.bottom - secs.at(-1)!.getBoundingClientRect().bottom),
        overflow: body.scrollHeight - body.clientHeight,
      };
    });
    await expect.poll(async () => (await layout()).gap).toBeLessThanOrEqual(1);
    const m = await layout();
    test.info().annotations.push({ type: `review ${height}`, description: JSON.stringify(m) });
    console.log(`review ${height}`, JSON.stringify(m));
    expect(m.keys).toEqual(["history", "reselect", "layers"]);
    expect(m.overflow).toBeLessThanOrEqual(1);
    expect(Math.max(...m.heights) - Math.min(...m.heights)).toBeLessThanOrEqual(2);

    // The first button that can take focus: Undo is disabled on a fresh photo.
    await review(page).locator("section[data-section]").first().locator("button:enabled").first().focus();
    const first = await page.evaluate(() => (document.activeElement?.closest("section[data-section]") as HTMLElement | null)?.dataset.section);
    expect(first, "focus starts in History").toBe("history");
    const seen: string[] = [first!];
    for (let i = 0; i < 60; i++) {
      const at = await page.evaluate(() => (document.activeElement?.closest("section[data-section]") as HTMLElement | null)?.dataset.section ?? null);
      if (at && seen.at(-1) !== at) seen.push(at);
      if (at === null && seen.length === 3) break;
      await page.keyboard.press("Tab");
    }
    expect(seen).toEqual(["history", "reselect", "layers"]);
  });
}

test("I1 every tool tile has its own painted icon and a name, light and dark", async ({ page }, info) => {
  await editor(page, 1080, 2); // Batch wants two photos
  const groups = page.getByRole("toolbar", { name: "Select tool group" });
  const COUNTS = { Enhance: 5, Select: 6, Create: 13, Edit: 10, Batch: 8 };
  const tiles = (bar: Locator) => bar.getByRole("button").evaluateAll((bs) => bs.map((b) => {
    const svg = b.querySelector("svg");
    // Seen, not just there: opacity multiplies down from the page to the path,
    // and `none`, `rgba(…, 0)` and `… / 0)` draw nothing.
    const clear = (paint: string, alpha: string) =>
      Number(alpha) === 0 || /^(none|transparent)$|^rgba\(.*, 0\)$|\/ 0%?\)$/.test(paint);
    const seen = (p: Element) => {
      let opacity = 1;
      for (let e: Element | null = p; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
      const c = getComputedStyle(p);
      return opacity > 0 && c.visibility === "visible" && !(clear(c.fill, c.fillOpacity) && clear(c.stroke, c.strokeOpacity));
    };
    return {
      name: b.getAttribute("aria-label") ?? "",
      art: svg?.innerHTML ?? "",
      px: Math.round(svg?.getBoundingClientRect().width ?? 0),
      painted: [...(svg?.querySelectorAll("path") ?? [])].some(seen),
      hidden: !!svg?.closest('[aria-hidden="true"]'),
    };
  }));
  for (const theme of ["light", "dark"]) {
    await page.evaluate((dark) => document.documentElement.classList.toggle("dark", dark), theme === "dark");
    const all = await tiles(groups);
    for (const [group, count] of Object.entries(COUNTS)) {
      await groups.getByRole("button", { name: group, exact: true }).click();
      const bar = page.getByRole("toolbar", { name: `${group} sub-tools` });
      await expect(bar).toBeVisible();
      // The bar fades in from opacity 0, so wait for its icons to show.
      await expect.poll(async () => (await tiles(bar)).filter((t) => !t.painted).map((t) => t.name), `${theme} ${group}: hidden icons`).toEqual([]);
      const own = await tiles(bar);
      expect(own.length, `${theme} ${group}`).toBe(count);
      all.push(...own);
      await page.screenshot({ path: info.outputPath(`tools-${group}-${theme}.png`), animations: "disabled", clip: { x: 0, y: 0, width: 285, height: 290 } });
    }
    for (const t of all) expect(t, `${theme} ${t.name}`).toEqual({ name: expect.stringMatching(/\S/), art: expect.stringMatching(/<path/), px: expect.any(Number), painted: true, hidden: true });
    expect(Math.min(...all.map((t) => t.px)), `${theme}: no tile is empty`).toBeGreaterThan(12);
    expect(new Set(all.map((t) => t.art)).size, `${theme}: no two tiles share a drawing`).toBe(all.length);
    console.log(theme, all.length, "tiles");
  }
});

test("P1 the Gallery arrows hold still through a press", async ({ page }) => {
  await editor(page, 900, 2);
  const next = page.getByRole("button", { name: "Next photo", exact: true });
  test.skip((await next.count()) === 0, "no arrows on this build");
  const place = () => page.locator("[data-photo-nav]").evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; }));
  // Settled: the same place twice, 200 ms apart.
  let last = "";
  await expect.poll(async () => { const now = JSON.stringify(await place()); const same = now === last; last = now; return same; }, { intervals: [200] }).toBe(true);
  const still = await place();
  expect(still).toHaveLength(2);

  const b = (await next.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  for (let i = 0; i < 10; i++) { await page.waitForTimeout(50); expect(await place(), "held on the arrow").toEqual(still); }
  await page.mouse.move(b.x + b.width / 2, b.y + 300);
  await page.mouse.up(); // let go elsewhere: no click

  const c = (await page.locator("canvas.main-canvas").boundingBox())!;
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(c.x + c.width / 2 + i * 12, c.y + c.height / 2 + i * 6); expect(await place(), "a drag on the picture").toEqual(still); }
  await page.mouse.up();
});
