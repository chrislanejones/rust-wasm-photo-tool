import { test, expect } from "./guard/test";
import type { Page } from "@playwright/test";

// The Beta pill (components/ui/beta-badge.tsx) must be readable in BOTH
// themes: its text ≥ 4.5:1 (WCAG 2.1 AA, normal text) against its own fill.
//
// Measured from COMPUTED styles of the real classes, as lit-tile-contrast
// does, so a class that emits no rule (an inert token) cannot pass: the fill
// is checked to be opaque before the ratio is trusted.

const THEMES = ["light", "dark"] as const;
// Kept in step with BetaBadge by beta-badge.test.tsx, which asserts these
// two classes are on the pill.
const BADGE = "bg-theme-primary-strong text-bg-elevated";

async function measure(page: Page, theme: "light" | "dark", cls: string) {
  return page.evaluate(
    ({ themeName, cls }) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 1;
      const ctx = cv.getContext("2d", { willReadFrequently: true })!;
      const rgba = (css: string) => {
        ctx.fillStyle = "#000";
        ctx.fillStyle = css;
        ctx.globalCompositeOperation = "copy";
        ctx.fillRect(0, 0, 1, 1);
        ctx.globalCompositeOperation = "source-over";
        const d = ctx.getImageData(0, 0, 1, 1).data;
        return { r: d[0]!, g: d[1]!, b: d[2]!, a: d[3]! / 255 };
      };
      type C = { r: number; g: number; b: number; a: number };
      const lum = (c: C) => {
        const f = (v: number) => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
      };
      const ratio = (a: C, b: C) => {
        const l1 = lum(a);
        const l2 = lum(b);
        return +(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
      };

      const html = document.documentElement;
      const had = html.classList.contains("dark");
      if (themeName === "dark") html.classList.add("dark");
      else html.classList.remove("dark");

      const host = document.createElement("div");
      host.style.position = "fixed";
      host.style.left = "-9999px";
      host.innerHTML = `<span id="b" class="${cls}">Beta</span>`;
      document.body.appendChild(host);
      const s = getComputedStyle(document.getElementById("b")!);
      const fill = rgba(s.backgroundColor);
      const out = { fillAlpha: +fill.a.toFixed(3), text: ratio(rgba(s.color), fill) };
      host.remove();
      if (had) html.classList.add("dark");
      else html.classList.remove("dark");
      return out;
    },
    { themeName: theme, cls },
  );
}

for (const theme of THEMES) {
  test(`the Beta badge is readable in ${theme} theme`, async ({ page }) => {
    await page.goto("/");
    const m = await measure(page, theme, BADGE);
    console.log(`${theme}: ${JSON.stringify(m)}`);
    expect(m.fillAlpha, "the fill utility emits a rule, and is solid").toBe(1);
    expect(m.text, "Beta text ≥ 4.5:1 (AA)").toBeGreaterThanOrEqual(4.5);
  });
}
