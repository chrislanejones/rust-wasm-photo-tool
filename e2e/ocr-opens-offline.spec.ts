import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// Create › OCR opens with online features off (Chris, 12-01-2026: "make OCR at
// least open up"). Online features are OFF by default, and the tile used to be
// disabled then, so nobody saw OCR at all. Now it opens like Enhance › AI: the
// panel says the switch is off and its Read Text button stays off. The upload
// itself is refused in useAIJob (pinned in onlineGate.test.ts).
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURE_PNG = join(__dirname, "fixtures", "checker.png");

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

test("with online features off, Create › OCR opens its panel and says why it can't run", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await blockExternalNetwork(page);
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURE_PNG);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });

  const opts = page.getByRole("region", { name: "Tool options" });
  await opts.getByRole("button", { name: "Create", exact: true }).first().click();
  await opts.getByRole("button", { name: "OCR", exact: true }).first().click();

  await expect(opts.getByText("OCR sends the image to a server to read the text.")).toBeVisible();
  await expect(page).toHaveURL(/#\/create\/ocr$/);

  // The key-icon design (12-01-2026): Extract Text wears the Pro key and stays
  // pressable; logged out, pressing it says what it needs instead of nothing.
  const extract = opts.getByRole("button", { name: /Extract Text/ });
  await expect(extract).toBeEnabled();
  await expect(extract).toContainText("Pro feature");
  await extract.click();
  await expect(page.getByText("OCR needs sign-in and a Paid plan.")).toBeVisible();
});
