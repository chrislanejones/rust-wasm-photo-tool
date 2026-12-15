// .ihorse manifest: what a project may say, and what a crafted one may not.
// The text fixture is the ENGINE's own JSON (textBoxSurvivesReload.test.ts
// explains why a fixture typed from the app's interface would be blind).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";
import { stripLiveAnnotations } from "@/lib/editPersistence";
import {
  IHORSE_FORMAT,
  IHORSE_MIMETYPE,
  IhorseError,
  parseManifest,
  projectPrivacyNotes,
  type IhorseManifest,
} from "./format";
import { readIhorse } from "./read";
import { maskToRgba } from "./write";

const FIXTURES = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../tests/fixtures/oplog");
const ENGINE_TEXTS = stripLiveAnnotations(
  JSON.parse(readFileSync(resolve(FIXTURES, "v8-engine-text-annotations.json"), "utf8")).engineJson,
);
const ARCHIVE_SHAPES = JSON.parse(readFileSync(resolve(FIXTURES, "v8-archive-edit-record.json"), "utf8")).shapes;

function manifest(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    format: IHORSE_FORMAT,
    version: 1,
    minReaderVersion: 1,
    generator: "Image Horse",
    savedAt: "2026-12-15T00:00:00.000Z",
    name: "Trip",
    width: 40,
    height: 30,
    activeLayer: 1,
    layers: [
      { name: "Canvas", kind: "canvas", visible: true, opacity: 1, pixels: "layers/0.png", texts: [], shapes: [] },
      {
        name: "Notes",
        kind: "content",
        visible: true,
        opacity: 0.5,
        pixels: "layers/1.png",
        mask: "masks/1.png",
        overlay: { color: "#FF8800", opacity: 0.4 },
        texts: ENGINE_TEXTS,
        shapes: ARCHIVE_SHAPES,
      },
    ],
    ...over,
  };
}
const parse = (over: Record<string, unknown> = {}) => parseManifest(JSON.stringify(manifest(over)));

describe("parseManifest", () => {
  it("keeps every field of the engine's own text and shape JSON", () => {
    const m = parse();
    expect(m.layers[1].texts).toEqual(ENGINE_TEXTS);
    expect(m.layers[1].shapes).toEqual(ARCHIVE_SHAPES);
    expect(ENGINE_TEXTS.length).toBeGreaterThan(0);
    expect(ARCHIVE_SHAPES.length).toBeGreaterThan(0);
  });

  it("keeps layer order, kind, mask, overlay and the active layer", () => {
    const m = parse();
    expect(m.layers.map((l) => [l.name, l.kind, l.opacity])).toEqual([
      ["Canvas", "canvas", 1],
      ["Notes", "content", 0.5],
    ]);
    expect(m.layers[1].mask).toBe("masks/1.png");
    expect(m.layers[1].overlay).toEqual({ color: "#ff8800", opacity: 0.4 });
    expect(m.activeLayer).toBe(1);
  });

  it.each([
    ["not JSON", "{", /damaged/],
    ["another format", JSON.stringify(manifest({ format: "something-else" })), /not an Image Horse project/],
    ["a newer reader", JSON.stringify(manifest({ minReaderVersion: 2 })), /newer version/],
    ["a zero width", JSON.stringify(manifest({ width: 0 })), /canvas size/],
    ["a fractional height", JSON.stringify(manifest({ height: 10.5 })), /canvas size/],
    ["a huge canvas", JSON.stringify(manifest({ width: 20000 })), /canvas size/],
    ["no layers", JSON.stringify(manifest({ layers: [] })), /no layers/],
  ])("refuses %s with a sentence", (_what, raw, msg) => {
    expect(() => parseManifest(raw)).toThrow(IhorseError);
    expect(() => parseManifest(raw)).toThrow(msg);
  });

  it("ignores fields it does not know (a newer writer's additions)", () => {
    const m = parse({ version: 3, minReaderVersion: 1, somethingNew: { a: 1 } });
    expect(m.version).toBe(3);
    expect(m.layers).toHaveLength(2);
  });

  it("refuses a layer path that leaves the archive", () => {
    const bad = manifest();
    (bad.layers as Array<Record<string, unknown>>)[0].pixels = "../evil.png";
    expect(() => parseManifest(JSON.stringify(bad))).toThrow(/no pixels/);
    (bad.layers as Array<Record<string, unknown>>)[0].pixels = "/abs.png";
    expect(() => parseManifest(JSON.stringify(bad))).toThrow(/no pixels/);
  });

  it("drops crafted objects instead of passing them to the engine", () => {
    const m = parse({
      layers: [
        {
          name: "x",
          pixels: "layers/0.png",
          opacity: 7,
          texts: [
            { text: "ok", x: 1, y: 2, font_size: 20, r: 0, g: 0, b: 0, rotation_deg: 0, evil: { $: 1 } },
            { text: "no position", font_size: 20, r: 0, g: 0, b: 0, rotation_deg: 0 },
            "not an object",
          ],
          shapes: [
            { kind: 4, x0: 0, y0: 0, x1: 1, y1: 1, r: 0, g: 0, b: 0, stroke_width: 2, arrow_style: 0 },
            { kind: 6, x0: 0, y0: 0, x1: 1, y1: 1, r: 0, g: 0, b: 0, stroke_width: 2, arrow_style: 0, points: [[0, "a"]] },
          ],
          overlay: { color: "red", opacity: 1 },
        },
      ],
      activeLayer: 9,
    });
    const l = m.layers[0];
    expect(l.opacity).toBe(1);
    expect(l.texts).toHaveLength(1);
    expect(l.texts[0]).not.toHaveProperty("evil");
    expect(l.texts[0].bold).toBe(false);
    expect(l.shapes).toHaveLength(1);
    expect(l.overlay).toBeUndefined();
    expect(m.activeLayer).toBe(0);
  });
});

describe("projectPrivacyNotes", () => {
  const layer = (over: Partial<IhorseManifest["layers"][number]>) => ({
    name: "L", kind: "content" as const, visible: true, opacity: 1, pixels: "layers/0.png", texts: [], shapes: [], ...over,
  });
  it("is empty for a plain document", () => {
    expect(projectPrivacyNotes({ layers: [layer({})] })).toEqual([]);
  });
  it("names hidden layers, invisible layers and masks", () => {
    const notes = projectPrivacyNotes({
      layers: [layer({ visible: false }), layer({ visible: false }), layer({ opacity: 0 }), layer({ mask: "masks/3.png" })],
    });
    expect(notes).toEqual([
      "2 hidden layers",
      "1 layer at 0% opacity",
      "1 mask (what a mask hides is still in the file)",
    ]);
  });
});

describe("readIhorse", () => {
  async function zipOf(files: Record<string, string | Uint8Array>): Promise<Blob> {
    const zip = new JSZip();
    for (const [k, v] of Object.entries(files)) zip.file(k, v);
    return zip.generateAsync({ type: "blob" });
  }

  it("reads the manifest and hands out each image", async () => {
    const file = await zipOf({
      mimetype: IHORSE_MIMETYPE,
      "project.json": JSON.stringify(manifest()),
      "layers/0.png": new Uint8Array([1]),
      "layers/1.png": new Uint8Array([2]),
      "masks/1.png": new Uint8Array([3]),
      "mergedimage.png": new Uint8Array([4]),
    });
    const p = await readIhorse(file);
    expect(p.manifest.name).toBe("Trip");
    expect([...(await p.layerPng(1))]).toEqual([2]);
    expect(await p.maskPng(0)).toBeNull();
    expect([...(await p.maskPng(1))!]).toEqual([3]);
    expect([...(await p.mergedPng())]).toEqual([4]);
    expect(await p.thumbnailPng()).toBeNull();
  });

  it("says when the file is not a project", async () => {
    await expect(readIhorse(new Blob(["not a zip"]))).rejects.toThrow(/not an Image Horse project/);
    await expect(readIhorse(await zipOf({ mimetype: "image/openraster" }))).rejects.toThrow(
      /not an Image Horse project/,
    );
    await expect(readIhorse(await zipOf({ mimetype: IHORSE_MIMETYPE }))).rejects.toThrow(/missing its manifest/);
  });

  it("says which part is missing", async () => {
    const p = await readIhorse(
      await zipOf({ mimetype: IHORSE_MIMETYPE, "project.json": JSON.stringify(manifest()) }),
    );
    await expect(p.layerPng(0)).rejects.toThrow(/pixels of layer 1/);
  });
});

describe("maskToRgba", () => {
  it("puts the mask in R, G and B, opaque", () => {
    expect([...maskToRgba(new Uint8Array([0, 128, 255]))]).toEqual([
      0, 0, 0, 255, 128, 128, 128, 255, 255, 255, 255, 255,
    ]);
  });
});
