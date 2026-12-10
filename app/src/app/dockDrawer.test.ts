import { describe, it, expect } from "vitest";
import { dockCanvasInsets, dockPanelShown, pressDockTab, type DockState } from "./dockDrawer";
import { MASTER_BAR_CHROME_H, MASTER_BAR_WIDTH } from "@/components/master-bar/constants";

const dock = (over: Partial<DockState> = {}): DockState => ({
  dock: true,
  drawer: false,
  masterTab: "tools",
  drawerOpen: false,
  ...over,
});

describe("dockPanelShown", () => {
  it("900–1000 px: the active tab's box is always there", () => {
    expect(dockPanelShown("tools", dock())).toBe(true);
    expect(dockPanelShown("gallery", dock())).toBe(false);
  });

  it("< 900 px: only while the drawer is open", () => {
    expect(dockPanelShown("tools", dock({ drawer: true }))).toBe(false);
    expect(dockPanelShown("tools", dock({ drawer: true, drawerOpen: true }))).toBe(true);
    expect(dockPanelShown("review", dock({ drawer: true, drawerOpen: true }))).toBe(false);
  });

  it("not in the dock: never (the wide layout has its own panels)", () => {
    expect(dockPanelShown("tools", dock({ dock: false, drawerOpen: true }))).toBe(false);
  });
});

describe("pressDockTab", () => {
  it("900–1000 px: a tab only selects", () => {
    expect(pressDockTab("gallery", dock())).toEqual({ masterTab: "gallery", drawerOpen: false });
    expect(pressDockTab("tools", dock())).toEqual({ masterTab: "tools", drawerOpen: false });
  });

  it("< 900 px: a tab opens the drawer on that tab", () => {
    expect(pressDockTab("gallery", dock({ drawer: true }))).toEqual({ masterTab: "gallery", drawerOpen: true });
    expect(pressDockTab("tools", dock({ drawer: true }))).toEqual({ masterTab: "tools", drawerOpen: true });
  });

  it("< 900 px: the open tab's own button closes it; another tab switches it", () => {
    const open = dock({ drawer: true, drawerOpen: true });
    expect(pressDockTab("tools", open)).toEqual({ masterTab: "tools", drawerOpen: false });
    expect(pressDockTab("review", open)).toEqual({ masterTab: "review", drawerOpen: true });
  });
});

describe("dockCanvasInsets", () => {
  it("900–1000 px: clears the master bar on the left", () => {
    expect(dockCanvasInsets(false)).toEqual({ left: MASTER_BAR_WIDTH + 16, top: 0 });
  });

  it("< 900 px: full width, below the strip", () => {
    expect(dockCanvasInsets(true)).toEqual({ left: 0, top: MASTER_BAR_CHROME_H + 8 });
  });
});
