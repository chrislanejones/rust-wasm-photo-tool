/** An element that handles Escape itself (the Review section chooser): an
 *  Escape pressed inside it is its own. The canvas's capture-phase key
 *  listeners on the window run BEFORE the element hears the key, so each one
 *  that acts on Escape asks this first; without it, one Escape dropped an
 *  annotation selection or a pending shape edit and left the chooser open.
 *  Same idea as `inModal`, for a non-modal element. */
export const OWNS_ESCAPE_ATTR = "data-owns-escape";

export const ownsEscape = (el: EventTarget | null): boolean =>
  el instanceof Element && el.closest(`[${OWNS_ESCAPE_ATTR}]`) !== null;

/** A region whose controls answer Enter themselves (the Review panel). The
 *  canvas's Enter means "commit what is pending": a shape edit, a pen path, a
 *  pasted picture. Those listeners sit on the window, so with focus on Add
 *  section one Enter committed the shape and never opened the chooser. Each
 *  one asks this first. Same idea as `ownsEscape`, for Enter. */
export const OWNS_ENTER_ATTR = "data-owns-enter";

const CONTROL = 'button, a[href], select, summary, [role="button"], [role="radio"]';

/** True only when the key comes from a CONTROL in such a region. A section
 *  heading, which takes focus when its section opens, has no Enter of its own,
 *  so there Enter is still the canvas's. */
export const ownsEnter = (el: EventTarget | null): boolean =>
  el instanceof Element &&
  el.closest(CONTROL) !== null &&
  el.closest(`[${OWNS_ENTER_ATTR}]`) !== null;

/** A control that only arranges panels (Review's Add section, its chooser and
 *  each section's close). Shape, text, pen and paste all commit on a press
 *  outside themselves; a press here changes nothing in the picture, so each
 *  of those listeners lets it pass and what is pending stays pending. Not for
 *  a whole panel: a press on a row or a Combine mode does act on the picture. */
export const LAYOUT_ONLY_ATTR = "data-layout-only";

export const layoutOnly = (el: EventTarget | null): boolean =>
  el instanceof Element && el.closest(`[${LAYOUT_ONLY_ATTR}]`) !== null;

/** A list that arrow keys move through (the Time Machine list). The canvas
 *  reads the same keys as "nudge", "delete" and "deselect" for a picked shape,
 *  from the window, so with one picked the list never heard them. */
export const OWNS_LIST_KEYS_ATTR = "data-owns-list-keys";

const LIST_KEYS = new Set(["ArrowUp", "ArrowDown", "Home", "End", "Delete", "Backspace"]);

export const ownsListKey = (e: Pick<KeyboardEvent, "key" | "target">): boolean =>
  LIST_KEYS.has(e.key) && e.target instanceof Element && e.target.closest(`[${OWNS_LIST_KEYS_ATTR}]`) !== null;
