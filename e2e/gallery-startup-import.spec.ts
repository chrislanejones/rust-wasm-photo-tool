import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// Photos imported while the app is still starting. Start-up reads the saved
// gallery list once, and every import saves the list, so either can come first.
// Each test holds the read instead of racing it (ADR-121). The phone layout is
// the one with a file picker mounted during start-up, and it reopens the saved
// gallery without asking. Found by QC 12-23-2026 (docs/qc/qc-1223.md).

const fx = (name: string) => join(__dirname, "fixtures", name);
const EARLIER = fx("checker.png");
const A = fx("sky-building.png");
const B = fx("resize-256.png");

declare global {
  interface Window { __heldRead: { asked: boolean; read: () => Promise<void>; answer: () => void } }
}

/** Hold the page's first read of the saved list: it runs at `read`, and the app
 *  gets the answer at `answer`. Saves read inside a write and are not held. */
async function holdFirstRead(page: Page) {
  await page.addInitScript(() => {
    const get = IDBObjectStore.prototype.get;
    window.__heldRead = { asked: false, read: async () => {}, answer: () => {} };
    IDBObjectStore.prototype.get = function (this: IDBObjectStore, key: IDBValidKey) {
      if (this.name !== "manifest" || this.transaction.mode !== "readonly" || window.__heldRead.asked) return get.call(this, key);
      const db = this.transaction.db;
      const held = { result: undefined as unknown, onsuccess: null as null | (() => void) };
      window.__heldRead = {
        asked: true,
        read: () => new Promise((resolve, reject) => {
          const r = get.call(db.transaction("manifest").objectStore("manifest"), key);
          r.onsuccess = () => { held.result = r.result; resolve(); };
          r.onerror = () => reject(r.error);
        }),
        answer: () => held.onsuccess?.(),
      };
      return held as unknown as IDBRequest;
    };
  });
}

/** Names in the saved list, as a reload would find them. */
const saved = (page: Page) =>
  page.evaluate(() => new Promise<string[]>((resolve) => {
    const req = indexedDB.open("image-horse-gallery");
    req.onupgradeneeded = () => req.transaction!.abort(); // never create it here
    req.onerror = () => resolve([]);
    req.onsuccess = () => {
      const db = req.result;
      const c = db.transaction("manifest").objectStore("manifest").openCursor();
      c.onsuccess = () => { db.close(); resolve((c.result?.value?.photos ?? []).map((p: { name: string }) => p.name).sort()); };
    };
  }));

const thumbs = (page: Page) => page.locator("[data-gallery-strip] [data-id]");
const pick = async (page: Page, file: string) => {
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(file);
};
async function newPhonePage(from: Page): Promise<Page> {
  const page = await from.context().newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  return page;
}

/** A phone whose start-up is held at the read, with or without a gallery saved earlier. */
async function starting(first: Page, earlier: boolean): Promise<Page> {
  let page = first;
  await page.setViewportSize({ width: 390, height: 844 });
  if (earlier) {
    await page.goto("/");
    await pick(page, EARLIER);
    await expect(thumbs(page)).toHaveCount(1);
    await expect.poll(() => saved(page)).toEqual(["checker"]);
    page = await newPhonePage(first);
    await first.close();
  }
  await holdFirstRead(page);
  await page.goto("/");
  await page.waitForFunction(() => window.__heldRead.asked);
  return page;
}
const read = (page: Page) => page.evaluate(() => window.__heldRead.read());
const answer = (page: Page) => page.evaluate(() => window.__heldRead.answer());

/** Both photos are open now, and again in a new page. */
async function bothStay(page: Page, names: string[]) {
  await expect(thumbs(page)).toHaveCount(2);
  await expect.poll(() => saved(page)).toEqual(names);
  const next = await newPhonePage(page);
  await page.close();
  await next.goto("/");
  await expect(thumbs(next)).toHaveCount(2);
}

test("an import saved before the read keeps the earlier gallery", async ({ page: first }) => {
  const page = await starting(first, true);
  await pick(page, A);
  await expect.poll(() => saved(page)).toContain("sky-building");
  // Before the app has read anything: a tab closed here must lose neither.
  expect(await saved(page)).toEqual(["checker", "sky-building"]);
  await read(page);
  await answer(page);
  await bothStay(page, ["checker", "sky-building"]);
});

test("an import between the read and its answer keeps the earlier gallery", async ({ page: first }) => {
  const page = await starting(first, true);
  await read(page);
  await pick(page, A);
  await expect.poll(() => saved(page)).toContain("sky-building");
  await answer(page);
  await bothStay(page, ["checker", "sky-building"]);
});

test("a second import keeps the first", async ({ page: first }) => {
  const page = await starting(first, false);
  await pick(page, A);
  await expect.poll(() => saved(page)).toEqual(["sky-building"]);
  await read(page);
  await pick(page, B);
  await expect.poll(() => saved(page)).toContain("resize-256");
  await answer(page);
  await bothStay(page, ["resize-256", "sky-building"]);
});
