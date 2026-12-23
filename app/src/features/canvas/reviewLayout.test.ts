// The Review layout reducer: one ordered list of sections and at most one
// pending picker. Every rule the panel relies on lives here, so these cases
// are the contract — the component tests only check it is wired.
import { describe, it, expect, beforeEach } from "vitest";
import {
  EMPTY_LAYOUT,
  MAX_SECTIONS,
  SECTION_ORDER,
  canAddSection,
  reviewLayoutReducer as reduce,
  slotsUsed,
  useReviewLayoutStore,
  type ReviewLayout,
  type ReviewLayoutAction,
} from "./reviewLayout";
import { commitPreferences, readPreferences, type Preferences } from "@/lib/preferences";

const run = (actions: ReviewLayoutAction[], from: ReviewLayout = EMPTY_LAYOUT) =>
  actions.reduce(reduce, from);

describe("reviewLayoutReducer", () => {
  it("starts empty, and ＋ opens a picker as the only slot", () => {
    expect(EMPTY_LAYOUT).toEqual({ sections: [], picking: false });
    expect(run([{ type: "add" }])).toEqual({ sections: [], picking: true });
  });

  it("a choice replaces the picker in place, appended after the others", () => {
    const l = run([
      { type: "add" },
      { type: "choose", key: "layers" },
      { type: "add" },
      { type: "choose", key: "history" },
    ]);
    expect(l).toEqual({ sections: ["layers", "history"], picking: false });
  });

  it("the walkthrough: Layers → History → Reselect, close History", () => {
    const l = run([
      { type: "add" },
      { type: "choose", key: "layers" },
      { type: "add" },
      { type: "choose", key: "history" },
      { type: "add" },
      { type: "choose", key: "reselect" },
      { type: "close", key: "history" },
    ]);
    expect(l.sections).toEqual(["layers", "reselect"]);
    // …and Histogram then goes on the end, not into History's old place.
    expect(run([{ type: "add" }, { type: "choose", key: "histogram" }], l).sections).toEqual([
      "layers",
      "reselect",
      "histogram",
    ]);
  });

  it("repeated ＋ opens one picker, not two", () => {
    const once = run([{ type: "add" }]);
    expect(reduce(once, { type: "add" })).toBe(once);
  });

  it("repeated activation of a choice adds it once", () => {
    const l = run([
      { type: "add" },
      { type: "choose", key: "combine" },
      { type: "choose", key: "combine" },
      { type: "choose", key: "history" },
    ]);
    // The second and third choose land with no picker open: no-ops.
    expect(l).toEqual({ sections: ["combine"], picking: false });
  });

  it("an already-open section cannot be chosen again", () => {
    const l = run([{ type: "add" }, { type: "choose", key: "layers" }, { type: "add" }]);
    expect(reduce(l, { type: "choose", key: "layers" })).toBe(l);
    expect(l.picking).toBe(true);
  });

  it("cancel removes only the picker and restores the previous layout", () => {
    const before = run([{ type: "add" }, { type: "choose", key: "history" }]);
    const picking = reduce(before, { type: "add" });
    expect(reduce(picking, { type: "cancel" })).toEqual(before);
    // Cancel with nothing pending changes nothing.
    expect(reduce(before, { type: "cancel" })).toBe(before);
  });

  it(`caps at ${MAX_SECTIONS} slots, picker included, and never evicts`, () => {
    const two = run([
      { type: "add" },
      { type: "choose", key: "history" },
      { type: "add" },
      { type: "choose", key: "layers" },
    ]);
    expect(canAddSection(two)).toBe(true);
    const twoPlusPicker = reduce(two, { type: "add" });
    expect(slotsUsed(twoPlusPicker)).toBe(3);
    expect(canAddSection(twoPlusPicker)).toBe(false);
    const three = reduce(twoPlusPicker, { type: "choose", key: "reselect" });
    expect(three.sections).toEqual(["history", "layers", "reselect"]);
    expect(canAddSection(three)).toBe(false);
    // ＋ at the cap is a no-op — nothing opens, nothing is closed for it.
    expect(reduce(three, { type: "add" })).toBe(three);
  });

  it("closing the middle section keeps the survivors' order", () => {
    const three: ReviewLayout = { sections: ["history", "layers", "reselect"], picking: false };
    expect(reduce(three, { type: "close", key: "layers" }).sections).toEqual([
      "history",
      "reselect",
    ]);
  });

  it("closing a section while a picker is pending keeps the picker last", () => {
    const l: ReviewLayout = { sections: ["history", "layers"], picking: true };
    expect(reduce(l, { type: "close", key: "history" })).toEqual({
      sections: ["layers"],
      picking: true,
    });
  });

  it("closing the last section returns to the empty layout", () => {
    const l: ReviewLayout = { sections: ["histogram"], picking: false };
    expect(reduce(l, { type: "close", key: "histogram" })).toEqual(EMPTY_LAYOUT);
  });

  it("closing a section that is not open changes nothing", () => {
    const l: ReviewLayout = { sections: ["history"], picking: false };
    expect(reduce(l, { type: "close", key: "combine" })).toBe(l);
  });

  it("offers the five sections in a fixed order", () => {
    expect(SECTION_ORDER).toEqual(["history", "layers", "reselect", "histogram", "combine"]);
  });
});

describe("useReviewLayoutStore", () => {
  beforeEach(() => useReviewLayoutStore.setState({ layout: EMPTY_LAYOUT, arranged: false }));

  it("a no-op action does not notify subscribers", () => {
    let calls = 0;
    const off = useReviewLayoutStore.subscribe(() => calls++);
    useReviewLayoutStore.getState().dispatch({ type: "cancel" });
    useReviewLayoutStore.getState().dispatch({ type: "close", key: "layers" });
    expect(calls).toBe(0);
    useReviewLayoutStore.getState().dispatch({ type: "add" });
    expect(calls).toBe(1);
    off();
  });
});

describe("the sections chosen in Settings", () => {
  const store = () => useReviewLayoutStore.getState();
  const prefer = (reviewSections: Preferences["reviewSections"]) =>
    commitPreferences({ ...readPreferences(), reviewSections });
  beforeEach(() => {
    prefer(["history", "reselect", "layers"]);
    store().reset();
  });

  it("are what the panel starts with", () => {
    expect(store().layout).toEqual({ sections: ["history", "reselect", "layers"], picking: false });
  });

  it("closing and adding in the panel never writes the default", () => {
    store().dispatch({ type: "close", key: "reselect" });
    expect(store().layout.sections).toEqual(["history", "layers"]);
    expect(readPreferences().reviewSections).toEqual(["history", "reselect", "layers"]);
    store().reset();
    expect(store().layout.sections).toEqual(["history", "reselect", "layers"]);
  });

  it("a default from another tab or device shows at once, unless the user arranged the panel", () => {
    prefer(["combine"]);
    expect(store().layout.sections).toEqual(["combine"]);
    store().dispatch({ type: "close", key: "combine" });
    prefer(["histogram", "layers"]);
    expect(store().layout.sections).toEqual([]);
    store().reset();
    expect(store().layout.sections).toEqual(["histogram", "layers"]);
  });

  it("another preference changing leaves an open chooser alone", () => {
    prefer(["history"]);
    store().dispatch({ type: "add" });
    commitPreferences({ ...readPreferences(), rulers: true });
    expect(store().layout).toEqual({ sections: ["history"], picking: true });
  });
});
