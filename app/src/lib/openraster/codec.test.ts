// @vitest-environment jsdom
// The .ora codec through the BUILT engine's PNG encoder and decoder (the ones
// the app hands it), with DOMParser from jsdom for stack.xml.
//
// Red before 12-16-2026: .ora export went through `get_layer_png`, the raw
// pixels, so a layer's mask and Color Overlay were lost in the file, and
// import had nowhere to put them back.
import { englishFileText } from "@/lib/fileMessage";
import * as fs from "node:fs";
import * as path from "node:path";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { bakeLayerStyle, type LayeredDocument } from "@/lib/layered/document";
import { decodeOra, encodeOra, thumbnailOf, type PngDecode, type PngEncode } from "./codec";
import { isOraFile, OraError } from "./format";

const WASM = path.resolve(__dirname, "../../../..", "pkg/stamp_tool_bg.wasm");

interface Engine {
  load_image(px: Uint8Array): void;
  active_layer_id(): number;
  add_layer_mask(id: number): boolean;
  restore_layer_mask(index: number, mask: Uint8Array): boolean;
  set_layer_color_overlay(id: number, r: number, g: number, b: number, opacity: number): boolean;
  get_image_data(): Uint8Array;
  free(): void;
}
interface Wasm {
  initSync(o: { module: Uint8Array }): void;
  ImageHorseTool: new (w: number, h: number) => Engine;
  decode_png_to_rgba(png: Uint8Array): { width: number; height: number; rgba: Uint8Array; free(): void };
  encode_png_pixels(px: Uint8Array, w: number, h: number): Uint8Array;
}

if (!fs.existsSync(WASM)) {
  throw new Error("pkg/stamp_tool_bg.wasm is missing — run `pnpm run build:wasm` first.");
}
const wasm = (await import("stamp_tool")) as unknown as Wasm;
wasm.initSync({ module: fs.readFileSync(WASM) });

const encode: PngEncode = (rgba, w, h) => wasm.encode_png_pixels(rgba, w, h);
const decode: PngDecode = async (png) => {
  const d = wasm.decode_png_to_rgba(png);
  const out = { rgba: new Uint8Array(d.rgba), w: d.width, h: d.height };
  d.free();
  return out;
};

const W = 12;
const H = 8;
const plane = W * H;

function pixels(seed: number, alphaHoles = false): Uint8Array {
  const px = new Uint8Array(plane * 4);
  for (let i = 0; i < plane; i++) {
    px.set([(i * 13 + seed) & 0xff, (i * 7 + seed * 3) & 0xff, (200 - i + seed) & 0xff, alphaHoles && i % 5 === 0 ? 0 : 255], i * 4);
  }
  return px;
}

const ramp = () => Uint8Array.from({ length: plane }, (_, i) => (i * 11) & 0xff);

/** Bottom: plain. Middle: a mask. Top: a mask and a Color Overlay, half see-through. */
function doc(): LayeredDocument {
  return {
    width: W,
    height: H,
    layers: [
      { name: "Background", visible: true, opacity: 1, rgba: pixels(1) },
      { name: "Masked", visible: false, opacity: 0.5, rgba: pixels(2, true), mask: ramp() },
      {
        name: "Styled <&>",
        visible: true,
        opacity: 0.75,
        rgba: pixels(3, true),
        mask: ramp().reverse(),
        overlay: { r: 239, g: 68, b: 68, opacity: 0.4 },
      },
    ],
    activeIndex: 1,
    composite: pixels(9),
    notes: [],
  };
}

/** jsdom's Blob has no `arrayBuffer()`; its FileReader does the job. */
function bytesOf(blob: Blob): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(blob);
  });
}

async function zipOf(files: Record<string, string | Uint8Array>): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const [name, body] of Object.entries(files)) zip.file(name, body);
  return zip.generateAsync({ type: "uint8array" });
}

describe("OpenRaster codec", () => {
  it("round-trips every layer with its mask, its Color Overlay, the active layer and the merged image", async () => {
    const original = doc();
    const back = await decodeOra(await bytesOf(await encodeOra(original, encode)), decode);
    expect(back.width).toBe(W);
    expect(back.height).toBe(H);
    expect(back.activeIndex).toBe(1);
    expect(back.notes).toEqual([]);
    expect(back.composite).toEqual(original.composite);
    expect(back.layers.map((l) => [l.name, l.visible, l.opacity])).toEqual(
      original.layers.map((l) => [l.name, l.visible, l.opacity]),
    );
    back.layers.forEach((l, i) => {
      const o = original.layers[i];
      expect(l.rgba, `${o.name}: the pixels before any style`).toEqual(o.rgba);
      expect(l.mask ?? null, `${o.name}: the mask`).toEqual(o.mask ?? null);
      expect(l.overlay ?? null, `${o.name}: the overlay`).toEqual(o.overlay ?? null);
    });
  });

  it("writes each layer as it looks for other editors, top-first, and the unstyled pixels beside it", async () => {
    const original = doc();
    const zip = await JSZip.loadAsync(await bytesOf(await encodeOra(original, encode)));
    expect(Object.keys(zip.files)[0], "mimetype first").toBe("mimetype");
    expect(await zip.file("mimetype")!.async("string")).toBe("image/openraster");
    const xml = await zip.file("stack.xml")!.async("string");
    const names = [...xml.matchAll(/<layer name="([^"]*)"/g)].map((m) => m[1]);
    expect(names, "top-first, escaped").toEqual(["Styled &lt;&amp;&gt;", "Masked", "Background"]);
    expect(xml).toContain('imagehorse:overlay="#ef4444" imagehorse:overlay-opacity="0.400"');
    expect(xml.match(/imagehorse:raw=/g)).toHaveLength(2);
    expect(xml).not.toMatch(/name="Background"[^>]*imagehorse:raw/);

    for (const i of [0, 1, 2]) {
      const { rgba } = await decode(await zip.file(`data/layer${i}.png`)!.async("uint8array"));
      expect(rgba, `layer ${i}'s src is drawn with its style`).toEqual(bakeLayerStyle(original.layers[i], plane));
    }
    const thumb = await decode(await zip.file("Thumbnails/thumbnail.png")!.async("uint8array"));
    expect([thumb.w, thumb.h]).toEqual([W, H]);
  });

  it("draws a style exactly as the engine does", () => {
    const t = new wasm.ImageHorseTool(W, H);
    const rgba = pixels(5, true);
    t.load_image(rgba);
    const id = t.active_layer_id();
    expect(t.add_layer_mask(id)).toBe(true);
    const mask = ramp();
    expect(t.restore_layer_mask(0, mask)).toBe(true);
    expect(t.set_layer_color_overlay(id, 10, 200, 90, 0.37)).toBe(true);
    const engine = t.get_image_data();
    t.free();
    const ours = bakeLayerStyle(
      { name: "x", visible: true, opacity: 1, rgba, mask, overlay: { r: 10, g: 200, b: 90, opacity: 0.37 } },
      plane,
    );
    // The composite of a lone opaque-canvas layer: equal wherever alpha is.
    for (let i = 0; i < plane; i++) {
      if (engine[i * 4 + 3] === 0) continue;
      expect([...ours.subarray(i * 4, i * 4 + 4)], `pixel ${i}`).toEqual([...engine.subarray(i * 4, i * 4 + 4)]);
    }
  });

  it("opens another editor's file: offsets placed, a missing layer, a blend mode and a group named", async () => {
    const small = new Uint8Array(4 * 2 * 4).fill(200);
    const bytes = await zipOf({
      mimetype: "image/openraster",
      "stack.xml": `<?xml version="1.0"?><image w="${W}" h="${H}"><stack>
        <stack name="Group"><layer name="In group" src="data/g.png"/></stack>
        <layer name="Gone" src="data/missing.png"/>
        <layer name="Multiply" src="data/small.png" x="9" y="-1" composite-op="svg:multiply"/>
        <layer name="Bottom" src="data/bottom.png" opacity="abc" visibility="hidden"/>
      </stack></image>`,
      "data/small.png": encode(small, 4, 2),
      "data/bottom.png": encode(pixels(4), W, H),
    });
    const d = await decodeOra(bytes, decode);
    expect(d.layers.map((l) => [l.name, l.visible, l.opacity])).toEqual([
      ["Bottom", false, 1],
      ["Multiply", true, 1],
    ]);
    expect(d.activeIndex).toBeNull();
    expect(d.composite, "no mergedimage.png: compose it yourself").toBeNull();
    const placed = d.layers[1].rgba;
    const at = (x: number, y: number) => placed[(y * W + x) * 4 + 3];
    expect([at(9, 0), at(11, 0), at(8, 0), at(9, 1)], "row -1 clipped, x 9..11 kept").toEqual([200, 200, 0, 0]);
    expect(d.notes.map(englishFileText).join(" ")).toMatch(/1 layer could not be read/);
    expect(d.notes.map(englishFileText).join(" ")).toMatch(/1 layer lost its blend mode/);
    expect(d.notes.map(englishFileText).join(" ")).toMatch(/1 layer group was left out/);
    expect(d.changedLook).toBe(true);
  });

  it("keeps a layer as it looks when its editable style can't be read back", async () => {
    const zip = await JSZip.loadAsync(await bytesOf(await encodeOra(doc(), encode)));
    zip.remove("data/layer2-mask.png");
    const d = await decodeOra(await zip.generateAsync({ type: "uint8array" }), decode);
    const top = d.layers[2];
    expect(top.rgba, "the styled src, not pixels the mask hid").toEqual(bakeLayerStyle(doc().layers[2], plane));
    expect(top.mask ?? null).toBeNull();
    expect(top.overlay ?? null).toBeNull();
    expect(d.layers[1].mask, "the other layer's style is untouched").toEqual(ramp());
    expect(d.notes.map(englishFileText).join(" ")).toMatch(/1 layer came in as it looks/);
  });

  it("reads a PNG's size from its header and never decodes one that can't fit (CodeRabbit on #648)", async () => {
    // A header that claims a size, and no pixels behind it: decoding it is the
    // allocation the check exists to prevent.
    const claim = (w: number, h: number) => {
      const b = new Uint8Array(33);
      b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
      new DataView(b.buffer).setUint32(16, w);
      new DataView(b.buffer).setUint32(20, h);
      return b;
    };
    const decoded: number[] = [];
    const spy: PngDecode = async (png) => {
      decoded.push(png.length);
      return decode(png);
    };
    const real = encode(pixels(6), W, H);
    const d = await decodeOra(
      await zipOf({
        mimetype: "image/openraster",
        "stack.xml": `<image w="${W}" h="${H}"><stack>
          <layer name="Huge" src="huge.png"/>
          <layer name="Raw too big" src="real.png" imagehorse:raw="huge-raw.png" xmlns:imagehorse="x"/>
        </stack></image>`,
        "huge.png": claim(20000, 20000),
        "huge-raw.png": claim(16384, 16384),
        "real.png": real,
      }),
      spy,
    );
    expect(decoded, "only the real PNG was decoded").toEqual([real.length]);
    expect(d.layers.map((l) => l.name)).toEqual(["Raw too big"]);
    expect(d.layers[0].rgba, "its style can't be read: the layer as it looks").toEqual(pixels(6));
    expect(d.notes.map(englishFileText).join(" ")).toMatch(/1 layer could not be read/);

    // Each within the side limit, together past the memory cap: refused before any decode.
    const many = await zipOf({
      mimetype: "image/openraster",
      "stack.xml": `<image w="${W}" h="${H}"><stack><layer name="a" src="a.png"/></stack></image>`,
      "a.png": claim(16384, 16384),
    });
    decoded.length = 0;
    await expect(decodeOra(many, spy)).rejects.toThrow(/too large to open here/);
    expect(decoded).toEqual([]);
  });

  it("an overlay attribute that doesn't parse opens the layer as it looks, not half-styled", async () => {
    const zip = await JSZip.loadAsync(await bytesOf(await encodeOra(doc(), encode)));
    const xml = (await zip.file("stack.xml")!.async("string")).replace('imagehorse:overlay="#ef4444"', 'imagehorse:overlay="#zzzzzz"');
    zip.file("stack.xml", xml);
    const d = await decodeOra(await zip.generateAsync({ type: "uint8array" }), decode);
    expect(d.layers[2].rgba).toEqual(bakeLayerStyle(doc().layers[2], plane));
    expect(d.layers[2].mask ?? null).toBeNull();
    expect(d.notes.map(englishFileText).join(" ")).toMatch(/1 layer came in as it looks/);

    const bad = (await zip.file("stack.xml")!.async("string"))
      .replace('imagehorse:overlay="#zzzzzz"', 'imagehorse:overlay="#ef4444"')
      .replace('imagehorse:overlay-opacity="0.400"', 'imagehorse:overlay-opacity="1.5"');
    zip.file("stack.xml", bad);
    const e = await decodeOra(await zip.generateAsync({ type: "uint8array" }), decode);
    expect(e.layers[2].overlay ?? null, "an opacity past 1 is not clamped into a style").toBeNull();
    expect(e.notes.map(englishFileText).join(" ")).toMatch(/1 layer came in as it looks/);
  });

  it.each([
    ["an empty", ""],
    ["a whitespace-only", "  "],
  ])("%s overlay opacity is broken, not a fully transparent overlay (CodeRabbit on #648)", async (_, value) => {
    const zip = await JSZip.loadAsync(await bytesOf(await encodeOra(doc(), encode)));
    const xml = (await zip.file("stack.xml")!.async("string")).replace(
      'imagehorse:overlay-opacity="0.400"',
      `imagehorse:overlay-opacity="${value}"`,
    );
    zip.file("stack.xml", xml);
    const d = await decodeOra(await zip.generateAsync({ type: "uint8array" }), decode);
    // `Number("")` is 0: read that way, the layer would open with an editable
    // overlay at 0 and its raw pixels, losing the red it is drawn with.
    expect(d.layers[2].overlay ?? null).toBeNull();
    expect(d.layers[2].overlayOpacity ?? null).toBeNull();
    expect(d.layers[2].rgba).toEqual(bakeLayerStyle(doc().layers[2], plane));
    expect(d.notes.map(englishFileText).join(" ")).toMatch(/1 layer came in as it looks/);
  });

  it("refuses what is not a .ora, in words", async () => {
    await expect(decodeOra(new TextEncoder().encode("not a zip"), decode)).rejects.toThrow(OraError);
    await expect(decodeOra(await zipOf({ mimetype: "image/png" }), decode)).rejects.toThrow(/its type is "image\/png"/);
    await expect(decodeOra(await zipOf({ mimetype: "image/openraster" }), decode)).rejects.toThrow(/no stack.xml/);
    const huge = await zipOf({
      mimetype: "image/openraster",
      "stack.xml": `<image w="20000" h="10"><stack><layer name="a" src="a.png"/></stack></image>`,
    });
    await expect(decodeOra(huge, decode)).rejects.toThrow(/up to 16,384 px a side/);
  });

  it("knows a .ora by name or type", () => {
    expect(isOraFile({ name: "Art.ORA", type: "" })).toBe(true);
    expect(isOraFile({ name: "art", type: "image/openraster" })).toBe(true);
    expect(isOraFile({ name: "art.png", type: "image/png" })).toBe(false);
  });

  it("shrinks the thumbnail to 256 on the long side, transparent stays transparent", () => {
    const big = new Uint8Array(512 * 128 * 4);
    for (let i = 0; i < 512 * 128; i++) if (i % 2) big.set([255, 0, 0, 255], i * 4);
    const t = thumbnailOf(big, 512, 128);
    expect([t.w, t.h]).toEqual([256, 64]);
    expect([...t.rgba.subarray(0, 4)], "red at half alpha, not darkened").toEqual([255, 0, 0, 128]);
  });
});
