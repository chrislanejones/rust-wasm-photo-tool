import { describe, expect, it } from "vitest";
import {
  decimalKb,
  exactBytes,
  limitBytes,
  limitThatFits,
  parseLimitKb,
  searchUnderLimit,
} from "./exportUnderLimit";

describe("parseLimitKb", () => {
  it("takes positive whole numbers", () => {
    expect(parseLimitKb("150")).toBe(150);
    expect(parseLimitKb(" 12 ")).toBe(12);
    expect(parseLimitKb("1")).toBe(1);
  });

  it("refuses anything else", () => {
    for (const t of ["", "0", "-5", "1.5", "1e3", "abc", "15 0", "+3"]) expect(parseLimitKb(t), t).toBeNull();
  });

  it("refuses a limit whose byte count is not a safe integer", () => {
    expect(parseLimitKb("9007199254740991")).toBeNull();
    expect(parseLimitKb(String(Math.floor(Number.MAX_SAFE_INTEGER / 1000)))).not.toBeNull();
  });
});

describe("units", () => {
  it("one KB is 1,000 bytes: 150 KB is 150,000 bytes, not 153,600", () => {
    expect(limitBytes(150)).toBe(150_000);
  });

  it("the label rounds up, so it agrees with the verdict", () => {
    expect(decimalKb(150_000)).toBe("150 KB");
    expect(decimalKb(150_001)).toBe("151 KB");
    expect(decimalKb(146_912)).toBe("147 KB");
    expect(exactBytes(146_912)).toBe("146,912 bytes");
    expect(limitThatFits(150_001)).toBe(151);
  });
});

// q × 10 bytes, typed as the format asked.
const fakeEncoder = (mime: string) => async (q: number) => new Blob([new Uint8Array(q * 10)], { type: mime });
const noMeta = (b: Blob) => b;

describe("searchUnderLimit", () => {
  it("finds the highest quality ≤ the maximum that fits", async () => {
    const r = await searchUnderLimit({
      format: "webp",
      maxQuality: 80,
      targetBytes: 455,
      encode: fakeEncoder("image/webp"),
      finalize: noMeta,
    });
    expect(r).toMatchObject({ quality: 45, bytes: 450, fits: true, format: "webp", lossless: false, fellBack: false });
  });

  it("reuses the first encode instead of encoding the maximum twice", async () => {
    const asked: number[] = [];
    await searchUnderLimit({
      format: "jpeg",
      maxQuality: 80,
      targetBytes: 455,
      encode: (q) => (asked.push(q), fakeEncoder("image/jpeg")(q)),
      finalize: noMeta,
    });
    expect(asked.filter((q) => q === 80)).toHaveLength(1);
  });

  it("measures after the camera info is written", async () => {
    const r = await searchUnderLimit({
      format: "jpeg",
      maxQuality: 80,
      targetBytes: 455,
      encode: fakeEncoder("image/jpeg"),
      finalize: async (b) => new Blob([b, new Uint8Array(64)], { type: b.type }),
    });
    expect(r).toMatchObject({ quality: 39, bytes: 454, fits: true });
  });

  it("PNG is measured once and reports a miss honestly", async () => {
    const asked: number[] = [];
    const r = await searchUnderLimit({
      format: "png",
      maxQuality: 80,
      targetBytes: 100,
      encode: (q) => (asked.push(q), fakeEncoder("image/png")(q)),
      finalize: noMeta,
    });
    expect(asked).toEqual([80]);
    expect(r).toMatchObject({ fits: false, lossless: true, fellBack: false, format: "png", bytes: 800 });
  });

  it("an AVIF the browser wrote as PNG is named PNG and not searched", async () => {
    const r = await searchUnderLimit({
      format: "avif",
      maxQuality: 80,
      targetBytes: 100,
      encode: fakeEncoder("image/png"),
      finalize: noMeta,
    });
    expect(r).toMatchObject({ format: "png", fellBack: true, lossless: true, encodes: 1 });
  });

  it("a nothing-fits miss keeps the floor's measured size", async () => {
    const r = await searchUnderLimit({
      format: "webp",
      maxQuality: 80,
      targetBytes: 50,
      encode: fakeEncoder("image/webp"),
      finalize: noMeta,
    });
    expect(r).toMatchObject({ fits: false, quality: 10, bytes: 100 });
  });

  it("an aborted search throws and stops encoding", async () => {
    const ac = new AbortController();
    const asked: number[] = [];
    const run = searchUnderLimit({
      format: "webp",
      maxQuality: 80,
      targetBytes: 455,
      encode: async (q) => {
        asked.push(q);
        if (asked.length === 2) ac.abort();
        return fakeEncoder("image/webp")(q);
      },
      finalize: noMeta,
      signal: ac.signal,
    });
    await expect(run).rejects.toMatchObject({ name: "AbortError" });
    expect(asked).toHaveLength(2);
  });
});
