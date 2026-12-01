// Precision mode (Night 3): every number row in the compact menu shows a
// slider under it. On while the "Precision sliders" toggle is on, while Alt
// is held with focus inside the menu, or while one of those sliders has
// focus — so letting go of Alt never hides the control under the keyboard.
// Lives only as long as the menu: closing it resets everything.
import { createContext } from "react";

export const PrecisionContext = createContext(false);
