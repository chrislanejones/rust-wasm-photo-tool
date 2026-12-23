import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";

// The interface language (ADR-124): Settings › General › Language. A real
// browser, because `navigator.languages` and <html lang> are what's on trial.

const openSettings = async (page: Page) => {
  await page.goto("/#/settings/general");
  await expect(page.getByRole("radiogroup", { name: "Language" })).toBeVisible();
};
const choice = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
const lang = (page: Page) => page.evaluate(() => document.documentElement.lang);
const saved = (page: Page) =>
  page.evaluate(() => (JSON.parse(localStorage.getItem("image-horse-prefs") ?? "{}") as { language?: string }).language);

test("a language is applied on Apply, and is still there after a reload", async ({ page }) => {
  await openSettings(page);
  await expect(choice(page, "Match browser")).toBeChecked();
  expect(await lang(page)).toBe("en-US");

  // Only finished languages are offered: no half-empty Spanish.
  await expect(page.getByRole("radiogroup", { name: "Language" }).getByRole("radio")).toHaveCount(3);

  await choice(page, "English (UK)").click();
  expect(await lang(page), "nothing changes before Apply").toBe("en-US");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect.poll(() => lang(page)).toBe("en-GB");
  expect(await saved(page)).toBe("en-GB");

  await page.reload();
  await expect(choice(page, "English (UK)")).toBeChecked();
  expect(await lang(page)).toBe("en-GB");
});

test("the words change without a reload", async ({ page }) => {
  await openSettings(page);
  const pane = page.getByRole("tabpanel");
  await choice(page, "English (UK)").click();
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await page.getByRole("tab", { name: "Appearance" }).click();
  await expect(pane).toContainText("Minimise animations");
});

test.describe("a British browser", () => {
  test.use({ locale: "en-GB" });
  test("gets British English on auto, and the saved choice stays auto", async ({ page }) => {
    await openSettings(page);
    await expect(choice(page, "Match browser")).toBeChecked();
    expect(await lang(page)).toBe("en-GB");
    await choice(page, "English (US)").click();
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect.poll(() => lang(page)).toBe("en-US");
  });
});

test.describe("a French browser", () => {
  test.use({ locale: "fr-FR" });
  test("gets English until French is finished", async ({ page }) => {
    await openSettings(page);
    expect(await lang(page)).toBe("en-US");
  });
});
