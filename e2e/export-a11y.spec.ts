import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { open, openExport, result, upload } from "./export-limit-harness";

// ─────────────────────────────────────────────────────────────────────────────
// The export series with a keyboard and a screen reader (12-14): the Under N
// KB box, Compare Edited and Export, and a recipe's Edit. Each control is
// reached and worked from the keyboard alone, and says what it is — its
// name, its unit, its state — the way assistive tech reads it (accessible
// name and description, role, live region), not by its look.
// ─────────────────────────────────────────────────────────────────────────────

/** Tab until `isFocused` holds; fails after `max` presses. */
async function tabTo(page: Page, isFocused: () => Promise<boolean>, max = 40) {
  for (let i = 0; i < max; i++) {
    if (await isFocused()) return;
    await page.keyboard.press("Tab");
  }
  expect(await isFocused(), "reached by Tab").toBe(true);
}

test("Under N KB: switch, box and result by keyboard; the box says its unit and the result is announced", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  const dialog = await openExport(page, "WebP");

  const sw = dialog.getByRole("switch", { name: "Limit file size" });
  await tabTo(page, () => sw.evaluate((el) => el === document.activeElement));
  await page.keyboard.press("Space");
  await expect(sw).toHaveAttribute("aria-checked", "true");

  const box = dialog.getByRole("spinbutton", { name: "Under" });
  await expect(box).toHaveAccessibleName("Under");
  // The unit is part of what is read with the box, not only printed beside it.
  await expect(box).toHaveAccessibleDescription(/^KB \(1 KB = 1,000 bytes\)/);

  await page.keyboard.press("Tab");
  await expect(box).toBeFocused();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("200");
  // The result lands in a polite live region tied to the box and the switch.
  const status = dialog.getByTestId("export-limit-status");
  await expect(status).toHaveAttribute("role", "status");
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(result(dialog)).toHaveText(/Under limit$/, { timeout: 30_000 });
  await expect(box).toHaveAccessibleDescription(/of 200,000 bytes/);
  await expect(sw).toHaveAccessibleDescription(/Under limit/);

  // Download is next in reach and writes from the keyboard.
  const button = dialog.getByRole("button", { name: "Download WebP", exact: true });
  await tabTo(page, () => button.evaluate((el) => el === document.activeElement));
  const [dl] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")]);
  expect(dl.suggestedFilename()).toMatch(/\.webp$/);
});

test("Compare: opened, worked and closed by keyboard; focus comes back to Compare…", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  const dialog = await openExport(page, "WebP");
  await dialog.getByRole("switch", { name: "Limit file size" }).click();
  await dialog.getByLabel("Under").fill("300");
  await expect(result(dialog)).toHaveText(/Under limit$/, { timeout: 30_000 });

  const opener = dialog.getByRole("button", { name: "Compare…" });
  await opener.focus();
  await page.keyboard.press("Enter");
  const cmp = page.getByRole("dialog", { name: "Compare Edited and Export" });
  await expect(cmp).toBeVisible();
  await expect(cmp).toHaveAccessibleDescription(/Export is the file Download writes, decoded: \d+ KB · WebP · Quality \d+/);
  await expect(cmp.getByTestId("export-compare-stage")).toHaveAttribute("data-ready", "true");
  // Focus is inside Compare, not left behind on the Export dialog.
  expect(await cmp.evaluate((el) => el.contains(document.activeElement))).toBe(true);

  // Show and Zoom are radio groups: arrows move the choice.
  const showGroup = cmp.getByRole("radiogroup", { name: "Show" });
  const split = showGroup.getByRole("radio", { checked: true });
  await split.focus();
  const first = await split.textContent();
  await page.keyboard.press("ArrowRight");
  await expect(showGroup.getByRole("radio", { checked: true })).not.toHaveText(first ?? "");
  await page.keyboard.press("ArrowLeft");
  await expect(showGroup.getByRole("radio", { checked: true })).toHaveText(first ?? "");

  // The divider is a slider named for what it divides; arrows move it and
  // its value is read as words.
  const divider = cmp.getByRole("slider", { name: "Divider between Edited and Export" });
  await divider.focus();
  const before = Number(await divider.getAttribute("aria-valuenow"));
  await page.keyboard.press("ArrowRight");
  await expect(divider).not.toHaveAttribute("aria-valuenow", String(before));
  await page.keyboard.press("Home");
  await expect(divider).toHaveAttribute("aria-valuenow", "0");
  await expect(divider).toHaveAttribute("aria-valuetext", "Edited 0%, Export 100%");

  // Escape closes Compare only; focus returns to the button that opened it.
  await page.keyboard.press("Escape");
  await expect(cmp).toBeHidden();
  await expect(dialog.getByRole("heading", { name: "Export", exact: true })).toBeVisible();
  await expect(opener).toBeFocused();
});

test("recipe Edit: reached by Tab, named, and the form takes focus on its first field", async ({ page }) => {
  await open(page);
  await upload(page, "noise.png");
  const dialog = await openExport(page, "WebP");
  const recipe = dialog.getByRole("combobox", { name: "Recipe" });
  await recipe.selectOption({ label: "Article image" });

  const edit = dialog.getByRole("button", { name: "Edit recipe" });
  await expect(edit).toHaveAccessibleDescription(/Edit a copy of "Article image"/);
  await recipe.focus();
  await page.keyboard.press("Tab");
  await expect(edit).toBeFocused();
  await page.keyboard.press("Enter");

  // A built-in is saved as a copy, so the form is a New recipe, filled in.
  const form = dialog.getByRole("form", { name: "New recipe" });
  await expect(form).toBeVisible();
  const name = form.getByRole("textbox", { name: "Recipe name" });
  await expect(name).toHaveValue("Article image (copy)");
  // Edit puts the keyboard where the editing is.
  await expect(name).toBeFocused();
  await page.keyboard.press("Control+a");
  await page.keyboard.type("Article 1000");
  await tabTo(page, () => form.getByRole("button", { name: /^Save recipe$/ }).evaluate((el) => el === document.activeElement));
  await page.keyboard.press("Enter");
  await expect(form).toBeHidden();
  await expect(recipe.locator("option:checked")).toHaveText("Article 1000");
});

