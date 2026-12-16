import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ImageHorseTool } from "stamp_tool";

// The engine's PNG decoder: every layer is one opaque 1×1 pixel here.
vi.mock("stamp_tool", () => ({
  default: async () => undefined,
  decode_png_to_rgba: () => ({ rgba: new Uint8Array([1, 2, 3, 255]), width: 1, height: 1, free() {} }),
}));

import { useGalleryStore } from "@/stores/useGalleryStore";
import { makeLoadQueue } from "@/hooks/engineLoadQueue";
import { captureLayeredDocument, restoreLayeredDocument, setLayeredCaptureQueue } from "./bridge";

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
    export_png_with_annotations: async () => new Uint8Array(),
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

describe("Night 2: annotations, masks and overlays", () => {
  beforeEach(() => {
    useGalleryStore.setState({ activePhotoId: "a", documentPhotoId: "a", documentRevision: 1 });
  });

  it("draws live text and shapes into the file's layer without touching the document", async () => {
    const calls: string[] = [];
    const tool = {
      capture_layer_stack: async () => ({
        layer_count: 2,
        width: 1,
        height: 1,
        layers_json: JSON.stringify([
          { name: "Photo", textCount: 0, shapeCount: 0 },
          { name: "Notes", textCount: 1, shapeCount: 2, active: true },
        ]),
        free() {},
      }),
      get_layer_png: async (i: number) => (calls.push(`raw ${i}`), new Uint8Array()),
      get_layer_png_with_annotations: async (i: number) => (calls.push(`drawn ${i}`), new Uint8Array()),
      export_png_with_annotations: async () => new Uint8Array(),
      // What the Night 1 capture did to the open photo: here only to be caught.
      set_active_layer: () => calls.push("set_active_layer"),
      flatten_text_annotations: async () => (calls.push("flatten"), true),
    } as unknown as ImageHorseTool;
    const { drewAnnotations } = await captureLayeredDocument(tool);
    expect(calls, "no set_active_layer, no flatten: the document is untouched").toEqual(["raw 0", "drawn 1"]);
    expect(drewAnnotations).toBe(true);
  });

  it("captures a layer's mask and Color Overlay", async () => {
    const tool = {
      capture_layer_stack: async () => ({
        layer_count: 1,
        width: 1,
        height: 1,
        layers_json: JSON.stringify([{ name: "M", hasMask: true, overlay: { color: "#0a14ff", opacity: 0.25 } }]),
        free() {},
      }),
      get_layer_png: async () => new Uint8Array(),
      get_layer_mask: async () => new Uint8Array([77]),
      export_png_with_annotations: async () => new Uint8Array(),
    } as unknown as ImageHorseTool;
    const { doc } = await captureLayeredDocument(tool);
    expect([...doc.layers[0].mask!]).toEqual([77]);
    expect(doc.layers[0].overlay).toEqual({ r: 10, g: 20, b: 255, opacity: 0.25 });
  });

  it("sends the rebuild, the masks and the overlays in one burst, by index, with no await between them", async () => {
    // Nothing a click starts (another photo's load) can land between the
    // rebuild and its masks and overlays: every call is sent before the
    // restore first waits, and the engine runs them in the order sent.
    const calls: string[] = [];
    const tool = {
      begin_layer_restore: () => calls.push("begin"),
      push_restored_layer: (_p: Uint8Array, _w: number, _h: number, name: string) => calls.push(`push ${name}`),
      finish_layer_restore: () => calls.push("finish"),
      restore_layer_mask: async (i: number, m: Uint8Array) => (calls.push(`mask ${i} ${[...m]}`), true),
      restore_layer_color_overlay: async (i: number, r: number, g: number, b: number, o: number) =>
        (calls.push(`overlay ${i} ${r},${g},${b} ${o}`), true),
      layer_count: async () => (calls.push("fence"), 2),
    } as unknown as ImageHorseTool;
    const rgba = new Uint8Array(4);
    const restoring = restoreLayeredDocument(tool, {
      width: 1,
      height: 1,
      activeIndex: null,
      composite: null,
      notes: [],
      layers: [
        { name: "A", visible: true, opacity: 1, rgba, mask: new Uint8Array([9]) },
        { name: "B", visible: true, opacity: 1, rgba, overlay: { r: 1, g: 2, b: 3, opacity: 0.5 } },
      ],
    });
    const sentBeforeAnyWait = [...calls];
    await expect(restoring).resolves.toBe(2);
    expect(sentBeforeAnyWait).toEqual(["begin", "push A", "push B", "finish", "mask 0 9", "overlay 1 1,2,3 0.5", "fence"]);
    expect(calls).toEqual(sentBeforeAnyWait);
  });

  it("with no masks or overlays, sends only the rebuild and the one read behind it", async () => {
    const calls: string[] = [];
    const tool = {
      begin_layer_restore: () => calls.push("begin"),
      push_restored_layer: () => calls.push("push"),
      finish_layer_restore: () => calls.push("finish"),
      layer_count: async () => (calls.push("fence"), 1),
    } as unknown as ImageHorseTool;
    await restoreLayeredDocument(tool, {
      width: 1,
      height: 1,
      activeIndex: null,
      composite: null,
      notes: [],
      layers: [{ name: "A", visible: true, opacity: 1, rgba: new Uint8Array(4) }],
    });
    expect(calls).toEqual(["begin", "push", "finish", "fence"]);
  });
});
