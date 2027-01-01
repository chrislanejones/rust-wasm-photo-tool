import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// A Ctrl+S whose .ihorse file changed on disk since this app last wrote or
// opened it asks first (.ihorse Night 7, ADR-117 §8): Replace it, Save As, or
// Cancel. Another tab, a sync service bringing another device's copy, or
// another app writing the file must never be overwritten without a word.
//
// The pickers are Night 5's stand-ins: REAL file handles from the origin
// private file system (OPFS), so the dates and sizes compared are real ones.
// "Someone else" is the page writing the same OPFS file.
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
 *  name, or `__saveAsName` when a test sets one; the open picker returns the
 *  file named in `__openName`. The save picker counts what it was asked. */
async function opfsPickers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    const asked: string[] = [];
    w.__asked = asked;
    const root = () => navigator.storage.getDirectory();
    Object.defineProperty(window, "showSaveFilePicker", {
      configurable: true,
      value: async (o: { suggestedName: string }) => {
        asked.push(o.suggestedName);
        return (await root()).getFileHandle(String(w.__saveAsName ?? o.suggestedName), { create: true });
      },
    });
    Object.defineProperty(window, "showOpenFilePicker", {
      configurable: true,
      value: async () => [await (await root()).getFileHandle(String(w.__openName))],
    });
  });
}

/** Someone else writes `name`: other bytes, a later date. */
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

const THEIRS = Buffer.from("someone else's copy");

/** The file's first bytes, as text: "PK" for a project this app wrote. */
const head = (page: Page, name: string) =>
  page.evaluate(async (name) => {
    const file = await (await (await navigator.storage.getDirectory()).getFileHandle(name)).getFile();
    return new TextDecoder().decode(await file.slice(0, 19).arrayBuffer());
  }, name);

/** The file becomes a project this app wrote. Closing a writer swaps the new
 *  file in, and a read during that swap throws NotFoundError or
 *  NotReadableError: those count as "not yet" (as ihorse-night5 does). */
async function expectProject(page: Page, name: string): Promise<void> {
  await expect
    .poll(
      async () => {
        try {
          return (await head(page, name)).slice(0, 2);
        } catch (error) {
          if (/NotFoundError|NotReadableError/.test(String(error))) return "";
          throw error;
        }
      },
      { message: `${name} holds the project`, timeout: 30_000 },
    )
    .toBe("PK");
}

const asked = (page: Page) => page.evaluate(() => (window as unknown as { __asked: string[] }).__asked);

async function openWithPhoto(page: Page): Promise<void> {
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([PNG]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForTimeout(1500);
  await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});
}

async function save(page: Page, name: string): Promise<void> {
  await page.keyboard.press("Control+s");
  await expect(page.getByText(`Saved ${name}`).first()).toBeVisible({ timeout: 30_000 });
}

const dialog = (page: Page) => page.getByRole("dialog", { name: "This file has changed" });

async function expectAsked(page: Page, name: string): Promise<void> {
  await expect(dialog(page)).toBeVisible({ timeout: 30_000 });
  await expect(dialog(page)).toContainText(`${name} has changed since Image Horse last saved or opened it`);
}

/** Ctrl+S, and it must not ask: the "Saved" toast, no dialog. */
async function saveWithoutAsking(page: Page, name: string): Promise<void> {
  await page.getByText(`Saved ${name}`).first().waitFor({ state: "hidden", timeout: 30_000 }).catch(() => {});
  await save(page, name);
  await expect(dialog(page)).toHaveCount(0);
}

test("a file changed elsewhere: Cancel leaves it as it is; Replace writes, and the next save doesn't ask", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await save(page, "checker.ihorse");
  await saveWithoutAsking(page, "checker.ihorse");

  await placeFile(page, "checker.ihorse", THEIRS);
  await page.keyboard.press("Control+s");
  await expectAsked(page, "checker.ihorse");
  await dialog(page).getByRole("button", { name: "Cancel" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await page.waitForTimeout(1500);
  expect(await head(page, "checker.ihorse"), "nothing written").toBe("someone else's copy");

  await page.keyboard.press("Control+s");
  await expectAsked(page, "checker.ihorse");
  await dialog(page).getByRole("button", { name: "Replace it" }).click();
  await expectProject(page, "checker.ihorse");
  await saveWithoutAsking(page, "checker.ihorse");
});

test("Save As writes a new file and never the changed one; later saves go to the new file", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await save(page, "checker.ihorse");
  await placeFile(page, "checker.ihorse", THEIRS);

  await page.evaluate(() => ((window as unknown as Record<string, unknown>).__saveAsName = "checker mine.ihorse"));
  await page.keyboard.press("Control+s");
  await expectAsked(page, "checker.ihorse");
  await dialog(page).getByRole("button", { name: "Save As…" }).click();
  await expect(page.getByText("Saved checker mine.ihorse").first()).toBeVisible({ timeout: 30_000 });
  expect(await asked(page)).toEqual(["checker.ihorse", "checker.ihorse"]);
  await expectProject(page, "checker mine.ihorse");
  expect(await head(page, "checker.ihorse"), "theirs kept").toBe("someone else's copy");
  await expect(page.getByTestId("status-project-file")).toContainText("checker mine.ihorse");
  await saveWithoutAsking(page, "checker mine.ihorse");
});

test("after a reload it still knows what the file was like", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await save(page, "checker.ihorse");
  await page.waitForTimeout(1000); // the stored row

  await page.reload();
  await page.getByRole("button", { name: /Resume editing/i }).click();
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });
  await page.waitForTimeout(1500);
  await page.locator("canvas.main-canvas").click({ position: { x: 5, y: 5 } }).catch(() => {});

  await placeFile(page, "checker.ihorse", THEIRS);
  await page.keyboard.press("Control+s");
  await expectAsked(page, "checker.ihorse");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await page.waitForTimeout(1500);
  expect(await head(page, "checker.ihorse"), "Escape cancels").toBe("someone else's copy");
});

test("a project opened with Ctrl+O that changes on disk asks before its first save", async ({ page }) => {
  await opfsPickers(page);
  await openWithPhoto(page);
  await placeFile(page, "Card.ihorse", readFileSync(SAMPLE));
  await page.evaluate(() => ((window as unknown as Record<string, unknown>).__openName = "Card.ihorse"));
  await page.keyboard.press("Control+o");
  await expect(page.getByText("Opened Sample project", { exact: true })).toBeVisible({ timeout: 60_000 });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 30_000 });
  await page.waitForTimeout(1000);

  await placeFile(page, "Card.ihorse", THEIRS);
  await page.keyboard.press("Control+s");
  await expectAsked(page, "Card.ihorse");
  await dialog(page).getByRole("button", { name: "Cancel" }).click();
  await page.waitForTimeout(1500);
  expect(await head(page, "Card.ihorse")).toBe("someone else's copy");
});
