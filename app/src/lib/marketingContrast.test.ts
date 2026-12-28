import { describe, it, expect } from "vitest";
import { SITE_TOKENS } from "../../../marketing/src/data/siteTokens";
import { oklchContrast } from "../../../marketing/src/lib/oklch";

// The marketing site's text tokens on the surfaces they are set on, measured
// with the site's own math (marketing/src/lib/oklch.ts, the numbers the
// /design-system page prints). WCAG AA for body text is 4.5:1, and the site's
// small text (11–12 px counts, meta lines) is body text.
//
// QC 12-12: ink-3 on paper-3 was 4.39:1, in the open menu sheet's section
// counts (Main 3, Tools 9, Learn 8). SITE_TOKENS is tied to tokens.css by
// editorTokens.drift.test.ts, so this reads what the stylesheet says.
//
// paper-4 is left out on purpose: it is a hover / active fill, and ink-3 on it
// is under AA (see the day log 12-14). This test does not claim it.
const INKS = ["color-ink", "color-ink-2", "color-ink-3"] as const;
const PAPERS = ["color-paper", "color-paper-2", "color-paper-3"] as const;
const AA = 4.5;

describe("marketing text tokens on the papers they are used on", () => {
  for (const ink of INKS) {
    for (const paper of PAPERS) {
      it(`${ink} on ${paper} is at least ${AA}:1`, () => {
        const ratio = oklchContrast(SITE_TOKENS[ink], SITE_TOKENS[paper]);
        expect(ratio, `${SITE_TOKENS[ink]} on ${SITE_TOKENS[paper]}`).not.toBeNull();
        expect(ratio!, `${ink} on ${paper}`).toBeGreaterThanOrEqual(AA);
      });
    }
  }
});
