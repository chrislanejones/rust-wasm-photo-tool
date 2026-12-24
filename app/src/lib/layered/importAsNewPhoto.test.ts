import { describe, expect, it, vi } from "vitest";
import type { ImageHorseTool } from "stamp_tool";

// A phone-width window unless a test says otherwise: the engine is never
// loaded there (lib/engineGate).
const gate = vi.hoisted(() => ({ wanted: false }));
vi.mock("@/lib/engineGate", () => ({ engineWanted: () => gate.wanted }));
// The bridge reaches the wasm engine; the refusal must come before it.
// The document queue is the session's; here a turn just runs.
vi.mock("./bridge", () => ({
  encodePng: vi.fn(async () => new Uint8Array()),
  inDocumentQueue: vi.fn((run: () => Promise<unknown>) => run()),
  restoreLayeredDocument: vi.fn(async () => 1),
}));

import { importLayeredAsNewPhoto, LayeredImportError, setLayeredOpenSave } from "./importAsNewPhoto";
import { encodePng, inDocumentQueue, restoreLayeredDocument } from "./bridge";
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

  /** Open the file; during the first restore the tool becomes B, the
   *  engine marker reads `holdingAfter` and the store `after`. Returns the
   *  tools restored onto. */
  async function openWhileSwitching(
    holdingAfter: string,
    after: { activePhotoId: string; documentPhotoId: string } = {
      activePhotoId: holdingAfter,
      documentPhotoId: holdingAfter,
    },
  ): Promise<unknown[]> {
    gate.wanted = true;
    useGalleryStore.setState({ activePhotoId: "new-photo", documentPhotoId: "new-photo" });
    setEngineDocument("new-photo"); // the add's own load landed
    const toolRef: { current: ImageHorseTool | null } = { current: toolA };
    const restore = vi.mocked(restoreLayeredDocument);
    restore.mockClear();
    restore.mockImplementationOnce(async () => {
      toolRef.current = toolB;
      setEngineDocument(holdingAfter);
      useGalleryStore.setState(after);
      return 1;
    });
    const addPhotos = vi.fn(async () => ({ outcomes: [{ status: "added", photoId: "new-photo" }] }));
    await importLayeredAsNewPhoto(doc, "poster", toolRef, addPhotos as never);
    gate.wanted = false;
    setEngineDocument(null);
    return restore.mock.calls.map((c) => c[0]);
  }

  it("does not mark the photo picked during the second restore as modified (CodeRabbit on #651)", async () => {
    gate.wanted = true;
    useGalleryStore.setState({ activePhotoId: "new-photo", documentPhotoId: "new-photo", hasBeenModified: false });
    setEngineDocument("new-photo");
    const toolRef: { current: ImageHorseTool | null } = { current: toolA };
    const restore = vi.mocked(restoreLayeredDocument);
    restore.mockClear();
    restore
      .mockImplementationOnce(async () => {
        toolRef.current = toolB; // a fresh instance, still on the new photo
        return 1;
      })
      .mockImplementationOnce(async () => {
        useGalleryStore.setState({ activePhotoId: "another-photo", hasBeenModified: false });
        return 1;
      });
    const addPhotos = vi.fn(async () => ({ outcomes: [{ status: "added", photoId: "new-photo" }] }));
    await importLayeredAsNewPhoto(doc, "poster", toolRef, addPhotos as never);
    gate.wanted = false;
    setEngineDocument(null);
    expect(restore.mock.calls.map((c) => c[0])).toEqual([toolA, toolB]);
    expect(useGalleryStore.getState().hasBeenModified).toBe(false);
  });

  it("restores again on the new instance while it still holds the new photo", async () => {
    expect(await openWhileSwitching("new-photo")).toEqual([toolA, toolB]);
  });

  it("does not restore over another photo the person picked meanwhile", async () => {
    expect(await openWhileSwitching("another-photo")).toEqual([toolA]);
  });

  it("does not restore over another photo that is still loading, while the engine still names the new one", async () => {
    // The click moved the asked-for photo; the other photo's load has not
    // finished, so the engine marker and documentPhotoId still read the new
    // photo. A switch is in flight: no second restore.
    const restoredOn = await openWhileSwitching("new-photo", {
      activePhotoId: "another-photo",
      documentPhotoId: "new-photo",
    });
    expect(restoredOn).toEqual([toolA]);
  });
});

describe("importLayeredAsNewPhoto restores and saves in one queue turn", () => {
  const doc = {
    width: 1,
    height: 1,
    layers: [
      { name: "Back", visible: true, opacity: 1, rgba: new Uint8Array(4) },
      { name: "Front", visible: true, opacity: 1, rgba: new Uint8Array(4) },
    ],
    activeIndex: null,
    notes: [],
  };
  const tool = { name: "A" } as unknown as ImageHorseTool;
  const added = vi.fn(async () => ({ outcomes: [{ status: "added", photoId: "new-photo" }] }));

  async function open(opts: { holding: string; picked?: string; refused?: boolean }) {
    gate.wanted = true;
    useGalleryStore.setState({ activePhotoId: "new-photo", documentPhotoId: "new-photo", hasBeenModified: false });
    setEngineDocument(opts.holding);
    const events: string[] = [];
    const queue = vi.mocked(inDocumentQueue);
    queue.mockClear();
    queue.mockImplementationOnce(async (run) => {
      events.push("turn start");
      const out = await run();
      events.push("turn end");
      // A click that lands after the turn: the photo on screen moves on.
      if (opts.picked) useGalleryStore.setState({ activePhotoId: opts.picked, hasBeenModified: false });
      return out;
    });
    const restore = vi.mocked(restoreLayeredDocument);
    restore.mockClear();
    restore.mockImplementationOnce(async () => {
      events.push("restore");
      return 2;
    });
    const save = vi.fn(async (id: string) => {
      events.push(`save ${id}`);
      return !opts.refused;
    });
    setLayeredOpenSave(save);
    try {
      const result = importLayeredAsNewPhoto(doc, "poster", { current: tool }, added as never);
      return { result: await result.catch((e: unknown) => e), events, save, restore };
    } finally {
      setLayeredOpenSave(null);
      setEngineDocument(null);
      gate.wanted = false;
    }
  }

  it("writes the new photo's layers before the queue lets another photo in", async () => {
    const { result, events } = await open({ holding: "new-photo" });
    expect(result).toMatchObject({ photoId: "new-photo", layers: 2 });
    expect(events).toEqual(["turn start", "restore", "save new-photo", "turn end"]);
  });

  it("restores nothing over a photo that loaded in its place, and says the open failed", async () => {
    const { result, save, restore } = await open({ holding: "another-photo" });
    expect(result).toBeInstanceOf(LayeredImportError);
    expect(String(result)).toMatch(/didn't load/);
    expect(restore).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it("marks the photo modified while it is on screen", async () => {
    await open({ holding: "new-photo" });
    expect(useGalleryStore.getState().hasBeenModified).toBe(true);
    expect(useGalleryStore.getState().openedAtLayerRevision, "opened, not edited").not.toBeNull();
  });

  it("does not mark the photo the person picked after the turn as modified", async () => {
    const { result } = await open({ holding: "new-photo", picked: "another-photo" });
    expect(result).toMatchObject({ photoId: "new-photo", layers: 2 });
    expect(useGalleryStore.getState().hasBeenModified).toBe(false);
  });

  it("a refused save while the photo is on screen leaves it marked modified for autosave", async () => {
    const { result } = await open({ holding: "new-photo", refused: true });
    expect(result).toMatchObject({ photoId: "new-photo", layers: 2 });
    expect(useGalleryStore.getState().hasBeenModified).toBe(true);
  });

  it("a refused save after the person left the photo says the layers weren't kept (CodeRabbit on #651)", async () => {
    const { result } = await open({ holding: "new-photo", picked: "another-photo", refused: true });
    expect(result).toBeInstanceOf(LayeredImportError);
    expect(String(result)).toMatch(/weren't kept/);
    expect(useGalleryStore.getState().hasBeenModified, "the photo picked is not marked").toBe(false);
  });
});
