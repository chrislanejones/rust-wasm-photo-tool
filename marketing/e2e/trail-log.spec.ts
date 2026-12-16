import { test, expect, type Page } from "@playwright/test";
import { RELEASES } from "../src/data/releases";

// /trail-log release links: /trail-log#<version> selects the release's quarter,
// month and page, opens it, scrolls to it and focuses it, on load, after a
// refresh and on Back.
// Run against the production build:
//   pnpm -C marketing run build && pnpm -C marketing exec playwright test e2e/trail-log.spec.ts

// Must match Trail.tsx: a month view pages PER_PAGE at a time, and the
// quarter view (the default) shows the newest PER_MONTH of each month.
const PER_PAGE = 15;
const PER_MONTH = 5;
const FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const SHORT = FULL.map((m) => m.slice(0, 3));
const monthName = (iso: string) => `${FULL[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
const shortDate = (iso: string) => `${+iso.slice(8, 10)} ${SHORT[+iso.slice(5, 7) - 1]}`;
const longDate = (iso: string) => `${+iso.slice(8, 10)} ${FULL[+iso.slice(5, 7) - 1]}`;
const inMonth = (m: string) => RELEASES.filter((r) => r.date.startsWith(m));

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

// The quarter a month is in, as the page names it ("Q4 2026"), and its months.
const quarterOf = (iso: string) => {
  const y = iso.slice(0, 4);
  const q = Math.floor((+iso.slice(5, 7) - 1) / 3);
  const months = [0, 1, 2].map((i) => `${y}-${String(q * 3 + i + 1).padStart(2, "0")}`);
  return { title: `Q${q + 1} ${y}`, months };
};
// The default view: the newest quarter, newest month first, PER_MONTH of each.
const latestQ = quarterOf(first.date);
const defaultView = [...latestQ.months].reverse().flatMap((m) => inMonth(m).slice(0, PER_MONTH));
const latestQTotal = latestQ.months.reduce((n, m) => n + inMonth(m).length, 0);

const status = (page: Page) => page.locator(".tl-status");
const quarter = (page: Page, iso: string) => page.locator(`.tl-q[aria-label^="${quarterOf(iso).title} —"]`);
const tile = (page: Page, iso: string) => page.locator(`.tl-m[aria-label^="${monthName(iso)} —"]`);

async function expectDefault(page: Page) {
  await expect(quarter(page, first.date)).toHaveAttribute("aria-pressed", "true");
  await expect(status(page)).toContainText(`${latestQ.title} · ${latestQTotal} releases`);
  await expect(page.locator(".tl-item")).toHaveCount(defaultView.length);
}

async function expectLanded(page: Page, version: string, date: string) {
  const article = page.locator(`article[id="${version}"]`);
  await expect(article).toBeVisible();
  await expect(quarter(page, date)).toHaveAttribute("aria-pressed", "true");
  await expect(tile(page, date)).toHaveAttribute("aria-pressed", "true");
  await expect(status(page)).toContainText(monthName(date));
  // Opened, so its entries show.
  await expect(article.locator(".tl-rel")).toHaveAttribute("aria-expanded", "true");
  await expect(article).toBeFocused();
  await expect(article).toBeInViewport();
}

for (const timezoneId of ["America/New_York", "UTC"]) {
  test.describe(`in ${timezoneId}`, () => {
    test.use({ timezoneId });

    test("release dates read the same in every zone", async ({ page }) => {
      await page.goto("/trail-log");
      const rel = page.locator(`article[id="${first.version}"]`);
      await expect(rel.locator("time")).toHaveText(shortDate(first.date));
      await expect(rel.locator("time")).toHaveAttribute("datetime", first.date);
      await expect(page.locator(".tl-note time")).toHaveText(longDate(first.date));
      await expect(page.locator(".tl-note time")).toHaveAttribute("datetime", first.date);
    });

    test("an oldest-release link lands on it, and survives a refresh", async ({ page }) => {
      await page.goto(`/trail-log#${oldest.version}`);
      await expectLanded(page, oldest.version, oldest.date);
      await page.reload();
      await expectLanded(page, oldest.version, oldest.date);
    });
  });
}

test("the prerendered HTML carries the default view with a stable id per release", async ({ request }) => {
  const html = await (await request.get("/trail-log")).text();
  const ids = [...html.matchAll(/class="tl-item" id="([^"]+)"/g)].map((m) => m[1]);
  expect(ids).toEqual(defaultView.map((r) => r.version));
  expect(html).toContain(`href="#${first.version}"`);
});

test("the latest link and the newest release's link", async ({ page }) => {
  await page.goto("/trail-log");
  await page.locator(".tl-note a").click();
  await expect(page).toHaveURL(new RegExp(`#${first.version.replace(".", "\\.")}$`));
  await expectLanded(page, first.version, first.date);
});

test("a middle release on a later page of its month, then Back and Forward", async ({ page }) => {
  await page.goto("/trail-log");
  await page.evaluate((v) => (window.location.hash = v), middle.version);
  await expectLanded(page, middle.version, middle.date);
  await expect(page.locator(".pager__n[aria-current='page']")).not.toHaveText("1");

  await page.goBack();
  await expectDefault(page);

  await page.goForward();
  await expectLanded(page, middle.version, middle.date);
});

test("an unknown version says so and shows the default view", async ({ page }) => {
  await page.goto("/trail-log#v99.9");
  await expect(status(page)).toContainText("There is no release called v99.9");
  await expectDefault(page);
});

test("a malformed escape in the hash says so instead of breaking the page", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/trail-log#v9%E0");
  await expect(status(page)).toContainText("There is no release called v9%E0");
  await expectDefault(page);
  expect(errors).toEqual([]);
});

test("a month change resets the pager, counts match, and focus is never dropped", async ({ page }) => {
  await page.goto("/trail-log");
  const months = [...new Set(RELEASES.map((r) => r.date.slice(0, 7)))]
    .map((m) => [m, inMonth(m).length] as const)
    .sort((a, b) => b[1] - a[1]);
  const busiest = months[0];
  expect(busiest[1]).toBeGreaterThan(2 * PER_PAGE);

  await quarter(page, `${busiest[0]}-01`).click();
  const t = tile(page, `${busiest[0]}-01`);
  await t.click();
  await expect(t).toBeFocused();
  await expect(t.locator(".tl-m__n")).toHaveText(`${busiest[1]}`);
  await expect(status(page)).toContainText(`1–${PER_PAGE} of ${busiest[1]} releases`);

  // Next, twice: from page 1 the numbered window shows 1, 2 … last, not 3.
  await page.getByRole("button", { name: /Next/ }).click();
  await page.getByRole("button", { name: /Next/ }).click();
  await expect(status(page)).toContainText(`${2 * PER_PAGE + 1}–`);
  // Focus followed the scroll to the log rather than falling to <body>.
  expect(await page.evaluate(() => document.activeElement?.className)).toContain("tl-log");

  // Another month in the same quarter starts again at page 1.
  const q = quarterOf(`${busiest[0]}-01`).months;
  const other = months.find(([m, n]) => m !== busiest[0] && q.includes(m) && n > 0)!;
  expect(other).toBeTruthy();
  const o = tile(page, `${other[0]}-01`);
  await o.click();
  await expect(o).toBeFocused();
  await expect(o.locator(".tl-m__n")).toHaveText(`${other[1]}`);
  await expect(status(page)).toContainText(`1–${Math.min(PER_PAGE, other[1])} of ${other[1]} releases`);

  // The last page: Next goes disabled under the pointer, and focus must land
  // somewhere real.
  const pages = Math.ceil(other[1] / PER_PAGE);
  if (pages > 1) {
    for (let i = 1; i < pages; i++) await page.getByRole("button", { name: /Next/ }).click();
    await expect(page.getByRole("button", { name: /Next/ })).toBeDisabled();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
  }
});

test("picking a quarter after a release link drops the hash, so a refresh keeps the pick", async ({ page }) => {
  await page.goto(`/trail-log#${oldest.version}`);
  await expectLanded(page, oldest.version, oldest.date);
  await quarter(page, first.date).click();
  await expect(page).toHaveURL(/\/trail-log$/);
  await page.reload();
  await expectDefault(page);
});
