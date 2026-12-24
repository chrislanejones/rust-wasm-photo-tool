// The PSD codec in node: no engine, no DOM. The first three groups are the
// PSD plugin's own tests, ported when PSD was built in; the last two are new
// with the move (the limits and the memory budget, docs/22-Native-PSD-Plan.md).
import { englishFileText } from "@/lib/fileMessage";
import { describe, expect, it } from "vitest";
import { readPsd, writePsdUint8Array, type Layer, type Psd } from "ag-psd";
import type { LayeredDocument } from "@/lib/layered/document";
import { psdBudget, readPsdDocument, writePsdDocument } from "./codec";
import { isPsdFile, PsdError } from "./format";

// ── pixel helpers ───────────────────────────────────────────────────────────

type RGBA = [number, number, number, number];

function plane(w: number, h: number, fill: RGBA = [0, 0, 0, 0]): Uint8Array {
  const p = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) p.set(fill, i * 4);
  return p;
}

function paint(p: Uint8Array, w: number, x0: number, y0: number, x1: number, y1: number, c: RGBA) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.set(c, (y * w + x) * 4);
}

function px(p: Uint8Array, w: number, x: number, y: number): RGBA {
  const i = (y * w + x) * 4;
  return [p[i], p[i + 1], p[i + 2], p[i + 3]];
}

/** Two planes are the same image: same alpha everywhere, same color wherever
 *  a pixel is visible (a fully transparent pixel has no color to keep). */
function sameImage(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] !== b[i + 3]) return false;
    if (a[i + 3] === 0) continue;
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) return false;
  }
  return true;
}

/** A PSD built by ag-psd directly, NOT by this codec's writer, so the reader
 *  is checked against a file it did not produce. */
function craft(psd: Psd): Uint8Array {
  return writePsdUint8Array(psd, { generateThumbnail: false });
}

function pixels(w: number, h: number, c: RGBA) {
  return { width: w, height: h, data: new Uint8ClampedArray(plane(w, h, c)) };
}

// ── a PSD written byte by byte ──────────────────────────────────────────────
//
// For what ag-psd's writer cannot make: a file with no layer records, CMYK,
// 16/32-bit, and layer rectangles far larger than their data. Raw (uncompressed)
// channels only.

interface HandLayer {
  top: number;
  left: number;
  bottom: number;
  right: number;
  name: string;
  /** Channel id and its raw bytes. Empty bytes means a 2-byte (compression
   *  only) channel: fine for a file that is refused before pixels decode. */
  channels: Array<{ id: number; data: Uint8Array }>;
}

function handPsd(o: {
  width: number;
  height: number;
  colorMode?: number;
  bits?: number;
  channels?: number;
  layers?: HandLayer[];
  /** Planar merged image, one array per channel; omitted = all zero. In a
   *  16-bit file each value is written as two bytes, `value * 257`. */
  merged?: Uint8Array[];
  /** Write the layer count negative: the merged image's first extra channel
   *  is its transparency (Photoshop does this when the image has some). */
  mergedAlpha?: boolean;
}): Uint8Array {
  const { width: w, height: h, colorMode = 3, bits = 8, channels = 3, layers = [] } = o;
  const out: number[] = [];
  const u8 = (v: number) => out.push(v & 255);
  const u16 = (v: number) => out.push((v >> 8) & 255, v & 255);
  const u32 = (v: number) => out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
  const bytes = (b: ArrayLike<number>) => {
    for (let i = 0; i < b.length; i++) out.push(b[i]);
  };
  const ascii = (s: string) => bytes([...s].map((c) => c.charCodeAt(0)));

  ascii("8BPS");
  u16(1); // version
  bytes([0, 0, 0, 0, 0, 0]); // reserved
  u16(channels);
  u32(h);
  u32(w);
  u16(bits);
  u16(colorMode);
  u32(0); // color mode data
  u32(0); // image resources

  if (layers.length === 0) {
    u32(0); // layer and mask information: none
  } else {
    const info: number[] = [];
    const saved = out.splice(0, out.length);
    // Layer info, written into `out` then moved into `info`.
    u16(o.mergedAlpha ? -layers.length & 0xffff : layers.length);
    for (const l of layers) {
      u32(l.top);
      u32(l.left);
      u32(l.bottom);
      u32(l.right);
      u16(l.channels.length);
      for (const c of l.channels) {
        u16(c.id & 0xffff);
        u32(2 + c.data.length);
      }
      ascii("8BIMnorm");
      u8(255); // opacity
      u8(0); // clipping
      u8(0); // flags
      u8(0); // filler
      const name = [...l.name].map((c) => c.charCodeAt(0));
      let nameLen = 1 + name.length;
      while (nameLen % 4) nameLen++;
      u32(4 + 4 + nameLen); // extra data
      u32(0); // mask data
      u32(0); // blending ranges
      u8(name.length);
      bytes(name);
      for (let i = 1 + name.length; i < nameLen; i++) u8(0);
    }
    for (const l of layers) {
      for (const c of l.channels) {
        u16(0); // raw
        bytes(c.data);
      }
    }
    if (out.length % 2) u8(0);
    info.push(...out.splice(0, out.length));
    out.push(...saved);
    u32(4 + info.length + 4); // layer and mask information
    u32(info.length); // layer info
    bytes(info);
    u32(0); // global layer mask info
  }

  u16(0); // merged image, raw
  for (let c = 0; c < channels; c++) {
    const plane = o.merged?.[c];
    for (let i = 0; i < w * h; i++) {
      const v = plane ? plane[i] : 0;
      if (bits === 16) u16(v * 257);
      else u8(v);
    }
  }
  return new Uint8Array(out);
}

/** 16-bit samples as a raw channel's big-endian bytes. */
function be16(values: number[]): Uint8Array {
  const b = new Uint8Array(values.length * 2);
  values.forEach((v, i) => {
    b[i * 2] = (v >> 8) & 255;
    b[i * 2 + 1] = v & 255;
  });
  return b;
}

/** A flattened PSD: no layer records, just the merged image, which is what
 *  Photoshop saves after Layer › Flatten Image. */
function flatPsd(w: number, h: number, [r, g, b]: RGBA): Uint8Array {
  const fill = (v: number) => new Uint8Array(w * h).fill(v);
  return handPsd({ width: w, height: h, merged: [fill(r), fill(g), fill(b)] });
}

const BLUE: RGBA = [20, 40, 220, 255];
const RED: RGBA = [230, 30, 30, 255];
const GREEN: RGBA = [30, 200, 60, 255];
const HALF_RED: RGBA = [230, 30, 30, 128];

// ── the three-layer document the round trips use ────────────────────────────

function threeLayers(): LayeredDocument {
  const w = 6;
  const h = 4;
  const bottom = plane(w, h, BLUE);
  const middle = plane(w, h);
  paint(middle, w, 1, 1, 4, 3, HALF_RED);
  const top = plane(w, h);
  paint(top, w, 4, 0, 6, 2, GREEN);
  return {
    width: w,
    height: h,
    layers: [
      { name: "Photo", visible: true, opacity: 1, rgba: bottom },
      { name: "Red box", visible: true, opacity: 0.5, rgba: middle },
      { name: "Green corner", visible: false, opacity: 1, rgba: top },
    ],
    activeIndex: 2,
    composite: null,
    notes: [],
  };
}

describe("write then read", () => {
  it("keeps every layer's name, visibility, order and pixels", async () => {
    const doc = threeLayers();
    const back = await readPsdDocument(await writePsdDocument(doc));
    expect(back.width).toBe(6);
    expect(back.height).toBe(4);
    expect(back.layers.map((l) => l.name)).toEqual(["Photo", "Red box", "Green corner"]);
    expect(back.layers.map((l) => l.visible)).toEqual([true, true, false]);
    for (let i = 0; i < doc.layers.length; i++) {
      expect(sameImage(back.layers[i].rgba, doc.layers[i].rgba), `layer ${i} pixels`).toBe(true);
    }
    expect(back.notes).toEqual([]);
  });

  it("keeps opacity to PSD's precision (one byte: 0.5 comes back as 128/255)", async () => {
    const back = await readPsdDocument(await writePsdDocument(threeLayers()));
    expect(back.layers[1].opacity).toBeCloseTo(128 / 255, 6);
    expect(back.layers[0].opacity).toBe(1);
  });

  it("writes the bottom layer as the first PSD layer record, so Photoshop stacks it the same way", async () => {
    const psd = readPsd(await writePsdDocument(threeLayers()), { useImageData: true });
    // ag-psd's children[0] is the first record, which the PSD format defines
    // as the bottom of the stack.
    expect(psd.children?.map((c) => c.name)).toEqual(["Photo", "Red box", "Green corner"]);
  });

  it("writes a merged image that matches what Image Horse shows", async () => {
    const psd = readPsd(await writePsdDocument(threeLayers()), { useImageData: true });
    const merged = psd.imageData!.data as Uint8ClampedArray;
    const m = new Uint8Array(merged.buffer, merged.byteOffset, merged.byteLength);
    // Outside the red box: the blue photo, untouched.
    expect(px(m, 6, 0, 0)).toEqual(BLUE);
    // Inside it: red at 128/255 alpha × 0.5 layer opacity over blue. Mostly blue,
    // pulled toward red. The green corner is hidden, so (5,0) stays blue.
    const inside = px(m, 6, 2, 2);
    expect(inside[0]).toBeGreaterThan(BLUE[0]);
    expect(inside[2]).toBeLessThan(BLUE[2]);
    expect(px(m, 6, 5, 0)).toEqual(BLUE);
  });

  it("keeps an opaque bottom layer a layer, not Photoshop's locked Background", async () => {
    const psd = readPsd(await writePsdDocument(threeLayers()), { useImageData: true });
    expect(psd.children?.length).toBe(3);
  });
});

describe("reading files this codec did not write", () => {
  it("puts a layer with an offset at its offset, and clips one that hangs off the edge", async () => {
    const bytes = craft({
      width: 6,
      height: 5,
      imageData: pixels(6, 5, BLUE),
      children: [
        { name: "Base", left: 0, top: 0, imageData: pixels(6, 5, BLUE) },
        { name: "Box", left: 2, top: 1, imageData: pixels(2, 2, RED) },
        { name: "Overhang", left: -1, top: 3, imageData: pixels(3, 3, GREEN) },
      ],
    });
    const doc = await readPsdDocument(bytes);
    const box = doc.layers[1].rgba;
    expect(px(box, 6, 2, 1)).toEqual(RED);
    expect(px(box, 6, 3, 2)).toEqual(RED);
    expect(px(box, 6, 0, 0)[3]).toBe(0);
    expect(px(box, 6, 4, 1)[3]).toBe(0);
    const over = doc.layers[2].rgba;
    // Columns 0..1 of the canvas hold the overhang's columns 1..2; rows 3..4.
    expect(px(over, 6, 0, 3)).toEqual(GREEN);
    expect(px(over, 6, 1, 4)).toEqual(GREEN);
    expect(px(over, 6, 2, 3)[3]).toBe(0);
    expect(over.length).toBe(6 * 5 * 4);
  });

  it("flattens groups in order, hides what a hidden group hid, and says so", async () => {
    const group: Layer = {
      name: "Folder",
      hidden: true,
      opacity: 0.5,
      children: [
        { name: "Inside 1", left: 0, top: 0, imageData: pixels(2, 2, RED) },
        { name: "Inside 2", left: 0, top: 0, imageData: pixels(2, 2, GREEN) },
      ],
    };
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 2,
        imageData: pixels(2, 2, BLUE),
        children: [{ name: "Bottom", left: 0, top: 0, imageData: pixels(2, 2, BLUE) }, group],
      }),
    );
    expect(doc.layers.map((l) => l.name)).toEqual(["Bottom", "Inside 1", "Inside 2"]);
    expect(doc.layers.map((l) => l.visible)).toEqual([true, false, false]);
    // The folder's 50% multiplies into what it held.
    expect(doc.layers[1].opacity).toBeCloseTo(128 / 255, 2);
    expect(doc.notes.map(englishFileText).join(" ")).toMatch(/1 layer group came in as plain layers/);
  });

  it("names a blend mode it had to turn into Normal", async () => {
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 2,
        imageData: pixels(2, 2, BLUE),
        children: [
          { name: "Bottom", left: 0, top: 0, imageData: pixels(2, 2, BLUE) },
          { name: "Shade", left: 0, top: 0, blendMode: "multiply", imageData: pixels(2, 2, RED) },
        ],
      }),
    );
    expect(doc.notes.map(englishFileText).join(" ")).toMatch(/blend modes Image Horse doesn't have \(multiply\)/);
  });

  it("keeps a layer mask: its own rectangle where it is, its default color everywhere else", async () => {
    // A 4×2 canvas; the mask covers x 1..3 only, gray 100 then 200, and is
    // hidden (default 0) outside that.
    const mask = { width: 2, height: 1, data: new Uint8ClampedArray([100, 100, 100, 255, 200, 200, 200, 255]) };
    const doc = await readPsdDocument(
      craft({
        width: 4,
        height: 2,
        imageData: pixels(4, 2, BLUE),
        children: [
          {
            name: "Masked",
            left: 0,
            top: 0,
            imageData: pixels(4, 2, RED),
            mask: { left: 1, top: 1, right: 3, bottom: 2, defaultColor: 0, imageData: mask },
          },
        ],
      }),
    );
    expect([...doc.layers[0].mask!]).toEqual([0, 0, 0, 0, 0, 100, 200, 0]);
    expect(doc.notes).toEqual([]);
    expect(doc.changedLook).toBe(false);
  });

  it("a mask that defaults to revealed is revealed outside its rectangle", async () => {
    const mask = { width: 1, height: 1, data: new Uint8ClampedArray([0, 0, 0, 255]) };
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 1,
        imageData: pixels(2, 1, BLUE),
        children: [
          {
            name: "Hole",
            left: 0,
            top: 0,
            imageData: pixels(2, 1, RED),
            mask: { left: 0, top: 0, right: 1, bottom: 1, defaultColor: 255, imageData: mask },
          },
        ],
      }),
    );
    expect([...doc.layers[0].mask!]).toEqual([0, 255]);
  });

  it("drops a turned-off mask and says so", async () => {
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 2,
        imageData: pixels(2, 2, BLUE),
        children: [
          {
            name: "Off",
            left: 0,
            top: 0,
            imageData: pixels(2, 2, RED),
            mask: { left: 0, top: 0, disabled: true, imageData: pixels(2, 2, [0, 0, 0, 255]) },
          },
        ],
      }),
    );
    expect(doc.layers[0].mask).toBeNull();
    expect(doc.notes.map(englishFileText).join(" ")).toMatch(/1 turned-off layer mask was dropped/);
  });

  it("says a group's mask was dropped, not only the folder", async () => {
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 2,
        imageData: pixels(2, 2, BLUE),
        children: [
          {
            name: "Masked folder",
            mask: { left: 0, top: 0, imageData: pixels(2, 2, [255, 255, 255, 255]) },
            children: [{ name: "Inside", left: 0, top: 0, imageData: pixels(2, 2, RED) }],
          },
        ],
      }),
    );
    expect(doc.layers.map((l) => l.name)).toEqual(["Inside"]);
    expect(doc.layers[0].mask).toBeNull();
    expect(doc.notes.map(englishFileText).join(" ")).toMatch(/1 layer group came in as plain layers/);
    expect(doc.notes.map(englishFileText).join(" ")).toMatch(/1 group mask was dropped\. The layers in the group came in unmasked/);
    expect(doc.changedLook).toBe(true);
  });

  it("a plain folder changes how the file is built, not how it looks", async () => {
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 2,
        imageData: pixels(2, 2, RED),
        children: [{ name: "Folder", children: [{ name: "Inside", left: 0, top: 0, imageData: pixels(2, 2, RED) }] }],
      }),
    );
    expect(doc.notes.map(englishFileText).join(" ")).toMatch(/1 layer group came in as plain layers/);
    expect(doc.changedLook).toBe(false);
  });

  it("a group under 100% opacity says its layers may look lighter where they overlap", async () => {
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 2,
        imageData: pixels(2, 2, RED),
        children: [
          { name: "Faded", opacity: 0.5, children: [{ name: "Inside", left: 0, top: 0, imageData: pixels(2, 2, RED) }] },
        ],
      }),
    );
    expect(doc.layers[0].opacity).toBeCloseTo(0.5, 2);
    expect(doc.notes.map(englishFileText).join(" ")).toMatch(/1 group had an opacity below 100%/);
    expect(doc.changedLook).toBe(true);
  });

  it("keeps a Color Overlay in Normal mode as the layer's overlay", async () => {
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 2,
        imageData: pixels(2, 2, BLUE),
        children: [
          {
            name: "Tinted",
            left: 0,
            top: 0,
            imageData: pixels(2, 2, RED),
            effects: { solidFill: [{ enabled: true, blendMode: "normal", color: { r: 10, g: 200, b: 30 }, opacity: 0.6 }] },
          },
        ],
      }),
    );
    expect(doc.layers[0].overlay).toEqual({ r: 10, g: 200, b: 30, opacity: 0.6 });
    expect(doc.notes).toEqual([]);
  });

  it("names a Color Overlay it can't keep, and every other layer style, and offers the file's own picture", async () => {
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 2,
        imageData: pixels(2, 2, BLUE),
        children: [
          {
            name: "Styled",
            left: 0,
            top: 0,
            imageData: pixels(2, 2, RED),
            effects: {
              solidFill: [{ enabled: true, blendMode: "multiply", color: { r: 10, g: 200, b: 30 }, opacity: 1 }],
              stroke: [{ enabled: true, size: { units: "Pixels", value: 3 }, color: { r: 0, g: 0, b: 0 } }],
              dropShadow: [{ enabled: false }],
            },
          },
        ],
      }),
    );
    expect(doc.layers[0].overlay).toBeNull();
    expect(doc.notes.map(englishFileText).join(" ")).toMatch(
      /Some layer styles aren't in Image Horse \(Color Overlay in multiply mode, Stroke\)\. They were dropped/,
    );
    expect(doc.changedLook).toBe(true);
  });

  it("opens a flat PSD, with no layer records at all, as one layer", async () => {
    // ag-psd cannot write a PSD with zero layers (it adds an unnamed one), but
    // Photoshop does, for a flattened image. So this one is built by hand.
    const doc = await readPsdDocument(flatPsd(3, 2, GREEN));
    expect(doc.layers).toHaveLength(1);
    expect(doc.layers[0].name).toBe("Background");
    expect(px(doc.layers[0].rgba, 3, 2, 1)).toEqual(GREEN);
  });

  it("keeps the file's own merged image as the composite", async () => {
    const doc = await readPsdDocument(
      craft({
        width: 2,
        height: 2,
        imageData: pixels(2, 2, RED),
        children: [{ name: "Only", left: 0, top: 0, imageData: pixels(2, 2, BLUE) }],
      }),
    );
    expect(doc.composite && px(doc.composite, 2, 0, 0)).toEqual(RED);
  });

  it("keeps an empty layer, so a file with layers always has one to restore", async () => {
    const doc = await readPsdDocument(
      handPsd({
        width: 2,
        height: 2,
        layers: [{ top: 0, left: 0, bottom: 0, right: 0, name: "Empty", channels: [] }],
      }),
    );
    expect(doc.layers.map((l) => l.name)).toEqual(["Empty"]);
    expect(doc.layers[0].rgba.length).toBe(2 * 2 * 4);
  });
});

describe("refusals read like a sentence, not a stack trace", () => {
  it("a PNG is not a PSD", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await expect(readPsdDocument(png)).rejects.toThrow(/^Not a Photoshop file/);
  });

  it("an empty file is not a PSD", async () => {
    await expect(readPsdDocument(new Uint8Array())).rejects.toThrow(/^Not a Photoshop file/);
  });

  it("a PSD cut off halfway says it couldn't be read", async () => {
    const whole = await writePsdDocument(threeLayers());
    await expect(readPsdDocument(whole.slice(0, 60))).rejects.toThrow(/^This PSD couldn't be read/);
  });

  it("refuses to write a layer that isn't the canvas size", async () => {
    const doc = threeLayers();
    doc.layers[1].rgba = new Uint8Array(8);
    await expect(writePsdDocument(doc)).rejects.toThrow(/is not 6×4/);
  });

  it("refuses a 32-bit PSD and says how to make a 16-bit copy", async () => {
    const err = await readPsdDocument(handPsd({ width: 2, height: 2, bits: 32 })).catch((e) => e);
    expect(err).toBeInstanceOf(PsdError);
    expect(err.message).toBe(
      "This PSD is 32-bit. Image Horse reads 8-bit and 16-bit PSDs: in Photoshop, Image › Mode › 16 Bits/Channel, then save a copy.",
    );
  });

  it("refuses more than 500 layers", async () => {
    const layers = Array.from({ length: 501 }, (_, i) => ({
      top: 0,
      left: 0,
      bottom: 0,
      right: 0,
      name: `L${i}`,
      channels: [],
    }));
    await expect(readPsdDocument(handPsd({ width: 2, height: 2, layers }))).rejects.toThrow(
      "This PSD has 501 layers. Image Horse opens up to 500.",
    );
  });

  it("refuses a canvas over 16,384 px a side", async () => {
    // The header alone: the structure pass reads no pixels, so the merged
    // image the header promises is never decoded.
    const bytes = handPsd({ width: 1, height: 1 });
    const view = new DataView(bytes.buffer);
    view.setUint32(18, 20000); // width
    await expect(readPsdDocument(bytes)).rejects.toThrow(/20000×1\. Image Horse opens up to 16,384 px a side/);
  });
});

describe("Night 2: masks, overlays, 16-bit, PSB", () => {
  it("writes a mask and a Color Overlay, and reads both back exactly", async () => {
    const doc = threeLayers();
    const mask = new Uint8Array(doc.width * doc.height).fill(255);
    mask.fill(0, 0, doc.width); // the top row hidden
    mask[doc.width + 1] = 77; // and one pixel part-way
    doc.layers[1].mask = mask;
    doc.layers[2].overlay = { r: 12, g: 34, b: 56, opacity: 0.4 };
    const back = await readPsdDocument(await writePsdDocument(doc));
    expect(back.layers[1].mask && [...back.layers[1].mask]).toEqual([...mask]);
    expect(back.layers[0].mask).toBeNull();
    expect(back.layers[2].overlay?.r).toBe(12);
    expect(back.layers[2].overlay?.g).toBe(34);
    expect(back.layers[2].overlay?.b).toBe(56);
    expect(back.layers[2].overlay?.opacity).toBeCloseTo(0.4, 2);
    expect(back.layers[1].overlay).toBeNull();
    expect(back.notes).toEqual([]);
  });

  it("refuses to write a mask that isn't the canvas size", async () => {
    const doc = threeLayers();
    doc.layers[0].mask = new Uint8Array(3);
    await expect(writePsdDocument(doc)).rejects.toThrow(/has a mask that is not/);
  });

  it("opens a 16-bit PSD as 8-bit, rounding each sample, and says so", async () => {
    // One 2×1 layer: an opaque pixel and a half-transparent one.
    const layer = {
      top: 0,
      left: 0,
      bottom: 1,
      right: 2,
      name: "Deep",
      channels: [
        { id: -1, data: be16([65535, 32896]) },
        { id: 0, data: be16([65535, 25700]) },
        { id: 1, data: be16([0, 25750]) },
        { id: 2, data: be16([257, 51400]) },
      ],
    };
    const fill = (v: number) => new Uint8Array(2).fill(v);
    const doc = await readPsdDocument(
      handPsd({ width: 2, height: 1, bits: 16, layers: [layer], merged: [fill(1), fill(2), fill(3)] }),
    );
    expect(px(doc.layers[0].rgba, 2, 0, 0)).toEqual([255, 0, 1, 255]);
    expect(px(doc.layers[0].rgba, 2, 1, 0)).toEqual([100, 100, 200, 128]);
    expect(px(doc.composite!, 2, 0, 0)).toEqual([1, 2, 3, 255]);
    expect(doc.notes.map(englishFileText).join(" ")).toMatch(/This PSD is 16-bit\. It was opened as 8-bit/);
  });

  it("opens a 16-bit PSD whose merged image has its own transparency, from its layers", async () => {
    // ag-psd 31.0.2 throws on this merged image; the layers still open.
    const layer = {
      top: 0,
      left: 0,
      bottom: 1,
      right: 1,
      name: "Only",
      channels: [
        { id: -1, data: be16([65535]) },
        { id: 0, data: be16([65535]) },
        { id: 1, data: be16([0]) },
        { id: 2, data: be16([0]) },
      ],
    };
    const doc = await readPsdDocument(
      handPsd({ width: 1, height: 1, bits: 16, channels: 4, mergedAlpha: true, layers: [layer] }),
    );
    expect(doc.layers.map((l) => l.name)).toEqual(["Only"]);
    expect(px(doc.layers[0].rgba, 1, 0, 0)).toEqual([255, 0, 0, 255]);
    expect(doc.composite).toBeNull();
  });

  it("opens a PSB (Photoshop's large document format) like a PSD", async () => {
    const psb = writePsdUint8Array(
      {
        width: 3,
        height: 2,
        imageData: pixels(3, 2, BLUE),
        children: [{ name: "Big", left: 0, top: 0, imageData: pixels(3, 2, RED) }],
      },
      { generateThumbnail: false, psb: true },
    );
    expect((psb[4] << 8) | psb[5]).toBe(2); // version 2: PSB
    const doc = await readPsdDocument(psb);
    expect(doc.layers.map((l) => l.name)).toEqual(["Big"]);
    expect(px(doc.layers[0].rgba, 3, 2, 1)).toEqual(RED);
    expect(px(doc.composite!, 3, 0, 0)).toEqual(BLUE);
  });

  it("budgets a 16-bit file at two bytes a sample, and a kept mask as a canvas plane", () => {
    const base: Psd = { width: 10, height: 10, children: [{ left: 0, top: 0, right: 10, bottom: 10 }] };
    const eight = psdBudget(base);
    const sixteen = psdBudget({ ...base, bitsPerChannel: 16 });
    // The merged image and the one layer, 400 bytes each at 8-bit, double.
    expect(sixteen.jsBytes - eight.jsBytes).toBe(400 + 400);
    const masked = psdBudget({
      ...base,
      children: [{ left: 0, top: 0, right: 10, bottom: 10, mask: { left: 0, top: 0, right: 10, bottom: 10 } }],
    });
    // The decoded mask (4 bytes a pixel) and its plane (1), in JS; the plane in the engine.
    expect(masked.jsBytes - eight.jsBytes).toBe(400 + 100);
    expect(masked.engineBytes - eight.engineBytes).toBe(100);
  });
});

describe("the memory budget", () => {
  /** A layer whose rectangle is `w`×`h` but whose channels carry no data. */
  const huge = (w: number, h: number, name: string, ids = [0, 1, 2]): HandLayer => ({
    top: 0,
    left: 0,
    bottom: h,
    right: w,
    name,
    channels: ids.map((id) => ({ id, data: new Uint8Array() })),
  });

  it("counts each layer's own rectangle, not just the canvas", () => {
    const psd = readPsd(
      handPsd({ width: 1, height: 1, layers: [huge(10_000, 10_000, "A"), huge(10_000, 10_000, "B")] }),
      { skipLayerImageData: true, skipCompositeImageData: true, useImageData: true },
    );
    const b = psdBudget(psd);
    expect(b.layers).toBe(2);
    // Two 10,000² rectangles at 4 bytes, the 1×1 merged image, three 1×1 planes.
    expect(b.jsBytes).toBe(2 * 10_000 * 10_000 * 4 + 4 + 3 * 4);
    expect(b.engineBytes).toBe(2 * 4);
  });

  it("refuses a 1×1 canvas holding three 10,000² layers before decoding any of them", async () => {
    // ~1.2 GB decoded, over the 1 GiB cap. The channels hold no pixels at
    // all, so a read that got as far as decoding would fail differently.
    // MB is decimal (#204): the cap is still 1 GiB of memory, which reads
    // 1,074 MB, and ~1.2 billion bytes read 1,201 MB.
    const bytes = handPsd({
      width: 1,
      height: 1,
      layers: [huge(10_000, 10_000, "A"), huge(10_000, 10_000, "B"), huge(10_000, 10_000, "C")],
    });
    await expect(readPsdDocument(bytes)).rejects.toThrow(
      /^This PSD is too large to open: 1×1, 3 layers, about 1,201 MB to open, and the limit is 1,074 MB\.$/,
    );
  });

  it("counts a CMYK layer at 9 bytes a pixel, which ag-psd's own limit does not check", () => {
    // ag-psd 31.0.2 refuses CMYK at the header (the next test), so this is
    // the budget alone, on the structure a CMYK read would give. 12,000² CMYK
    // is 1.3 GB at the peak (a 5-byte CMYKA buffer and the 4-byte RGBA one it
    // converts into). At 4 bytes it would have been 576 MB and passed.
    const psd = {
      width: 1,
      height: 1,
      colorMode: 4,
      children: [{ name: "Ink", top: 0, left: 0, bottom: 12_000, right: 12_000 }],
    } as unknown as Psd;
    expect(psdBudget(psd).jsBytes).toBe(12_000 * 12_000 * 9 + 1 * (4 + 5) + 2 * 4);
  });

  it("counts decoded patterns, the document's and each layer's, at 4 bytes a pixel", () => {
    // ag-psd keeps every pattern it decoded on the object that held it, so they
    // are all alive when the planes are allocated. 16,000×12,500 is 800 MB:
    // under the decoder's limit on its own, over the 1 GiB cap with the rest.
    const pattern = (w: number, h: number) => ({ name: "P", id: "p", x: 0, y: 0, bounds: { x: 0, y: 0, w, h }, data: new Uint8Array() });
    const psd = {
      width: 5000,
      height: 5000,
      patterns: [pattern(16_000, 12_500)],
      children: [{ name: "Photo", top: 0, left: 0, bottom: 5000, right: 5000, patterns: [pattern(10, 10)] }],
    } as unknown as Psd;
    const canvas = 5000 * 5000;
    // Merged image + the document's pattern + the layer + its pattern, then two planes.
    expect(psdBudget(psd).jsBytes).toBe(canvas * 4 + 16_000 * 12_500 * 4 + canvas * 4 + 10 * 10 * 4 + 2 * canvas * 4);
    expect(Math.max(psdBudget(psd).jsBytes, psdBudget(psd).engineBytes)).toBeGreaterThan(1024 ** 3);
  });

  it("refuses a CMYK file before ag-psd reads it, and says how to make an RGB copy", async () => {
    // Even one whose layer is far over the cap: refused by color mode, with
    // nothing decoded.
    const bytes = handPsd({
      width: 1,
      height: 1,
      colorMode: 4,
      channels: 4,
      layers: [huge(12_000, 12_000, "Ink", [0, 1, 2, 3])],
    });
    await expect(readPsdDocument(bytes)).rejects.toThrow(
      "This PSD is CMYK. Image Horse reads RGB and grayscale PSDs: in Photoshop, Image › Mode › RGB Color, then save a copy.",
    );
  });

  it("opens a small grayscale file, converted to RGB, and says so", async () => {
    const doc = await readPsdDocument(
      handPsd({
        width: 2,
        height: 2,
        colorMode: 1,
        channels: 1,
        layers: [
          {
            top: 0,
            left: 0,
            bottom: 2,
            right: 2,
            name: "Gray",
            channels: [0, -1].map((id) => ({ id, data: new Uint8Array(4).fill(id === 0 ? 100 : 255) })),
          },
        ],
        merged: [new Uint8Array(4).fill(100)],
      }),
    );
    expect(doc.layers.map((l) => l.name)).toEqual(["Gray"]);
    expect(px(doc.layers[0].rgba, 2, 1, 1)).toEqual([100, 100, 100, 255]);
    expect(englishFileText(doc.notes[0]!)).toBe("This PSD is grayscale. It was converted to RGB, so colors may shift.");
  });

  it("skips a pattern block over the cap instead of allocating it, and still opens", async () => {
    // ag-psd decodes pattern blocks even in the structure pass. Over the
    // decoder's limit it skips the block (throwForMissingFeatures stays off).
    const side = 64;
    const bytes = craft({
      width: 2,
      height: 2,
      imageData: pixels(2, 2, BLUE),
      children: [{ name: "Only", left: 0, top: 0, imageData: pixels(2, 2, BLUE) }],
      patterns: [
        {
          name: "Big",
          id: "pattern-big",
          x: 0,
          y: 0,
          bounds: { x: 0, y: 0, w: side, h: side },
          data: plane(side, side, RED),
        },
      ],
    });
    // 64² × 4 = 16 KB of pattern; the rest of the file needs well under 1 KB.
    const doc = await readPsdDocument(bytes, { memoryCap: 4096 });
    expect(doc.layers.map((l) => l.name)).toEqual(["Only"]);
  });
});

describe("isPsdFile", () => {
  it("goes by extension, whatever the type says", () => {
    expect(isPsdFile({ name: "poster.PSD", type: "" })).toBe(true);
    expect(isPsdFile({ name: "poster.psd", type: "image/png" })).toBe(true);
  });

  it("knows the types browsers give a .psd", () => {
    expect(isPsdFile({ name: "download", type: "image/vnd.adobe.photoshop" })).toBe(true);
    expect(isPsdFile({ name: "download", type: "application/x-photoshop" })).toBe(true);
  });

  it("knows a PSB, Photoshop's large document format, by its extension", () => {
    expect(isPsdFile({ name: "poster.PSB" })).toBe(true);
    expect(isPsdFile({ name: "poster.psb.png" })).toBe(false);
  });

  it("is not fooled by a name that only contains psd", () => {
    expect(isPsdFile({ name: "psd-notes.png", type: "image/png" })).toBe(false);
  });
});
