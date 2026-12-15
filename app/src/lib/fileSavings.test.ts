import { describe, expect, it } from "vitest";
import { binarySize, fileSavings, fileSavingsText, percentSmaller, type SavingsRow } from "./fileSavings";

const MiB = 1024 * 1024;
const resized = (id: string, before: number, after: number, limit: number | null = null): SavingsRow => ({
  id,
  status: "resized",
  before,
  after,
  limit,
});

describe("fileSavings", () => {
  it("totals the bytes the rows show", () => {
    const s = fileSavings([resized("a", 3 * MiB, MiB), resized("b", MiB, 0.5 * MiB)], 2);
    expect(s).toMatchObject({ images: 2, before: 4 * MiB, after: 1.5 * MiB, failed: 0, notProcessed: 0 });
    expect(fileSavingsText(s)).toEqual({ head: "2 images · 4.0 MiB → 1.5 MiB · 63% smaller", notes: null });
  });

  it("counts unchanged files at their original size on both sides", () => {
    const rows: SavingsRow[] = [
      resized("a", 2 * MiB, MiB),
      { id: "k", status: "kept", before: 100_000, after: 140_000 }, // would have grown: kept
      { id: "svg", status: "skipped", before: 20_000, after: null, unchanged: true },
    ];
    const s = fileSavings(rows, 3);
    expect(s.images).toBe(3);
    expect(s.before).toBe(2 * MiB + 120_000);
    expect(s.after).toBe(MiB + 120_000);
  });

  it("leaves out failed and unprocessed files, and says how many", () => {
    const rows: SavingsRow[] = [
      resized("a", 2 * MiB, MiB),
      { id: "f", status: "failed", before: 5 * MiB, after: null },
      { id: "open", status: "skipped", before: 4 * MiB, after: null },
    ];
    const s = fileSavings(rows, 3);
    expect(s).toMatchObject({ images: 1, before: 2 * MiB, after: MiB, failed: 1, notProcessed: 1 });
    expect(fileSavingsText(s).notes).toBe("Left out: 1 failed, 1 not processed");
  });

  it("a stopped run: photos it never reached are not processed", () => {
    const s = fileSavings([resized("a", 2 * MiB, MiB), resized("b", 2 * MiB, MiB)], 12);
    expect(s.images).toBe(2);
    expect(s.notProcessed).toBe(10);
    expect(fileSavingsText(s)).toEqual({
      head: "2 images · 4.0 MiB → 2.0 MiB · 50% smaller",
      notes: "Left out: 10 not processed",
    });
  });

  it("names over-limit files separately and keeps them in the totals", () => {
    const limit = 300 * 1024;
    const rows: SavingsRow[] = [
      resized("fits", MiB, 200 * 1024, limit),
      resized("over", MiB, 400 * 1024, limit),
      { id: "kept-over", status: "kept", before: 500 * 1024, after: 600 * 1024, limit },
      resized("no-limit", MiB, 400 * 1024, null),
    ];
    const s = fileSavings(rows, 4);
    expect(s.images).toBe(4);
    expect(s.overLimit).toBe(2);
    expect(fileSavingsText(s).notes).toBe("2 over their limit");
  });

  it("Main and Exceptions, and a retried photo: one photo counts once", () => {
    const rows: SavingsRow[] = [
      resized("main-1", 2 * MiB, MiB, 1.5 * MiB),
      resized("exc-1", 2 * MiB, 0.5 * MiB, 0.4 * MiB), // Exceptions' own, tighter limit
      { id: "exc-2", status: "failed", before: MiB, after: null },
      resized("exc-2", MiB, 0.25 * MiB, 0.4 * MiB), // the retry that worked
    ];
    const s = fileSavings(rows, 3);
    expect(s).toMatchObject({ images: 3, before: 5 * MiB, after: 1.75 * MiB, failed: 0, overLimit: 1 });
  });

  it("zero totals: nothing counted gives no head, and no division by zero", () => {
    expect(fileSavingsText(fileSavings([], 0))).toEqual({ head: null, notes: null });
    const s = fileSavings([{ id: "f", status: "failed", before: MiB, after: null }], 3);
    expect(fileSavingsText(s)).toEqual({ head: null, notes: "Left out: 1 failed, 2 not processed" });
  });

  it("a file with no stored size is left out rather than counted as 0", () => {
    const s = fileSavings([resized("a", 0, 50_000), resized("b", MiB, MiB / 2)], 2);
    expect(s).toMatchObject({ images: 1, unknownSize: 1, before: MiB });
    expect(fileSavingsText(s).notes).toBe("Left out: 1 with no stored size");
  });
});

describe("binarySize and percentSmaller", () => {
  it("uses Batch's 1,024-byte units", () => {
    expect(binarySize(980)).toBe("980 bytes");
    expect(binarySize(150 * 1024)).toBe("150 KiB");
    expect(binarySize(8.4 * MiB)).toBe("8.4 MiB");
    expect(binarySize(1234 * MiB)).toBe("1,234.0 MiB");
  });

  it("never rounds a real change away", () => {
    expect(percentSmaller(8.4 * MiB, 2.1 * MiB)).toBe("75% smaller");
    expect(percentSmaller(1000, 1000)).toBe("same size");
    expect(percentSmaller(100_000, 99_900)).toBe("under 1% smaller");
    expect(percentSmaller(1_000_000, 1000)).toBe("over 99% smaller");
    expect(percentSmaller(1000, 1500)).toBe("50% larger");
    expect(percentSmaller(0, 0)).toBe("same size");
  });
});
