import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NETWORK_PATHS } from "./networkPaths";
// The marketing package's own router, so the page's <Link>s find a context.
// One React either way: pnpm resolves both packages to the same copy.
import { MemoryRouter } from "../../../marketing/node_modules/react-router";
import PrivacyPolicy from "../../../marketing/src/pages/PrivacyPolicy";

/* The privacy policy must name every path in the network registry.
 *
 * The policy stays hand-written — it is legal text, and generating it would
 * be the wrong trade. So this is the other half: a registry path the policy
 * does not mention fails here, in CI, in the same PR that added the path.
 *
 * It matches each path's `disclosedAs` phrase against the policy as React
 * RENDERS it, not its source: a phrase in a comment, a prop or a constant the
 * page never shows is not a disclosure. (It used to strip the source with
 * regexes; the 12-2026 page keeps its sections in an array of objects, which
 * that stripping could not read.)
 *
 * The phrases are deliberately specific. "back" would also match "background"
 * and "feedback", and a test that passes when the disclosure is gone is worse
 * than no test.
 */

// Lives in the APP suite on purpose: marketing/ has no unit-test runner, so a
// test there would never run. The app suite runs on every PR.

/** The policy as a reader sees it: markup gone, entities decoded, whitespace folded. */
function rendered(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
}

const text = rendered(
  renderToStaticMarkup(createElement(MemoryRouter, null, createElement(PrivacyPolicy))),
);

describe("the privacy policy names every network path", () => {
  it.each(NETWORK_PATHS.map((p) => [p.id, p.disclosedAs]))(
    "%s — must say %j",
    (_id, phrase) => {
      expect(text).toContain(phrase);
    },
  );

  it("reads the rendered page, not its source", () => {
    // The guard for the guard: this is the document a visitor gets.
    expect(text).toContain("Privacy Policy");
    expect(text).not.toContain("import ");
    expect(text).not.toContain("disclosedAs");
  });

  it("no phrase is so short it matches by accident", () => {
    for (const p of NETWORK_PATHS) {
      expect(p.disclosedAs.length, p.id).toBeGreaterThanOrEqual(5);
    }
  });
});
