import { test, expect, type Page } from "@playwright/test";
import { RELEASES, releaseAnchor } from "../src/data/releases";

// /trail-log release links. Run against the production build:
//   pnpm -C marketing run build && pnpm -C marketing exec playwright test e2e/trail-log.spec.ts
//
// Every release has a stable link, /trail-log#v9-99. Opening one picks the
// release's month and the page it falls on, scrolls to it and focuses it, and
// that holds across a refresh and Back. The prerendered HTML is the default
// view only (newest page), because a fragment never reaches the server.

const PER_PAGE = 15; // Trail.tsx

const newest = RELEASES[0];
const oldest = RELEASES[RELEASES.length - 1];
const middle = RELEASES[Math.floor(RELEASES.length / 2)];
/** A release on page 2 or later of its own month, so the page is chosen too. */
const deep = RELEASES.find((r) => {
  const inMonth = RELEASES.filter((x) => x.date.startsWith(r.date.slice(0, 7)));
  return inMonth.indexOf(r) >= PER_PAGE;
});

const rel = (page: Page, version: string) => page.locator(`article#${releaseAnchor(version)}`);

async function expectOpened(page: Page, version: string) {
  const a = rel(page, version);
  await expect(a).toBeVisible();
  await expect(a).toHaveClass(/is-target/);
  await expect(a).toBeFocused();
  await expect(a).toBeInViewport();
  // The month tile of the release is the pressed one.
  const r = RELEASES.find((x) => x.version === version)!;
  const month = new Date(`${r.date}T00:00:00Z`).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  await expect(page.locator('.trail-tile[aria-pressed="true"]')).toHaveAttribute("aria-label", new RegExp(`^${month}`));
}

test("the prerendered HTML holds the first page, each release with its id", async ({ request }) => {
  const html = await (await request.get("/trail-log")).text();
  const ids = [...html.matchAll(/<article[^>]*id="(v[\d-]+)"/g)].map((m) => m[1]);
  expect(ids).toEqual(RELEASES.slice(0, PER_PAGE).map((r) => releaseAnchor(r.version)));
  // The latest-release pointer is in the static page too.
  expect(html).toContain(`href="/trail-log#${releaseAnchor(newest.version)}"`);
});

test("anchors are unique", () => {
  const ids = RELEASES.map((r) => releaseAnchor(r.version));
  expect(new Set(ids).size).toBe(ids.length);
});

for (const [label, r] of [
  ["newest", newest],
  ["middle", middle],
  ["oldest", oldest],
] as const) {
  test(`a direct link opens the ${label} release (${r.version}), and survives a refresh`, async ({ page }) => {
    await page.goto(`/trail-log#${releaseAnchor(r.version)}`);
    await expectOpened(page, r.version);
    await page.reload();
    await expectOpened(page, r.version);
  });
}

test("a release on a later page of its month opens on that page", async ({ page }) => {
  test.skip(!deep, "no month has more than one page of releases");
  await page.goto(`/trail-log#${releaseAnchor(deep!.version)}`);
  await expectOpened(page, deep!.version);
  await expect(page.locator(".pager__n[aria-current]")).not.toHaveText("1");
});

test("the dotted form a person might type works too", async ({ page }) => {
  await page.goto(`/trail-log#${middle.version}`);
  await expectOpened(page, middle.version);
});

test("an unknown release says so and shows the whole log", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/trail-log#v99-99");
  await expect(page.locator(".trail-log__missing")).toContainText("#v99-99");
  await expect(page.locator(".trail-tile--all")).toHaveAttribute("aria-pressed", "true");
  await expect(rel(page, newest.version)).toBeVisible();
  // A fragment that is not a valid selector must not throw anywhere.
  await page.goto("/trail-log#v9..%");
  await expect(page.locator(".trail-log__missing")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Back returns to the release that was open", async ({ page }) => {
  await page.goto(`/trail-log#${releaseAnchor(oldest.version)}`);
  await expectOpened(page, oldest.version);
  await page.locator(".trail-head__latest a").click();
  await expect(page).toHaveURL(new RegExp(`#${releaseAnchor(newest.version)}$`));
  await expectOpened(page, newest.version);
  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`#${releaseAnchor(oldest.version)}$`));
  await expectOpened(page, oldest.version);
});

test("a month change resets the pager and drops the release link", async ({ page }) => {
  await page.goto(`/trail-log#${releaseAnchor(middle.version)}`);
  await expectOpened(page, middle.version);
  await page.locator(".trail-tile--all").click();
  await expect(page).toHaveURL(/\/trail-log$/);
  await expect(page.locator(".trail-log__count")).toHaveText(/^1–15 of/);
  await expect(page.locator(".trail-rel.is-target")).toHaveCount(0);
});

test("paging keeps keyboard focus in the log", async ({ page }) => {
  await page.goto("/trail-log");
  const pager = page.getByRole("navigation", { name: "Release pages" });
  const last = pager.locator(".pager__n").last();
  await last.focus();
  await page.keyboard.press("Enter");
  // The last page's Next is disabled and its button set changed; focus must
  // not fall back to <body>.
  await expect(page.locator("section.trail-log")).toBeFocused();
  await page.keyboard.press("Tab");
  const inLog = await page.evaluate(() => !!document.activeElement?.closest("section.trail-log"));
  expect(inLog).toBe(true);
});

for (const timezoneId of ["America/New_York", "UTC"]) {
  test(`release dates read the same in ${timezoneId}`, async ({ browser }) => {
    const ctx = await browser.newContext({ timezoneId });
    const page = await ctx.newPage();
    await page.goto(`/trail-log#${releaseAnchor(newest.version)}`);
    const [y, m, d] = newest.date.split("-").map(Number);
    const month = new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", { month: "long", timeZone: "UTC" });
    await expect(rel(page, newest.version).locator("time")).toHaveText(`${d} ${month} ${y}`);
    await expect(rel(page, newest.version).locator("time")).toHaveAttribute("datetime", newest.date);
    await ctx.close();
  });
}
