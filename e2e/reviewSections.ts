import type { Page } from "@playwright/test";

/** A Review section, by the name its picker choice and heading carry. */
export type ReviewSectionName = "History" | "Layers" | "Reselect" | "Histogram" | "Combine";

/**
 * Open Review (if it is not already showing) and make sure each named section
 * is open, adding the missing ones through ＋ Add section in the order given.
 *
 * Review starts with no sections, so a spec that needs one has to ask for it,
 * the way a user would. Sections already open are left alone: the layout is
 * kept for the page's session, so calling this twice is harmless. At most
 * three can be open; asking for a fourth fails at the disabled ＋.
 */
export async function openReviewSections(
  page: Page,
  ...names: ReviewSectionName[]
): Promise<void> {
  const review = page.getByRole("complementary", { name: "Review" });
  if (!(await review.isVisible())) {
    await page.getByRole("button", { name: "Review", exact: true }).first().click();
    await review.waitFor({ state: "visible" });
  }
  for (const name of names) {
    const heading = review.getByRole("heading", { name, exact: true });
    if (await heading.count()) continue;
    await review.getByRole("button", { name: "Add section", exact: true }).click();
    await review.locator(".review-picker").getByRole("button", { name, exact: true }).click();
    await heading.waitFor({ state: "visible" });
  }
}
