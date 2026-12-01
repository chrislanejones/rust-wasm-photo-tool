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

describe("resolveCanvasMenu — the five stable keys (Night 1)", () => {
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
    for (const key of ["create/select-objects", "select/wand", "enhance/nope", "nowhere/at-all"]) {
      expect(resolveCanvasMenu({ ...base, subToolKey: key })).toEqual({
        surface: "fallback",
        reason: "unsupported-tile",
      });
    }
    expect(resolveCanvasMenu({ ...base, subToolKey: undefined }).surface).toBe("fallback");
  });

  it("every live sub-tool the rail shows is compact; only the hidden one falls back", () => {
    for (const { key, subTool } of LIVE_SUB_TOOLS) {
      const r = resolveCanvasMenu({ ...base, subToolKey: key });
      expect(r.surface === "compact", key).toBe(!subTool.hiddenFromRail);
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

describe("resolveCanvasMenu — Night 2's eight tiles", () => {
  const key = (k: string, extra: Partial<CanvasMenuInput> = {}) =>
    resolveCanvasMenu({ ...base, subToolKey: k, ...extra });

  it("all 13 visible Create tiles are compact; hidden Select objects is not", () => {
    const visible = LIVE_SUB_TOOLS.filter((t) => t.key.startsWith("create/") && !t.subTool.hiddenFromRail);
    expect(visible).toHaveLength(13);
    for (const t of visible) expect(key(t.key).surface, t.key).toBe("compact");
    expect(key("create/select-objects")).toEqual({ surface: "fallback", reason: "unsupported-tile" });
  });

  it("Magic Eraser: local and guarded — with PatchMatch off, no settings and no commands", () => {
    const on = compact(key("create/magic-eraser", { magicEraserAvailable: true }));
    expect(on.status).toBe("Canvas · removal ready");
    expect(on.settings).toBe(true);
    expect(on.commands.map((c) => c.id)).toEqual(["reset-magic-eraser"]);
    const off = compact(key("create/magic-eraser", { magicEraserAvailable: false }));
    expect(off.status).toBe("Not available in this version");
    expect(off.settings).toBe(false);
    expect(off.commands).toEqual([]);
  });

  // CodeRabbit #553 — three resolver findings.
  it("Magic Eraser off keeps its status over a shape; the shape's moves still lead", () => {
    const r = compact(key("create/magic-eraser", { magicEraserAvailable: false, target: "shape" }));
    expect(r.status).toBe("Not available in this version");
    expect(r.objectActions).toBe(true);
  });

  it("Shapes: Line has no 'Reset fill and stroke' (its rows are the shared stroke); Rectangle does", () => {
    expect(ids(key("create/shapes", { shape: "line" }))).toEqual([]);
    expect(ids(key("create/shapes", { shape: "rect" }))).toEqual(["reset-shape-style"]);
    expect(ids(key("create/shapes"))).toEqual(["reset-shape-style"]);
  });

  it("an inherited key like 'toString' is not a tile", () => {
    for (const k of ["toString", "constructor", "__proto__", "hasOwnProperty"]) {
      expect(key(k), k).toEqual({ surface: "fallback", reason: "unsupported-tile" });
    }
  });

  it("placing tiles never offer a 'place here' command — their own click places", () => {
    for (const k of ["create/text", "create/shapes", "create/pins", "create/arrow", "create/emoji", "create/stamps"]) {
      expect(ids(key(k)).some((id) => /place/.test(id)), k).toBe(false);
      expect(compact(key(k)).status, k).toMatch(/Click|Drag|No emoji/);
    }
  });

  const ocr = (o: Partial<NonNullable<CanvasMenuInput["ocr"]>>) =>
    compact(key("create/ocr", { ocr: { panelReady: true, busy: false, online: true, plan: "ok", ...o } }));

  it("OCR: Extract Text carries the key and stays pressable whatever the plan or online state", () => {
    for (const s of [{ online: false }, { plan: "none" as const }, { plan: "pending" as const }, {}]) {
      const r = ocr(s);
      const extract = r.commands.find((c) => c.id === "ocr-extract")!;
      expect(extract.pro).toBe(true);
      expect(extract.disabledReason, JSON.stringify(s)).toBeUndefined();
    }
    expect(ocr({ online: false }).status).toBe("Online features off");
    expect(ocr({ plan: "pending" }).status).toBe("Checking your plan");
    expect(ocr({ plan: "none" }).status).toBe("Paid plan · online required");
    expect(ocr({}).status).toBe("Ready to read text");
  });

  it("OCR: off only mid-job or with no panel to own the job", () => {
    expect(reason(ocr({ busy: true }), "ocr-extract")).toBe("Reading text…");
    const shut = ocr({ panelReady: false });
    expect(reason(shut, "ocr-extract")).toBe("Open OCR settings first");
    expect(ids(shut)).toContain("open-tools-panel");
    // With the panel open, "Open OCR settings" would do nothing: not offered.
    expect(ids(compact(key("create/ocr", { toolsPanelOpen: true })))).not.toContain("open-tools-panel");
  });

  it("Pins: the status names the next pin; Renumber needs a gap", () => {
    const r = key("create/pins", { pins: { next: "C", canRenumber: false } });
    expect(compact(r).status).toBe("Click the image to drop pin C");
    expect(reason(r, "pins-renumber")).toBe("No gaps to close");
    expect(reason(key("create/pins", { pins: { next: "4", canRenumber: true } }), "pins-renumber")).toBeUndefined();
  });

  it("Emoji: the chosen emoji is in the status; Choose emoji only while the panel is shut", () => {
    expect(compact(key("create/emoji", { emoji: "🎉" })).status).toBe("Click the image to place 🎉");
    expect(compact(key("create/emoji")).status).toBe("No emoji chosen yet");
    expect(ids(key("create/emoji", { toolsPanelOpen: false }))).toEqual(["open-tools-panel"]);
    expect(ids(key("create/emoji", { toolsPanelOpen: true }))).toEqual([]);
  });

  it("a pasted image being placed keeps the long-standing menu, on every tile", () => {
    for (const k of Object.keys(COMPACT_TILES)) {
      expect(key(k, { pastePlacementActive: true }), k).toEqual({ surface: "fallback", reason: "paste-placement" });
    }
  });

  it("a shape hit leads on every new tile too", () => {
    for (const k of ["create/text", "create/shapes", "create/stamps"]) {
      const r = compact(key(k, { target: "shape" }));
      expect(r.objectActions, k).toBe(true);
      expect(r.status, k).toBe("Shape under pointer");
    }
  });
});

describe("resolveCanvasMenu — Night 4: every chapter", () => {
  const key = (k: string, extra: Partial<CanvasMenuInput> = {}) =>
    resolveCanvasMenu({ ...base, subToolKey: k, ...extra });
  const visible = LIVE_SUB_TOOLS.filter((t) => !t.subTool.hiddenFromRail);

  it("42 visible live tiles across five chapters, each with a meaningful menu", () => {
    expect(visible).toHaveLength(42);
    const byGroup = Object.groupBy(visible, (t) => t.group.id);
    expect(Object.fromEntries(Object.entries(byGroup).map(([g, ts]) => [g, ts!.length]))).toEqual({
      enhance: 5, select: 6, create: 13, edit: 10, batch: 8,
    });
    for (const t of visible) {
      const r = compact(key(t.key, { toolsPanelOpen: false }));
      expect(r.status, t.key).not.toBe("");
      // Something to do on every tile, even with nothing published: at the
      // least, the way to its settings.
      if (r.tile === "panel") expect(ids(r), t.key).toContain("open-tools-panel");
    }
  });

  it("the same id in two chapters stays two tiles (batch/text vs create/text, batch/crop vs edit/crop)", () => {
    expect(compact(key("create/text")).tile).toBe("text");
    expect(compact(key("batch/text")).tile).toBe("panel");
    expect(compact(key("edit/crop")).tile).toBe("panel");
    expect(compact(key("batch/crop")).status).toMatch(/runs from the Batch panel/);
  });

  it("a panel's published actions become its commands, key badge and reasons intact", () => {
    const r = compact(
      key("enhance/ai", {
        toolsPanelOpen: true,
        panelActions: [
          { id: "rembg", label: "Remove Background", pro: true },
          { id: "inpaint", label: "Remove Object", pro: true, disabledReason: "Working…" },
        ],
      }),
    );
    expect(r.commands).toEqual([
      { id: "panel:rembg", label: "Remove Background", pro: true },
      { id: "panel:inpaint", label: "Remove Object", pro: true, disabledReason: "Working…" },
    ]);
  });

  it("Batch never runs from the menu — it only points at its panel", () => {
    for (const t of visible.filter((v) => v.group.id === "batch")) {
      const r = compact(key(t.key, { photoCount: 3, panelActions: [{ id: "x", label: "Run" }] }));
      expect(r.commands.filter((c) => c.id !== "open-tools-panel"), t.key).toEqual([]);
      expect(r.status).toBe("3 photos · runs from the Batch panel");
      expect(r.settings).toBe(false);
    }
  });

  it("Select shows the live selection and keeps its Combine row", () => {
    expect(compact(key("select/magic-wand")).status).toBe("Nothing selected");
    const r = compact(key("select/rectangle", { selection: "Selected 18% · 2.1 MP" }));
    expect(r.status).toBe("Selected 18% · 2.1 MP");
    expect(r.settings).toBe(true);
  });

  it("paste placement and no document still fall back on every chapter", () => {
    for (const t of visible) {
      expect(key(t.key, { pastePlacementActive: true }).surface, t.key).toBe("fallback");
      expect(key(t.key, { docReady: false }).surface, t.key).toBe("fallback");
    }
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
