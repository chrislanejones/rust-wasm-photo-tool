import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";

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
