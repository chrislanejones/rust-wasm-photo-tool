/** An element that handles Escape itself (the Review section chooser): an
 *  Escape pressed inside it is its own. The canvas's capture-phase key
 *  listeners on the window run BEFORE the element hears the key, so each one
 *  that acts on Escape asks this first; without it, one Escape dropped an
 *  annotation selection or a pending shape edit and left the chooser open.
 *  Same idea as `inModal`, for a non-modal element. */
export const OWNS_ESCAPE_ATTR = "data-owns-escape";

export const ownsEscape = (el: EventTarget | null): boolean =>
  el instanceof Element && el.closest(`[${OWNS_ESCAPE_ATTR}]`) !== null;
