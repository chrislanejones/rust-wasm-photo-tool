// Precision mode (Night 3): every number row in the compact menu shows a
// slider under it. On while the "Precision sliders" toggle is on, while Alt
// is held with focus inside the menu, or while one of those sliders has
// focus — so letting go of Alt never hides the control under the keyboard.
// Lives only as long as the menu: closing it resets everything.
import { createContext } from "react";

export const PrecisionContext = createContext(false);

/** Marks an element whose Escape belongs to it first (a number row with an
 *  uncommitted edit, a drag in progress). The menu's window-capture Escape
 *  leaves the key alone while one exists; the second Escape closes. */
export const MENU_DRAFT_ATTR = "data-menu-draft";

/** A number row mid-scrub: its own window listener takes Escape (restore). */
export const MENU_SCRUB_ATTR = "data-menu-scrubbing";
