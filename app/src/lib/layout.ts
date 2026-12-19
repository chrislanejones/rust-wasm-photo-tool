// Shared editor layout dimensions — one source of truth.
//
// Both side panels (the Toolbar on the left, the Review panel on the right) are
// SIDE_PANEL_WIDTH wide and sit 12px from the window edge. When a panel is open,
// the canvas (`main-content`), the top bar, and the gallery clear it by
// PANEL_OPEN_GUTTER — the panel width plus the 12px edge offset plus a 12px
// breathing gap. Keeping this in one place means a panel-width change updates
// every consumer at once; previously the value was hard-coded in three spots, so
// shrinking the toolbar (296→260px) left a stale 320 behind in two of them.
const SIDE_PANEL_WIDTH = 260;
export const PANEL_OPEN_GUTTER = SIDE_PANEL_WIDTH + 24; // 260 + 12 + 12 = 284

/** How far the workspace lifts off the bottom when the Gallery strip is open.
 *  The canvas host has always inset itself `showGallery ? 168 : 56`, so the
 *  gutter IS that difference — defined once here and read by both the host and
 *  main-content's marginBottom, so the gallery's height moves them together.
 *  Wide layout only: in the dock the gallery is a column on the left. */
export const GALLERY_OPEN_GUTTER = 112; // 168 - 56

// ── Responsive breakpoints (window width, px) ────────────────────────────────
// One source of truth for the top bar's collapse logic: `topBarCompact` below.
// At ≤ BP_COMPACT there is no top bar at all (the dock's MasterBar takes over).
export const BP_COMPACT = 1000;

/** The narrowest top bar, in px, that fits its labeled layout: Undo/Redo
 *  (72) + the three labeled panel tabs (339) + Zoom, New/Compare/Export and
 *  Settings (392) + gaps and padding (56) = 859, measured 12-03-2026 in
 *  Chromium; + the voice mic's own pill and its 12 px gap = 909. 12-06-2026
 *  the mic became Voice, a fourth labeled button IN the panel tabs' group
 *  (100 px like the others): the center cluster measured 54 px wider than
 *  with the pill, so ~964; plus slack, but NOT past 984: a 1280 px window
 *  with one panel open gives the bar 1280 − 284 − 12 = 984, and at 985 that
 *  common laptop width went icon-only and its panels lost their close
 *  buttons (12-07-2026). Counted whether or not voice is on: a
 *  bar that goes compact a little early with voice off never spills with it
 *  on. Narrower, the bar goes compact (icon-only, no zoom %). Re-measure if a
 *  control is added to the bar. Re-measured 12-09-2026 after Zoom moved beside
 *  Undo/Redo: same buttons, no overlap or spill at a 984 px bar. */
const TOPBAR_MIN_WIDE = 980;

/** Whether the top bar is compact. It decides by the bar's OWN width (the
 *  window less the side-panel gutters), so it goes compact whenever its
 *  labeled layout would not fit — with one panel open too, not only with
 *  both (the old BP_TIGHT rule let the clusters overlap between 1200 and
 *  ~1450 px with both panels open). */
export function topBarCompact(
  winWidth: number,
  showTools: boolean,
  showHistory: boolean,
  drawerMode: boolean,
): boolean {
  const gutter = (open: boolean) => (!drawerMode && open ? PANEL_OPEN_GUTTER : 12);
  return topBarCompactAt(winWidth, gutter(showTools), gutter(showHistory));
}

/** The same rule for side padding as it is drawn right now. While a panel
 *  closes, the padding springs from PANEL_OPEN_GUTTER down to 12 and the bar
 *  is narrower than its settled width; the bar stays compact until the labeled
 *  layout fits the width it actually has. */
export function topBarCompactAt(winWidth: number, padLeft: number, padRight: number): boolean {
  if (winWidth < BP_COMPACT) return true;
  return winWidth - padLeft - padRight < TOPBAR_MIN_WIDE;
}
/** The narrowest bar, in px, that fits the grouped icon-only layout: the
 *  labeled bar's pills, dividers and centered tabs, with the tabs' labels and
 *  the zoom % left out. Between this and TOPBAR_MIN_WIDE the bar is grouped
 *  icons; narrower, it is the one ungrouped row (`topBarRow`). Before
 *  12-17-2026 every compact bar was that row, and in a ~920 px bar (a 1200 px
 *  window with one panel docked) `justify-between` spread its 15 icons ~40 px
 *  apart (Chris: "this should never be a version of Image Horse").
 *  Measured 12-17-2026 in Chromium, the grouped icons at max-content with the
 *  tabs centered (each side column as wide as the wider side, 243 px): 758 px
 *  with Voice in the tabs, 712 without. The account slot is counted (the
 *  signed-in avatar and the keyless skeleton are both 36 px there). Plus slack,
 *  as TOPBAR_MIN_WIDE has. Both panels docked, the bar is grouped from a
 *  1344 px window; one docked, from 1072. Re-measure if a control is added. */
export const TOPBAR_MIN_ICONS = 776;

/** Whether the compact bar is the one ungrouped row: compact, and too narrow
 *  for the grouped icon-only layout. Same inputs as `topBarCompact`. */
export function topBarRow(winWidth: number, showTools: boolean, showHistory: boolean, drawerMode: boolean): boolean {
  const gutter = (open: boolean) => (!drawerMode && open ? PANEL_OPEN_GUTTER : 12);
  return topBarRowAt(winWidth, gutter(showTools), gutter(showHistory));
}

/** The same rule for side padding as it is drawn right now (see `topBarCompactAt`). */
export function topBarRowAt(winWidth: number, padLeft: number, padRight: number): boolean {
  return topBarCompactAt(winWidth, padLeft, padRight) && winWidth - padLeft - padRight < TOPBAR_MIN_ICONS;
}

/** The narrowest compact bar that still fits the user button (the signed-in
 *  avatar). Signed in, the compact row spilled past the bar's right edge by up
 *  to ~31 px at 1001–1031 px with both panels docked (bar 433–463 px; keyless
 *  it fits, with 2–9 px to spare). 472 is the bar at a 1040 px window with both
 *  panels docked. Narrower, the button folds into Settings, whose footer
 *  already holds the account (Chris, 12-17-2026). */
const TOPBAR_MIN_WITH_USER = 472;

/** Whether the top bar leaves its user button to Settings: compact, and
 *  narrower than TOPBAR_MIN_WITH_USER. Same inputs as `topBarCompact`. */
export function topBarFoldsUser(
  winWidth: number,
  showTools: boolean,
  showHistory: boolean,
  drawerMode: boolean,
): boolean {
  const gutter = (open: boolean) => (!drawerMode && open ? PANEL_OPEN_GUTTER : 12);
  return topBarFoldsUserAt(winWidth, gutter(showTools), gutter(showHistory));
}

/** The same rule for side padding as it is drawn right now (see
 *  `topBarCompactAt`). */
export function topBarFoldsUserAt(winWidth: number, padLeft: number, padRight: number): boolean {
  return topBarCompactAt(winWidth, padLeft, padRight) && winWidth - padLeft - padRight < TOPBAR_MIN_WITH_USER;
}

// Below BP_NARROW the side panels stop pushing the canvas and float as overlay
// drawers (one open at a time, behind a scrim) so a snapped half-screen window
// keeps a usable canvas. Below BP_MOBILE the editor is too small to use at all,
// so the app switches to the mobile version — a view/upload-only surface
// (<MobileShell/>), not a smaller editor. This replaced the old BP_MIN
// "too small, widen the window" notice.
export const BP_NARROW = 900;
export const BP_MOBILE = 600;
