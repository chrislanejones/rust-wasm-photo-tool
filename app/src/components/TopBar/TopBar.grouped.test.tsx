// @vitest-environment jsdom
//
// The top bar is ALWAYS its button groups. Chris, 12-17-2026, on the ungrouped
// row of loose buttons: "this should never be a version of Image Horse". #665
// only narrowed when it showed; 12-29-2026: "It goes from the group buttons,
// and then it goes to compact mode. There's not an in-between."
// So at every window width there is either a grouped bar or the dock.
import { describe, it, expect, afterEach, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TopBar } from "./TopBar";
import { BP_COMPACT, PANEL_OPEN_GUTTER, topBarCompact } from "@/lib/layout";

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

const NAMES = ["Undo", "Zoom in", "Tools", "Gallery", "Review", "New", "Export"];
const byName = (bar: HTMLElement, name: string) =>
  [...bar.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").includes(name))!;

const PANELS = [[false, false], [true, false], [false, true], [true, true]] as const;

describe("the top bar is always grouped", () => {
  for (const [tools, review] of PANELS) {
    it(`Tools ${tools ? "docked" : "closed"}, Review ${review ? "docked" : "closed"}: every button is in a pill, at every width`, () => {
      for (const w of [BP_COMPACT + 1, 1280, 1343, 1366, 1440, 1547, 1548, 1920]) {
        const bar = render(w, tools, review);
        expect(bar.className, `${w}: not a spread row`).not.toContain("justify-between");
        expect(bar.querySelectorAll(".contents").length, `${w}: no dissolved group`).toBe(0);
        expect(bar.querySelectorAll("div.w-px").length, `${w}: the three dividers`).toBe(3);
        for (const n of NAMES) expect(byName(bar, n).parentElement!.className, `${w}: ${n} in a pill`).toContain("bg-bg-tertiary");
        act(() => root!.unmount());
        root = null;
        host!.remove();
        host = null;
      }
    });
  }

  it("hands over to the dock before the bar runs out of room for its groups", () => {
    // The narrowest bar: BP_COMPACT + 1 less both panels. The grouped icons
    // need about 670 px (measured in Chromium; e2e/topbar-sides.spec.ts).
    expect(BP_COMPACT + 1 - 2 * PANEL_OPEN_GUTTER).toBeGreaterThanOrEqual(700);
    // And with one panel docked it still has its labels.
    expect(topBarCompact(BP_COMPACT + 1, true, false, false)).toBe(false);
  });
});
