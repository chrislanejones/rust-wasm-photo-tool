import { describe, expect, it } from "vitest";
import { LIVE_SUB_TOOLS, subToolByKey } from "@/features/tools/toolGroups";
import {
  COMPACT_TILES,
  clampMenuPosition,
  imagePointAt,
  resolveCanvasMenu,
  type CanvasMenuInput,
  type CanvasMenuResolution,
} from "./resolveCanvasMenu";

const base: CanvasMenuInput = {
  subToolKey: "create/brush",
  docReady: true,
  target: "canvas",
  gestureActive: false,
};

function compact(r: CanvasMenuResolution) {
  if (r.surface !== "compact") throw new Error(`expected compact, got ${r.surface}`);
  return r;
}
const ids = (r: CanvasMenuResolution) => compact(r).commands.map((c) => c.id);
const reason = (r: CanvasMenuResolution, id: string) =>
  compact(r).commands.find((c) => c.id === id)?.disabledReason;

describe("resolveCanvasMenu — the five stable keys", () => {
  it("every compact key is a live sub-tool in the registry (no second registry)", () => {
    for (const key of Object.keys(COMPACT_TILES)) {
      const t = subToolByKey(key);
      expect(t, key).toBeDefined();
      expect(t!.subTool.comingSoon, key).toBeFalsy();
      expect(LIVE_SUB_TOOLS.some((r) => r.key === key), key).toBe(true);
    }
  });

  it("Brush: sample + reset, sample needs a pixel", () => {
    const r = resolveCanvasMenu(base);
    expect(compact(r).tile).toBe("brush");
    expect(compact(r).status).toBe("Canvas · paint ready");
    expect(ids(r)).toEqual(["sample-color", "reset-brush"]);
    expect(reason(r, "sample-color")).toBeUndefined();
    const outside = resolveCanvasMenu({ ...base, target: "outside" });
    expect(reason(outside, "sample-color")).toMatch(/image/);
    expect(compact(outside).pointActions).toBe(false);
  });

  it("Pen idle shows NO path actions", () => {
    const r = resolveCanvasMenu({ ...base, subToolKey: "create/pen" });
    expect(compact(r).tile).toBe("pen");
    expect(ids(r)).toEqual([]);
    const noOverlay = resolveCanvasMenu({
      ...base,
      subToolKey: "create/pen",
      pen: { anchorCount: 0, editing: false },
    });
    expect(ids(noOverlay)).toEqual([]);
  });

  it("Pen with a path in progress: finish / close / cancel; one point can only cancel", () => {
    const two = resolveCanvasMenu({
      ...base,
      subToolKey: "create/pen",
      pen: { anchorCount: 3, editing: false },
    });
    expect(compact(two).status).toBe("Path in progress");
    expect(ids(two)).toEqual(["pen-finish", "pen-close", "pen-cancel"]);
    expect(compact(two).commands.every((c) => !c.disabledReason)).toBe(true);

    const one = resolveCanvasMenu({
      ...base,
      subToolKey: "create/pen",
      pen: { anchorCount: 1, editing: false },
    });
    expect(reason(one, "pen-finish")).toBeDefined();
    expect(reason(one, "pen-close")).toBeDefined();
    expect(reason(one, "pen-cancel")).toBeUndefined();
  });

  it("Pen editing a committed path: finish or cancel the edit, no close", () => {
    const r = resolveCanvasMenu({
      ...base,
      subToolKey: "create/pen",
      pen: { anchorCount: 4, editing: true },
    });
    expect(ids(r)).toEqual(["pen-finish", "pen-cancel"]);
    expect(compact(r).status).toBe("Editing path");
  });

  it("Clone Stamp: set needs a pixel, clear needs a source", () => {
    const none = resolveCanvasMenu({ ...base, subToolKey: "create/clone-stamp" });
    expect(compact(none).status).toBe("Source not set");
    expect(ids(none)).toEqual(["clone-set-source", "clone-clear-source"]);
    expect(reason(none, "clone-set-source")).toBeUndefined();
    expect(reason(none, "clone-clear-source")).toBeDefined();

    const set = resolveCanvasMenu({
      ...base,
      subToolKey: "create/clone-stamp",
      cloneSourceSet: true,
    });
    expect(compact(set).status).toBe("Source set");
    expect(reason(set, "clone-clear-source")).toBeUndefined();

    const outside = resolveCanvasMenu({
      ...base,
      subToolKey: "create/clone-stamp",
      target: "outside",
    });
    expect(reason(outside, "clone-set-source")).toBeDefined();
  });

  it("Blur Brush: reset only — it never reroutes the tool", () => {
    const r = resolveCanvasMenu({ ...base, subToolKey: "create/blur-brush" });
    expect(compact(r).tile).toBe("blur-brush");
    expect(ids(r)).toEqual(["reset-blur"]);
  });

  it("Eraser: reset + switch to Brush", () => {
    const r = resolveCanvasMenu({ ...base, subToolKey: "create/eraser" });
    expect(compact(r).tile).toBe("eraser");
    expect(ids(r)).toEqual(["reset-eraser", "switch-to-brush"]);
  });
});

describe("resolveCanvasMenu — fallbacks and precedence", () => {
  it("an unsupported tile keeps the long-standing menu", () => {
    for (const key of ["create/magic-eraser", "create/shapes", "edit/crop", "select/wand", "enhance/ai"]) {
      expect(resolveCanvasMenu({ ...base, subToolKey: key })).toEqual({
        surface: "fallback",
        reason: "unsupported-tile",
      });
    }
    expect(resolveCanvasMenu({ ...base, subToolKey: undefined }).surface).toBe("fallback");
  });

  it("every live sub-tool outside the five falls back (no accidental compact menu)", () => {
    for (const { key } of LIVE_SUB_TOOLS) {
      const r = resolveCanvasMenu({ ...base, subToolKey: key });
      expect(r.surface === "compact", key).toBe(key in COMPACT_TILES);
    }
  });

  it("loading / empty canvas falls back for every tile", () => {
    for (const key of Object.keys(COMPACT_TILES)) {
      expect(resolveCanvasMenu({ ...base, subToolKey: key, docReady: false })).toEqual({
        surface: "fallback",
        reason: "no-document",
      });
    }
  });

  it("a primary-button gesture defers the menu instead of interrupting it", () => {
    for (const key of Object.keys(COMPACT_TILES)) {
      expect(resolveCanvasMenu({ ...base, subToolKey: key, gestureActive: true }).surface).toBe("defer");
    }
  });

  it("annotation target precedence: a shape hit leads with object actions", () => {
    const r = compact(resolveCanvasMenu({ ...base, target: "shape" }));
    expect(r.objectActions).toBe(true);
    expect(r.status).toBe("Shape under pointer");
    // The shape is still on the image, so point actions stay live.
    expect(r.pointActions).toBe(true);
    expect(compact(resolveCanvasMenu(base)).objectActions).toBe(false);
  });

  it("a pen path in progress outranks the shape in the status line", () => {
    const r = compact(
      resolveCanvasMenu({
        ...base,
        subToolKey: "create/pen",
        target: "shape",
        pen: { anchorCount: 2, editing: false },
      }),
    );
    expect(r.objectActions).toBe(true);
    expect(r.status).toBe("Path in progress");
  });
});

describe("imagePointAt", () => {
  const rect = { left: 100, top: 50, width: 600, height: 450 };
  it("maps a client point to an image pixel", () => {
    expect(imagePointAt(100, 50, rect, 1200, 900)).toEqual({ x: 0, y: 0 });
    expect(imagePointAt(400, 275, rect, 1200, 900)).toEqual({ x: 600, y: 450 });
  });
  it("is null outside the image and for a degenerate canvas", () => {
    expect(imagePointAt(99, 60, rect, 1200, 900)).toBeNull();
    expect(imagePointAt(700, 60, rect, 1200, 900)).toBeNull();
    expect(imagePointAt(0, 0, { left: 0, top: 0, width: 0, height: 0 }, 1, 1)).toBeNull();
  });
});

describe("clampMenuPosition", () => {
  it("opens at the pointer when it fits", () => {
    expect(clampMenuPosition(100, 100, 300, 400, 1280, 900)).toEqual({ left: 100, top: 100 });
  });
  it("flips left/up at the right and bottom edges", () => {
    expect(clampMenuPosition(1200, 850, 300, 400, 1280, 900)).toEqual({ left: 900, top: 450 });
  });
  it("never leaves the 12px gutter, even when taller than the viewport", () => {
    expect(clampMenuPosition(5, 5, 300, 1200, 1280, 900)).toEqual({ left: 12, top: 12 });
  });
});
