// Master-bar dimensions — kept in a tiny static module so AppShell can read
// them synchronously (for the canvas push) without pulling in the lazy-loaded
// MasterBar component bundle.

/**
 * Chrome-strip height (px) — the docked content panel sits flush below this.
 *
 * ⚠️ THIS NUMBER IS MIRRORED in MASTER_BAR_CONTENT_BOX's `top-[124px]` below —
 * the bar's `top-2` gutter (8) plus this height. A class string cannot read
 * this value, so change both together, or the panel detaches from the bar.
 *
 * 48 -> 50 on 2026-08-20: the cog and user icon moved into a `p-1` group
 * container to match the desktop top bar. That container is 38px tall (30px
 * buttons + `p-1`), and 38 + the bar's own `p-1.5` is 50.
 *
 * 50 -> 80 on 2026-12-04: the strip is TWO rows of four now (Mic · Tools ·
 * Gallery · Review over New · Export · settings · user). 1 (top border) + 12
 * (`p-1.5`) + 30 + 6 (`gap-y-1.5`) + 30 = 79, so 80 leaves a pixel of air.
 *
 * 80 -> 116 on 2026-12-09: a third row, Undo · Redo · Zoom out · Zoom in. The
 * top bar is not rendered at ≤1000 px and was their only home, so the dock had
 * none. 1 + 12 + 3×30 + 2×6 = 115, and 116 keeps the pixel of air.
 */
export const MASTER_BAR_CHROME_H = 116;
/** Master-bar width (px) — the amount the canvas clears on the left. */
export const MASTER_BAR_WIDTH = 252;

/** The bar's outer box. Shared with MasterBarFallback, which holds this exact
 *  box while the lazy chunk loads, so the two can never drift apart.
 *  A 4-column CSS grid: three rows of four. Every child is STRETCHED to fill its
 *  cell (`[&>*]:w-full!`), so the 30px squares become wide rectangles that eat
 *  the strip's width with a `gap-1.5` between them: (238 content - 3*6) / 4 =
 *  55px each. The `!` is needed because IconButton carries its own
 *  `w-[30px]`, and Settings / User arrive pre-built from AppShell, so the
 *  override has to come from the container. `[&>*]:flex justify-center`
 *  centres whatever sits inside a non-button child (the signed-in avatar). */
export const MASTER_BAR_SHELL =
  "fixed left-2 top-2 z-[var(--z-panel)] grid w-[252px] grid-cols-4 content-center items-center gap-1.5 overflow-hidden [&>*]:flex [&>*]:w-full! [&>*]:justify-center rounded-t-xl border border-b-0 border-border bg-bg-secondary p-1.5 shadow-panel";

/**
 * The content box the active tab (Tools / Gallery / Review) renders in, flush
 * below the chrome strip. ToolsSidebar, ReviewPanel and GalleryBar each used to
 * spell this out, which made `top-[58px]` a three-place edit — and Review's
 * copy had lost the panel shadow the other two carried inline. `top-[124px]`
 * (8 + MASTER_BAR_CHROME_H) stays a literal because Tailwind only emits classes it can read in source.
 */
/** The family's bottom corners, defined once: the content box's, and the
 *  strip's own when the narrow drawer (app/dockDrawer.ts) is closed and the
 *  strip stands alone. The chrome family's radius is the owner's call
 *  (scripts/guardrails.sh, ui-radius), so the closed strip borrows this one
 *  rather than bringing its own. */
export const MASTER_BAR_BOTTOM_CORNERS = "rounded-b-xl";

export const MASTER_BAR_CONTENT_BOX = `fixed left-2 top-[124px] bottom-[var(--panel-bottom)] z-[var(--z-panel)] flex w-[252px] flex-col overflow-hidden ${MASTER_BAR_BOTTOM_CORNERS} border border-t-0 border-border bg-bg-secondary shadow-panel`;
