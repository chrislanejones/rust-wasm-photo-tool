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
// The panel STARTS with the sections chosen in Settings › General (the
// `reviewSections` preference; History, Reselect, Layers until changed). What
// the user then adds or closes is session-only on purpose: it lives in a module
// store, so hiding Review (which unmounts the panel) and reopening it brings
// the same sections back, and a reload goes back to the default. Nothing here
// writes the preference, or touches the document, the engine, the undo stack
// or the selection.
import { create } from "zustand";
import { readPreferences, subscribePreferences } from "@/lib/preferences";
import { MAX_SECTIONS, SECTION_ORDER, type SectionKey } from "@/lib/reviewSections";

export { MAX_SECTIONS, SECTION_ORDER, type SectionKey };

export interface ReviewLayout {
  /** Open sections, top to bottom, unique. */
  sections: SectionKey[];
  /** A picker is pending in the slot after the last section. */
  picking: boolean;
}

/** Nothing open. The ＋ and a one-line hint are the whole panel. */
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

/** One grid row per slot, in the order the sections were added. Together they
 *  FILL the panel (12-23-2026): one section takes all of it, two take halves,
 *  three take thirds, and a pending chooser counts as one. A short list has
 *  room under it and a long one scrolls inside its share; there is no empty
 *  band below the last section.
 *
 *  Each share has a minimum, so a short window never squeezes a section to
 *  nothing: its floor (styles.css, the `--review-floor-*` tokens: its head and
 *  about two readable rows, or the histogram's 9rem chart), or for an empty or
 *  locked section its head and one-line message. A section whose floor is over
 *  its share keeps the floor and the others split the rest. If the floors add
 *  up to more than the panel, the body scrolls (styles.css); nothing is hidden
 *  and nothing is closed. Pure CSS from here: no row is measured, and a resize
 *  reflows the same elements. */
export function reviewTracks(layout: ReviewLayout, filled: Record<SectionKey, boolean>): string {
  const rows = layout.sections.map(
    (k) => `minmax(${filled[k] ? `var(--review-floor-${k})` : "min-content"}, 1fr)`,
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
  /** The user added or closed a section since the default was last applied. */
  arranged: boolean;
  dispatch: (action: ReviewLayoutAction) => void;
  /** Back to the sections chosen in Settings. */
  reset: () => void;
}

const defaultLayout = (): ReviewLayout => ({
  sections: [...readPreferences().reviewSections],
  picking: false,
});

export const useReviewLayoutStore = create<ReviewLayoutStore>()((set) => ({
  layout: defaultLayout(),
  arranged: false,
  dispatch: (action) =>
    set((s) => {
      const next = reviewLayoutReducer(s.layout, action);
      if (next === s.layout) return s;
      return { layout: next, arranged: s.arranged || next.sections !== s.layout.sections };
    }),
  reset: () => set({ layout: defaultLayout(), arranged: false }),
}));

// A default that arrives while the app is running (the account's, on a device
// that just signed in, or another tab's) shows up only if the user has not
// arranged the panel here: their sections are never swapped under them.
// Settings' own Apply calls `reset`, because there they just asked for it.
subscribePreferences((p) => {
  const { arranged, layout, reset } = useReviewLayoutStore.getState();
  if (!arranged && p.reviewSections.join() !== layout.sections.join()) reset();
});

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
