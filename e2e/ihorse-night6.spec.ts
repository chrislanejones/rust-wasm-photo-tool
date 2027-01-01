import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The status bar names the .ihorse file a photo is saved in, and says when the
// photo has changed since (.ihorse Night 6, ADR-117 §7). Above all it must
// never read "saved" for work that isn't in the file, and a switch, a reload
// or an open must not read "edited" for work that is.
//
// The pickers are Night 5's stand-ins: REAL file handles from the origin
// private file system (OPFS), so the stored row a reload reads is real.
test.setTimeout(180_000);
const PNG = join(__dirname, "fixtures", "checker.png");
const SAMPLE = join(__dirname, "fixtures", "sample-project.ihorse");
const SKY = join(__dirname, "fixtures", "sky-building.png");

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

const asked = (page: Page) => page.evaluate(() => (window as unknown as { __asked: string[] }).__asked);

async function openWithPhoto(page: Page, files: string[] = [PNG]): Promise<void> {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(files);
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

const marker = (page: Page) => page.getByTestId("status-project-file");

/** The marker reads `name`, saved or edited, and stays that way: a false
 *  "edited" that lands a moment late would otherwise slip past. */
async function expectMarker(page: Page, name: string, edited: boolean): Promise<void> {
  await expect(marker(page)).toHaveAttribute("data-edited", String(edited), { timeout: 30_000 });
  // The words on screen; "Saved" beside them is for a screen reader only.
  await expect(marker(page).locator("span.truncate")).toHaveText(edited ? `${name} · edited` : name);
  await expect(marker(page)).toContainText(edited ? `${name} · edited` : `Saved${name}`);
  await page.waitForTimeout(1500);
  await expect(marker(page), "still").toHaveAttribute("data-edited", String(edited));
}

async function save(page: Page, name: string): Promise<void> {
  await page.keyboard.press("Control+s");
  await expect(page.getByText(`Saved ${name}`).first()).toBeVisible({ timeout: 30_000 });
}

/** Flip Horizontal: an edit with its own undo step. */
const edit = (page: Page) => page.keyboard.press("Alt+f");

async function reloadAndResume(page: Page): Promise<void> {
  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });
  await page.waitForTimeout(1500);
  await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});
}

test("a save names its file; an edit marks it edited, and Ctrl+S clears that", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await expect(marker(page), "no file yet").toHaveCount(0);

  await save(page, "checker.ihorse");
  await expectMarker(page, "checker.ihorse", false);
  await expect(marker(page)).toHaveAttribute("title", /saved in checker\.ihorse\. Ctrl\+S saves into it again/);

  await edit(page);
  await expectMarker(page, "checker.ihorse", true);
  await expect(marker(page)).toHaveAttribute("title", /Changed since it was saved in checker\.ihorse/);

  await save(page, "checker.ihorse");
  await expectMarker(page, "checker.ihorse", false);
});

test("switching to another photo and back still reads saved, and the other photo has no file", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page, [PNG, SKY]);
  await page.keyboard.press("Control+s");
  await expect.poll(() => asked(page), { timeout: 30_000 }).toHaveLength(1);
  const [name] = await asked(page);
  await expectMarker(page, name, false);

  await page.keyboard.press("PageDown");
  await expect(marker(page), "the other photo saves nowhere yet").toHaveCount(0, { timeout: 30_000 });
  await page.waitForTimeout(1500);
  await page.keyboard.press("PageUp");
  await expectMarker(page, name, false);

  // An edit on the way back still counts.
  await edit(page);
  await expectMarker(page, name, true);
});

test("after a reload the status bar still knows: saved stays saved, edited stays edited", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await save(page, "checker.ihorse");
  await expectMarker(page, "checker.ihorse", false);

  await reloadAndResume(page);
  await expectMarker(page, "checker.ihorse", false);

  await edit(page);
  await expectMarker(page, "checker.ihorse", true);
  await page.waitForTimeout(2500); // the autosave, and the stored note
  await reloadAndResume(page);
  await expectMarker(page, "checker.ihorse", true);
});

test("a project opened with Ctrl+O names its own file and reads saved", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await placeFile(page, "Opened.ihorse", readFileSync(SAMPLE));
  await page.evaluate(() => ((window as unknown as Record<string, unknown>).__openName = "Opened.ihorse"));
  await page.keyboard.press("Control+o");
  await sampleOpened(page);
  await expectMarker(page, "Opened.ihorse", false);

  await edit(page);
  await expectMarker(page, "Opened.ihorse", true);
});

test("where a save is a download, the bar names the copy, and an edit marks it", async ({ page }) => {
  await page.addInitScript(() => {
    // Firefox and Safari: no way to write a file in place.
    Object.defineProperty(window, "showSaveFilePicker", { configurable: true, value: undefined });
  });
  await openWithPhoto(page);
  const download = page.waitForEvent("download");
  await page.keyboard.press("Control+s");
  expect((await download).suggestedFilename()).toBe("checker.ihorse");
  await expectMarker(page, "checker.ihorse", false);
  await expect(marker(page)).toHaveAttribute("title", /the copy you downloaded, checker\.ihorse/);

  await edit(page);
  await expectMarker(page, "checker.ihorse", true);
  await expect(marker(page)).toHaveAttribute("title", /Ctrl\+S downloads a new copy/);
});
