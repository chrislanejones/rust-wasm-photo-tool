// The dock's narrow drawer (< BP_NARROW, 900 px).
//
// At ≤ BP_COMPACT the dock layout takes over: the master bar strip top-left and,
// flush below it, a 252px box holding the active tab (Tools / Gallery / Review).
// Between 900 and 1000 px that box is always there and the canvas clears it on
// the left, as before.
//
// Below 900 px a fixed 268px column is a third of the window or more (measured
// 2026-12-09: 34% at 800 wide, 42% at 640), so the box becomes a DRAWER:
//   - closed by default, and closed again each time the window enters the range;
//   - a tab opens it on that tab, the open tab's own button closes it, another
//     tab switches it;
//   - it floats over the canvas behind a scrim; a click on the scrim or Escape
//     closes it;
//   - the canvas takes the full width and moves down under the strip instead,
//     spending height (which a narrow window has) rather than width.
//
// layout.ts promised this tier from the start; the old version needed
// `narrow && !dock`, which no width satisfies, so it never rendered.

import { useEffect } from "react";
import type { Breakpoint } from "@/lib/useBreakpoint";
import { MASTER_BAR_CHROME_H, MASTER_BAR_WIDTH } from "@/components/master-bar/constants";
import { useUIStore, type MasterTab } from "@/stores/useUIStore";
import { useScreenshotCompareStore } from "@/stores/useScreenshotCompareStore";

export interface DockState {
  /** The dock layout is on (≤ BP_COMPACT). */
  dock: boolean;
  /** The box is a drawer (< BP_NARROW). */
  drawer: boolean;
  masterTab: MasterTab;
  drawerOpen: boolean;
}

/** Is the dock's `tab` panel on screen? Not in the dock: never (the wide
 *  layout has its own panels). In the dock: when it is the active tab and,
 *  in drawer mode, the drawer is open. */
export function dockPanelShown(tab: MasterTab, s: DockState): boolean {
  return s.dock && s.masterTab === tab && (!s.drawer || s.drawerOpen);
}

/** What a tab button does. Outside drawer mode it only selects the tab. In
 *  drawer mode the open tab's own button closes the drawer; anything else opens
 *  it on that tab. */
export function pressDockTab(
  tab: MasterTab,
  s: Pick<DockState, "drawer" | "masterTab" | "drawerOpen">,
): { masterTab: MasterTab; drawerOpen: boolean } {
  if (!s.drawer) return { masterTab: tab, drawerOpen: s.drawerOpen };
  if (s.drawerOpen && s.masterTab === tab) return { masterTab: tab, drawerOpen: false };
  return { masterTab: tab, drawerOpen: true };
}

/** The canvas's push in the dock: left of the master bar between 900 and
 *  1000 px; below its strip in drawer mode, with the full width. */
export function dockCanvasInsets(drawer: boolean): { left: number; top: number } {
  return drawer
    ? { left: 0, top: MASTER_BAR_CHROME_H + 8 }
    : { left: MASTER_BAR_WIDTH + 16, top: 0 };
}

/** AppShell's handle on the dock: which panel shows, the tab handler, the
 *  drawer's open state and its close. Also closes the drawer whenever the
 *  window enters drawer mode, and on Escape while it is open. */
export function useDockDrawer(bp: Pick<Breakpoint, "dock" | "narrow">, startSurfaceOpen: boolean) {
  const masterTab = useUIStore((s) => s.masterTab);
  const setMasterTab = useUIStore((s) => s.setMasterTab);
  const drawerOpen = useUIStore((s) => s.dockDrawerOpen);
  const setDrawerOpen = useUIStore((s) => s.setDockDrawerOpen);
  const drawer = bp.dock && bp.narrow;

  // Entering the range starts with the canvas clear; leaving it, the box is
  // always there again, so the flag reads true (see useUIStore).
  useEffect(() => {
    setDrawerOpen(!drawer);
  }, [drawer, setDrawerOpen]);

  // Escape closes an open drawer, unless something inside already used the key
  // (a number field restoring its value, a menu closing), or compare mode is
  // on: its own Escape ends it (CompareBar), and one press does one thing.
  const open = drawer && drawerOpen;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const cmp = useScreenshotCompareStore.getState();
      if (cmp.picking || cmp.otherId !== null) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable='true'], [role='menu'], [aria-modal='true']")) return;
      setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setDrawerOpen]);

  const state: DockState = { dock: bp.dock, drawer, masterTab, drawerOpen };
  return {
    /** The active tab (persisted; Tools by default). */
    tab: masterTab,
    drawer,
    /** The drawer is open (drawer mode only). */
    open,
    shows: (tab: MasterTab) => !startSurfaceOpen && dockPanelShown(tab, state),
    onTab: (tab: MasterTab) => {
      const next = pressDockTab(tab, state);
      setMasterTab(next.masterTab);
      setDrawerOpen(next.drawerOpen);
    },
    close: () => setDrawerOpen(false),
    insets: dockCanvasInsets(drawer),
  };
}
