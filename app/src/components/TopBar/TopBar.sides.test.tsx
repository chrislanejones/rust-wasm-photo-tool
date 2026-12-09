// @vitest-environment jsdom
//
// Chris, 12-03-2026: "App-wide: undo, redo, zoom in, zoom out. Make two button
// groups." UI Refinement Day 2 (12-09-2026) moved Zoom from the right end to
// right after History, so the bar reads
//   Undo · Redo | Zoom out · % · Zoom in | Voice · Tools · Gallery · Review |
//   New · Compare · Export · Settings · user
//
//   • Undo · Redo is the toolbar's FIRST group, at every width
//   • Zoom out · % · Zoom in is the left cluster's SECOND group, at every width
//   • below BP_COMPACT Undo and Redo no longer drop out
//   • keyboard order follows the screen: Undo, Redo, Zoom, the toggles, New…
//   • (2b) both groups keep their pill at compact widths, side by side
import { describe, it, expect, afterEach, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TopBar } from "./TopBar";
import { topBarCompact, topBarCompactAt } from "@/lib/layout";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/components/UserMenu", () => ({ UserMenu: () => null }));
vi.mock("@/components/SubscriptionButton", () => ({ SubscriptionButton: () => null }));
vi.mock("@/features/black-friday", () => ({ BlackFridayBanner: () => null }));

let root: Root | null = null;
let host: HTMLDivElement | null = null;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = null;
  host = null;
});

function render(winWidth: number, panelsOpen = true): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  const noop = () => {};
  act(() =>
    root!.render(
      <TooltipProvider>
        <TopBar
          zoom={1}
          onZoomIn={noop}
          onZoomOut={noop}
          onUndo={noop}
          onRedo={noop}
          canUndo
          canRedo
          showUpload={false}
          showTools={panelsOpen}
          showGallery={false}
          showHistory={panelsOpen}
          onToggleUpload={noop}
          onToggleTools={noop}
          onToggleGallery={noop}
          onToggleHistory={noop}
          onExport={noop}
          canExport
          compareActive={false}
          canCompare
          onToggleCompare={noop}
          winWidth={winWidth}
          drawerMode={winWidth < 900}
          general={{} as never}
          openRaster={{} as never}
        />
      </TooltipProvider>,
    ),
  );
  return host.querySelector<HTMLElement>('[role="toolbar"]')!;
}

const button = (bar: HTMLElement, name: string) =>
  bar.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);

// 1440 wide; 1100 with both panels open is BP_TIGHT's compact. 800 renders the
// component's own below-BP_COMPACT branch; in the app the dock's MasterBar
// replaces the top bar at ≤ 1000 px, so that one guards the component only.
const WIDTHS = [
  [1440, "wide"],
  [1100, "tight (compact)"],
  [800, "narrow (compact)"],
] as const;

describe("TopBar: Undo/Redo, then Zoom, on the left", () => {
  for (const [w, name] of WIDTHS) {
    it(`${name} ${w}px: Undo and Redo are the first group, Zoom the second, both on the left`, () => {
      const bar = render(w);
      const first = bar.firstElementChild as HTMLElement;
      const last = bar.lastElementChild as HTMLElement;
      expect(button(bar, "Undo"), "Undo is rendered").not.toBeNull();
      expect(button(bar, "Redo"), "Redo is rendered").not.toBeNull();
      expect(first.contains(button(bar, "Undo")), "Undo in the left cluster").toBe(true);
      // Labeled it is a flex box; compact it is `display: contents`, still the
      // bar's first child, so the same DOM check holds for both.
      expect(first.contains(button(bar, "Zoom in")), "Zoom in the left cluster").toBe(true);
      expect(first.contains(button(bar, "Zoom out")), "Zoom out in the left cluster").toBe(true);
      expect(last.contains(button(bar, "Zoom in")), "Zoom NOT in the right cluster").toBe(false);
      // Whatever the layout, the Zoom pill is the History pill's next sibling.
      const history = button(bar, "Undo")!.parentElement!;
      const zoomPill = button(bar, "Zoom in")!.parentElement!;
      expect(history.nextElementSibling, "Zoom right after Undo/Redo").toBe(zoomPill);
    });

    it(`${name} ${w}px: keyboard order is Undo, Redo, Zoom, the toggles, New`, () => {
      const bar = render(w);
      const order = Array.from(bar.querySelectorAll("button"))
        .map((b) => b.getAttribute("aria-label") ?? b.textContent?.trim() ?? "")
        .filter((n) => ["Undo", "Redo", "Tools", "Zoom out", "Zoom in", "New"].includes(n));
      expect(order).toEqual(["Undo", "Redo", "Zoom out", "Zoom in", "Tools", "New"]);
    });
  }

  // 2b: the 09-08 "no groups when compact" call is reversed for these two
  // groups only (Chris: "make two button groups"). Revert 2b to keep compact flat.
  for (const [w, name] of WIDTHS) {
    it(`${name} ${w}px: Undo/Redo and Zoom each sit in a group pill`, () => {
      const bar = render(w);
      const pill = (b: HTMLElement | null) => b?.parentElement?.className.includes("bg-bg-tertiary") ?? false;
      expect(pill(button(bar, "Undo")), "Undo/Redo pill").toBe(true);
      expect(button(bar, "Undo")?.parentElement).toBe(button(bar, "Redo")?.parentElement);
      expect(pill(button(bar, "Zoom in")), "Zoom pill").toBe(true);
      expect(button(bar, "Zoom in")?.parentElement).toBe(button(bar, "Zoom out")?.parentElement);
    });
  }

  // Chris, 12-06-2026: the mic is a button IN the Tools / Gallery / Review
  // group, labeled Voice, not a pill of its own beside it.
  for (const [w, name] of WIDTHS) {
    it(`${name} ${w}px: Voice leads Tools / Gallery / Review in their one group`, () => {
      const bar = render(w);
      const named = (n: string) =>
        Array.from(bar.querySelectorAll("button")).find(
          (b) => (b.getAttribute("aria-label") ?? b.textContent?.trim()) === n,
        );
      const voice = named("Voice (Beta)");
      expect(voice, "Voice is rendered").toBeDefined();
      for (const n of ["Tools", "Gallery", "Review"]) {
        expect(named(n)?.parentElement, `${n} shares Voice's group`).toBe(voice?.parentElement);
      }
      const group = Array.from(voice!.parentElement!.children).map(
        (b) => b.getAttribute("aria-label") ?? b.textContent?.trim(),
      );
      expect(group.slice(0, 4)).toEqual(["Voice (Beta)", "Tools", "Gallery", "Review"]);
    });
  }

  it("narrow 800px with the panels closed still shows Undo and Redo", () => {
    const bar = render(800, false);
    expect(button(bar, "Undo")).not.toBeNull();
    expect(button(bar, "Redo")).not.toBeNull();
  });
});

describe("topBarCompact: compact by the bar's own width", () => {
  it.each([
    [1440, false, false, false], // bar 1416
    [1440, true, false, false], // one panel: 1144
    [1280, true, false, false], // one panel on a 1280 laptop: 984, labeled (985 broke this)
    [1100, false, false, false], // 1076
    [1440, true, true, true], // panels are overlay drawers: they don't narrow the bar
  ])("%ipx tools=%s review=%s drawer=%s: labeled", (w, t, r, d) => {
    expect(topBarCompact(w, t, r, d)).toBe(false);
  });
  it.each([
    [1440, true, true, false], // both panels: 872, the labeled layout needs 980
    [1480, true, true, false], // 912: room for the row without voice, not with it
    [1540, true, true, false], // 972: room for the old mic pill, not for the Voice tab
    [1300, true, true, false], // 732: the old BP_TIGHT rule left this labeled and overlapping
    [1100, true, false, false], // 804
    [999, false, false, false], // below BP_COMPACT
  ])("%ipx tools=%s review=%s drawer=%s: compact", (w, t, r, d) => {
    expect(topBarCompact(w, t, r, d)).toBe(true);
  });
});

describe("topBarCompactAt: compact by the padding being drawn", () => {
  it.each([
    [1100, 284, 12, true], // Tools just started closing: 804, still compact
    [1100, 250, 12, true], // mid-spring: 838, not yet room for the labeled 980
    [1100, 150, 50, true], // 900: past the old 880, still short
    [1100, 150, 12, true], // 938: enough for the old mic pill (930), not for the Voice tab
    [1100, 109, 12, true], // 979: one short
    [1100, 108, 12, false], // 980: exactly enough
    [1100, 104, 12, false], // 984: a 1280 window with one panel open stays labeled
    [1100, 90, 12, false], // 998: the labeled layout fits now
    [1100, 12, 12, false], // settled, both closed
    [999, 12, 12, true], // below BP_COMPACT
  ])("%ipx pad %i/%i: compact=%s", (w, l, r, want) => {
    expect(topBarCompactAt(w, l, r)).toBe(want);
  });
});
