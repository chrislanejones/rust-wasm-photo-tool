import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";
import { readFileSync } from "node:fs";

// The status bar's shortcut hints never clip mid-word. When the row is too
// narrow for all of them (200% zoom: 1280×800 becomes 640×400 CSS px, with a
// photo open so every readout on the right is showing) WHOLE hints give way,
// first slots first, and the locked "Alt+/ shortcuts" stays. Before this the
// row was clipped: "Ctrl+Z" read "+Z" against the brand and "shortcuts" read
// "shor" against "Undo 100%".

const FIX = join(__dirname, "fixtures");

async function openPhoto(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    return /^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")
      ? route.continue()
      : route.abort();
  });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles([
    { name: "paper.png", mimeType: "image/png", buffer: readFileSync(join(FIX, "paper-1200x900.png")) },
  ]);
  await page.locator("canvas.main-canvas").waitFor({ state: "visible", timeout: 30_000 });
  await expect(page.locator(".status-right .status-zoom").filter({ hasText: /^Photo: \d+×\d+$/ })).toBeVisible();
}

/** Each hint: its text, and whether it is wholly inside the row (shown),
 *  wholly outside it (given way), or cut by its edge — which must never be. */
const readHints = (page: Page) =>
  page.evaluate(() => {
    const center = document.querySelector(".status-bar .status-center")!;
    const c = center.getBoundingClientRect();
    return [...center.querySelectorAll(".status-shortcut-hint")].map((el) => {
      const r = el.getBoundingClientRect();
      const inside = r.left >= c.left - 0.5 && r.right <= c.right + 0.5 && r.top >= c.top - 0.5 && r.bottom <= c.bottom + 0.5;
      const outside = r.right <= c.left || r.left >= c.right || r.top >= c.bottom || r.bottom <= c.top;
      return { text: (el.textContent ?? "").replace(/\s+/g, " ").trim(), state: inside ? "shown" : outside ? "gone" : "cut" };
    });
  });

/** Shown dividers: none may sit at either end of the shown hints. */
const strayDivider = (page: Page) =>
  page.evaluate(() => {
    const center = document.querySelector(".status-bar .status-center")!;
    const c = center.getBoundingClientRect();
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.left >= c.left - 0.5 && r.right <= c.right + 0.5 && r.top >= c.top - 0.5 && r.bottom <= c.bottom + 0.5;
    };
    const hints = [...center.querySelectorAll(".status-shortcut-hint")].filter(visible).map((e) => e.getBoundingClientRect());
    if (!hints.length) return false;
    const left = Math.min(...hints.map((r) => r.left));
    const right = Math.max(...hints.map((r) => r.right));
    return [...center.querySelectorAll(".status-divider")]
      .filter(visible)
      .some((d) => d.getBoundingClientRect().right <= left || d.getBoundingClientRect().left >= right);
  });

test("at 200% zoom whole hints give way, first slots first; none is cut and the readouts stay clear", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 400 });
  await openPhoto(page);
  const cont = page.getByRole("button", { name: "Continue", exact: true });
  if (await cont.isVisible().catch(() => false)) await cont.click();

  const hints = await readHints(page);
  expect(hints.filter((h) => h.state === "cut"), JSON.stringify(hints)).toEqual([]);
  // The locked tail is the last to go.
  expect(hints.find((h) => /shortcuts$/.test(h.text))?.state, JSON.stringify(hints)).toBe("shown");
  // Whatever gave way came from the front. The slots are in the DOM last-first,
  // so slot order is the DOM order reversed: read that way, every "gone" hint
  // comes before every "shown" one.
  const inSlotOrder = [...hints].reverse().map((h) => h.state);
  expect(inSlotOrder.join(" "), "gone slots first, then shown").toMatch(/^(gone )*shown( shown)*$/);
  expect(inSlotOrder.filter((s) => s === "gone").length, "the row was too narrow for all of them").toBeGreaterThan(0);
  expect(await strayDivider(page)).toBe(false);

  // Nothing in the row overlaps the brand or the readouts.
  const boxes = await page.evaluate(() => {
    const bar = document.querySelector(".status-bar")!;
    const r = (el: Element | null) => (el ? el.getBoundingClientRect() : null);
    const center = r(bar.querySelector(".status-center"))!;
    const brand = r(bar.querySelector(".status-brand-link"))!;
    const right = [...bar.querySelectorAll(".status-right > *")].map((e) => e.getBoundingClientRect()).filter((x) => x.width > 0);
    return { centerLeft: center.left, centerRight: center.right, brandRight: brand.right, rightLeft: Math.min(...right.map((x) => x.left)) };
  });
  expect(boxes.centerLeft).toBeGreaterThanOrEqual(boxes.brandRight - 0.5);
  expect(boxes.centerRight).toBeLessThanOrEqual(boxes.rightLeft + 0.5);
});

test("given room, every hint is shown in slot order, as before", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openPhoto(page);
  const hints = await readHints(page);
  expect(hints.every((h) => h.state === "shown"), JSON.stringify(hints)).toBe(true);
  // Six slots on a wide desktop: the tool's two, the pool's two, the locked two.
  expect(hints).toHaveLength(6);
  // Left to right on screen is slot order, with the locked tail last.
  const onScreen = await page.evaluate(() =>
    [...document.querySelectorAll(".status-bar .status-center .status-shortcut-hint")]
      .map((el) => ({ x: el.getBoundingClientRect().left, t: (el.textContent ?? "").replace(/\s+/g, " ").trim() }))
      .sort((a, b) => a.x - b.x)
      .map((h) => h.t),
  );
  expect(onScreen.slice(-2).map((t) => t.replace(/^\S+\s/, ""))).toEqual(["shortcuts", "commands"]);
  expect(await strayDivider(page)).toBe(false);
});
