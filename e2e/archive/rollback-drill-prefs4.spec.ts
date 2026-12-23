import { test, expect } from "../guard/test";
import type { Page } from "@playwright/test";

// ADR-118's question for prefs format 4 (`language`, ADR-124): if this release
// is rolled back, what does the build before do with these preferences?
// Answer pinned here: "opens, drops `language`". Every other setting survives
// both ways. How to run: rollback-drill-prefs4.config.ts.
//
// This is the device's own copy. The account's copy is guarded by the server,
// which never lets format 3 write over format 4 (lib/sync/server.test.ts).

type Saved = Record<string, unknown>;
const saved = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("image-horse-prefs") ?? "{}") as Saved);

async function serve(page: Page, build: "old" | "new") {
  await page.request.get(`/__drill/root?to=${build}`);
  await page.goto("/#/settings/general");
  await page.reload();
  await expect(page.getByRole("radio", { name: "Start fresh" })).toBeVisible();
}
const apply = (page: Page) => page.getByRole("button", { name: "Apply", exact: true }).click();

test("a format-4 device rolled back, changed, and rolled forward", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await serve(page, "new");
  await page.getByRole("radio", { name: "English (UK)" }).click();
  await page.getByRole("radio", { name: "Start fresh" }).click();
  await apply(page);
  await expect.poll(async () => (await saved(page)).language).toBe("en-GB");
  const written = await saved(page);

  await serve(page, "old");
  await expect(page.getByRole("radiogroup", { name: "Language" }), "this really is the old build").toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Start fresh" }), "the old build reads the other settings").toBeChecked();
  expect(await saved(page), "opening writes nothing").toEqual(written);

  await page.getByRole("radio", { name: "15 min" }).click();
  await apply(page);
  await expect.poll(async () => (await saved(page)).idleTimeoutMin).toBe(15);
  const { language: _dropped, ...rest } = written;
  expect(await saved(page), "only `language` is lost").toEqual({ ...rest, idleTimeoutMin: 15 });

  await serve(page, "new");
  await expect(page.getByRole("radio", { name: "Match browser" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "15 min" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Start fresh" })).toBeChecked();
  expect(errors).toEqual([]);
});
