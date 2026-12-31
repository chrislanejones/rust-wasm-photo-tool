// @vitest-environment jsdom
// ADR-128: the online edit backup leaves the undo steps out.
//
// The browser's copy keeps every step. What goes to the server is the photo as
// it is now: a step holds the picture from before a blur or an erase.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { getFunctionName } from "convex/server";
import type { RefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { tmDoc } from "@/lib/__fixtures__/archive/timeMachineDoc";
import { encodeArchive, readArchive } from "@/lib/editArchive";
import type { SavedEdit } from "@/lib/editPersistence";

/** A photo with three undo steps, a redo step and a Time Machine branch. */
const doc = (): SavedEdit => {
  const d = tmDoc();
  return {
    archiveVersion: 7, canvasW: 40, canvasH: 30, exportQuality: 80, canvasPng: d.canvas,
    undoStack: d.undo, redoStack: d.redo, annotations: d.undo[2]!.annotations, shapes: [],
    layers: d.live, activeLayerId: 2,
    branches: [{ label: "Paint", fork: { kind: 0, index: 1 }, steps: [d.redo[0]!] }],
  };
};

const h = vi.hoisted(() => ({
  uploads: [] as Uint8Array[],
  backup: null as Uint8Array | null,
  local: new Map<string, unknown>(),
  signedIn: true,
}));

vi.mock("@/lib/cloud", () => ({
  CLOUD_CONFIGURED: true,
  useCloudAuth: () => ({ isAuthenticated: h.signedIn, isLoading: false }),
  useCloudClient: () => ({
    query: async () => (h.backup ? { downloadUrl: "https://files.example/b", canvasW: 1, canvasH: 1 } : null),
  }),
  useCloudMutation: (ref: Parameters<typeof getFunctionName>[0]) =>
    getFunctionName(ref).endsWith(":generateUploadUrl") ? async () => "https://upload.example/u" : async () => undefined,
}));

vi.mock("@/lib/editPersistence", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/editPersistence")>()),
  savePhotoEdit: async (id: string) => { h.local.set(id, doc()); return true; },
  loadPhotoEdit: async (id: string) => h.local.get(id) ?? null,
  decodeCapture: () => doc(),
}));

vi.mock("@/lib/uploadBudget", () => ({
  mayUpload: () => ({ ok: true }),
  recordUpload: () => {},
  isUploadRetryEnabled: () => false,
}));

const { useEditPersistence } = await import("./useEditPersistence");
const { useUIStore } = await import("@/stores/useUIStore");

const toolRef = { current: { capture_state: async () => "" } } as unknown as RefObject<ImageHorseTool | null>;
const names = (bytes: Uint8Array) => ["STEP", "BRCH"].filter((tag) => new TextDecoder("latin1").decode(bytes).includes(tag));
const whole = (d: SavedEdit) =>
  encodeArchive(d.canvasW, d.canvasH, d.canvasPng, d.undoStack, d.redoStack, JSON.stringify(d.annotations ?? []), JSON.stringify(d.shapes ?? []), d.layers ?? [], d.activeLayerId ?? 0, d.exportQuality, d.branches);

async function save(): Promise<void> {
  const { result } = renderHook(() => useEditPersistence());
  await act(async () => { await result.current.savePhotoEdit("photo-1", toolRef); });
}

beforeEach(() => {
  h.uploads = [];
  h.backup = null;
  h.local.clear();
  h.signedIn = true;
  useUIStore.setState({ onlineFeaturesEnabled: true });
  vi.stubGlobal("fetch", async (_url: string, init?: RequestInit) => {
    if (init?.method !== "POST") return { ok: true, arrayBuffer: async () => h.backup!.slice().buffer };
    h.uploads.push(new Uint8Array(init.body as ArrayBuffer));
    return { ok: true, json: async () => ({ storageId: "kg_stored" }) };
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("the online backup (ADR-128)", () => {
  it("the document used here has steps and branches, and a whole archive says so", () => {
    expect(doc().undoStack.length).toBeGreaterThan(0);
    expect(names(whole(doc()))).toEqual(["STEP", "BRCH"]);
  });

  it("goes up without its undo steps, redo steps or branches", async () => {
    await save();
    expect(h.uploads).toHaveLength(1);
    expect(names(h.uploads[0]!)).toEqual([]);
    const read = readArchive(h.uploads[0]!);
    if (read.kind !== "ok") throw new Error(`read as ${read.kind}`);
    expect(read.edit.undoStack).toEqual([]);
    expect(read.edit.redoStack).toEqual([]);
    expect(read.edit.branches).toBeUndefined();
    // The photo as it is now is all there.
    const now = doc();
    expect(read.edit.canvasPng).toEqual(now.canvasPng);
    expect(read.edit.layers).toEqual(now.layers);
    expect(read.edit.annotations).toEqual(now.annotations);
    expect(read.edit.shapes).toEqual(now.shapes);
    expect(read.edit.activeLayerId).toBe(now.activeLayerId);
    console.info(`backup: ${whole(now).length} bytes with the steps, ${h.uploads[0]!.length} without`);
    expect(h.uploads[0]!.length).toBeLessThan(whole(now).length);
  });

  it("the copy in this browser keeps every step", async () => {
    await save();
    const local = h.local.get("photo-1") as SavedEdit;
    expect(local.undoStack).toHaveLength(doc().undoStack.length);
    expect(local.branches).toHaveLength(doc().branches!.length);
  });

  it("nothing goes up signed out, or with online features off", async () => {
    h.signedIn = false;
    await save();
    h.signedIn = true;
    useUIStore.setState({ onlineFeaturesEnabled: false });
    await save();
    expect(h.uploads).toEqual([]);
  });

  it("opened in an empty browser, it says its steps are elsewhere; one from before keeps them", async () => {
    const full = doc();
    h.backup = whole(full);
    const { result } = renderHook(() => useEditPersistence());
    const old = await result.current.loadPhotoEdit("photo-1");
    expect(old!.undoStack).toHaveLength(full.undoStack.length);
    expect(old!.stepsElsewhere).toBeUndefined();

    h.backup = whole({ ...full, undoStack: [], redoStack: [], branches: undefined });
    const now = await result.current.loadPhotoEdit("photo-1");
    expect(now!.canvasPng).toEqual(full.canvasPng);
    expect(now!.stepsElsewhere).toBe(true);
  });
});
