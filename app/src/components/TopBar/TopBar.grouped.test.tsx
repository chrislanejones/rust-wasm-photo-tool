// @vitest-environment jsdom
//
// Chris, 12-17-2026, on a screenshot of the bar at ~1200 px with Review docked
// (a ~904 px bar): "this should never be a version of Image Horse — either go
// compact or the bigger page style". Every bar under TOPBAR_MIN_WIDE (980) was
// the one ungrouped row, and `justify-between` spread its 15 icons ~40 px apart
// across a bar built for ~433 px. Now a compact bar that fits the grouped icons
// (TOPBAR_MIN_ICONS) keeps the labeled bar's groups, dividers and centered tabs,
// with the labels and the zoom % left out; only a narrower one is the row.
import { describe, it, expect, afterEach, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TopBar } from "./TopBar";
import * as layout from "@/lib/layout";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/components/UserMenu", () => ({
  UserMenu: () => <button type="button" aria-label="Account" />,
}));
vi.mock("@/components/SubscriptionButton", () => ({
  SubscriptionButton: () => <button type="button" aria-label="Settings" />,
}));
vi.mock("@/features/black-friday", () => ({ BlackFridayBanner: () => null }));

let root: Root | null = null;
let host: HTMLDivElement | null = null;

afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = null;
  host = null;
});

function render(winWidth: number, tools: boolean, review: boolean): HTMLElement {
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
          showTools={tools}
          showGallery={false}
          showHistory={review}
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

/** The row spreads its buttons with justify-between; the grouped bars are a grid. */
const isRow = (bar: HTMLElement) => bar.className.includes("justify-between");
const dividers = (bar: HTMLElement) => bar.querySelectorAll("div.w-px").length;
/** The Tools tab's box: a pill when grouped, a `display: contents` wrapper in the row. */
const tabsBox = (bar: HTMLElement) =>
  [...bar.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").includes("Tools"))!
    .parentElement!;

// [window, Tools docked, Review docked, the bar's own width]
const GROUPED: [number, boolean, boolean, number][] = [
  [1200, false, true, 904], // the screenshot
  [1100, false, true, 804],
  [1100, true, false, 804],
  [1100, false, false, 1076 /* labeled */],
  [1400, true, true, 832],
];
const ROW: [number, boolean, boolean, number][] = [
  [1001, true, true, 433],
  [1200, true, true, 632],
  [1050, false, true, 754],
];

describe("a compact bar that fits the grouped icons keeps its groups", () => {
  for (const [w, t, r, barW] of GROUPED) {
    it(`${w} px, Tools ${t ? "docked" : "closed"}, Review ${r ? "docked" : "closed"} (bar ${barW} px)`, () => {
      const bar = render(w, t, r);
      expect(isRow(bar), "not the spread row").toBe(false);
      expect(dividers(bar), "the three dividers").toBe(3);
      expect(tabsBox(bar).className, "the panel tabs sit in their pill").not.toMatch(/\bcontents\b/);
    });
  }
  it("below 980 px of bar the groups lose their labels and the zoom %", () => {
    const bar = render(1200, false, true);
    expect(bar.textContent).not.toMatch(/Tools|Gallery|Review/);
    expect(bar.textContent).not.toMatch(/\d+%/);
  });
});

describe("only a bar too narrow for the grouped icons is the row", () => {
  for (const [w, t, r, barW] of ROW) {
    it(`${w} px, Tools ${t ? "docked" : "closed"}, Review ${r ? "docked" : "closed"} (bar ${barW} px)`, () => {
      const bar = render(w, t, r);
      expect(isRow(bar), "the spread row").toBe(true);
      expect(dividers(bar)).toBe(0);
      expect(tabsBox(bar).className, "the panel tabs are loose in the row").toMatch(/\bcontents\b/);
    });
  }
});

describe("topBarRow / topBarRowAt", () => {
  it("is the row under TOPBAR_MIN_ICONS of bar, grouped from it", () => {
    const min = (layout as { TOPBAR_MIN_ICONS?: number }).TOPBAR_MIN_ICONS;
    expect(min, "TOPBAR_MIN_ICONS exists").toBeTypeOf("number");
    const at = (layout as { topBarRowAt?: (w: number, l: number, r: number) => boolean }).topBarRowAt!;
    expect(at(1200, 12, 12 + 1200 - 24 - min! + 1)).toBe(true); // bar min − 1
    expect(at(1200, 12, 12 + 1200 - 24 - min!)).toBe(false); // bar min
    expect(at(1200, 12, 12)).toBe(false); // labeled
  });
  it("follows the docked panels", () => {
    const row = (layout as { topBarRow?: (w: number, t: boolean, r: boolean, d: boolean) => boolean }).topBarRow!;
    expect(row(1200, false, true, false)).toBe(false);
    expect(row(1200, true, true, false)).toBe(true);
  });
});
