// @vitest-environment jsdom
//
// The Select panel shows each mode ONLY what it uses (UI Refinement Day 2,
// 12-09-2026 — it used to draw both sliders in every mode, disabled with a
// reason where unused). Per mode: which rows exist, their ranges, and the
// gesture hint for the modes with no setting. Plus the readout line, which
// sits above the mode's controls so a mode switch does not move it, the
// action tiles, and Refine behind its disclosure.
//
// COMBINE IS NOT TESTED HERE ANY MORE. The four-mode strip moved to the Review
// panel; its cases moved with it, unchanged in substance, to
// features/canvas/ReviewPanel.combine.test.ts. They were deleted from here
// rather than left asserting against a control this panel no longer renders.
//
// jsdom + zustand: a store change does not re-render a mounted component
// here, so each case sets the store BEFORE a fresh render.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { SelectSettings, type SelectionControls } from "./SelectSettings";
import { selectApplicability } from "./selectReasons";
import { useToolStore, type SelectionKind } from "@/stores/useToolStore";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CLEAN_UP } from "@/lib/selectionRefine";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const noop = () => {};
/** Calls recorded by the last controls() — which action a tile actually ran. */
let calls: string[] = [];
function controls(kind: SelectionKind, active = false): SelectionControls {
  const spy = (name: string) => () => calls.push(name);
  return {
    tolerance: 24,
    onToleranceChange: noop,
    onSelectAll: spy("all"),
    onDeselect: spy("deselect"),
    onDelete: spy("delete"),
    onNewLayerCopy: spy("copy"),
    onNewLayerCut: spy("cut"),
    onRemoveObject: spy("remove"),
    active,
    kind,
    onKindChange: noop,
    edgeThreshold: 90,
    onEdgeThresholdChange: noop,
  };
}

function render(kind: SelectionKind, active = false): void {
  act(() => {
    root.render(
      React.createElement(
        TooltipProvider,
        null,
        React.createElement(SelectSettings, { disabled: false, selection: controls(kind, active) }),
      ),
    );
  });
}

/** The range input under the label `name` — SizeSlider renders label + input. */
function slider(name: string): HTMLInputElement {
  const label = [...container.querySelectorAll("*")].find(
    (el) => el.children.length === 0 && el.textContent?.trim() === name,
  );
  if (!label) throw new Error(`no slider labeled "${name}"`);
  let el: Element | null = label;
  while (el && !el.querySelector('input[type="range"]')) el = el.parentElement;
  const input = el?.querySelector('input[type="range"]');
  if (!input) throw new Error(`no range input near "${name}"`);
  return input as HTMLInputElement;
}

const text = () => container.textContent ?? "";

/** Refine shows ONE slider — whichever operation's tile is open. The five
 *  per-operation sliders it replaced are gone, so there is nothing to name.
 *  It is the LAST range input on the panel: Tolerance and Edge threshold
 *  belong to the mode section above, and nothing below Refine has a slider. */
function openSlider(): HTMLInputElement {
  const inputs = [...container.querySelectorAll('input[type="range"]')] as HTMLInputElement[];
  if (inputs.length === 0) throw new Error("no range input on the panel");
  return inputs[inputs.length - 1];
}

/** The text SizeSlider prints over that slider. Asserting this — not merely
 *  that the word appears somewhere — is what catches a label frozen on one
 *  operation while the value tracks another: the TILES carry those same five
 *  words, so a page-wide search always finds them. */
function openSliderLabel(): string {
  const input = openSlider();
  let el: HTMLElement | null = input.parentElement;
  // Walk out until a container holds label text as well as the input.
  for (let i = 0; el && i < 4; i++, el = el.parentElement) {
    const t = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    if (t && !/^\s*$/.test(t)) return t;
  }
  return "";
}

beforeEach(() => {
  calls = [];
  useToolStore.setState({
    selectionCombine: 0,
    selectionCoverage: null,
    selectionRefine: CLEAN_UP,
    refinePreviewing: false,
    refineBusy: false,
    refineRequest: null,
  });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const EXPECT: Record<SelectionKind, { tolerance: boolean; edge: boolean; hint: RegExp | null }> = {
  wand: { tolerance: true, edge: false, hint: null },
  edge: { tolerance: true, edge: true, hint: null },
  colorRange: { tolerance: true, edge: false, hint: null },
  lasso: { tolerance: false, edge: false, hint: /anchors.*Double-click closes, Esc cancels/ },
  rect: { tolerance: false, edge: false, hint: /Press, drag and release.*A click alone selects nothing/ },
  ellipse: { tolerance: false, edge: false, hint: /ellipse fills the box.*A click alone selects nothing/ },
};

/** The mode's own controls: what sits ABOVE the action tiles. */
const modeRanges = () =>
  [...container.querySelectorAll<HTMLInputElement>('input[type="range"]')].filter(
    (el) => !el.closest('[data-slot="collapsible"]'),
  );

describe("every mode shows only what it uses", () => {
  for (const [kind, want] of Object.entries(EXPECT) as [SelectionKind, (typeof EXPECT)["wand"]][]) {
    it(kind, () => {
      render(kind);
      const uses = selectApplicability(kind);
      expect(uses.tolerance).toBe(want.tolerance);
      expect(uses.edge).toBe(want.edge);
      const names = modeRanges().map((el) => el.getAttribute("aria-label"));
      expect(names).toEqual([...(want.tolerance ? ["Tolerance"] : []), ...(want.edge ? ["Edge threshold"] : [])]);
      // Every row that is there is live: nothing is drawn disabled to say it
      // does not apply any more.
      for (const el of modeRanges()) expect(el.disabled, el.getAttribute("aria-label")!).toBe(false);
      const hint = container.querySelector('[data-testid="select-gesture-hint"]');
      if (want.hint) {
        expect(hint?.textContent).toMatch(want.hint);
        expect(uses.hint).toBe(hint?.textContent);
      } else {
        expect(hint, "no hint where there is a setting").toBeNull();
        expect(uses.hint).toBeNull();
      }
    });
  }

  it("the ranges are the engine's: Tolerance 0–120, Edge threshold 10–255", () => {
    render("edge");
    const tol = slider("Tolerance");
    const edge = slider("Edge threshold");
    expect([tol.min, tol.max, tol.value]).toEqual(["0", "120", "24"]);
    expect([edge.min, edge.max, edge.value]).toEqual(["10", "255", "90"]);
    // Both are inline rows with an editable value box (type a number).
    for (const name of ["Tolerance", "Edge threshold"]) {
      expect(container.querySelector(`[aria-label="${name} value"]`), name).not.toBeNull();
    }
  });

  it("no image: the mode's rows are there and disabled", () => {
    act(() => {
      root.render(
        React.createElement(
          TooltipProvider,
          null,
          React.createElement(SelectSettings, { disabled: true, selection: controls("edge") }),
        ),
      );
    });
    for (const el of modeRanges()) expect(el.disabled).toBe(true);
  });

  it("title and readout come BEFORE the mode's controls, outside the part a mode switch swaps", () => {
    render("wand");
    const header = container.querySelector('[data-slot="mode-header"]')!;
    expect(header.textContent).toContain("Magic Wand");
    expect(header.querySelector('[data-testid="selection-coverage"]')).not.toBeNull();
    const firstRange = modeRanges()[0]!;
    expect(header.compareDocumentPosition(firstRange) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(header.contains(firstRange)).toBe(false);
  });

  it("the panel is the compact density", () => {
    render("wand");
    expect(container.querySelector('[data-slot="tool-panel"]')?.getAttribute("data-density")).toBe("compact");
  });
});

describe("the readout", () => {
  it("says 'Nothing selected' rather than disappearing", () => {
    render("wand");
    expect(container.querySelector('[data-testid="selection-coverage"]')?.textContent).toBe(
      "Nothing selected",
    );
  });
  it("shows the engine's count when something is selected", () => {
    useToolStore.setState({ selectionCoverage: { selected: 2_100_000, total: 11_413_043 } });
    render("wand");
    expect(container.querySelector('[data-testid="selection-coverage"]')?.textContent).toBe(
      "Selected 18.4% · 2.1 MP",
    );
  });
});

/** A button by its visible text, or by its name when it has none (the
 *  Refine operations are icon-only segments named by aria-label). */
const button = (name: string) => {
  const b = [...container.querySelectorAll("button")].find(
    (x) => x.textContent?.trim() === name || x.getAttribute("aria-label") === name,
  );
  if (!b) throw new Error(`no ${name} button`);
  return b as HTMLButtonElement;
};
/** The disclosure: the one button that says whether it is open. */
const disclosure = () => {
  const b = container.querySelector<HTMLButtonElement>('[data-slot="collapsible"] button[aria-expanded]');
  if (!b || !b.textContent?.startsWith("Refine")) throw new Error("no Refine disclosure");
  return b;
};

describe("Refine's disclosure", () => {
  it("is closed by default and says it needs a selection", () => {
    render("wand", false);
    expect(disclosure().getAttribute("aria-expanded")).toBe("false");
    expect(disclosure().textContent).toContain("Needs a selection");
    const region = document.getElementById(disclosure().getAttribute("aria-controls")!)!;
    expect(region.hidden).toBe(true);
  });

  it("closed with a selection, it names nothing it is not doing", () => {
    render("wand", true);
    expect(disclosure().textContent?.trim()).toBe("Refine");
  });

  it("a pending preview opens it, and closed it still says so; closing does not end the preview", () => {
    useToolStore.setState({ refinePreviewing: true });
    render("wand", true);
    expect(disclosure().getAttribute("aria-expanded")).toBe("true");
    act(() => disclosure().click());
    expect(disclosure().getAttribute("aria-expanded")).toBe("false");
    expect(disclosure().textContent).toContain("Preview not applied");
    expect(useToolStore.getState().refinePreviewing, "the chevron is not a cancel").toBe(true);
    expect(useToolStore.getState().refineRequest).toBeNull();
    // The controls are still mounted, only hidden.
    expect(() => button("Apply refine")).not.toThrow();
  });

  it("while it refines, the status is outside the disclosure, seen and heard when shut", () => {
    useToolStore.setState({ refineBusy: true });
    render("wand", true);
    act(() => disclosure().click());
    expect(disclosure().getAttribute("aria-expanded")).toBe("false");
    const status = container.querySelector('[role="status"]');
    expect(status?.textContent).toContain("Refining selection…");
    expect(status?.closest('[hidden]')).toBeNull();
  });
});

describe("Selection actions", () => {
  it("keep-the-pixels first (All, Deselect, Copy), then the destructive ones (Cut, Delete, Remove)", () => {
    render("wand", true);
    const group = container.querySelector('[role="group"][aria-label="Selection actions"]')!;
    const names = [...group.querySelectorAll("button")].map((b) => b.textContent?.trim());
    expect(names).toEqual(["All", "Deselect", "Copy", "Cut", "Delete", "Remove"]);
    const marked = [...group.querySelectorAll("button[data-destructive]")].map((b) => b.textContent?.trim());
    expect(marked).toEqual(["Cut", "Delete", "Remove"]);
    // The readout explains a disabled tile.
    const desc = group.getAttribute("aria-describedby")!;
    expect(document.getElementById(desc)?.getAttribute("data-testid")).toBe("selection-coverage");
  });

  it("All works with nothing selected; the others wait for a selection", () => {
    render("wand", false);
    expect(button("All").disabled).toBe(false);
    for (const name of ["Deselect", "Copy", "Cut", "Delete", "Remove"]) expect(button(name).disabled, name).toBe(true);
  });

  it("each tile's tooltip names it in full, with its shortcut", () => {
    render("wand", true);
    expect(button("All").title).toMatch(/Select all \(Alt\+A\)/);
    expect(button("Copy").title).toMatch(/Copy selection to a new layer \(Ctrl\+J\)/);
    expect(button("Cut").title).toMatch(/Cut selection to a new layer/);
  });
});

describe("Refine", () => {

  it("with nothing selected: every control disabled, no Apply, and it says why", () => {
    render("wand", false);
    expect(button("Clean Up").disabled).toBe(true);
    // Apply is Refine's alone; with nothing to refine it is not shown, so it
    // can't sit gray after Remove as if the panel needed it (docs/24).
    expect(() => button("Apply refine")).toThrow();
    expect(() => button("Apply")).toThrow();
    // Clean Up and the five operation segments — only the picked one has a
    // row.
    for (const name of ["Clean Up", "Islands", "Holes", "Smooth", "Feather", "Expand"]) {
      expect(button(name).disabled, name).toBe(true);
    }
    expect(openSlider().disabled).toBe(true);
    expect(text()).toContain(
      "Select something to refine it. Delete, Cut and Remove above happen right away, no Apply.",
    );
  });

  it("starts on Holes, and every tile opens its own operation at the Clean Up value", () => {
    render("wand", true);
    // The panel opens on Holes (the one people reach for after a wand click),
    // so its value is what the single slider shows before anything is clicked.
    expect(button("Holes").getAttribute("aria-checked")).toBe("true");
    expect(Number(openSlider().value)).toBe(6);

    // Each segment swaps the row to ITS operation: label, value and range.
    // A tile that changed the label but not the value would be the real bug
    // here, so both are asserted every time.
    const expected = [
      ["Islands", 4, 0, 200],
      ["Smooth", 2, 0, 8],
      ["Feather", 1, 0, 8],
      ["Expand", -1, -10, 10],
      ["Holes", 6, 0, 200],
    ] as const;
    for (const [name, value, min, max] of expected) {
      act(() => button(name).click());
      expect(button(name).getAttribute("aria-checked"), name).toBe("true");
      const s = openSlider();
      expect(Number(s.value), name).toBe(value);
      expect(Number(s.min), name).toBe(min);
      expect(Number(s.max), name).toBe(max);
      // …and the SLIDER is labeled with the operation it is editing. The
      // tiles print these same words, so this must read the slider's own
      // label or a frozen label passes.
      expect(openSliderLabel(), name).toContain(name);
    }
  });

  it("the five operations are ONE radio group; Clean Up is not in it", () => {
    render("wand", true);
    // Clean Up runs the preset — announcing it as "radio, 1 of 6" would be a
    // lie about what pressing it does.
    expect(button("Clean Up").getAttribute("role")).not.toBe("radio");
    for (const name of ["Islands", "Holes", "Smooth", "Feather", "Expand"]) {
      expect(button(name).getAttribute("role"), name).toBe("radio");
    }
    // One Tab stop: only the checked tile is reachable, the rest are arrows.
    const stops = ["Islands", "Holes", "Smooth", "Feather", "Expand"].filter(
      (n) => button(n).tabIndex === 0,
    );
    expect(stops).toEqual(["Holes"]);
  });

  it("Clean Up and Apply each send ONE request to the session hook", () => {
    render("wand", true);
    act(() => button("Clean Up").click());
    expect(useToolStore.getState().refineRequest).toEqual({ kind: "cleanUp", n: 1 });
    act(() => button("Apply refine").click());
    expect(useToolStore.getState().refineRequest).toEqual({ kind: "apply", n: 2 });
  });

  it("Apply is disabled when every selection op is off (feather alone does nothing)", () => {
    useToolStore.setState({ selectionRefine: { islands: 0, holes: 0, smooth: 0, feather: 3, expand: 0 } });
    render("wand", true);
    expect(button("Apply refine").disabled).toBe(true);
    // …and says why, in words under it rather than a tooltip a disabled
    // button never shows.
    expect(text()).toContain("Set Islands, Holes, Smooth or Expand above 0 to refine.");
  });

  it("works in every mode — refine is about the selection, not how it was made", () => {
    for (const kind of ["lasso", "rect", "colorRange"] as const) {
      act(() => root.render(React.createElement("div")));
      render(kind, true);
      expect(button("Clean Up").disabled, kind).toBe(false);
    }
  });

  it("every Selection tile runs ITS action — Remove included", () => {
    // Remove Object used to be a section of its own with a full-width button.
    // Folding it into the grid as a sixth tile is only correct if it still
    // calls onRemoveObject, and only a click proves that.
    render("wand", true);
    for (const name of ["All", "Deselect", "Delete", "Copy", "Cut", "Remove"]) {
      act(() => button(name).click());
    }
    expect(calls).toEqual(["all", "deselect", "delete", "copy", "cut", "remove"]);
  });

  it("Apply always names what it applies, preview or not", () => {
    for (const refinePreviewing of [false, true]) {
      act(() => root.render(React.createElement("div")));
      useToolStore.setState({ refinePreviewing });
      render("wand", true);
      expect(button("Apply refine").disabled, `previewing=${refinePreviewing}`).toBe(false);
      expect(() => button("Apply"), `previewing=${refinePreviewing}`).toThrow();
    }
  });

  it("Remove's tooltip says what a background does and where see-through lives", () => {
    render("wand", true);
    expect(button("Remove").title).toBe(
      "Remove: erase the selection and fill it from the rest of the photo. A whole background turns white; use Delete to make it see-through.",
    );
  });
});

