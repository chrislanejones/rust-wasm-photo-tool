import { test, expect } from "../guard/test";
import type { Page } from "@playwright/test";

// Rolling back a release that has the service worker (ADR-130, ADR-049's gate
// 2). The server answers an unknown path with index.html, as Vercel does.
const deploy = async (page: Page, to: string) =>
  expect(await (await page.request.get(`/__drill/root?to=${to}`)).text()).toBe(to);
const entry = (html: string) => /<script type="module"[^>]* src="([^"]+)"/.exec(html)![1];
const running = (page: Page) =>
  page.evaluate(() => new URL(document.querySelector<HTMLScriptElement>('script[type="module"][src]')!.src).pathname).catch(() => "");
const deployed = async (page: Page) => entry(await (await page.request.get("/")).text());
const registrations = (page: Page) => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);
const caches_ = (page: Page) => page.evaluate(async () => (await caches.keys()).length);
const up = (page: Page) => expect(page.locator('input[type="file"]').first()).toBeAttached({ timeout: 30_000 });

test("an older build alone does not roll back; kill, then the older build, does", async ({ page }) => {
  await deploy(page, "new");
  const withWorker = await deployed(page);
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("ih_service_worker", "1"));
  await page.reload();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await up(page);

  // 1. The mistake: redeploy the release before. The browser keeps the new one.
  await deploy(page, "old");
  const before = await deployed(page);
  expect(before).not.toBe(withWorker);
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await up(page);
    await page.waitForTimeout(4000);
    expect(await running(page)).toBe(withWorker);
  }

  // 2. The way back: a kill build, then the release before.
  await deploy(page, "kill");
  const kill = await deployed(page);
  await page.reload();
  await expect.poll(() => running(page), { timeout: 30_000 }).toBe(kill);
  await expect.poll(() => registrations(page)).toBe(0);
  await expect.poll(() => caches_(page)).toBe(0);
  await deploy(page, "old");
  await page.reload();
  await up(page);
  expect(await running(page)).toBe(before);
  expect(await registrations(page)).toBe(0);
});

test("a browser that never turned the switch on opens all three as if there were no worker", async ({ page }) => {
  for (const build of ["new", "old", "kill", "new"]) {
    await deploy(page, build);
    await page.goto("/");
    await up(page);
    await page.waitForTimeout(3000);
    expect(await running(page)).toBe(await deployed(page));
    expect(await registrations(page)).toBe(0);
    expect(await caches_(page)).toBe(0);
  }
});
