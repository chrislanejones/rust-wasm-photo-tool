// Size the window so the Tools body settles in a known density band, then
// wait for the fit check's window to close (`data-fit-settling="false"`).
//
// The band decides what a panel draws: since 12-10-2026 an inline slider's
// four-step presets row shows only in a regular or comfortable body, and a
// commit button sits at the foot only there (docs/06.1 §12). A spec that
// asserts either must pin the band, not inherit Playwright's default window.
import type { Page } from "@playwright/test";
import { expect } from "./guard/test";

const ROOMY = { width: 1440, height: 1200 } as const;
const SHORT = { width: 1280, height: 600 } as const;

export async function settleBand(page: Page, band: "roomy" | "short"): Promise<void> {
  await page.setViewportSize(band === "roomy" ? ROOMY : SHORT);
  const body = page.locator("[data-tools-body]");
  await expect(body).toHaveAttribute("data-fit-settling", "false");
  await expect(body).toHaveAttribute(
    "data-measured-density",
    band === "roomy" ? /^(regular|comfortable)$/ : "compact",
  );
}
