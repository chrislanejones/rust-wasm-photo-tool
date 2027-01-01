import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Save in place and opening from the desktop (.ihorse Night 4, ADR-117 §6).
//
// Headless Chromium has the File System Access API, but its save picker closes
// at once as if the person pressed Cancel, and nothing launches the app from a
// desktop. So the page gets a stand-in picker and launch queue (below) that
// keep every byte written, and the tests read those bytes back.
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

/** A save picker that hands out in-page files and records what is written.
 *  With `launch`, also a launch queue that delivers that file once, as Chrome
 *  does when a project is double-clicked. */
async function stubFileSystem(page: Page, launch?: { name: string; base64: string }): Promise<void> {
  await page.addInitScript((launch) => {
    type Saved = { name: string; bytes: number[] };
    const w = window as unknown as Record<string, unknown>;
    const saved: Saved[] = [];
    const asked: string[] = [];
    const permissionAsks: string[] = [];
    w.__saved = saved;
    w.__asked = asked;
    w.__permissionAsks = permissionAsks;
    const handle = (name: string, initial: Blob, fromOpen: boolean) => {
      let granted = !fromOpen;
      // Like a file on disk: it reads back what was last written, dated by
      // that write, so a save's "did anything else change it?" check (ADR-117
      // §8) sees what it would see on a real disk.
      let disk = new File([initial], name);
      return {
        kind: "file",
        name,
        getFile: async () => disk,
        queryPermission: async () => (granted ? "granted" : "prompt"),
        requestPermission: async () => {
          permissionAsks.push(name);
          granted = true;
          return "granted";
        },
        createWritable: async () => {
          const parts: Blob[] = [];
          return {
            write: async (b: Blob) => void parts.push(b),
            close: async () => {
              disk = new File(parts, name);
              saved.push({ name, bytes: [...new Uint8Array(await new Blob(parts).arrayBuffer())] });
            },
            abort: async () => {},
          };
        },
      };
    };
    Object.defineProperty(window, "showSaveFilePicker", {
      configurable: true,
      value: async (o: { suggestedName: string }) => {
        asked.push(o.suggestedName);
        return handle(o.suggestedName, new Blob([]), false);
      },
    });
    if (launch) {
      const bytes = Uint8Array.from(atob(launch.base64), (c) => c.charCodeAt(0));
      let delivered = false;
      Object.defineProperty(window, "launchQueue", {
        configurable: true,
        value: {
          setConsumer: (consumer: (p: { files: unknown[] }) => void) => {
            if (delivered) return;
            delivered = true;
            consumer({ files: [handle(launch.name, new Blob([bytes]), true)] });
          },
        },
      });
    }
  }, launch);
}

const saved = (page: Page) => page.evaluate(() => (window as unknown as { __saved: { name: string; bytes: number[] }[] }).__saved);
const asked = (page: Page) => page.evaluate(() => (window as unknown as { __asked: string[] }).__asked);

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

/** A ZIP whose first entry is the project's mimetype (ADR-117 §1). */
function expectProject(bytes: number[]): void {
  expect(bytes.slice(0, 4), "a ZIP").toEqual([0x50, 0x4b, 0x03, 0x04]);
  expect(Buffer.from(bytes.slice(0, 120)).toString("latin1")).toContain("application/vnd.imagehorse.project");
}

test("Ctrl+S asks where once, then saves into the same file; Ctrl+Shift+S asks again", async ({ page }) => {
  await stubFileSystem(page);
  await openWithPhoto(page);

  await page.keyboard.press("Control+s");
  await expect.poll(() => saved(page).then((s) => s.length), { timeout: 30_000 }).toBe(1);
  expect(await asked(page)).toEqual(["checker.ihorse"]);
  expect((await saved(page))[0].name).toBe("checker.ihorse");
  expectProject((await saved(page))[0].bytes);

  await page.keyboard.press("Control+s");
  await expect.poll(() => saved(page).then((s) => s.length), { timeout: 30_000 }).toBe(2);
  expect(await asked(page), "no second question").toEqual(["checker.ihorse"]);
  expect((await saved(page))[1].name).toBe("checker.ihorse");

  await page.keyboard.press("Control+Shift+s");
  await expect.poll(() => asked(page).then((a) => a.length), { timeout: 30_000 }).toBe(2);
  await expect.poll(() => saved(page).then((s) => s.length), { timeout: 30_000 }).toBe(3);
});

test("Ctrl+S saves the project from inside a text field, instead of the browser's Save page", async ({ page }) => {
  await stubFileSystem(page);
  await openWithPhoto(page);
  await page.keyboard.press("Alt+Comma");
  const search = page.getByPlaceholder("Search tools, settings, and actions…");
  await expect(search).toBeFocused();
  await page.keyboard.press("Control+s");
  await expect.poll(() => saved(page).then((s) => s.length), { timeout: 30_000 }).toBe(1);
  await expect(search, "the field kept what it had").toHaveValue("");
});

test("the palette has Save Project As…, which always asks", async ({ page }) => {
  await stubFileSystem(page);
  await openWithPhoto(page);
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press("Alt+Comma");
    const search = page.getByPlaceholder("Search tools, settings, and actions…");
    await search.fill("Save Project As");
    await page.getByRole("option", { name: /^Save Project As… \(\.ihorse\)/ }).click();
    await expect.poll(() => saved(page).then((s) => s.length), { timeout: 30_000 }).toBe(i + 1);
  }
  expect(await asked(page)).toEqual(["checker.ihorse", "checker.ihorse"]);
});

test("a project double-clicked on the desktop opens, and its first Ctrl+S writes back into it", async ({ page }) => {
  await stubFileSystem(page, { name: "Launched.ihorse", base64: readFileSync(SAMPLE).toString("base64") });
  await blockExternalNetwork(page);
  await page.goto("/");
  // The toast names the project (its manifest), not the file.
  await expect(page.getByText("Opened Sample project", { exact: true })).toBeVisible({ timeout: 60_000 });
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForTimeout(1500);
  // No click first: nothing took focus (no file input was used), and this
  // photo fills the window, so a corner of the canvas sits under the top bar.

  await page.keyboard.press("Control+s");
  await expect.poll(() => saved(page).then((s) => s.length), { timeout: 30_000 }).toBe(1);
  expect(await asked(page), "no picker: it is the file that was opened").toEqual([]);
  expect((await saved(page))[0].name).toBe("Launched.ihorse");
  expectProject((await saved(page))[0].bytes);
  // A file opened from the desktop is read-only until the person allows it.
  expect(await page.evaluate(() => (window as unknown as { __permissionAsks: string[] }).__permissionAsks)).toEqual(["Launched.ihorse"]);
});
