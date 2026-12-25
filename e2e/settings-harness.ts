import type { Page } from "@playwright/test";
import { join } from "node:path";
import { expect } from "./guard/test";
import { editorEnUS } from "../shared/i18n/editor/en-US";

type Words = Readonly<Record<"settings.title" | "upload.resume.continue" | "settings.general.return.fresh", string>>;

/** A fresh page load, then Settings › General. The cog needs an open photo, so
 *  one is added when the last session did not bring its own back. `words` is
 *  the dictionary of the language the page is in. */
export async function openGeneralSettings(page: Page, words: Words = editorEnUS): Promise<void> {
  await page.goto("/");
  await page.reload(); // "/" from "/#/…" is only a hash change
  const cog = page.locator(`button[aria-label="${words["settings.title"]}"]`).first();
  const input = page.locator('input[type="file"]').first();
  const resume = page.getByRole("button", { name: words["upload.resume.continue"] });
  await expect(cog.or(input).or(resume).first()).toBeAttached({ timeout: 15_000 });
  if (await resume.isVisible()) await resume.click();
  else if (!(await cog.isVisible())) await input.setInputFiles(join(__dirname, "fixtures", "checker.png"));
  await cog.click();
  await expect(page.getByRole("radio", { name: words["settings.general.return.fresh"] })).toBeVisible();
}
