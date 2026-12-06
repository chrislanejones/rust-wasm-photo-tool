// @vitest-environment jsdom
//
// The long-standing (fallback) canvas menu's App-wide row: the top bar's two
// groups, Undo · Redo on the left and Zoom out · % · Zoom in on the right, in
// place of the four plain rows it used to have (Chris, 12-03: "two button
// groups, one on the left and one on the right … this is for the right
// click"). The fallback opens with no document, during paste placement, and
// for a tile with no compact menu (Select objects).
//
// Each button is a Radix menu item, so the arrow keys reach it in screen
// order, and pressing one keeps the menu open (Zoom in three times in a row).
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/platform", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/platform")>();
  return {
    ...real,
    isMac: true,
    shortcutLabel: (label: string, mac = true) => real.shortcutLabel(label, mac),
    shortcutKeys: (keys: readonly string[], mac = true) => real.shortcutKeys(keys, mac),
  };
});

import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CanvasMenuCommands } from "./CompactCanvasMenu";
import { FallbackCanvasMenu } from "./FallbackCanvasMenu";

function commands(over: Partial<CanvasMenuCommands> = {}): CanvasMenuCommands {
  const noop = () => {};
  return {
    hasImage: true,
    canUndo: true,
    canRedo: false,
    hasActiveRegion: false,
    photoCount: 1,
    activePhotoId: "p1",
    exportFormatLabel: "PNG",
    zoom: 1,
    undo: vi.fn(),
    redo: vi.fn(),
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    copyRegion: noop,
    copyToClipboard: noop,
    exportImage: noop,
    exportAll: noop,
    activateEyedropper: noop,
    selectObjects: noop,
    flipHorizontal: noop,
    openCommandPalette: noop,
    requestDeleteImage: noop,
    ...over,
  };
}

function open(c: CanvasMenuCommands) {
  render(
    <TooltipProvider>
      <ContextMenu>
        <ContextMenuTrigger>
          <div data-testid="target">canvas</div>
        </ContextMenuTrigger>
        <FallbackCanvasMenu
          commands={c}
          shapeZMenu={{ targetId: null, can: () => false, move: () => {}, onContextMenu: () => {}, onOpenChange: () => {} }}
        />
      </ContextMenu>
    </TooltipProvider>,
  );
  fireEvent.contextMenu(screen.getByTestId("target"), { clientX: 50, clientY: 50 });
  return screen.getByRole("menu");
}

describe("the fallback menu's App-wide row", () => {
  it("is one App-wide section: a History group (Undo, Redo) and a Zoom group (out, %, in)", () => {
    const menu = open(commands());
    const row = within(menu).getByRole("group", { name: "App-wide" });
    const history = within(row).getByRole("group", { name: "History" });
    const zoom = within(row).getByRole("group", { name: "Zoom" });
    expect(within(history).getAllByRole("menuitem").map((b) => b.getAttribute("aria-label"))).toEqual(["Undo", "Redo"]);
    expect(within(zoom).getAllByRole("menuitem").map((b) => b.getAttribute("aria-label"))).toEqual(["Zoom out", "Zoom in"]);
    expect(zoom.textContent).toContain("100%");
  });

  it("replaces the four plain rows: no 'Zoom In' / 'Zoom Out' / Undo / Redo text rows", () => {
    const menu = open(commands());
    for (const name of [/^Zoom In/, /^Zoom Out/, /^Undo/, /^Redo/]) {
      const rows = within(menu)
        .queryAllByRole("menuitem")
        .filter((el) => name.test(el.textContent?.trim() ?? ""));
      expect(rows, String(name)).toEqual([]);
    }
  });

  it("keyboard order is screen order: Undo, Redo, Zoom out, Zoom in, then the rest", () => {
    const menu = open(commands());
    const items = within(menu).getAllByRole("menuitem");
    const names = items.map((el) => el.getAttribute("aria-label") ?? el.textContent?.trim());
    expect(names.slice(0, 4)).toEqual(["Undo", "Redo", "Zoom out", "Zoom in"]);
  });

  it("Zoom in three times keeps the menu open; Undo runs; disabled Redo does nothing", () => {
    const c = commands();
    const menu = open(c);
    const zoomIn = within(menu).getByRole("menuitem", { name: "Zoom in" });
    fireEvent.click(zoomIn);
    fireEvent.click(zoomIn);
    fireEvent.click(zoomIn);
    expect(c.zoomIn).toHaveBeenCalledTimes(3);
    expect(screen.getByRole("menu")).toBeTruthy();
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Undo" }));
    expect(c.undo).toHaveBeenCalledOnce();
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Redo" }));
    expect(c.redo).not.toHaveBeenCalled();
  });

  it("typing a letter reaches the icon-only buttons by name (u → Undo, z → Zoom out)", async () => {
    // Radix menu typeahead reads an item's `textValue`, else its textContent,
    // never aria-label. The buttons draw only a glyph, so without a textValue
    // they are invisible to typeahead (the old text rows were not).
    const menu = open(commands());
    fireEvent.keyDown(menu, { key: "u" });
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Undo"));
    fireEvent.keyDown(menu, { key: "Escape" });
    cleanup();
    const again = open(commands());
    fireEvent.keyDown(again, { key: "z" });
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Zoom out"));
  });

  it("Escape closes it", () => {
    const menu = open(commands());
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("the hints are Mac symbols on a Mac (⌘Z, ⇧⌘Z, ⌥-, ⌥=)", () => {
    const menu = open(commands());
    const title = (name: string) => within(menu).getByRole("menuitem", { name }).getAttribute("title");
    expect(title("Undo")).toBe("⌘Z");
    expect(title("Redo")).toBe("⇧⌘Z");
    expect(title("Zoom out")).toBe("⌥-");
    expect(title("Zoom in")).toBe("⌥=");
  });

  it("zoom limits disable the button at 25% and 400%, like the top bar", () => {
    let menu = open(commands({ zoom: 0.25 }));
    expect(within(menu).getByRole("menuitem", { name: "Zoom out" }).getAttribute("aria-disabled")).toBe("true");
    cleanup();
    menu = open(commands({ zoom: 4 }));
    expect(within(menu).getByRole("menuitem", { name: "Zoom in" }).getAttribute("aria-disabled")).toBe("true");
  });
});
