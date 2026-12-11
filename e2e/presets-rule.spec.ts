import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

// ─────────────────────────────────────────────────────────────────────────────
// The presets rule (UI Refinement closeout, 12-10-2026), across the whole
// Tools card, in a real browser.
//
// One rule, decided once (`usePresetsShown`, components/ui/panel-density.tsx)
// and drawn once (`SizeSlider`):
//   • a tall panel (comfortable) draws each slider's presets DIRECTLY over
//     its track: presets, track, presets, track, the first circle over the
//     line's start and the last over its end (12-11-2026);
//   • a regular or compact panel (a laptop's Tools body is regular) draws no
//     preset row at all: label, track and the drag-or-type number box, as
//     Adjustments always was;
//   • no preset row is drawn anywhere else (no "… presets" disclosure, no
//     row beside a slider), and a control that was only presets is a slider.
// Every visible tile (read off the rail) at a short and a tall window.
// ─────────────────────────────────────────────────────────────────────────────

const FIXTURES = [join(__dirname, "fixtures", "checker.png"), join(__dirname, "fixtures", "sky-building.png")];
const CHAPTERS = ["Enhance", "Select", "Create", "Edit", "Batch"] as const;

async function blockExternalNetwork(page: Page): Promise<void> {
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/.test(url) || url.startsWith("blob:") || url.startsWith("data:")) {
      return route.continue();
    }
    return route.abort();
  });
}

const options = (page: Page) => page.getByRole("region", { name: "Tool options" });

async function settle(page: Page): Promise<void> {
  await expect(options(page).locator('[data-slot="tool-panel"]').first()).toBeVisible();
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"), null, { timeout: 3_000 })
    .catch(() => {});
  // The fit check runs for a bounded window after a tool switch; judge the
  // panel once it has settled, as a person sees it.
  await expect(page.locator("[data-fit-settling]")).toHaveAttribute("data-fit-settling", "false");
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function chapter(page: Page, name: string): Promise<void> {
  const row = page.getByRole("toolbar", { name: `${name} sub-tools` });
  if (!(await row.isVisible().catch(() => false))) {
    await page.getByRole("button", { name, exact: true }).first().click();
  }
  await expect(row).toBeVisible();
}

/** Every preset row in the Tools card, and where it sits. */
async function presetRows(page: Page) {
  return page.evaluate(() => {
    const region = document.querySelector('[role="region"][aria-label="Tool options"]')!;
    const frame = region.querySelector<HTMLElement>("[data-panel-density]");
    const groups = [...region.querySelectorAll<HTMLElement>('[role="radiogroup"][aria-label$=" presets"]')];
    const misplaced = groups
      .filter((g) => {
        // Over its own track: the group, then the range, in one column.
        const next = g.nextElementSibling as HTMLInputElement | null;
        return g.parentElement?.dataset.slot !== "preset-track" || next?.type !== "range";
      })
      .map((g) => g.getAttribute("aria-label"));
    return {
      frame: frame?.dataset.panelDensity ?? null,
      groups: groups.map((g) => g.getAttribute("aria-label")),
      misplaced,
      tracks: region.querySelectorAll('[data-slot="preset-track"]').length,
    };
  });
}

test.beforeEach(async ({ page }) => {
  await blockExternalNetwork(page);
  await page.addInitScript(() => localStorage.setItem("image-horse-prefs", JSON.stringify({ canvasArtboard: false })));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const input = page.locator('input[type="file"]').first();
  await input.waitFor({ state: "attached" });
  await input.setInputFiles(FIXTURES);
  await expect
    .poll(() => page.evaluate(() => document.querySelector<HTMLCanvasElement>("canvas.main-canvas")?.width ?? 0), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
});

test("every tile, short, laptop and tall: presets over their tracks only when tall, nowhere else", async ({ page }) => {
  test.setTimeout(420_000);
  const rows: string[] = [];
  const off: string[] = [];
  const shownTall = new Set<string>();
  for (const h of [600, 900, 1200]) {
    await page.setViewportSize({ width: 1440, height: h });
    for (const chap of CHAPTERS) {
      await chapter(page, chap);
      const names = await page
        .getByRole("toolbar", { name: `${chap} sub-tools` })
        .getByRole("button")
        .evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? e.textContent?.trim() ?? ""));
      for (const name of names) {
        await page.getByRole("toolbar", { name: `${chap} sub-tools` }).getByRole("button", { name, exact: true }).click();
        await settle(page);
        const p = await presetRows(page);
        rows.push(`${h}\t${chap}\t${name}\t${p.frame}\t${p.tracks}\t${p.groups.join(", ")}`);
        if (p.misplaced.length) off.push(`${h} ${name}: not over a track: ${p.misplaced.join(", ")}`);
        if ((p.frame === "compact" || p.frame === "regular") && p.groups.length) {
          off.push(`${h} ${name}: ${p.frame} but drew ${p.groups.join(", ")}`);
        }
        if (p.frame === "comfortable" && p.groups.length !== p.tracks) {
          off.push(`${h} ${name}: ${p.tracks} preset tracks but ${p.groups.length} preset rows`);
        }
        if (h === 1200 && p.groups.length) shownTall.add(name);
      }
    }
  }
  console.log(["height\tchapter\ttile\tframe\tpreset tracks\tpreset rows", ...rows].join("\n"));
  expect(off, off.join("\n")).toEqual([]);
  // A tall window really does draw them where there is room for them.
  for (const name of ["Brush", "Eraser", "Text", "Resize & Compress"]) {
    expect([...shownTall], `${name} draws its presets in a tall window`).toContain(name);
  }
});

test("a tall panel's circles run the whole line, and the thumb sits under the one picked", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await chapter(page, "Create");
  await page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name: "Brush", exact: true }).click();
  await settle(page);
  const panel = options(page);
  await expect(panel.locator("[data-panel-density]").first()).toHaveAttribute("data-panel-density", "comfortable");
  for (const label of ["Brush Size", "Opacity", "Hardness"]) {
    const group = panel.getByRole("radiogroup", { name: `${label} presets`, exact: true });
    const track = panel.getByRole("slider", { name: label, exact: true });
    const radios = group.getByRole("radio");
    const n = await radios.count();
    const t = (await track.boundingBox())!;
    const first = (await radios.nth(0).boundingBox())!;
    const last = (await radios.nth(n - 1).boundingBox())!;
    // The first circle sits over the line's start and the last over its end:
    // each centered on where the 16px thumb's center is at that stop (8px in).
    const thumbAt = (f: number) => t.x + 8 + (t.width - 16) * f;
    expect(Math.abs(first.x + first.width / 2 - thumbAt(0)), `${label}: first circle at the start`).toBeLessThanOrEqual(1);
    expect(Math.abs(last.x + last.width / 2 - thumbAt(1)), `${label}: last circle at the end`).toBeLessThanOrEqual(1);
    for (let i = 1; i < n - 1; i++) {
      const b = (await radios.nth(i).boundingBox())!;
      expect(Math.abs(b.x + b.width / 2 - thumbAt(i / (n - 1))), `${label}: circle ${i + 1} over its stop`).toBeLessThanOrEqual(1);
    }
    // Pick each circle: the thumb goes under it (its position matches the circle's share of the line).
    for (let i = 0; i < n; i++) {
      await radios.nth(i).click();
      await expect(track).toHaveValue(String(Math.round((i / (n - 1)) * 1000)));
    }
  }
});

test("a preset-only control is a slider: Batch Resize & Compress › Size", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await chapter(page, "Batch");
  await page.getByRole("toolbar", { name: "Batch sub-tools" }).getByRole("button", { name: "Resize & Compress", exact: true }).click();
  await settle(page);
  const panel = options(page);
  const size = panel.getByRole("slider", { name: "Output size", exact: true });
  await expect(size).toBeVisible();
  const box = panel.getByRole("spinbutton", { name: "Output size value", exact: true });
  await box.click();
  await box.fill("1234");
  await box.press("Enter");
  await expect(size).toHaveAttribute("aria-valuetext", "1234px");
  // Keep is the track's left end, and 0 in the box.
  await box.click();
  await box.fill("0");
  await box.press("Enter");
  await expect(panel.locator('[data-slot="label"]').filter({ hasText: /^Size · Keep$/ })).toHaveCount(1);
  await expect(size).toHaveAttribute("aria-valuetext", "Keep");
  // No dead gap: one step up from Keep is the least legal width, one down is Keep.
  await size.focus();
  await size.press("ArrowRight");
  await expect(size).toHaveAttribute("aria-valuetext", "16px");
  await size.press("ArrowLeft");
  await expect(size).toHaveAttribute("aria-valuetext", "Keep");
  // No preset tiles of its own: Keep, 1080, 1600 and 2048 are the slider's presets.
  await expect(panel.getByRole("radio", { name: "1600", exact: true })).toHaveCount(0);
});

// THE ADDENDUM (12-10-2026): density controls presentation, not capability.
// Corner Radius's corners (Alt held, or pinned by "One corner · Alt") are an
// editing mode, not a shortcut: they open at every density, over the same
// track, and close cleanly. Run at the addendum's five windows, light and
// dark; the screenshots land in test-results for a person to look at.
const WINDOWS = [
  [1440, 600],
  [1440, 1080],
  [1440, 1200],
  [960, 1080],
  [1000, 640],
] as const;

test("Corner Radius: Alt and the pin work at every density, over the same track, light and dark", async ({ page }, info) => {
  test.setTimeout(240_000);
  const seen: string[] = [];
  for (const [w, h] of WINDOWS) {
    for (const theme of ["light", "dark"] as const) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
      // Narrow windows greet once with the "Compact version" notice.
      const notice = page.getByRole("dialog", { name: "Compact version" });
      if (w < 1100) await notice.waitFor({ timeout: 3_000 }).catch(() => {});
      if (await notice.isVisible().catch(() => false)) {
        await notice.getByRole("button", { name: "Continue", exact: true }).click();
        await expect(notice).toHaveCount(0);
      }
      await chapter(page, "Create");
      await page.getByRole("toolbar", { name: "Create sub-tools" }).getByRole("button", { name: "Shapes", exact: true }).click();
      await settle(page);
      const p = await presetRows(page);
      const track = options(page).getByRole("slider", { name: /^Corner Radius/ });
      await track.scrollIntoViewIfNeeded();
      await track.evaluate((el) => el.setAttribute("data-probe", "same"));
      const corners = options(page).getByRole("radiogroup", { name: "Corner", exact: true });

      // Held: the corners show whatever the density; the track is the same node.
      // Enter the row from outside, and let React commit the row's Alt
      // listener (it attaches once the pointer is over the row) before the key.
      await page.mouse.move(w - 5, h - 5);
      await track.hover();
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.keyboard.down("Alt");
      await expect(corners).toBeVisible();
      await expect(options(page).locator('[data-probe="same"]')).toHaveCount(1);
      await page.screenshot({ path: info.outputPath(`corner-alt-${w}x${h}-${theme}.png`) });
      await page.keyboard.up("Alt");
      await expect(corners).toHaveCount(0);

      // Pinned by a click, no key: the same corners; Escape closes them.
      await options(page).getByRole("button", { name: /^Corner Radius: one corner at a time/ }).click();
      await expect(corners).toBeVisible();
      await expect(options(page).locator('[data-probe="same"]')).toHaveCount(1);
      await corners.getByRole("radio").first().focus();
      await page.keyboard.press("Escape");
      await expect(corners).toHaveCount(0);

      // Compact draws no presets; the corners were still there above.
      const presetsNow = await presetRows(page);
      if (presetsNow.frame === "compact") expect(presetsNow.groups).toEqual([]);
      seen.push(`${w}x${h} ${theme}: ${p.frame}`);
      await track.evaluate((el) => el.removeAttribute("data-probe"));
    }
  }
  console.log(seen.join("\n"));
  // The windows reach both sides of the rule.
  expect(seen.some((s) => s.endsWith("compact"))).toBe(true);
});
