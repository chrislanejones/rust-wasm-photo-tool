// @vitest-environment jsdom
//
// Chris, 12-17-2026: signed in, the compact top bar spilled by up to ~31 px at
// 1001–1031 px with both panels docked (PARKING_LOT, filed 12-03). His fix:
// fold the user button into Settings at that width. The Settings dialog's
// footer already holds the account (`<UserMenu labeled />`), so the bar leaves
// out its own user slot there, and the Settings cog says the account is inside.
import { describe, it, expect, afterEach, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TopBar } from "./TopBar";
import { topBarFoldsUser, topBarFoldsUserAt } from "@/lib/layout";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// A stand-in for the signed-in avatar, and the cog with the prop it is given.
vi.mock("@/components/UserMenu", () => ({
  UserMenu: () => <button type="button" aria-label="Account" />,
}));
vi.mock("@/components/SubscriptionButton", () => ({
  SubscriptionButton: ({ holdsAccount }: { holdsAccount?: boolean }) => (
    <button type="button" aria-label="Settings" data-holds-account={holdsAccount ? "1" : undefined} />
  ),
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

const account = (bar: HTMLElement) => bar.querySelector('button[aria-label="Account"]');
const cog = (bar: HTMLElement) => bar.querySelector<HTMLElement>('button[aria-label="Settings"]')!;

describe("the user button folds into Settings below 1040 px with both panels docked", () => {
  for (const w of [1001, 1025, 1031, 1039]) {
    it(`${w} px, both panels: no user button in the bar; the cog holds the account`, () => {
      const bar = render(w, true, true);
      expect(account(bar)).toBeNull();
      expect(cog(bar).dataset.holdsAccount).toBe("1");
    });
  }

  for (const [w, tools, review] of [
    [1040, true, true],
    [1100, true, true],
    [1001, true, false],
    [1001, false, true],
    [1001, false, false],
    [1440, true, true],
  ] as const) {
    it(`${w} px, Tools ${tools ? "open" : "closed"}, Review ${review ? "open" : "closed"}: the user button stays`, () => {
      const bar = render(w, tools, review);
      expect(account(bar)).not.toBeNull();
      expect(cog(bar).dataset.holdsAccount).toBeUndefined();
    });
  }

  it("the rule reads the bar's own width: 472 px and up keeps the button", () => {
    expect(topBarFoldsUser(1039, true, true, false)).toBe(true);
    expect(topBarFoldsUser(1040, true, true, false)).toBe(false);
    expect(topBarFoldsUserAt(1039, 284, 284)).toBe(true);
    expect(topBarFoldsUserAt(1040, 284, 284)).toBe(false);
    // Drawer mode has no docked panels, so nothing narrows the bar.
    expect(topBarFoldsUser(1001, true, true, true)).toBe(false);
  });
});
