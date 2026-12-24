// The PSD reader's mask edge cases (review of chrislanejones/rust-wasm-photo-tool#645):
// a "Hide All" mask, a mask positioned relative to its layer, and Density or
// Feather, which the engine does not apply. Each file is built by ag-psd
// directly, not by this codec's writer.
import { englishFileText } from "@/lib/fileMessage";
import { describe, expect, it } from "vitest";
import { writePsdUint8Array, type Psd } from "ag-psd";
import { readPsdDocument } from "./codec";

type RGBA = [number, number, number, number];
const BLUE: RGBA = [20, 40, 220, 255];
const RED: RGBA = [230, 30, 30, 255];

function pixels(w: number, h: number, c: RGBA) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(c, i * 4);
  return { width: w, height: h, data };
}

function craft(psd: Psd): Uint8Array {
  return writePsdUint8Array(psd, { generateThumbnail: false });
}

describe("PSD layer masks: the edge cases", () => {
  it("keeps a Hide All mask: an empty rectangle that defaults to hidden hides the whole layer", async () => {
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 2,
        imageData: pixels(2, 2, BLUE),
        children: [
          {
            name: "Hidden by its mask",
            left: 0,
            top: 0,
            imageData: pixels(2, 2, RED),
            mask: { left: 0, top: 0, right: 0, bottom: 0, defaultColor: 0 },
          },
        ],
      }),
    );
    expect(doc.layers[0].mask && [...doc.layers[0].mask]).toEqual([0, 0, 0, 0]);
  });

  it("places a mask flagged relative to its layer at the layer's corner", async () => {
    // A 4×2 canvas; the layer sits at (2, 1), its 1×1 mask at (0, 0) of the
    // LAYER, so the hidden pixel is canvas (2, 1), not (0, 0).
    const mask = { width: 1, height: 1, data: new Uint8ClampedArray([0, 0, 0, 255]) };
    const doc = await readPsdDocument(
      craft({
        width: 4,
        height: 2,
        imageData: pixels(4, 2, BLUE),
        children: [
          {
            name: "Offset",
            left: 2,
            top: 1,
            imageData: pixels(2, 1, RED),
            mask: {
              left: 0,
              top: 0,
              right: 1,
              bottom: 1,
              defaultColor: 255,
              positionRelativeToLayer: true,
              imageData: mask,
            },
          },
        ],
      }),
    );
    expect([...doc.layers[0].mask!]).toEqual([255, 255, 255, 255, 255, 255, 0, 255]);
  });

  it("says when a kept mask uses Density or Feather, which come in at full strength", async () => {
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 1,
        imageData: pixels(2, 1, BLUE),
        children: [
          {
            name: "Soft",
            left: 0,
            top: 0,
            imageData: pixels(2, 1, RED),
            mask: {
              left: 0,
              top: 0,
              right: 1,
              bottom: 1,
              defaultColor: 255,
              userMaskDensity: 0.5,
              userMaskFeather: 4,
              imageData: { width: 1, height: 1, data: new Uint8ClampedArray([0, 0, 0, 255]) },
            },
          },
        ],
      }),
    );
    expect([...doc.layers[0].mask!]).toEqual([0, 255]);
    expect(doc.notes.map(englishFileText).join(" ")).toMatch(/1 layer mask uses Density or Feather, which Image Horse doesn't apply/);
    expect(doc.changedLook).toBe(true);
  });
});
