import { describe, expect, it, vi } from "vitest";
import type { ImageHorseTool } from "stamp_tool";

// A phone-width window unless a test says otherwise: the engine is never
// loaded there (lib/engineGate).
const gate = vi.hoisted(() => ({ wanted: false }));
vi.mock("@/lib/engineGate", () => ({ engineWanted: () => gate.wanted }));
// The bridge reaches the wasm engine; the refusal must come before it.
vi.mock("./bridge", () => ({
  encodePng: vi.fn(async () => new Uint8Array()),
  restoreLayeredDocument: vi.fn(async () => 1),
}));

import { importLayeredAsNewPhoto, LayeredImportError } from "./importAsNewPhoto";
import { encodePng, restoreLayeredDocument } from "./bridge";
import { setEngineDocument } from "@/lib/engineDocument";
import { useGalleryStore } from "@/stores/useGalleryStore";

describe("importLayeredAsNewPhoto on a phone-width window", () => {
  it("refuses before adding anything, so no flat photo is left behind", async () => {
    const addPhotos = vi.fn(async () => ({ outcomes: [] }));
    const doc = {
      width: 1,
      height: 1,
      layers: [{ name: "Only", visible: true, opacity: 1, rgba: new Uint8Array(4) }],
      activeIndex: null,
      notes: [],
    };
    const open = importLayeredAsNewPhoto(doc, "poster", { current: null }, addPhotos);
    await expect(open).rejects.toBeInstanceOf(LayeredImportError);
    await expect(open).rejects.toThrow(/doesn't load on a screen this narrow/);
    expect(addPhotos).not.toHaveBeenCalled();
    expect(encodePng).not.toHaveBeenCalled();
  });
});

describe("importLayeredAsNewPhoto when the engine instance changes mid-restore", () => {
  const doc = {
    width: 1,
    height: 1,
    layers: [{ name: "Only", visible: true, opacity: 1, rgba: new Uint8Array(4) }],
    activeIndex: null,
    notes: [],
  };
  const toolA = { name: "A" } as unknown as ImageHorseTool;
  const toolB = { name: "B" } as unknown as ImageHorseTool;

  /** Open the file; during the first restore the tool becomes B and the
   *  engine holds `holdingAfter`. Returns the tools restored onto. */
  async function openWhileSwitching(holdingAfter: string): Promise<unknown[]> {
    gate.wanted = true;
    useGalleryStore.setState({ documentPhotoId: "new-photo" });
    const toolRef: { current: ImageHorseTool | null } = { current: toolA };
    const restore = vi.mocked(restoreLayeredDocument);
    restore.mockClear();
    restore.mockImplementationOnce(async () => {
      toolRef.current = toolB;
      setEngineDocument(holdingAfter);
      return 1;
    });
    const addPhotos = vi.fn(async () => ({ outcomes: [{ status: "added", photoId: "new-photo" }] }));
    await importLayeredAsNewPhoto(doc, "poster", toolRef, addPhotos as never);
    gate.wanted = false;
    setEngineDocument(null);
    return restore.mock.calls.map((c) => c[0]);
  }

  it("restores again on the new instance while it still holds the new photo", async () => {
    expect(await openWhileSwitching("new-photo")).toEqual([toolA, toolB]);
  });

  it("does not restore over another photo the person picked meanwhile", async () => {
    expect(await openWhileSwitching("another-photo")).toEqual([toolA]);
  });
});
