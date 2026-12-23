import { test, expect } from "./guard/test";
import type { BrowserContext, Page } from "@playwright/test";
import { join } from "node:path";

// Image Horse installs as an app (ADR-123, questions 1 (a) and 2 (a)): a
// manifest, and one quiet offer. No service worker: e2e/no-sw-default.spec.ts
// keeps that for every default build, and the first test here asks again with
// the manifest in place.
//
// Lighthouse dropped its "installable" audit in v12, so the browser is asked
// what that audit asked it: which reasons it has not to install this page.

async function offline(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    return /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")
      ? route.continue()
      : route.abort();
  });
}

const workers = (page: Page) =>
  page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);

test("the browser can install the editor, and no service worker comes with it", async ({ page }) => {
  await offline(page);
  await page.goto("/");
  const cdp = await page.context().newCDPSession(page);
  const { errors, data, url } = await cdp.send("Page.getAppManifest");
  expect(url).toMatch(/\/manifest\.webmanifest$/);
  expect(errors, "the browser reads the manifest without a complaint").toEqual([]);
  expect((JSON.parse(data ?? "{}") as { name?: string }).name).toBe("Image Horse");
  // Every Playwright context is a private window, which can't install anything.
  const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
  expect(installabilityErrors.map((e) => e.errorId).filter((id) => id !== "in-incognito")).toEqual([]);
  expect(await workers(page)).toBe(0);
});

const NOTE = "Install Image Horse as an app?";

/** The browser's offer. A private window never makes one, so the test does,
 *  with Chrome's own event name, after the app is up; `__installs` counts the
 *  times the app opened the browser's dialog. */
async function browserOffers(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __installs: number };
    w.__installs = 0;
    const e = new Event("beforeinstallprompt", { cancelable: true }) as Event & { prompt: () => Promise<unknown> };
    e.prompt = async () => { w.__installs++; return { outcome: "dismissed" }; };
    if (window.dispatchEvent(e)) throw new Error("the browser's own banner was not held back");
  });
}

const editSaved = (page: Page) => page.evaluate(() => localStorage.getItem("ih_install_edit_saved"));

/** Open a photo, paint on it, and wait until the edit is on disk. */
async function editAndSave(page: Page): Promise<void> {
  await page.locator('input[type="file"]').first().setInputFiles([join(__dirname, "fixtures", "checker.png")]);
  const canvas = page.locator("canvas.main-canvas");
  await canvas.waitFor({ state: "visible" });
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Enhance", exact: true }).first().click();
  await page.getByRole("button", { name: "Presets", exact: true }).first().click();
  await page.getByRole("button", { name: /^Apply Vivid —/ }).first().click();
  await expect.poll(() => editSaved(page), { message: "the edit reached the disk", timeout: 30_000 }).toBe("1");
}

/** The start surface is up: the upload box, or Resume when there is work to go back to. */
const started = (page: Page) =>
  page.locator('input[type="file"]').or(page.getByRole("button", { name: /Resume editing/i })).first()
    .waitFor({ state: "attached" });

async function visit(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await offline(page);
  await page.goto("/");
  await started(page);
  await browserOffers(page);
  return page;
}

test("the note comes once: not on a first visit, on the second with a saved edit, and never after Not now", async ({ context }) => {
  const first = await visit(context);
  await editAndSave(first);
  await expect(first.getByText(NOTE)).toHaveCount(0);
  await first.close();

  const second = await visit(context);
  await second.getByRole("button", { name: /Resume editing/i }).click();
  await expect(second.getByText(NOTE)).toBeVisible();
  await second.getByRole("button", { name: "Not now" }).click();
  await expect(second.getByText(NOTE)).toHaveCount(0);
  await second.reload();
  await started(second);
  await browserOffers(second);
  await second.getByRole("button", { name: /Resume editing/i }).click();

  // The Install row says the page heard the offer; the note still stays away.
  await second.getByRole("button", { name: /^Settings/ }).first().click();
  const dialog = second.getByRole("dialog");
  await dialog.getByRole("tab", { name: "General", exact: true }).click();
  await dialog.getByRole("button", { name: "Install Image Horse" }).click();
  expect(await second.evaluate(() => (window as unknown as { __installs: number }).__installs)).toBe(1);
  await expect(dialog.getByRole("button", { name: "Install Image Horse" }), "the browser's offer is spent").toHaveCount(0);
  await second.keyboard.press("Escape");
  await expect(second.getByText(NOTE)).toHaveCount(0);
  expect(await workers(second)).toBe(0);
});

test("Install on the note opens the browser's own dialog", async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.setItem("ih_install_visits", "2");
    localStorage.setItem("ih_install_edit_saved", "1");
  });
  const page = await visit(context);
  await expect(page.getByText(NOTE), "nothing over the start surface").toHaveCount(0);
  await page.locator('input[type="file"]').first().setInputFiles([join(__dirname, "fixtures", "checker.png")]);
  await page.getByRole("button", { name: "Install", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { __installs: number }).__installs)).toBe(1);
});

test("a phone's width gets no note and no engine", async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.setItem("ih_install_visits", "2");
    localStorage.setItem("ih_install_edit_saved", "1");
  });
  const page = await context.newPage();
  const engine: string[] = [];
  page.on("request", (r) => { if (/stamp_tool|\.wasm(\?|$)/.test(r.url())) engine.push(r.url()); });
  await offline(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Got it" }).click();
  await browserOffers(page);
  // Longer than the note takes to look again (InstallHost, RETRY_MS).
  await page.waitForTimeout(2500);
  await expect(page.getByText(NOTE)).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("ih_install_offered")), "the one offer is not spent").toBeNull();
  expect(engine).toEqual([]);
});
