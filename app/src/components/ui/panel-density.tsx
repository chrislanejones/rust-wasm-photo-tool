// Adaptive panel density, the React half (UI Refinement Day 6, 12-09-2026).
// The policy — bands, thresholds, hysteresis — is lib/panelDensity.ts; this
// file measures, carries the result down, and fences it in.
//
// THREE PIECES.
//   1. `usePanelBudget(ref)` measures ONE element: the Tools card's settings
//      body (ToolsSidebar). One ResizeObserver, coalesced to a frame, first
//      read before paint, cleaned up on unmount. The height picks a band;
//      a panel that does not fit its band's taller layout steps down (FIT,
//      below). It writes the height, the band and the result to the body's
//      `data-panel-budget`, `data-height-band` and `data-measured-density`.
//   2. `PanelBudgetProvider` hands that to the panel. Only ToolsSidebar
//      provides it. With no provider — the Settings dialog, the playground, a
//      unit test, a canvas menu — there is no budget and "adaptive" is
//      compact, the layout every panel was built in.
//   3. `PanelFrameContext` is set by a `ToolPanel density="adaptive"`, the
//      ONE opt-in per panel. Inside that frame the parts that already say
//      `compact` (a nested ToolPanel, a CollapsibleSection, stacked compact
//      tiles) follow the frame's density; outside one they are what they say.
//      `PanelDensityBoundary` clears both contexts, so a dialog or menu that a
//      panel opens (React context crosses portals) keeps its own fixed layout.
//
// Layout only. Nothing here calls the engine, history, storage or the
// network, and nothing remounts: the same inputs stay mounted in every band.
import * as React from "react";
import { DENSITY_HYSTERESIS_PX, resolvePanelDensity, type PanelDensity } from "@/lib/panelDensity";

const DENSITY_ORDER: readonly PanelDensity[] = ["compact", "regular", "comfortable"];

export type { PanelDensity } from "@/lib/panelDensity";

export interface PanelBudget {
  /** The resolved band. Only the band is React state: the raw height is
   *  written to the measured element's `data-panel-budget` (for tests and
   *  measurements), so dragging a window edge re-renders the panel only when
   *  the band changes, not on every pixel. */
  density: PanelDensity;
  /** There is room for the open panel's optional part as well (see
   *  "OPTIONAL PART" at `usePanelBudget`). */
  extraFits?: boolean;
}

const PanelBudgetContext = React.createContext<PanelBudget | null>(null);
const PanelFrameContext = React.createContext<PanelDensity | null>(null);

export function PanelBudgetProvider({ value, children }: { value: PanelBudget; children: React.ReactNode }) {
  return <PanelBudgetContext.Provider value={value}>{children}</PanelBudgetContext.Provider>;
}

/** The sidebar's measured budget, or null outside the Tools sidebar. */
function usePanelBudgetContext(): PanelBudget | null {
  return React.useContext(PanelBudgetContext);
}

/** Set by an adaptive `ToolPanel` for everything inside it. */
export function PanelFrameProvider({ density, children }: { density: PanelDensity; children: React.ReactNode }) {
  return <PanelFrameContext.Provider value={density}>{children}</PanelFrameContext.Provider>;
}

/** The enclosing adaptive frame's density, or null outside one. */
export function usePanelFrame(): PanelDensity | null {
  return React.useContext(PanelFrameContext);
}

/** What an adaptive frame resolves to: the sidebar's band, compact without
 *  one. */
export function useAdaptiveDensity(): PanelDensity {
  return usePanelBudgetContext()?.density ?? "compact";
}

/** Whether the panel's optional part fits: it must also mark itself with
 *  `data-fit-extra`, the px it still needs. False without a measured budget. */
export function useExtraFits(): boolean {
  return usePanelBudgetContext()?.extraFits ?? false;
}

/**
 * The density a part that declares `compact` should render at. Inside an
 * adaptive frame it is the frame's; outside, compact when declared and
 * regular when not. A part that is regular on purpose (a stacked tile with no
 * `compact`) never drops below regular, and only grows at comfortable.
 */
export function usePartDensity(compact: boolean): PanelDensity {
  const frame = usePanelFrame();
  if (frame == null) return compact ? "compact" : "regular";
  if (compact) return frame;
  return frame === "comfortable" ? "comfortable" : "regular";
}

/**
 * THE PRESETS RULE (UI Refinement closeout, 12-10-2026), the one place it is
 * decided. A slider's preset row (the numbered or dotted circles) is drawn
 * directly above its track only when the window is tall, and not at all
 * otherwise:
 *   • inside an adaptive Tools panel: shown at comfortable only (a Tools body
 *     of 720 px or more), gone at regular and compact, where the row is
 *     label | track | number and nothing else, like Adjustments. A laptop's
 *     Tools body (about 600 px) is regular, so it never draws them (owner,
 *     12-11-2026: "my laptop is not the tallest"). The fit check
 *     (usePanelBudget) sees the rows, so a comfortable panel whose presets
 *     would overflow steps down to regular and drops them.
 *   • outside one (the Settings dialog, a canvas menu, a unit test): the
 *     row's own layout decides, a stacked row keeps them and an inline row,
 *     the compact form, does not.
 * The track keeps the presets' scale either way, so a position means the
 * same value whether or not the circles are on screen. Every preset row in
 * the Tools card is drawn by `SizeSlider` through this hook; none is drawn
 * beside a slider on its own.
 */
export function usePresetsShown(layout: "stacked" | "inline"): boolean {
  const frame = usePanelFrame();
  if (frame != null) return frame === "comfortable";
  return layout === "stacked";
}

/** Clears the panel's density for a subtree rendered somewhere else (a dialog,
 *  a menu): it keeps the layout it was designed with. */
export function PanelDensityBoundary({ children }: { children: React.ReactNode }) {
  return (
    <PanelBudgetContext.Provider value={null}>
      <PanelFrameContext.Provider value={null}>{children}</PanelFrameContext.Provider>
    </PanelBudgetContext.Provider>
  );
}

/** The content-box height of `el` (clientHeight less vertical padding). */
function contentHeight(el: HTMLElement): number {
  const cs = getComputedStyle(el);
  return el.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
}

/** The height a panel's commit row is holding open above itself while it
 *  sits at the body's foot (styles.css "Commit at the foot": its top margin
 *  is `auto`, so it resolves to exactly the body's free height, and to 0 when
 *  the panel fills the body). That is room, not content, so the fit check
 *  takes it off: a panel stretched to the body's height still "fits", even
 *  while an entering mode panel (ToolModeToggle's 12px slide-up) pushes its
 *  box past the edge for a few frames. */
function footSpare(body: HTMLElement): number {
  const foot = body.querySelector<HTMLElement>("[data-panel-foot]");
  return foot ? parseFloat(getComputedStyle(foot).marginTop) || 0 : 0;
}

const useIsoLayoutEffect =typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** How long after a tool switch or a height change the fit is checked. Long
 *  enough for a mode switch's exit/enter animation to finish and the new
 *  body to land; bounded, so a later click (opening a section) never changes
 *  the density under the pointer. */
const FIT_SETTLE_MS = 700;

/** The body must have held its size this long before its fit is judged: a
 *  chapter switch animates the rail above it for ~400ms, and a panel judged
 *  against a body still growing would be stepped down for good. */
const FIT_STABLE_MS = 120;

const LOWER: Record<PanelDensity, PanelDensity> = { compact: "compact", regular: "compact", comfortable: "regular" };

/**
 * Measure `ref`'s usable height and resolve it to a density. Observe a box
 * whose height its parent decides (a `flex-1 min-h-0` body), never the
 * content: the content's height depends on the density, the box's does not,
 * so the HEIGHT BAND cannot loop. The first read happens before paint, so a
 * tall window opens straight at its density instead of flashing compact.
 *
 * FIT. The band says how much room there is; whether this panel's taller
 * layout fits in it is measured. For a short settle window after the tool
 * (`contentKey`) or the band changes, a body that overflows at regular or
 * comfortable steps down one band (comfortable → regular → compact) until it
 * fits or is compact. Only a body that has held its size for FIT_STABLE_MS
 * is judged, so the rail animating above it cannot cap a panel for good. Only down, only in that window, reset by the next tool
 * or a taller band: so there is no oscillation. A click or key inside the
 * body closes the window at once, so a section a person opens — however soon
 * — never changes the density under them. A panel that overflows even
 * when compact (Arrows, Text with sections open) simply scrolls, compact.
 *
 * OPTIONAL PART. A panel can have one part that is only offered when it fits
 * on top of its density (Resize & Compress's grid). It carries
 * `data-fit-extra="<px it still needs>"`: the whole part while it is not
 * drawn, 0 once it is. The same check, in the same window, answers
 * `extraFits`, and an overflowing optional part goes before the density steps
 * down. So the density is what it would be without it.
 */
export function usePanelBudget(ref: React.RefObject<HTMLElement | null>, contentKey?: string): PanelBudget {
  const [band, setBand] = React.useState<PanelDensity>("compact");
  const [cap, setCap] = React.useState<PanelDensity | null>(null);
  const [extraFits, setExtraFits] = React.useState(false);
  const settleUntil = React.useRef(0);
  /** The body's height when the fit check last stepped down. */
  const cappedAt = React.useRef<number | null>(null);
  /** When the body last changed height (0: not since it was first read). */
  const movedAt = React.useRef(0);
  /** Counts body height changes, so a same-band shrink after the fit window
   *  closed restarts the fit check. The body's height is set by its parent,
   *  never by its content, so opening a section does not count. */
  const [bodyMoves, setBodyMoves] = React.useState(0);
  const density: PanelDensity = cap && DENSITY_ORDER.indexOf(cap) < DENSITY_ORDER.indexOf(band) ? cap : band;

  // A new tool: its own fit, from the band.
  useIsoLayoutEffect(() => {
    setCap(null);
    cappedAt.current = null;
    settleUntil.current = performance.now() + FIT_SETTLE_MS;
  }, [contentKey]);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    let current: PanelDensity | null = null;
    let last: number | null = null;
    const measure = () => {
      frame = 0;
      const budget = Math.round(contentHeight(el));
      // A hidden or detached box reads 0: keep what there is.
      if (budget <= 0) return;
      if (last != null && budget !== last) {
        // Moving: judge the fit once it has stopped, within a fresh window.
        movedAt.current = performance.now();
        settleUntil.current = Math.max(settleUntil.current, movedAt.current + FIT_SETTLE_MS);
        setBodyMoves((n) => n + 1);
      }
      last = budget;
      const next = resolvePanelDensity(budget, current);
      // More room — a taller band, or the body grown past the hysteresis
      // since the fit check stepped down (the rail above it settling after a
      // chapter switch) — tries the taller layout again. Less: the cap holds.
      const grew = cappedAt.current != null && budget > cappedAt.current + DENSITY_HYSTERESIS_PX;
      if (grew || (current && DENSITY_ORDER.indexOf(next) > DENSITY_ORDER.indexOf(current))) {
        setCap(null);
        cappedAt.current = null;
        settleUntil.current = performance.now() + FIT_SETTLE_MS;
      } else if (next !== current) {
        settleUntil.current = performance.now() + FIT_SETTLE_MS;
      }
      current = next;
      el.dataset.panelBudget = String(budget);
      el.dataset.heightBand = current;
      setBand(current);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      if (!frame) frame = requestAnimationFrame(measure);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref]);

  // A person's hand ends the window: a click or a key inside the body (opening
  // a section, typing a value) means the layout is now theirs, so the fit
  // check never steps the density down under them, however soon they act. A
  // new tool, a new band or the body resizing opens a fresh window.
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handOn = () => {
      settleUntil.current = 0;
      el.dataset.fitSettling = "false";
    };
    el.addEventListener("pointerdown", handOn, true);
    el.addEventListener("keydown", handOn, true);
    return () => {
      el.removeEventListener("pointerdown", handOn, true);
      el.removeEventListener("keydown", handOn, true);
    };
  }, [ref]);

  // The fit check: while settling, a body that overflows at a taller band
  // steps down one. Checked before paint, then each frame until the window
  // closes (a mode switch's body lands a few frames late).
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // For tests and measurements. NOT `data-panel-density`: that is the
    // adaptive frame's CSS hook, and the body holds fixed panels too.
    el.dataset.measuredDensity = density;
    el.dataset.fitCapped = cap && cap !== band ? "true" : "false";
    // "true" while the fit check may still step the panel down; "false" once
    // its window has closed, when only the window's height moves the density.
    // For tests that open a section and expect the density to hold.
    if (density === "compact") {
      el.dataset.fitSettling = "false";
      return;
    }
    let frame = 0;
    const check = () => {
      frame = 0;
      const now = performance.now();
      if (now > settleUntil.current) {
        el.dataset.fitSettling = "false";
        return;
      }
      el.dataset.fitSettling = "true";
      if (now - movedAt.current < FIT_STABLE_MS) {
        frame = requestAnimationFrame(check);
        return;
      }
      const over = el.scrollHeight - footSpare(el) - el.clientHeight;
      const extra = el.querySelector<HTMLElement>("[data-fit-extra]");
      if (extra) {
        const fits = over + Number(extra.dataset.fitExtra) <= 1;
        if (fits !== extraFits) {
          setExtraFits(fits);
          return;
        }
      }
      // Only a panel that adapts is stepped down: a fixed panel's overflow
      // is not this policy's to fix.
      if (el.querySelector("[data-panel-density]") && over > 1) {
        cappedAt.current = Math.round(contentHeight(el));
        setCap(LOWER[density]);
        return;
      }
      frame = requestAnimationFrame(check);
    };
    check();
    return () => {
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref, density, band, cap, contentKey, bodyMoves, extraFits]);

  return React.useMemo(() => ({ density, extraFits }), [density, extraFits]);
}
