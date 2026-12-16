// "Open as Photoshop shows it" (docs/22-Native-PSD-Plan.md, Night 2): offered
// only when the layered open changed how the picture looks and the file has
// its own merged image; taken, it opens that image as one layer.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LayeredDocument } from "@/lib/layered/document";

const success = vi.fn();
vi.mock("sonner", () => ({ toast: { success: (...a: unknown[]) => success(...a), error: vi.fn() } }));

let nextDoc: LayeredDocument;
vi.mock("./codec", () => ({ readPsdDocument: async () => nextDoc }));

const imported: Array<{ doc: LayeredDocument; stem: string }> = [];
vi.mock("@/lib/layered/importAsNewPhoto", () => ({
  assertCanImportLayered: () => undefined,
  LayeredImportError: class extends Error {},
  importLayeredAsNewPhoto: async (doc: LayeredDocument, stem: string) => {
    imported.push({ doc, stem });
    return { photoId: `p${imported.length}`, layers: doc.layers.length, notes: doc.notes };
  },
}));

import { openPsdWithToast } from "./open";

const merged = new Uint8Array([1, 2, 3, 255]);
const deps = { stampToolRef: { current: null }, flushToCanvas: () => {}, syncState: () => {}, addImages: vi.fn() };
const file = (name: string) => ({ name, arrayBuffer: async () => new ArrayBuffer(0) }) as unknown as File;

function doc(changedLook: boolean, composite: Uint8Array | null): LayeredDocument {
  return {
    width: 1,
    height: 1,
    layers: [{ name: "Multiplied", visible: true, opacity: 1, rgba: new Uint8Array(4) }],
    activeIndex: null,
    composite,
    notes: ["Some layers use blend modes Image Horse doesn't have (multiply)."],
    changedLook,
  };
}

type ToastOpts = { action?: { label: string; onClick: () => void } };
const lastOpts = () => success.mock.calls.at(-1)![1] as ToastOpts;

describe("Open as Photoshop shows it", () => {
  beforeEach(() => {
    success.mockClear();
    imported.length = 0;
  });

  it("is offered when the look changed, and opens the merged image as one layer", async () => {
    nextDoc = doc(true, merged);
    await openPsdWithToast(file("poster.psd"), deps);
    const action = lastOpts().action!;
    expect(action.label).toBe("Open as Photoshop shows it");
    action.onClick();
    await vi.waitFor(() => expect(imported).toHaveLength(2));
    const second = imported[1];
    expect(second.stem).toBe("poster (as in Photoshop)");
    expect(second.doc.layers).toHaveLength(1);
    expect(second.doc.layers[0].rgba).toBe(merged);
    expect(second.doc.notes).toEqual([]);
  });

  it("is not offered when only the structure changed", async () => {
    nextDoc = doc(false, merged);
    await openPsdWithToast(file("poster.psd"), deps);
    expect(lastOpts().action).toBeUndefined();
  });

  it("is not offered without a merged image to open", async () => {
    nextDoc = doc(true, null);
    await openPsdWithToast(file("poster.psb"), deps);
    expect(lastOpts().action).toBeUndefined();
  });
});
