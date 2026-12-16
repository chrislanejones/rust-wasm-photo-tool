import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ImageHorseTool } from "stamp_tool";

// The engine's PNG decoder: every layer is one opaque 1×1 pixel here.
vi.mock("stamp_tool", () => ({
  default: async () => undefined,
  decode_png_to_rgba: () => ({ rgba: new Uint8Array([1, 2, 3, 255]), width: 1, height: 1, free() {} }),
}));
vi.mock("@/lib/openraster/export", () => ({ flattenAllLayersInPlace: async () => false }));

import { useGalleryStore } from "@/stores/useGalleryStore";
import { makeLoadQueue } from "@/hooks/engineLoadQueue";
import { captureLayeredDocument, setLayeredCaptureQueue } from "./bridge";

/** A two-layer 1×1 engine. `onLayerRead` runs inside each layer read, as a
 *  photo switch landing in the capture's window would. */
function fakeTool(onLayerRead: (i: number) => void = () => {}): ImageHorseTool {
  return {
    capture_layer_stack: async () => ({
      layer_count: 2,
      width: 1,
      height: 1,
      layers_json: JSON.stringify([{ name: "A" }, { name: "B", active: true }]),
      free() {},
    }),
    get_layer_png: async (i: number) => {
      onLayerRead(i);
      return new Uint8Array();
    },
    export_png: async () => new Uint8Array(),
  } as unknown as ImageHorseTool;
}

describe("captureLayeredDocument", () => {
  beforeEach(() => {
    useGalleryStore.setState({ activePhotoId: "a", documentPhotoId: "a", documentRevision: 1 });
  });

  it("reads one photo's layers and composite", async () => {
    const { doc } = await captureLayeredDocument(fakeTool());
    expect(doc.layers.map((l) => l.name)).toEqual(["A", "B"]);
    expect(doc.activeIndex).toBe(1);
  });

  it("fails rather than mix two photos when a switch lands mid-capture", async () => {
    // Photo B is the same size, so the per-layer size check cannot see it.
    const tool = fakeTool((i) => {
      if (i === 1) useGalleryStore.setState({ activePhotoId: "b", documentPhotoId: "b", documentRevision: 2 });
    });
    await expect(captureLayeredDocument(tool)).rejects.toThrow(
      "The photo changed while it was being exported, so nothing was saved. Export it again.",
    );
  });

  it("refuses to start while a switch is still loading, before reading anything", async () => {
    // B is selected, A is still the engine's: B's load can land inside the
    // capture before the load count moves, so the stamp alone could miss it.
    useGalleryStore.setState({ activePhotoId: "b", documentPhotoId: "a", documentRevision: 1 });
    const reads: number[] = [];
    await expect(captureLayeredDocument(fakeTool((i) => reads.push(i)))).rejects.toThrow(
      "A photo is still opening. Export again once it has.",
    );
    expect(reads).toEqual([]);
  });

  it("refuses when a load queued before the export lands first: the file is named for the photo it was asked on", async () => {
    // Settled on A when asked, so the caller names the file for A. A load
    // already in the queue lands B before the capture's turn.
    const queue = makeLoadQueue();
    setLayeredCaptureQueue(queue);
    let release!: () => void;
    const held = new Promise<void>((r) => (release = r));
    const loadB = queue(async () => {
      await held;
      useGalleryStore.setState((g) => ({ activePhotoId: "b", documentPhotoId: "b", documentRevision: g.documentRevision + 1 }));
    });
    const reads: number[] = [];
    try {
      const capture = captureLayeredDocument(fakeTool((i) => reads.push(i)));
      release();
      await loadB;
      await expect(capture).rejects.toThrow(
        "The photo changed while it was being exported, so nothing was saved. Export it again.",
      );
      expect(reads).toEqual([]);
    } finally {
      setLayeredCaptureQueue(null);
    }
  });

  it("runs in the document queue, so a switch asked for mid-export (A→B→A) loads after it", async () => {
    // The app registers useEngineCore's queue; this is the same queue.
    const queue = makeLoadQueue();
    setLayeredCaptureQueue(queue);
    const events: string[] = [];
    const load = (id: string) =>
      queue(async () => {
        events.push(`load ${id}`);
        useGalleryStore.setState((g) => ({ activePhotoId: id, documentPhotoId: id, documentRevision: g.documentRevision + 1 }));
      });
    let switches: Promise<unknown>[] = [];
    const tool = fakeTool((i) => {
      events.push(`read ${i}`);
      // Same-sized photos, so only the queue can keep B out of A's file.
      if (i === 0) {
        useGalleryStore.setState({ activePhotoId: "b" });
        switches = [load("b"), load("a")];
      }
    });
    try {
      const { doc } = await captureLayeredDocument(tool);
      await Promise.all(switches);
      expect(doc.layers).toHaveLength(2);
      expect(events).toEqual(["read 0", "read 1", "load b", "load a"]);
    } finally {
      setLayeredCaptureQueue(null);
    }
  });
});
