import { test, expect, type Page } from "@playwright/test";
import { RELEASES } from "../src/data/releases";

// /trail-log release links: /trail-log#<version> selects the release's month
// and page, scrolls to it and focuses it, on load, after a refresh and on Back.
// Run against the production build:
//   pnpm -C marketing run build && pnpm -C marketing exec playwright test e2e/trail-log.spec.ts

const PER_PAGE = 15;
const FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const monthName = (iso: string) => `${FULL[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const fmtDate = (iso: string) => `${+iso.slice(8, 10)} ${FULL[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;

const first = RELEASES[0];
const oldest = RELEASES[RELEASES.length - 1];
// A middle release that is NOT on the first page of its own month, so the
// link has to pick a page as well as a month.
const middle = (() => {
  const counts = new Map<string, number>();
  for (const r of RELEASES) {
    const m = r.date.slice(0, 7);
    const i = counts.get(m) ?? 0;
    counts.set(m, i + 1);
    if (i >= PER_PAGE && RELEASES.indexOf(r) > RELEASES.length / 4) return r;
  }
  return RELEASES[Math.floor(RELEASES.length / 2)];
})();

const status = (page: Page) => page.locator(".trail-log__count");
const tile = (page: Page, iso: string) => page.locator(`.trail-tile[aria-label^="${monthName(iso)} —"]`);

async function expectLanded(page: Page, version: string, date: string) {
  const article = page.locator(`article[id="${version}"]`);
  await expect(article).toBeVisible();
  await expect(tile(page, date)).toHaveAttribute("aria-pressed", "true");
  await expect(status(page)).toContainText(monthName(date));
  await expect(article).toBeFocused();
  await expect(article).toBeInViewport();
}

for (const timezoneId of ["America/New_York", "UTC"]) {
  test.describe(`in ${timezoneId}`, () => {
    test.use({ timezoneId });

    test("release dates read the same in every zone", async ({ page }) => {
      await page.goto("/trail-log");
      const rel = page.locator(`article[id="${first.version}"]`);
      await expect(rel.locator("time")).toHaveText(fmtDate(first.date));
      await expect(rel.locator("time")).toHaveAttribute("datetime", first.date);
      await expect(page.locator(".trail-head__latest time")).toHaveText(fmtDate(first.date));
    });

    test("an oldest-release link lands on it, and survives a refresh", async ({ page }) => {
      await page.goto(`/trail-log#${oldest.version}`);
      await expectLanded(page, oldest.version, oldest.date);
      await page.reload();
      await expectLanded(page, oldest.version, oldest.date);
    });
  });
}

test("the prerendered HTML carries page 1 with a stable id per release", async ({ request }) => {
  const html = await (await request.get("/trail-log")).text();
  const ids = [...html.matchAll(/class="trail-rel" id="([^"]+)"/g)].map((m) => m[1]);
  expect(ids).toEqual(RELEASES.slice(0, PER_PAGE).map((r) => r.version));
  expect(html).toContain(`href="#${first.version}"`);
});

test("the latest link and the newest release's link", async ({ page }) => {
  await page.goto("/trail-log");
  await page.locator(".trail-head__latest a").click();
  await expect(page).toHaveURL(new RegExp(`#${first.version.replace(".", "\\.")}$`));
  await expectLanded(page, first.version, first.date);
});

test("a middle release on a later page of its month, then Back and Forward", async ({ page }) => {
  await page.goto("/trail-log");
  await page.evaluate((v) => (window.location.hash = v), middle.version);
  await expectLanded(page, middle.version, middle.date);
  await expect(page.locator(".pager__n[aria-current='page']")).not.toHaveText("1");

  await page.goBack();
  await expect(page.locator(".trail-tile--all")).toHaveAttribute("aria-pressed", "true");
  await expect(status(page)).toContainText(`1–${PER_PAGE} of ${RELEASES.length} releases`);

  await page.goForward();
  await expectLanded(page, middle.version, middle.date);
});

test("an unknown version says so and shows the whole log", async ({ page }) => {
  await page.goto("/trail-log#v99.9");
  await expect(status(page)).toContainText("There is no release called v99.9");
  await expect(page.locator(".trail-tile--all")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".trail-rel")).toHaveCount(PER_PAGE);
});

test("a malformed escape in the hash says so instead of breaking the page", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/trail-log#v9%E0");
  await expect(status(page)).toContainText("There is no release called v9%E0");
  await expect(page.locator(".trail-rel")).toHaveCount(PER_PAGE);
  expect(errors).toEqual([]);
});

test("a month change resets the pager, counts match, and focus is never dropped", async ({ page }) => {
  await page.goto("/trail-log");
  // Next, twice: from page 1 the numbered window shows 1, 2 … last, not 3.
  await page.getByRole("button", { name: /Next/ }).click();
  await page.getByRole("button", { name: /Next/ }).click();
  await expect(status(page)).toContainText(`${2 * PER_PAGE + 1}–`);
  // Focus followed the scroll to the log rather than falling to <body>.
  expect(await page.evaluate(() => document.activeElement?.className)).toContain("trail-log");

  const busiest = [...new Set(RELEASES.map((r) => r.date.slice(0, 7)))]
    .map((m) => [m, RELEASES.filter((r) => r.date.startsWith(m)).length] as const)
    .sort((a, b) => b[1] - a[1])[0];
  const t = tile(page, `${busiest[0]}-01`);
  await t.click();
  await expect(t).toBeFocused();
  await expect(t.locator(".trail-tile__count")).toHaveText(`${busiest[1]} rel`);
  await expect(status(page)).toContainText(`1–${Math.min(PER_PAGE, busiest[1])} of ${busiest[1]} releases`);

  // The last page: Next goes disabled under the pointer, and focus must land
  // somewhere real.
  const pages = Math.ceil(busiest[1] / PER_PAGE);
  if (pages > 1) {
    for (let i = 1; i < pages; i++) await page.getByRole("button", { name: /Next/ }).click();
    await expect(page.getByRole("button", { name: /Next/ })).toBeDisabled();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
  }
});

test("picking a month after a release link drops the hash, so a refresh keeps the pick", async ({ page }) => {
  await page.goto(`/trail-log#${oldest.version}`);
  await expectLanded(page, oldest.version, oldest.date);
  await page.locator(".trail-tile--all").click();
  await expect(page).toHaveURL(/\/trail-log$/);
  await page.reload();
  await expect(page.locator(".trail-tile--all")).toHaveAttribute("aria-pressed", "true");
});
