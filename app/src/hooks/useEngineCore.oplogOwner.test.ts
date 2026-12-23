// @vitest-environment jsdom
// Who owns the document while the Time Machine's branches go in over an op-log
// resume (CodeRabbit on #670).
//
// A gallery switch reuses the live engine: `restoreOplog` replaces its document
// with the incoming photo's. The ownership marker (lib/engineDocument) used to
// move only after the branches had been built, so a build that failed left the
// incoming photo in the engine under the OUTGOING photo's name, and the next
// save of the outgoing photo would have written the wrong picture.
import { renderHook, act } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { __resetEngineDocument, engineHolds, getEngineDocument, setEngineDocument } from "@/lib/engineDocument";

const h = vi.hoisted(() => ({
  /** What the fake engine is holding. */
  engine: { document: "" },
  buildBranches: vi.fn(),
  afterReplace: vi.fn(),
}));
vi.mock("stamp_tool", () => ({ default: async () => ({ memory: { buffer: new ArrayBuffer(8) } }), ImageHorseTool: class {} }));
vi.mock("@/lib/pwa/skew", () => ({ checkBuildSkew: async () => {} }));
vi.mock("@/lib/historyForks", async (orig) => ({
  ...(await orig<typeof import("@/lib/historyForks")>()),
  isHistoryForksEnabled: () => true,
  withHistoryForks: async (t: unknown) => t,
}));
vi.mock("@/lib/undoHistoryBuild", () => ({ startUndoHistoryBuild: async () => "ready" }));
vi.mock("@/lib/editPersistence", async (orig) => ({
  ...(await orig<typeof import("@/lib/editPersistence")>()),
  loadPhotoEdit: async () => ({ branches: [{}] }),
}));
vi.mock("@/lib/restoreLayerStack", async (orig) => ({
  ...(await orig<typeof import("@/lib/restoreLayerStack")>()),
  restoreBranchesOverLog: h.buildBranches,
}));
vi.mock("@/lib/oplogPersistence", async (orig) => ({
  ...(await orig<typeof import("@/lib/oplogPersistence")>()),
  isOplogPersistenceEnabled: () => true,
  restoreOplog: async (_tool: object, photoId: string, onReplaced?: () => void) => {
    h.engine.document = photoId;
    onReplaced?.();
    return h.afterReplace() ?? "restored";
  },
}));

import { useEngineCore } from "./useEngineCore";

// jsdom has no ImageData, and the canvas draw after a resume makes one.
vi.stubGlobal("ImageData", class {
  data = new Uint8ClampedArray(4);
  constructor(public width: number, public height: number) {}
});

/** A live engine holding photo "out", as on a gallery switch. */
function switching() {
  h.engine.document = "out";
  setEngineDocument("out");
  const canvasRef = { current: document.createElement("canvas") };
  // jsdom draws nothing; the marker is the subject here, not the canvas.
  canvasRef.current.getContext = (() => new Proxy({}, { get: () => () => undefined })) as never;
  const { result } = renderHook(() => useEngineCore(canvasRef as never));
  const ui = { history_labels: "", layers_json: "[]", branches_json: "[]", free: () => {} };
  const tool = new Proxy({}, {
    get: (_t, p) => (p === "then" ? undefined : () => (p === "capture_ui_state" ? ui : undefined)),
  });
  result.current.toolRef.current = tool as never;
  return result;
}

describe("the document and its owner move together on an op-log resume", () => {
  beforeEach(() => {
    __resetEngineDocument();
    h.buildBranches.mockReset();
    h.afterReplace.mockReset();
  });

  it("names the incoming photo before its branches are built", async () => {
    let owner: string | null = null;
    h.buildBranches.mockImplementation(async () => { owner = getEngineDocument(); return 1; });
    const core = switching();
    await act(async () => { await core.current.restoreFromOplog("in"); });
    expect(owner).toBe("in");
  });

  it("a branch build that dies mid-step puts the log's document back, and the outgoing photo can't be saved from it", async () => {
    h.buildBranches.mockImplementation(async () => {
      h.engine.document = "a step of in";
      throw new Error("the engine stopped");
    });
    const core = switching();
    let opened = false;
    await act(async () => { opened = await core.current.restoreFromOplog("in"); });
    expect(opened).toBe(true);
    expect(h.engine.document, "not the half-built step").toBe("in");
    expect(engineHolds("out"), "a save of the outgoing photo is refused").toBe(false);
    expect(engineHolds("in")).toBe(true);
  });

  it("a resume that fails after the document moved still says whose it is", async () => {
    h.afterReplace.mockReturnValue("failed");
    const core = switching();
    await act(async () => { expect(await core.current.restoreFromOplog("in")).toBe(false); });
    expect(getEngineDocument()).toBe(h.engine.document);
  });
});
