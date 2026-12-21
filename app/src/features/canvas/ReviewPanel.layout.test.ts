// @vitest-environment jsdom
//
// ADAPTIVE REVIEW (12-19-2026). The body used to give every open section an
// equal share; now each is a grid row with a floor and then a share by demand
// (styles.css, the `--review-floor-*` tokens). jsdom does no layout, so this
// pins what the component decides — which rows exist, in which order, which
// keep a floor and which are only as tall as their message — and that the
// toggle rules did not move: History, Layers and Reselect open first, at most
// three, and a fourth evicts Reselect. The geometry itself is a browser's job:
// e2e/review-adaptive.spec.ts.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ReviewPanel, type ReselectObject } from "./ReviewPanel";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { HistoryEntry, LayerInfo } from "@/hooks/useEngineCore";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const noop = () => {};

const OBJECTS: ReselectObject[] = [
  { key: "s1", type: "shape", id: 1, label: "Square #1", kind: 0 },
  { key: "s2", type: "shape", id: 2, label: "Square #2", kind: 0 },
];
const HISTORY: HistoryEntry[] = [
  { type: "undo", label: "Add Shape", index: 0 },
  { type: "undo", label: "Add Shape", index: 1 },
  { type: "current", label: "Add Layer", index: 2 },
];
const layer = (id: number, active: boolean): LayerInfo =>
  ({ id, name: `Layer ${id}`, kind: "content", visible: true, opacity: 1, active, hasMask: false, shapeCount: 0, textCount: 0 }) as LayerInfo;
const LAYERS = [layer(1, false), layer(2, true)];

function render(over: { history?: HistoryEntry[]; historyNode?: number; objects?: ReselectObject[]; userMode?: "demo" | "paid" } = {}): void {
  act(() => {
    root.render(
      React.createElement(
        TooltipProvider,
        null,
        React.createElement(ReviewPanel, {
          history: over.history ?? HISTORY,
          historyNode: over.historyNode ?? 1,
          onJump: noop,
          onDelete: noop,
          onClose: noop,
          onUndo: noop,
          canUndo: true,
          onRedo: noop,
          canRedo: false,
          objects: over.objects ?? OBJECTS,
          onSelectObject: noop,
          onDeleteObject: noop,
          userMode: over.userMode ?? "paid",
          layers: LAYERS,
          onAddLayer: noop,
          onDuplicateLayer: noop,
          onDeleteLayer: noop,
          onSelectLayer: noop,
          onToggleLayerVisible: noop,
          onSetLayerOpacity: noop,
          onRenameLayer: noop,
          onMoveLayer: noop,
          onMergeDown: noop,
          onFlattenAll: noop,
          getHistogram: () => Promise.resolve(null),
          histogramSignature: "sig",
          histogramPhotoKey: "photo",
        }),
      ),
    );
  });
}

const toggle = (name: string): HTMLButtonElement => {
  const b = container.querySelector<HTMLButtonElement>(`.review-toggles button[aria-label="${name}"]`);
  if (!b) throw new Error(`no ${name} toggle`);
  return b;
};
const body = () => container.querySelector<HTMLElement>("[data-review-body]")!;
const sections = () => [...container.querySelectorAll<HTMLElement>("section.review-section")].map((s) => s.dataset.section);
const floor = (k: string) => `minmax(var(--review-floor-${k}), auto)`;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("Review sections share the body by demand", () => {
  it("opens History, Reselect and Layers, one grid row each, every one with a floor", () => {
    render();
    expect(sections()).toEqual(["history", "reselect", "layers"]);
    expect(body().style.gridTemplateRows).toBe([floor("history"), floor("reselect"), floor("layers")].join(" "));
  });

  it("gives an empty section only its own height, never a floor or a stretched share", () => {
    render({ history: [], objects: [] });
    expect(body().style.gridTemplateRows).toBe(["min-content", "min-content", floor("layers")].join(" "));
    // Combine with no objects keeps its mode strip, at its own height too.
    act(() => toggle("Combine").click());
    expect(sections()).toEqual(["history", "layers", "combine"]);
    expect(body().style.gridTemplateRows).toBe(["min-content", floor("layers"), "min-content"].join(" "));
  });

  it("keeps the toggle rules: a fourth section evicts Reselect, and closing frees the slot", () => {
    render();
    act(() => toggle("Histogram").click());
    expect(sections()).toEqual(["history", "layers", "histogram"]);
    expect(toggle("Reselect").getAttribute("aria-pressed")).toBe("false");
    expect(body().style.gridTemplateRows).toBe([floor("history"), floor("layers"), floor("histogram")].join(" "));
    act(() => toggle("History").click());
    act(() => toggle("Combine").click());
    expect(sections()).toEqual(["layers", "histogram", "combine"]);
    expect(body().style.gridTemplateRows).toBe([floor("layers"), floor("histogram"), floor("combine")].join(" "));
  });

  it("with nothing open, has no rows and says so", () => {
    render();
    for (const n of ["History", "Layers", "Reselect"]) act(() => toggle(n).click());
    expect(sections()).toEqual([]);
    expect(body().style.gridTemplateRows).toBe("");
    expect(container.textContent).toContain("Toggle a section above");
  });
});

describe("Review navigation", () => {
  it("draws Histogram as bars, in the toggle and its section head, and names every icon-only toggle", () => {
    render();
    expect(toggle("Histogram").querySelector("svg")?.getAttribute("class")).toContain("lucide-chart-column");
    act(() => toggle("Histogram").click());
    const head = container.querySelector('section[data-section="histogram"] .review-section-head svg');
    expect(head?.getAttribute("class")).toContain("lucide-chart-column");
    for (const n of ["History", "Layers", "Reselect", "Histogram", "Combine"]) {
      expect(toggle(n).getAttribute("aria-pressed")).toMatch(/^(true|false)$/);
    }
  });

  it("scrolls History's own list, not the page, to keep the current step in view", () => {
    render();
    const list = container.querySelector<HTMLElement>('section[data-section="history"] .history-list')!;
    // jsdom has no layout: give the list an 80px viewport, put every row
    // under it, and record the list's own scroll.
    let top = 0;
    Object.defineProperty(list, "scrollTop", { get: () => top, set: (v: number) => (top = v), configurable: true });
    list.getBoundingClientRect = () => ({ top: 0, bottom: 80 }) as DOMRect;
    const rowRect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      return this === list ? ({ top: 0, bottom: 80 } as DOMRect) : ({ top: 100, bottom: 131 } as DOMRect);
    };
    const pageScroll = window.scrollY;
    try {
      // A new step: the current one moves to the end.
      render({ history: [...HISTORY.slice(0, 2), { type: "undo", label: "Add Layer", index: 2 }, { type: "current", label: "Add Text", index: 3 }] });
    } finally {
      Element.prototype.getBoundingClientRect = rowRect;
    }
    expect(list.querySelector('[aria-current="step"]')?.textContent).toContain("Add Text");
    // 131 − 80, and the list's 6px padding: the step's bottom is in view.
    expect(top).toBe(57);
    expect(window.scrollY).toBe(pageScroll);
  });

  it("at the step limit, a new step still brings the current one back into view", () => {
    // At the limit a new edit drops the oldest step: same length, the current
    // step in the same place. Only the live state's identity moves.
    const AT_LIMIT: HistoryEntry[] = [
      { type: "undo", label: "Brush", index: 0 },
      { type: "undo", label: "Brush", index: 1 },
      { type: "current", label: "Brush", index: 2 },
    ];
    render({ history: AT_LIMIT, historyNode: 7 });
    const list = container.querySelector<HTMLElement>('section[data-section="history"] .history-list')!;
    let top = 0;
    Object.defineProperty(list, "scrollTop", { get: () => top, set: (v: number) => (top = v), configurable: true });
    const rowRect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      return this === list ? ({ top: 0, bottom: 80 } as DOMRect) : ({ top: 100, bottom: 131 } as DOMRect);
    };
    try {
      // The user scrolled away; a re-render that changed nothing leaves it.
      render({ history: AT_LIMIT.map((e) => ({ ...e })), historyNode: 7 });
      expect(top).toBe(0);
      // The same labels, length and position, but a new live state.
      render({ history: AT_LIMIT.map((e) => ({ ...e })), historyNode: 8 });
    } finally {
      Element.prototype.getBoundingClientRect = rowRect;
    }
    expect(top).toBe(57);
  });
});
