// @vitest-environment jsdom
//
// Adaptive Gallery (12-19-2026): the gallery's actions are grouped by intent,
// with Delete last and apart, and every handler and label unchanged. The
// layout bands themselves are CSS and are measured in a browser
// (e2e/gallery-adaptive.spec.ts); this pins the ORDER, the groups and the
// names, which a resize can never change.
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";

vi.mock(import("@/lib/cloud"), async (importOriginal) => ({ ...(await importOriginal()), CLOUD_CONFIGURED: true }));
vi.mock("@clerk/clerk-react", () => ({ useClerk: () => ({ openSignIn: vi.fn() }) }));

import { TooltipProvider } from "@/components/ui/tooltip";
import { useUIStore } from "@/stores/useUIStore";
import { GalleryBar, type PhotoEntry } from "./GalleryBar";

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Element.prototype.scrollIntoView ??= () => {};
});
afterEach(cleanup);

const photo = (id: string): PhotoEntry => ({
  id,
  name: `${id}.png`,
  mimeType: "image/png",
  byteSize: 1000,
  originalByteSize: 1000,
  origWidth: 10,
  origHeight: 10,
  workingWidth: 10,
  workingHeight: 10,
  thumbBlob: new Blob([new Uint8Array([1])], { type: "image/webp" }),
  originalKey: id,
});
const PHOTOS = ["a", "b", "c"].map(photo);

function renderBar(over: { vertical?: boolean; selected?: string[] } = {}) {
  useUIStore.getState().setUserMode("loggedIn");
  const handlers = {
    onDeleteAll: vi.fn(),
    onDeleteSelected: vi.fn(),
    onExportSelected: vi.fn(),
    onAutoCompress: vi.fn(),
    onClearSelection: vi.fn(),
  };
  const { unmount } = render(
    <TooltipProvider>
      <GalleryBar
        photos={PHOTOS}
        activeId="a"
        onSelect={vi.fn()}
        onRemove={vi.fn()}
        onClose={vi.fn()}
        showTools={false}
        showHistory={false}
        compressionProgress={{}}
        selectedIds={new Set(over.selected ?? [])}
        onToggleSelect={vi.fn()}
        vertical={over.vertical}
        {...handlers}
      />
    </TooltipProvider>,
  );
  const chrome = document.querySelector<HTMLElement>("[data-gallery-chrome]")!;
  const names = within(chrome)
    .getAllByRole("button")
    .map((b) => b.getAttribute("aria-label") || b.textContent?.trim());
  return { handlers, chrome, names, unmount };
}

// No stage here to hold them, so the photo arrows sit in the count area
// (PhotoNav.tsx), ahead of every action.
const ARROWS = ["Previous photo", "Next photo"];

describe("GalleryBar actions, grouped by intent", () => {
  it("strip: select, then export and full screen, then Delete last in its own group", () => {
    const { names, chrome } = renderBar();
    const actions = names.filter((n) => !/^Compress|info$/.test(n ?? ""));
    expect(actions).toEqual([...ARROWS, "Select by", "Export or Share Image", "Full-screen gallery", "Delete All"]);
    const danger = chrome.querySelector('[data-group="danger"]')!;
    expect(within(danger as HTMLElement).getByRole("button").textContent).toBe("Delete All");
    // Delete's icon carries the destructive color (DESIGN.md), the button no fill.
    expect(danger.querySelector("svg")!.getAttribute("class")).toContain("text-destructive-strong");
  });

  it("strip: icon-only below 58.5rem keeps every label for screen readers", () => {
    renderBar();
    for (const name of ["Delete All", "Export or Share Image"]) {
      const label = within(screen.getByRole("button", { name })).getByText(name);
      expect(label.className).toContain("sr-only");
      expect(label.className).toContain("@min-[58.5rem]:not-sr-only");
    }
  });

  it("strip with a selection: Unselect joins Select, and the scope stays in the words", () => {
    const { names, handlers } = renderBar({ selected: ["b", "c"] });
    const actions = names.filter((n) => !/^Compress|info$/.test(n ?? ""));
    expect(actions).toEqual([
      ...ARROWS,
      "Select by",
      "Unselect",
      "Export (2) selected images",
      "Full-screen gallery",
      "Delete (2) selected images",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Delete (2) selected images" }));
    expect(handlers.onDeleteSelected).toHaveBeenCalledOnce();
    expect(handlers.onDeleteAll).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Compress Selected" }));
    expect(handlers.onAutoCompress).toHaveBeenCalledWith("selected");
  });

  it("a selection shortens Export and Delete to the count; the scope stays in the name and the tooltip", () => {
    for (const vertical of [false, true]) {
      const { chrome, unmount } = renderBar({ selected: ["a", "b", "c"], vertical });
      const exp = within(chrome).getByRole("button", { name: "Export (3) selected images" });
      const del = within(chrome).getByRole("button", { name: "Delete (3) selected images" });
      // What a sighted user reads is the short label; the name adds the scope.
      expect(exp.textContent).toBe("Export (3)");
      expect(del.textContent).toBe("Delete (3)");
      expect(exp.getAttribute("title")).toBe("Export or share the 3 selected images");
      expect(del.getAttribute("title")).toBe("Delete the 3 selected images");
      unmount();
    }
    const { chrome } = renderBar({ selected: ["b"] });
    expect(within(chrome).getByRole("button", { name: "Export (1) selected image" }).getAttribute("title")).toBe(
      "Export or share the selected image",
    );
    expect(within(chrome).getByRole("button", { name: "Delete (1) selected image" }).getAttribute("title")).toBe(
      "Delete the selected image",
    );
  });

  it("dock: tiles in intent order, Delete outside the tile grid, compress after", () => {
    const { names, chrome, handlers } = renderBar({ vertical: true });
    expect(names.filter((n) => !/info$/.test(n ?? ""))).toEqual([
      "Select by",
      "Compare two photos",
      "Export",
      "Full-screen gallery",
      "Delete All",
      "Compress Image",
      "Compress All",
    ]);
    const tiles = chrome.querySelector<HTMLElement>("[data-testid=gallery-action-tiles]")!;
    expect(within(tiles).queryByRole("button", { name: "Delete All" })).toBeNull();
    // Docked labels are never `hidden`: the short band hides them by CSS only.
    expect(within(screen.getByRole("button", { name: "Export" })).getByText("Export").className).toBe("gallery-action-label");
    fireEvent.click(screen.getByRole("button", { name: "Compress All" }));
    expect(handlers.onAutoCompress).toHaveBeenCalledWith("all");
    fireEvent.click(screen.getByRole("button", { name: "Delete All" }));
    expect(handlers.onDeleteAll).toHaveBeenCalledOnce();
  });
});
