import { describe, expect, it, vi } from "vitest";

// A phone-width window: the engine is never loaded (lib/engineGate).
vi.mock("@/lib/engineGate", () => ({ engineWanted: () => false }));
// The bridge reaches the wasm engine; the refusal must come before it.
vi.mock("./bridge", () => ({
  encodePng: vi.fn(async () => new Uint8Array()),
  restoreLayeredDocument: vi.fn(async () => 1),
}));

import { importLayeredAsNewPhoto, LayeredImportError } from "./importAsNewPhoto";
import { encodePng } from "./bridge";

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
