/** A key pressed inside an open modal (the full-screen gallery's ← →, a
 *  dialog's Delete) is that dialog's. A capture-phase listener on the window
 *  runs BEFORE the dialog hears the key, so each one that acts on the canvas
 *  asks this first; without it they moved or deleted what was behind. */
export const inModal = (el: EventTarget | null) =>
  el instanceof Element && el.closest('[aria-modal="true"]') !== null;
