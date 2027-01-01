import { test, expect } from "./guard/test";
import { dropFilesOnWindow } from "./fileDrops";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Open keeps the file (.ihorse Night 5, ADR-117 §6): a project opened with the
// open picker or dropped on the window saves back into its own file, and a
// photo's file is remembered across a reload.
//
// Headless Chromium's pickers close at once, so the page gets stand-ins. They
// hand out REAL file handles, from the origin private file system (OPFS):
// those can be kept in IndexedDB as a real one is, and written through
// `createWritable`, so the reload and the write-back here are the real thing.
// Only the choosing is faked.
test.setTimeout(180_000);
const PNG = join(__dirname, "fixtures", "checker.png");
const SAMPLE = join(__dirname, "fixtures", "sample-project.ihorse");

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

/** Pickers that answer with OPFS files: the save picker creates the suggested
 *  name, the open picker returns the file named in `__openName`. A drop's
 *  items answer with the OPFS file of the same name, as Chrome answers with
 *  the file on disk. Each page counts what it was asked. */
async function opfsPickers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const asked: string[] = [];
    let opened = 0;
    w.__asked = asked;
    w.__opened = () => opened;
    const root = () => navigator.storage.getDirectory();
    Object.defineProperty(window, "showSaveFilePicker", {
      configurable: true,
      value: async (o: { suggestedName: string }) => {
        asked.push(o.suggestedName);
        return (await root()).getFileHandle(o.suggestedName, { create: true });
      },
    });
    Object.defineProperty(window, "showOpenFilePicker", {
      configurable: true,
      value: async () => {
        opened += 1;
        return [await (await root()).getFileHandle(String(w.__openName))];
      },
    });
    Object.defineProperty(DataTransferItem.prototype, "getAsFileSystemHandle", {
      configurable: true,
      value(this: DataTransferItem) {
        const file = this.getAsFile(); // now: the item list empties after the event
        return file ? root().then((r) => r.getFileHandle(file.name)).catch(() => null) : Promise.resolve(null);
      },
    });
  });
}

/** Put bytes in an OPFS file, as if it were a project on the desktop. */
async function placeFile(page: Page, name: string, bytes: Buffer): Promise<void> {
  await page.evaluate(
    async ({ name, b64 }) => {
      const handle = await (await navigator.storage.getDirectory()).getFileHandle(name, { create: true });
      const out = await handle.createWritable();
      await out.write(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
      await out.close();
    },
    { name, b64: bytes.toString("base64") },
  );
}

/** An OPFS file as it is now: when it was last written, and its first bytes. */
const fileState = (page: Page, name: string) =>
  page.evaluate(async (name) => {
    const file = await (await (await navigator.storage.getDirectory()).getFileHandle(name)).getFile();
    const head = [...new Uint8Array(await file.slice(0, 120).arrayBuffer())];
    return { modified: file.lastModified, size: file.size, head };
  }, name);

const asked = (page: Page) => page.evaluate(() => (window as unknown as { __asked: string[] }).__asked);

/** Saved back: the file was written after `before`, and it is a project.
 *  Closing the writer swaps the new file in, and a read during that swap throws
 *  NotFoundError or NotReadableError. expect.poll stops on a throw, so those two
 *  count as "not written yet"; a file that never comes back still times out. */
async function expectWrittenSince(page: Page, name: string, before: number): Promise<void> {
  let head: number[] = [];
  await expect
    .poll(
      async () => {
        try {
          const state = await fileState(page, name);
          head = state.head;
          return state.modified;
        } catch (error) {
          if (/NotFoundError|NotReadableError/.test(String(error))) return 0;
          throw error;
        }
      },
      { message: `${name} was written`, timeout: 30_000 },
    )
    .toBeGreaterThan(before);
  expect(head.slice(0, 4), "a ZIP").toEqual([0x50, 0x4b, 0x03, 0x04]);
  expect(Buffer.from(head).toString("latin1")).toContain("application/vnd.imagehorse.project");
}

async function openWithPhoto(page: Page): Promise<void> {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([PNG]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForTimeout(1500);
  // Keys go to the page, not to the file input that took the files.
  await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});
}

async function sampleOpened(page: Page): Promise<void> {
  await expect(page.getByText("Opened Sample project", { exact: true })).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });
  await page.waitForTimeout(1000);
}

test("Ctrl+O opens a project with the open picker, and its first Ctrl+S saves back into it", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await placeFile(page, "Opened.ihorse", readFileSync(SAMPLE));
  await page.evaluate(() => ((window as unknown as Record<string, unknown>).__openName = "Opened.ihorse"));
  const before = (await fileState(page, "Opened.ihorse")).modified;

  await page.keyboard.press("Control+o");
  await sampleOpened(page);
  expect(await page.evaluate(() => (window as unknown as { __opened: () => number }).__opened())).toBe(1);

  await page.keyboard.press("Control+s");
  await expectWrittenSince(page, "Opened.ihorse", before);
  expect(await asked(page), "no save picker: it is the file that was opened").toEqual([]);
  await expect(page.getByText("Saved Opened.ihorse")).toBeVisible();
});

test("a project dropped on the window saves back into the file it was dropped from", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  const bytes = readFileSync(SAMPLE);
  await placeFile(page, "Dropped.ihorse", bytes);
  const before = (await fileState(page, "Dropped.ihorse")).modified;

  // The dropped file carries its date from the disk, as a real drop's does: a
  // save compares it with the file before writing (ADR-117 §8).
  await dropFilesOnWindow(page, [{ name: "Dropped.ihorse", bytes, lastModified: before }]);
  await sampleOpened(page);

  await page.keyboard.press("Control+s");
  await expectWrittenSince(page, "Dropped.ihorse", before);
  expect(await asked(page), "no save picker").toEqual([]);
});

test("after a reload, Ctrl+S still saves into the file the photo was saved to", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await page.keyboard.press("Control+s");
  await expect.poll(() => asked(page), { timeout: 30_000 }).toEqual(["checker.ihorse"]);
  await expect(page.getByText("Saved checker.ihorse")).toBeVisible({ timeout: 30_000 });
  const first = (await fileState(page, "checker.ihorse")).modified;

  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });
  await page.waitForTimeout(1500);
  await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});

  await page.keyboard.press("Control+s");
  await expectWrittenSince(page, "checker.ihorse", first);
  expect(await asked(page), "this page never asked where").toEqual([]);
});
