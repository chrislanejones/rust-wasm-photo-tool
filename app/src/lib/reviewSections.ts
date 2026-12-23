// The Review panel's sections, as data. Here rather than beside the panel
// because a saved preference names them (`reviewSections`), and preferences.ts
// must stay importable without pulling in the editor.

export type SectionKey = "history" | "layers" | "reselect" | "histogram" | "combine";

/** The picker's choices, always in this order and at every size. */
export const SECTION_ORDER: readonly SectionKey[] = [
  "history",
  "layers",
  "reselect",
  "histogram",
  "combine",
];

/** Slots in the body, the picker included. Three is what stays readable at
 *  260px wide; the panel never closes one to make room. */
export const MAX_SECTIONS = 3;

/** What Review opens with until the user picks their own (Settings › General). */
export const DEFAULT_REVIEW_SECTIONS: readonly SectionKey[] = ["history", "reselect", "layers"];

/** Hold a stored list to the rules: known sections, once each, at most three.
 *  An empty list is a choice (open with nothing); a missing one is not. */
export function normalizeReviewSections(v: unknown): SectionKey[] {
  if (!Array.isArray(v)) return [...DEFAULT_REVIEW_SECTIONS];
  const known = v.filter((k): k is SectionKey => SECTION_ORDER.includes(k as SectionKey));
  return [...new Set(known)].slice(0, MAX_SECTIONS);
}
