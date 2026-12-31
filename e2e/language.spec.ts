import { test, expect } from "./guard/test";
import type { Locator, Page } from "@playwright/test";
import { editorES } from "../shared/i18n/editor/es";
import { editorFR } from "../shared/i18n/editor/fr";
import { join } from "node:path";
import { readCorrection } from "../shared/i18n/correction";
import { openGeneralSettings as openSettings } from "./settings-harness";

// The interface language (ADR-125): Settings › General › Language. A real
// browser, because `navigator.languages` and <html lang> are what's on trial.

const choice = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
const lang = (page: Page) => page.evaluate(() => document.documentElement.lang);
const saved = (page: Page) =>
  page.evaluate(() => (JSON.parse(localStorage.getItem("image-horse-prefs") ?? "{}") as { language?: string }).language);

test("a language is applied on Apply, and is still there after a reload", async ({ page }) => {
  await openSettings(page);
  await expect(page.getByRole("radiogroup", { name: "Language" })).toBeVisible();
  await expect(choice(page, "Match browser")).toBeChecked();
  expect(await lang(page)).toBe("en-US");

  await expect(page.getByRole("radiogroup", { name: "Language" }).getByRole("radio")).toHaveCount(5);

  await choice(page, "English (UK)").click();
  expect(await lang(page), "nothing changes before Apply").toBe("en-US");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect.poll(() => lang(page)).toBe("en-GB");
  expect(await saved(page)).toBe("en-GB");

  await openSettings(page);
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
  test("gets French on auto, down to the numbers", async ({ page }) => {
    await openSettings(page, editorFR);
    await expect(choice(page, "Celle du navigateur")).toBeChecked();
    expect(await lang(page)).toBe("fr");
    await page.keyboard.press("Escape");
    // Kilobytes, French: "2 Ko".
    await expect(page.locator("footer.status-bar")).toContainText(/\d\sKo/);
  });
});

test("Spanish reaches what was already on screen, both ways, without a reload", async ({ page }) => {
  await openSettings(page);
  await choice(page, "Español (Beta)").click();
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect.poll(() => lang(page)).toBe("es");
  await expect(page.getByRole("tab", { name: "Apariencia" })).toBeVisible();
  await page.keyboard.press("Escape");
  // The tool rail's names come from registries built when the app loaded.
  const rail = page.getByRole("button", { name: editorES["commands.tool.create"], exact: true });
  await expect(rail.first()).toBeVisible();

  await openSettings(page, editorES);
  await choice(page, "English (US)").click();
  await page.getByRole("button", { name: "Aplicar", exact: true }).click();
  await expect.poll(() => lang(page)).toBe("en-US");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Create", exact: true }).first()).toBeVisible();
});

test("Spanish and French are marked Beta, with a way to send a correction", async ({ page }) => {
  await openSettings(page);
  for (const name of ["Español (Beta)", "Français (Beta)"]) {
    await expect(choice(page, name).locator("[data-beta-badge]")).toHaveText("Beta");
  }
  for (const name of ["Match browser", "English (US)", "English (UK)"]) {
    await expect(choice(page, name).locator("[data-beta-badge]")).toHaveCount(0);
  }
  await expect(page.getByRole("radiogroup", { name: "Language" })).toHaveAccessibleDescription(/no native speaker has checked/);
  await expect(page.getByRole("link", { name: "Send a correction" })).toHaveAttribute("href", "https://imagehorse.app/contact");
  await expect(page.getByRole("link", { name: "Suggest a better word" }), "English has nothing to correct").toHaveCount(0);
});

for (const { locale, words, link, url } of [
  { locale: "es-MX", words: editorES, link: "Enviar una corrección", url: "https://imagehorse.app/es/contact" },
  { locale: "fr-FR", words: editorFR, link: "Envoyer une correction", url: "https://imagehorse.app/fr/contact" },
]) {
  test.describe(`a ${locale} browser`, () => {
    test.use({ locale });
    test("names both Betas, and its correction links are the Contact page in that language, filled in", async ({ page }) => {
      await openSettings(page, words);
      await expect(choice(page, "Español (Beta)")).toBeVisible();
      await expect(choice(page, "Français (Beta)")).toBeVisible();
      const goes = async (name: string) => {
        const [address, hash] = (await page.getByRole("link", { name }).getAttribute("href"))!.split("#");
        expect(address).toBe(url);
        return readCorrection(`#${hash}`);
      };
      expect(await goes(link)).toEqual({ page: "Editor", line: "", text: "" });
      expect(await goes(words["settings.general.language.suggest"])).toEqual({
        page: "Settings › General",
        line: "editor/settings/settings.general.language.body",
        text: words["settings.general.language.body"],
      });
    });
  });
}

// French runs longer than English. Both of these ran off the edge once.
test.describe("long French labels stay inside", () => {
  test.use({ locale: "fr-FR", viewport: { width: 1276, height: 800 } });
  const inside = async (outer: Locator, inner: Locator) => {
    const [o, i] = [await outer.boundingBox(), await inner.boundingBox()];
    expect(i!.x + i!.width).toBeLessThanOrEqual(o!.x + o!.width + 1);
  };

  test("the Language row", async ({ page }) => {
    await openSettings(page, editorFR);
    await inside(page.getByRole("radiogroup", { name: "Langue" }), choice(page, "Français (Beta)"));
  });

  test("the Batch panel", async ({ page }) => {
    await page.goto("/");
    // Batch opens with two photos or more.
    const photos = ["checker.png", "resize-256.png"].map((file) => join(__dirname, "fixtures", file));
    await page.locator('input[type="file"]').first().setInputFiles(photos);
    const groups = page.getByRole("toolbar", { name: editorFR["commands.toolbar.groups"] });
    await groups.getByRole("button", { name: editorFR["commands.tool.batch"], exact: true }).click();
    const apply = page.getByRole("button", { name: "Appliquer le logo à toutes les images" });
    await expect(apply).toBeVisible();
    await inside(groups, apply);
  });

  for (const width of [1024, 1276, 1440]) {
    test(`the canvas menu's rows, at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await page.locator('input[type="file"]').first().setInputFiles(join(__dirname, "fixtures", "sky-building.png"));
      const canvas = page.locator("canvas.main-canvas");
      await expect(canvas).toBeVisible();
      // At 1275 px and under, the dock greets once with a notice.
      if (width <= 1275) await page.getByRole("button", { name: editorFR["notice.compact.confirm"], exact: true }).click();
      const menu = page.locator("[data-canvas-menu]");
      // An address set before the editor listens goes nowhere.
      await expect(async () => {
        await page.keyboard.press("Escape");
        await page.evaluate(() => { location.hash = "#/edit/crop"; location.hash = "#/select/rectangle"; });
        await canvas.click({ button: "right", position: { x: 300, y: 300 }, timeout: 1000 });
        await expect(menu.getByRole("button", { name: editorFR["tools.select.cut.menu"] })).toBeVisible({ timeout: 1000 });
      }).toPass({ timeout: 20_000 });
      await menu.getByRole("button", { name: editorFR["canvas.menu.more"] }).click();
      await expect(menu.getByRole("button", { name: editorFR["canvas.menu.deleteImage"] })).toBeVisible();
      const cut = await menu.evaluate((el) =>
        [...el.querySelectorAll<HTMLElement>("button, button span:not(.sr-only)")]
          .filter((e) => e.textContent!.trim() && e.scrollWidth > e.clientWidth && getComputedStyle(e).display !== "inline")
          .map((e) => e.textContent!.trim()));
      expect(cut, "cut off").toEqual([]);
      const box = (await menu.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(width - 12 + 0.5);
    });
  }
});
