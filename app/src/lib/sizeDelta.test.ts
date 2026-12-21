import { describe, expect, it } from "vitest";
import { autoCompressedPatch, savedFileSize, sizeDeltaPercent } from "./sizeDelta";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";

describe("sizeDeltaPercent", () => {
  it("measures against the upload, not the previous file", () => {
    // Upload 1 MB → compressed to 300 KB → compressed again to 200 KB. The
    // badge must read 80%, not the 33% a second run measured against 300 KB.
    expect(sizeDeltaPercent({ originalByteSize: 1_000_000, byteSize: 200_000 })).toBe(80);
  });

  it("is signed: a file that grew reads negative", () => {
    expect(sizeDeltaPercent({ originalByteSize: 100, byteSize: 250 })).toBe(-150);
  });

  it("is null when either size is unknown", () => {
    expect(sizeDeltaPercent({ originalByteSize: 0, byteSize: 10 })).toBeNull();
    expect(sizeDeltaPercent({ originalByteSize: 10, byteSize: 0 })).toBeNull();
  });
});

describe("autoCompressedPatch", () => {
  const photo = { mimeType: "image/jpeg" } as PhotoEntry;
  const thumb = new Blob();

  it("records what was written: dims, MIME and quality", () => {
    const file = new File([new Uint8Array(5)], "a.webp", { type: "image/webp" });
    expect(
      autoCompressedPatch(photo, file, "k", thumb, { width: 1920, height: 1080, quality: 63 }),
    ).toMatchObject({
      originalKey: "k",
      byteSize: 5,
      mimeType: "image/webp",
      origWidth: 1920,
      origHeight: 1080,
      workingWidth: 1920,
      workingHeight: 1080,
      encodeQuality: 63,
    });
  });

  it("drops the quality for a lossless PNG fallback", () => {
    const file = new File([new Uint8Array(5)], "a.png", { type: "image/png" });
    expect(
      autoCompressedPatch(photo, file, "k", thumb, { width: 1, height: 1, quality: 70 }).encodeQuality,
    ).toBeUndefined();
  });
});

describe("savedFileSize", () => {
  const photo = { byteSize: 15_000, originalByteSize: 20_000, originalKey: "k", uploadKey: "k", workingWidth: 600, workingHeight: 400 };
  const same = { width: 600, height: 400 };

  it("is the saved file while that file is the picture", () => {
    expect(savedFileSize(photo, same, false)).toBe(15_000);
    expect(savedFileSize(photo, same, true)).toBe(15_000);
    // A PNG with clear margins measures smaller than its file from the start.
    expect(savedFileSize(photo, { width: 500, height: 300 }, false)).toBe(15_000);
  });

  it("is unknown once the picture has another size: a cut, a crop, an undone resize", () => {
    expect(savedFileSize(photo, { width: 1200, height: 800 }, true)).toBeNull();
  });

  it("is never a new canvas's blank page, until the drawing is saved", () => {
    const canvas = { ...photo, byteSize: 349, originalByteSize: 0 };
    expect(savedFileSize(canvas, same, false)).toBe(349);
    expect(savedFileSize(canvas, same, true)).toBeNull();
    expect(savedFileSize({ ...canvas, byteSize: 2_000, originalKey: "saved" }, same, true)).toBe(2_000);
  });
});
