// @vitest-environment jsdom
//
// The Gallery's Previous / Next photo pair: what a press does and does not do.
// jsdom has no layout, so the pair sits in the count area here; where it goes
// on a real stage is photoNavPlacement.test.ts and e2e/gallery-photo-nav.spec.ts.
import { useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("@clerk/clerk-react", () => ({ useClerk: () => ({ openSignIn: vi.fn() }) }));

import { TooltipProvider } from "@/components/ui/tooltip";
import { usePenSession } from "@/features/canvas/penSession";
import { useScreenshotCompareStore } from "@/stores/useScreenshotCompareStore";
import { GalleryBar, type PhotoEntry } from "./GalleryBar";

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView ??= () => {};
});
beforeEach(() => {
  useScreenshotCompareStore.getState().stop();
  usePenSession.setState({ anchorCount: 0 });
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

const photo = (id: string): PhotoEntry => ({
  id, name: `${id}.png`, mimeType: "image/png", byteSize: 1000, originalByteSize: 1000,
  origWidth: 10, origHeight: 10, workingWidth: 10, workingHeight: 10,
  thumbBlob: new Blob([new Uint8Array([1])], { type: "image/webp" }), originalKey: id,
});

function setup({ ids = ["a", "b", "c"], start = "a", selected = [] as string[], vertical = false } = {}) {
  const onSelect = vi.fn();
  const ticks = { onToggleSelect: vi.fn(), onSelectRange: vi.fn(), onClearSelection: vi.fn() };
  function Host() {
    const [active, setActive] = useState(start);
    return (
      <TooltipProvider>
        <GalleryBar
          photos={ids.map(photo)}
          activeId={active}
          onSelect={(p) => { onSelect(p.id); setActive(p.id); }}
          onRemove={vi.fn()} onClose={vi.fn()} showTools={false} showHistory={false}
          compressionProgress={{}} selectedIds={new Set(selected)} maxPhotos={24} vertical={vertical}
          {...ticks}
        />
      </TooltipProvider>
    );
  }
  render(<Host />);
  return { onSelect, ticks };
}
const arrow = (name: "Previous photo" | "Next photo") => screen.getByRole("button", { name });
/** A mouse click carries a click count; a key press and a screen reader don't. */
const click = (el: HTMLElement) => fireEvent.click(el, { detail: 1 });
const press = (el: HTMLElement) => fireEvent.click(el, { detail: 0 });

describe("Previous / Next photo", () => {
  it.each([false, true])("steps in gallery order, stops at both ends, and never ticks (docked: %s)", (vertical) => {
    const { onSelect, ticks } = setup({ vertical });
    expect(arrow("Previous photo").getAttribute("aria-disabled")).toBe("true");
    click(arrow("Previous photo"));
    expect(onSelect).not.toHaveBeenCalled();
    arrow("Next photo").focus();
    click(arrow("Next photo"));
    click(arrow("Next photo"));
    click(arrow("Next photo")); // past the end: nothing, not the first photo
    expect(onSelect.mock.calls.flat()).toEqual(["b", "c"]);
    expect(arrow("Next photo").getAttribute("aria-disabled")).toBe("true");
    // The spent arrow keeps focus instead of dropping it to the page.
    expect(document.activeElement).toBe(arrow("Next photo"));
    click(arrow("Previous photo"));
    expect(onSelect).toHaveBeenLastCalledWith("b");
    for (const fn of Object.values(ticks)) expect(fn).not.toHaveBeenCalled();
  });

  it("says the photo's place apart from how many are ticked", () => {
    setup({ start: "b", selected: ["a", "c"] });
    expect(screen.getByTestId("photo-nav-position").textContent).toBe("Photo2of3");
    expect(screen.getByTestId("photo-nav-ticked").textContent).toBe("·2selected");
  });

  it("is not there for one photo", () => {
    setup({ ids: ["a"] });
    expect(screen.queryByRole("button", { name: "Next photo" })).toBeNull();
    expect(screen.getByRole("heading").textContent).toContain("1photo");
  });

  it("a key press goes on from an open shape: the switch commits it to its own photo", () => {
    const { onSelect } = setup();
    const overlay = document.createElement("div");
    overlay.setAttribute("data-draw-overlay", "");
    document.body.append(overlay);
    press(arrow("Next photo"));
    overlay.remove();
    expect(onSelect).toHaveBeenCalledWith("b");
  });

  it.each(["data-paste-overlay", "data-callout-pending"])("a key press leaves %s open and the photo where it is; a click goes on", (attribute) => {
    const { onSelect } = setup();
    const overlay = document.createElement("div");
    overlay.setAttribute(attribute, "");
    document.body.append(overlay);
    press(arrow("Next photo"));
    expect(onSelect).not.toHaveBeenCalled();
    click(arrow("Next photo")); // its pointerdown has placed it
    expect(onSelect).toHaveBeenCalledWith("b");
    overlay.remove();
    usePenSession.setState({ anchorCount: 2 });
    press(arrow("Next photo"));
    expect(onSelect).toHaveBeenCalledTimes(1);
    usePenSession.setState({ anchorCount: 0 });
    press(arrow("Next photo"));
    expect(onSelect).toHaveBeenLastCalledWith("c");
  });

  it("waits while two photos are compared, and works while they are being picked", () => {
    const { onSelect } = setup();
    fireEvent.click(document.body);
    useScreenshotCompareStore.setState({ picking: true, picks: ["a"] });
    click(arrow("Next photo"));
    expect(onSelect).toHaveBeenCalledWith("b");
    expect(useScreenshotCompareStore.getState().picks).toEqual(["a"]);
  });

  it("does not end a comparison", async () => {
    useScreenshotCompareStore.setState({ picking: true, picks: ["a", "c"], otherId: "c" });
    const { onSelect } = setup();
    expect(arrow("Next photo").getAttribute("aria-disabled")).toBe("true");
    expect(arrow("Next photo").title).toBe("Finish comparing to change photo");
    click(arrow("Next photo"));
    expect(onSelect).not.toHaveBeenCalled();
    expect(useScreenshotCompareStore.getState().picks).toEqual(["a", "c"]);
  });
});
