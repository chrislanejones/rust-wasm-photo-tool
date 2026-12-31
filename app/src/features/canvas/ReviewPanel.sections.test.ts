// @vitest-environment jsdom
//
// REVIEW → ＋ Add section. The panel side of reviewLayout.ts: the add control,
// the picker, each section's ✕, focus after every change, and the promise that
// arranging sections never touches the document (no undo step, no layer
// change, no combine-mode change) and never remounts a section that stays.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ReviewPanel } from "./ReviewPanel";
import { EMPTY_LAYOUT, useReviewLayoutStore, type SectionKey } from "./reviewLayout";
import { SECTION_ICONS } from "./reviewSectionIcons";
import { groupById, subToolByKey } from "@/features/tools/toolGroups";
import { useToolStore } from "@/stores/useToolStore";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { HistoryEntry, LayerInfo } from "@/hooks/useCloneStamp";
import { useUndoHistoryStore } from "@/stores/useUndoHistoryStore";
import { HOVER_RING, TILE_IDLE, TILE_SELECTED } from "@/lib/styles";
import { ownsEnter } from "@/lib/ownsKeys";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const LAYERS = [
  { id: 1, name: "Background", visible: true, opacity: 1, active: false },
  { id: 2, name: "Sea oats", visible: true, opacity: 0.85, active: true },
] as unknown as LayerInfo[];

/** Every callback that could change the document, as a spy. */
function makeSpies() {
  return {
    onJump: vi.fn(),
    onDelete: vi.fn(),
    onClose: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onSelectObject: vi.fn(),
    onDeleteObject: vi.fn(),
    onAddLayer: vi.fn(),
    onDuplicateLayer: vi.fn(),
    onDeleteLayer: vi.fn(),
    onSelectLayer: vi.fn(),
    onToggleLayerVisible: vi.fn(),
    onSetLayerOpacity: vi.fn(),
    onRenameLayer: vi.fn(),
    onMoveLayer: vi.fn(),
    onMergeDown: vi.fn(),
    onFlattenAll: vi.fn(),
  };
}
let spies = makeSpies();

const HISTORY: HistoryEntry[] = [
  { type: "undo", label: "Crop", index: 0 },
  { type: "current", label: "Draw arrow", index: 1 },
];

function element(history: HistoryEntry[] = HISTORY) {
  return React.createElement(
    TooltipProvider,
    null,
    React.createElement(ReviewPanel, {
      ...spies,
      history,
      canUndo: true,
      canRedo: false,
      objects: [{ key: "s1", type: "shape", id: 1, label: "Square #1", kind: 0 }],
      userMode: "paid",
      layers: LAYERS,
      getHistogram: () => Promise.resolve(null),
      histogramSignature: "sig",
      histogramPhotoKey: "photo",
    }),
  );
}

function render(): void {
  act(() => root.render(element()));
}

const q = <T extends Element = HTMLElement>(sel: string) => container.querySelector<T>(sel);
const addButton = () => q<HTMLButtonElement>(".review-add")!;
const choice = (k: SectionKey) => q<HTMLButtonElement>(`.review-choice[data-choice="${k}"]`)!;
const order = () =>
  [...container.querySelectorAll<HTMLElement>("[data-section]")].map((s) => s.dataset.section);
const heading = (k: SectionKey) => q(`[data-section-heading="${k}"]`);
const closeBtn = (name: string) => q<HTMLButtonElement>(`button[aria-label="Close ${name}"]`)!;

function add(k: SectionKey): void {
  act(() => addButton().click());
  act(() => choice(k).click());
}

beforeEach(() => {
  useReviewLayoutStore.setState({ layout: EMPTY_LAYOUT, arranged: false });
  useToolStore.setState({ selectionCombine: 2 });
  spies = makeSpies();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("first use", () => {
  it("shows ＋ Add section and a hint, and no section", () => {
    render();
    expect(addButton().textContent).toContain("Add section");
    expect(addButton().getAttribute("aria-disabled")).toBeNull();
    expect(q(".review-empty-hint")?.textContent).toMatch(/Add a section/);
    expect(order()).toEqual([]);
  });

  it("＋ opens a full-height picker and focuses the first choice", () => {
    render();
    act(() => addButton().click());
    expect(q(".review-picker")).not.toBeNull();
    expect(q(".review-empty")).toBeNull();
    expect(document.activeElement).toBe(choice("history"));
    expect(q("#review-picker-title")?.textContent).toBe("Choose a section");
  });
});

describe("the walkthrough", () => {
  it("Layers → History → Reselect, close History, add Histogram", () => {
    render();
    add("layers");
    expect(order()).toEqual(["layers"]);
    expect(document.activeElement).toBe(heading("layers"));

    act(() => addButton().click());
    // Layers stays; the picker is a second row after it.
    expect(order()).toEqual(["layers"]);
    expect(q(".review-body")?.dataset.slots).toBe("2");
    // Already-open Layers is checked and disabled in its own place.
    expect(choice("layers").disabled).toBe(true);
    expect(choice("layers").getAttribute("aria-label")).toBe("Layers, already open");
    expect(choice("layers").querySelector(".review-choice-check")).not.toBeNull();
    expect(document.activeElement).toBe(choice("history"));
    act(() => choice("history").click());
    expect(order()).toEqual(["layers", "history"]);

    add("reselect");
    expect(order()).toEqual(["layers", "history", "reselect"]);

    // Keyboard close: focus is on History's ✕, which is about to go away.
    act(() => {
      closeBtn("History").focus();
      closeBtn("History").click();
    });
    expect(order()).toEqual(["layers", "reselect"]);
    // Focus goes to the section that took History's place.
    expect(document.activeElement).toBe(heading("reselect"));

    add("histogram");
    expect(order()).toEqual(["layers", "reselect", "histogram"]);
  });

  it("closing the last section keeps Review open, empty, with focus on ＋", () => {
    render();
    add("combine");
    act(() => {
      closeBtn("Combine").focus();
      closeBtn("Combine").click();
    });
    expect(order()).toEqual([]);
    expect(q(".review-empty-hint")).not.toBeNull();
    expect(spies.onClose).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(addButton());
  });
});

describe("the cap", () => {
  it("three sections disable ＋ with a reason, and nothing is evicted", () => {
    render();
    add("history");
    add("layers");
    add("reselect");
    const btn = addButton();
    expect(btn.getAttribute("aria-disabled")).toBe("true");
    const reason = document.getElementById(btn.getAttribute("aria-describedby")!);
    expect(reason?.textContent).toMatch(/Close one to add another/);
    act(() => btn.click());
    expect(q(".review-picker")).toBeNull();
    expect(order()).toEqual(["history", "layers", "reselect"]);
  });

  it("an open picker also disables ＋, and a second press adds nothing", () => {
    render();
    act(() => addButton().click());
    expect(addButton().getAttribute("aria-disabled")).toBe("true");
    act(() => addButton().click());
    expect(container.querySelectorAll(".review-picker")).toHaveLength(1);
  });
});

describe("cancelling the picker", () => {
  it("Escape inside it cancels only the picker and does not reach the window", () => {
    render();
    add("layers");
    act(() => addButton().click());
    const windowKeys = vi.fn();
    window.addEventListener("keydown", windowKeys);
    act(() => {
      choice("history").dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
    });
    window.removeEventListener("keydown", windowKeys);
    expect(q(".review-picker")).toBeNull();
    expect(order()).toEqual(["layers"]);
    expect(windowKeys).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(addButton());
  });

  it("its ✕ cancels it", () => {
    render();
    act(() => addButton().click());
    act(() => q<HTMLButtonElement>('button[aria-label="Cancel adding a section"]')!.click());
    expect(q(".review-picker")).toBeNull();
    expect(q(".review-empty-hint")).not.toBeNull();
  });

  it("closing a section while picking keeps the picker last", () => {
    render();
    add("history");
    add("layers");
    act(() => addButton().click());
    act(() => closeBtn("History").click());
    expect(order()).toEqual(["layers"]);
    const body = q(".review-body")!;
    expect(body.lastElementChild?.querySelector(".review-picker")).not.toBeNull();
  });
});

describe("hide and reopen", () => {
  it("keeps the chosen sections for the session and drops an unfinished picker", () => {
    render();
    add("histogram");
    add("history");
    act(() => addButton().click());
    act(() => root.render(React.createElement("div")));
    expect(useReviewLayoutStore.getState().layout).toEqual({
      sections: ["histogram", "history"],
      picking: false,
    });
    render();
    expect(order()).toEqual(["histogram", "history"]);
    expect(q(".review-picker")).toBeNull();
  });
});

describe("arranging sections never touches the document", () => {
  it("survivors are not remounted, and a half-typed layer name survives", () => {
    render();
    add("history");
    add("layers");
    add("reselect");
    const layersEl = q('[data-section="layers"]');
    // Start a rename with F2 on the selected layer's row and type a draft.
    const row = [...container.querySelectorAll<HTMLElement>('[data-section="layers"] [role="button"]')].find(
      (r) => r.textContent?.includes("Sea oats"),
    )!;
    act(() => {
      row.dispatchEvent(new KeyboardEvent("keydown", { key: "F2", bubbles: true }));
    });
    const input = q<HTMLInputElement>('input[aria-label="Rename Sea oats"]')!;
    expect(input).not.toBeNull();
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    act(() => {
      setValue.call(input, "Sea oats draft");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });

    // Close History while focus stays in the rename field (a touch or
    // programmatic close). Layers is not remounted, and focus is not pulled
    // away from the field — doing so would blur it and commit the draft.
    expect(document.activeElement).toBe(input);
    act(() => closeBtn("History").click());
    expect(q('[data-section="layers"]')).toBe(layersEl);
    expect(document.activeElement).toBe(input);
    expect(q<HTMLInputElement>('input[aria-label="Rename Sea oats"]')?.value).toBe("Sea oats draft");
    expect(spies.onRenameLayer).not.toHaveBeenCalled();
  });

  it("adding, choosing, cancelling and closing call no editing callback", () => {
    render();
    add("layers");
    add("combine");
    act(() => addButton().click());
    act(() => q<HTMLButtonElement>('button[aria-label="Cancel adding a section"]')!.click());
    act(() => closeBtn("Layers").click());
    act(() => closeBtn("Combine").click());
    for (const [name, spy] of Object.entries(spies)) expect(spy, name).not.toHaveBeenCalled();
    // …and the selection-combine mode is exactly what it was.
    expect(useToolStore.getState().selectionCombine).toBe(2);
  });
});

describe("section glyphs", () => {
  it("Layers and Reselect use the tool registry's own icons", () => {
    expect(SECTION_ICONS.layers).toBe(subToolByKey("edit/resize-layer")?.subTool.icon);
    expect(SECTION_ICONS.reselect).toBe(groupById("select")?.icon);
    // Histogram is not Levels: a reading, not the tool.
    expect(SECTION_ICONS.histogram).not.toBe(subToolByKey("enhance/levels")?.subTool.icon);
  });

  it("the History current step carries a check, not color alone", () => {
    render();
    add("history");
    // Both must exist: the current row, and the check inside it.
    expect(q('[aria-current="step"]')).not.toBeNull();
    expect(q('[aria-current="step"] .history-current-check')).not.toBeNull();
  });
});

describe("the buttons are Tools tiles", () => {
  const wears = (el: Element, cls: string) => cls.split(" ").every((c) => el.classList.contains(c));

  it("an available choice wears the rail's idle tile and halo; an open one its selected border and check", () => {
    render();
    add("layers");
    act(() => addButton().click());
    expect(wears(choice("history"), TILE_IDLE)).toBe(true);
    expect(wears(choice("history"), HOVER_RING)).toBe(true);
    const open = choice("layers");
    // Its ink is quieter than a lit tool's: it is unavailable, not current.
    expect(wears(open, TILE_SELECTED.replace("text-text-primary", "text-text-muted"))).toBe(true);
    expect(open.className).not.toMatch(/hover:|active:/);
    expect(open.title).toBe("Layers, already open");
  });

  it("＋ is an idle tile while it can add, and has no hover or press at the cap", () => {
    render();
    expect(wears(addButton(), "border-2 bg-bg-tertiary hover:bg-bg-elevated")).toBe(true);
    expect(wears(addButton(), HOVER_RING)).toBe(true);
    act(() => addButton().click());
    expect(addButton().className).not.toMatch(/hover:|active:/);
    // Dimmed by color: an opacity would fade its focus outline as well.
    expect(addButton().className).not.toMatch(/opacity/);
  });

  it("Enter on ＋, a choice and a ✕ is theirs; on a section heading it is the canvas's", () => {
    render();
    add("layers");
    expect(ownsEnter(heading("layers"))).toBe(false);
    expect(ownsEnter(closeBtn("Layers"))).toBe(true);
    act(() => addButton().click());
    expect(ownsEnter(addButton())).toBe(true);
    expect(ownsEnter(choice("history"))).toBe(true);
  });

  it("names the Flatten all layers icon button", () => {
    render();
    add("layers");
    expect(q('button[aria-label="Flatten all layers"]')).not.toBeNull();
  });
});

// ADR-128: a backup has no undo steps, and a list with one row looks like lost work.
describe("History of a photo opened from its online backup", () => {
  const SAYS = "Undo steps stay on the computer they were made on";
  const opened: HistoryEntry[] = [{ type: "current", label: "Open", index: 0 }];
  const show = (history: HistoryEntry[]) => act(() => root.render(element(history)));
  afterEach(() => useUndoHistoryStore.setState({ stepsElsewhere: new Set() }));

  it("says where the steps are, until there is a step to undo", () => {
    useUndoHistoryStore.getState().markStepsElsewhere("photo");
    show(opened);
    add("history");
    expect(q('[data-section="history"]')!.textContent).toContain(SAYS);
    show(HISTORY);
    expect(q('[data-section="history"]')!.textContent).not.toContain(SAYS);
  });

  it("says nothing about any other photo", () => {
    useUndoHistoryStore.getState().markStepsElsewhere("another");
    show(opened);
    add("history");
    expect(q('[data-section="history"]')!.textContent).not.toContain(SAYS);
  });
});
