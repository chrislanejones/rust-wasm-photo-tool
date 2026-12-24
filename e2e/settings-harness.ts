import type { Page } from "@playwright/test";
import { join } from "node:path";
import { expect } from "./guard/test";

/** A fresh page load, then Settings › General. The cog needs an open photo, so
 *  one is added when the last session did not bring its own back. */
export async function openGeneralSettings(page: Page): Promise<void> {
  await page.goto("/");
  await page.reload(); // "/" from "/#/…" is only a hash change
  const cog = page.locator('button[aria-label="Settings"]').first();
  const input = page.locator('input[type="file"]').first();
  const resume = page.getByRole("button", { name: "Resume editing" });
  await expect(cog.or(input).or(resume).first()).toBeAttached({ timeout: 15_000 });
  if (await resume.isVisible()) await resume.click();
  else if (!(await cog.isVisible())) await input.setInputFiles(join(__dirname, "fixtures", "checker.png"));
  await cog.click();
  await expect(page.getByRole("radio", { name: "Start fresh" })).toBeVisible();
}
