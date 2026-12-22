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
