import { describe, expect, it } from "vitest";
import { encodeUnder, kb, resizeTarget, resolveFormat, underBytes } from "./batchResize";

describe("resizeTarget", () => {
  it("scales a wide photo to the width", () => {
    expect(resizeTarget(4000, 3000, { fit: "width", size: 1600 })).toEqual({ width: 1600, height: 1200 });
  });

  it("scales a tall photo by its long edge", () => {
    expect(resizeTarget(3000, 4000, { fit: "long", size: 1600 })).toEqual({ width: 1200, height: 1600 });
  });

  it("never upscales", () => {
    expect(resizeTarget(1200, 800, { fit: "width", size: 1600 })).toEqual({ width: 1200, height: 800 });
  });

  it("Keep leaves the size alone", () => {
    expect(resizeTarget(4000, 3000, { fit: "width", size: null })).toEqual({ width: 4000, height: 3000 });
  });
});

describe("resolveFormat", () => {
  it("Keep writes the photo's own format, JPEG when unknown", () => {
    expect(resolveFormat({ format: "keep" }, "png")).toBe("png");
    expect(resolveFormat({ format: "keep" }, null)).toBe("jpeg");
    expect(resolveFormat({ format: "webp" }, "png")).toBe("webp");
  });
});

describe("encodeUnder", () => {
  // A fake encoder whose size grows with quality: q × 10 bytes.
  const fake = async (q: number) => new Blob([new Uint8Array(q * 10)]);

  it("keeps the asked quality when it already fits", async () => {
    const r = await encodeUnder(fake, 80, 1000);
    expect(r).toMatchObject({ quality: 80, fits: true, encodes: 1 });
  });

  it("finds the highest quality under the target", async () => {
    const r = await encodeUnder(fake, 80, 455);
    expect(r.quality).toBe(45);
    expect(r.blob.size).toBe(450);
    expect(r.fits).toBe(true);
    expect(r.encodes).toBeLessThanOrEqual(8);
  });

  it("says when nothing fits and returns the smallest tried", async () => {
    const r = await encodeUnder(fake, 80, 50);
    expect(r.fits).toBe(false);
    expect(r.quality).toBe(10);
  });

  it("with no target encodes once", async () => {
    const r = await encodeUnder(fake, 70, null);
    expect(r).toMatchObject({ quality: 70, fits: true, encodes: 1 });
  });

  it("a file exactly at the target fits", async () => {
    const r = await encodeUnder(fake, 80, 450);
    expect(r).toMatchObject({ quality: 45, fits: true });
    expect(r.blob.size).toBe(450);
  });

  it("one byte over the target does not fit", async () => {
    const r = await encodeUnder(fake, 80, 449);
    expect(r.quality).toBe(44);
    expect(r.blob.size).toBe(440);
    // And at the asked quality: 800 bytes against a 799-byte target searches.
    const at = await encodeUnder(fake, 80, 799);
    expect(at.quality).toBe(79);
  });

  it("never encodes above the asked quality, even with room to spare", async () => {
    const asked: number[] = [];
    const r = await encodeUnder(async (q) => (asked.push(q), fake(q)), 60, 1_000_000);
    expect(r).toMatchObject({ quality: 60, fits: true, encodes: 1 });
    expect(Math.max(...asked)).toBe(60);
  });

  it("never goes below the floor; a miss at the floor says so", async () => {
    const asked: number[] = [];
    const r = await encodeUnder(async (q) => (asked.push(q), fake(q)), 80, 99);
    expect(r).toMatchObject({ quality: 10, fits: false });
    expect(r.blob.size).toBe(100);
    expect(Math.min(...asked)).toBe(10);
  });

  it("measures the final file: metadata that pushes a candidate over loses", async () => {
    // 64 bytes of camera info written after every encode.
    const withMeta = async (q: number) => new Blob([await fake(q), new Uint8Array(64)]);
    // Without the metadata Q45 (450 B) would fit 455; with it Q39 (390+64) does.
    const r = await encodeUnder(withMeta, 80, 455);
    expect(r.quality).toBe(39);
    expect(r.blob.size).toBe(454);
    expect(r.fits).toBe(true);
  });
});

// #204 (Chris, 12-16): KB means 1,000 bytes, everywhere — Batch included.
describe("Batch's Under N KB is decimal", () => {
  it("Under 150 is 150,000 bytes, and no target is no target", () => {
    expect(underBytes({ underKB: 150 })).toBe(150_000);
    expect(underBytes({ underKB: 1 })).toBe(1_000);
    expect(underBytes({ underKB: null })).toBeNull();
  });

  it("kb labels KB with a thousands separator, rounded up like Export's", () => {
    expect(kb(1_240_000)).toBe("1,240 KB");
    expect(kb(150_000)).toBe("150 KB");
    // One byte over 150 KB is not "150 KB": label and verdict agree.
    expect(kb(150_001)).toBe("151 KB");
    expect(kb(0)).toBe("0 KB");
  });

  it("a file is under N KB exactly when its label says N KB or less", () => {
    for (const bytes of [149_999, 150_000, 150_001, 153_600]) {
      const label = Number(kb(bytes).replace(/[^\d]/g, ""));
      expect(bytes <= underBytes({ underKB: 150 })!, `${bytes}`).toBe(label <= 150);
    }
  });
});
