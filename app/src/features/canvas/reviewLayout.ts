// Review's body as ONE ordered list of sections, plus at most one pending
// picker at its end.
//
// Before: five boolean flags rendered in a fixed order, three open on first
// use, and opening a fourth silently closed another ("eviction"). Now the user
// builds the stack: ＋ appends a picker, a choice replaces the picker in place,
// × removes exactly that section. Nothing is ever closed on the user's behalf,
// and the order on screen is the order they chose.
//
// The reducer is pure and every guard lives in it, so a double click, a
// repeated key or a stale handler can never duplicate a section or exceed the
// cap: a second "add" while picking, a "choose" with no picker open or for a
// section already in the list, and a "close" for a section that is not open
// all return the SAME object (no re-render, no state change).
//
// Session-only on purpose. It lives in a module store, not in component state,
// so hiding Review (which unmounts the panel) and reopening it brings the same
// sections back. It is NOT persisted and NOT in useUIStore: that store is
// written to IndexedDB and synced, and a panel arrangement is not something
// that should follow a user to another device or survive a reload. Nothing
// here touches the document, the engine, the undo stack or the selection.
import { create } from "zustand";

export type SectionKey = "history" | "layers" | "reselect" | "histogram" | "combine";

export interface ReviewLayout {
  /** Open sections, top to bottom, unique. */
  sections: SectionKey[];
  /** A picker is pending in the slot after the last section. */
  picking: boolean;
}

/** Slots in the body, the picker included. Three is what stays readable at
 *  260px wide; the panel never closes one to make room. */
export const MAX_SECTIONS = 3;

/** The picker's choices, always in this order and at every size. */
export const SECTION_ORDER: readonly SectionKey[] = [
  "history",
  "layers",
  "reselect",
  "histogram",
  "combine",
];

/** First use: nothing open. The ＋ and a one-line hint are the whole panel. */
export const EMPTY_LAYOUT: ReviewLayout = { sections: [], picking: false };

export type ReviewLayoutAction =
  | { type: "add" }
  | { type: "choose"; key: SectionKey }
  | { type: "cancel" }
  | { type: "close"; key: SectionKey };

/** Slots in use: the sections plus a pending picker. */
export function slotsUsed(layout: ReviewLayout): number {
  return layout.sections.length + (layout.picking ? 1 : 0);
}

/** Whether ＋ may open a picker now. False while a picker is already open
 *  (one decision at a time) or when every slot is taken. */
export function canAddSection(layout: ReviewLayout): boolean {
  return !layout.picking && layout.sections.length < MAX_SECTIONS;
}

/** One grid row per slot (Adaptive Review, 12-19-2026), in the order the
 *  sections were added. A section with something to show gets
 *  `minmax(floor, auto)`: its floor (styles.css, the `--review-floor-*`
 *  tokens: its head and about two readable rows, or the histogram's 9rem
 *  chart) and then an EQUAL share of what is left, but never more than its
 *  own content. So a long History cannot starve Layers, and a short list stops
 *  at its last row and hands the rest on. An empty or locked section is
 *  `min-content`: its head and its one-line message, and it is not stretched.
 *  A pending chooser comes last and takes what the sections leave (`1fr`, at
 *  least its compact row), so it has tiles when there is room. If the floors
 *  add up to more than the panel, the body scrolls (styles.css); nothing is
 *  hidden and nothing is closed. Pure CSS from here: no row is measured, and
 *  a resize reflows the same elements. */
export function reviewTracks(layout: ReviewLayout, filled: Record<SectionKey, boolean>): string {
  const rows = layout.sections.map((k) =>
    filled[k] ? `minmax(var(--review-floor-${k}), auto)` : "min-content",
  );
  if (layout.picking) rows.push("minmax(var(--review-floor-picker), 1fr)");
  return rows.join(" ");
}

export function reviewLayoutReducer(
  layout: ReviewLayout,
  action: ReviewLayoutAction,
): ReviewLayout {
  switch (action.type) {
    case "add":
      return canAddSection(layout) ? { ...layout, picking: true } : layout;
    case "choose":
      if (!layout.picking || layout.sections.includes(action.key)) return layout;
      return { sections: [...layout.sections, action.key], picking: false };
    case "cancel":
      return layout.picking ? { ...layout, picking: false } : layout;
    case "close":
      if (!layout.sections.includes(action.key)) return layout;
      return { ...layout, sections: layout.sections.filter((k) => k !== action.key) };
  }
}

interface ReviewLayoutStore {
  layout: ReviewLayout;
  dispatch: (action: ReviewLayoutAction) => void;
  /** Test seam and "start over": back to the empty first-use layout. */
  reset: () => void;
}

export const useReviewLayoutStore = create<ReviewLayoutStore>()((set) => ({
  layout: EMPTY_LAYOUT,
  dispatch: (action) =>
    set((s) => {
      const next = reviewLayoutReducer(s.layout, action);
      return next === s.layout ? s : { layout: next };
    }),
  reset: () => set({ layout: EMPTY_LAYOUT }),
}));

/* ── Copy ────────────────────────────────────────────────────────────────────
   The app has no message catalog yet: every string is inline English. The
   panel's new strings are gathered here, in one table, so a translation pass
   has a single place to replace rather than a search through JSX. Section
   names are used as accessible names too ("Close Layers"), never matched
   against to decide behavior. */
export const SECTION_NAMES: Readonly<Record<SectionKey, string>> = {
  history: "History",
  layers: "Layers",
  reselect: "Reselect",
  histogram: "Histogram",
  combine: "Combine",
};

export const REVIEW_COPY = {
  add: "Add section",
  emptyHint: "Add a section to see history, layers, objects and more.",
  limitFull: `${MAX_SECTIONS} sections are open. Close one to add another.`,
  limitPicking: "Choose a section below, or cancel the chooser.",
  pickerTitle: "Choose a section",
  pickerCancel: "Cancel adding a section",
  pickerHint: "Checked sections are already open",
  alreadyOpen: (name: string) => `${name}, already open`,
  close: (name: string) => `Close ${name}`,
} as const;
