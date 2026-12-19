import { describe, expect, it } from "vitest";
import { decimalSize, fileSavings, fileSavingsText, percentSmaller, type SavingsRow } from "./fileSavings";

// #204: Batch counts decimal units, 1 MB = 1,000,000 bytes.
const MB = 1_000_000;
const resized = (id: string, before: number, after: number, limit: number | null = null): SavingsRow => ({
  id,
  status: "resized",
  before,
  after,
  limit,
});

describe("fileSavings", () => {
  it("totals the bytes the rows show", () => {
    const s = fileSavings([resized("a", 3 * MB, MB), resized("b", MB, 0.5 * MB)], 2);
    expect(s).toMatchObject({ images: 2, before: 4 * MB, after: 1.5 * MB, failed: 0, notProcessed: 0 });
    expect(fileSavingsText(s)).toEqual({ head: "2 images · 4.0 MB → 1.5 MB · 63% smaller", notes: null });
  });

  it("counts unchanged files at their original size on both sides", () => {
    const rows: SavingsRow[] = [
      resized("a", 2 * MB, MB),
      { id: "k", status: "kept", before: 100_000, after: 140_000 }, // would have grown: kept
      { id: "svg", status: "skipped", before: 20_000, after: null, unchanged: true },
    ];
    const s = fileSavings(rows, 3);
    expect(s.images).toBe(3);
    expect(s.before).toBe(2 * MB + 120_000);
    expect(s.after).toBe(MB + 120_000);
  });

  it("leaves out failed and unprocessed files, and says how many", () => {
    const rows: SavingsRow[] = [
      resized("a", 2 * MB, MB),
      { id: "f", status: "failed", before: 5 * MB, after: null },
      { id: "open", status: "skipped", before: 4 * MB, after: null },
    ];
    const s = fileSavings(rows, 3);
    expect(s).toMatchObject({ images: 1, before: 2 * MB, after: MB, failed: 1, notProcessed: 1 });
    expect(fileSavingsText(s).notes).toBe("Left out: 1 failed, 1 not processed");
  });

  it("a stopped run: photos it never reached are not processed", () => {
    const s = fileSavings([resized("a", 2 * MB, MB), resized("b", 2 * MB, MB)], 12);
    expect(s.images).toBe(2);
    expect(s.notProcessed).toBe(10);
    expect(fileSavingsText(s)).toEqual({
      head: "2 images · 4.0 MB → 2.0 MB · 50% smaller",
      notes: "Left out: 10 not processed",
    });
  });

  it("names over-limit files separately and keeps them in the totals", () => {
    const limit = 300_000;
    const rows: SavingsRow[] = [
      resized("fits", MB, 200_000, limit),
      resized("over", MB, 400_000, limit),
      { id: "kept-over", status: "kept", before: 500_000, after: 600_000, limit },
      resized("no-limit", MB, 400_000, null),
    ];
    const s = fileSavings(rows, 4);
    expect(s.images).toBe(4);
    expect(s.overLimit).toBe(2);
    expect(fileSavingsText(s).notes).toBe("2 over their limit");
  });

  it("Main and Exceptions, and a retried photo: one photo counts once", () => {
    const rows: SavingsRow[] = [
      resized("main-1", 2 * MB, MB, 1.5 * MB),
      resized("exc-1", 2 * MB, 0.5 * MB, 0.4 * MB), // Exceptions' own, tighter limit
      { id: "exc-2", status: "failed", before: MB, after: null },
      resized("exc-2", MB, 0.25 * MB, 0.4 * MB), // the retry that worked
    ];
    const s = fileSavings(rows, 3);
    expect(s).toMatchObject({ images: 3, before: 5 * MB, after: 1.75 * MB, failed: 0, overLimit: 1 });
  });

  it("zero totals: nothing counted gives no head, and no division by zero", () => {
    expect(fileSavingsText(fileSavings([], 0))).toEqual({ head: null, notes: null });
    const s = fileSavings([{ id: "f", status: "failed", before: MB, after: null }], 3);
    expect(fileSavingsText(s)).toEqual({ head: null, notes: "Left out: 1 failed, 2 not processed" });
  });

  it("a file with no stored size is left out rather than counted as 0", () => {
    const s = fileSavings([resized("a", 0, 50_000), resized("b", MB, MB / 2)], 2);
    expect(s).toMatchObject({ images: 1, unknownSize: 1, before: MB });
    expect(fileSavingsText(s).notes).toBe("Left out: 1 with no stored size");
  });
});

describe("decimalSize and percentSmaller", () => {
  it("uses decimal units, labelled KB and MB (1 KB = 1,000 bytes)", () => {
    expect(decimalSize(980)).toBe("980 bytes");
    expect(decimalSize(150_000)).toBe("150 KB");
    expect(decimalSize(150 * 1024)).toBe("154 KB");
    // Never "1,000 KB": that is 1.0 MB.
    expect(decimalSize(999_600)).toBe("1.0 MB");
    expect(decimalSize(8.4 * MB)).toBe("8.4 MB");
    expect(decimalSize(1234 * MB)).toBe("1,234.0 MB");
  });

  it("never rounds a real change away", () => {
    expect(percentSmaller(8.4 * MB, 2.1 * MB)).toBe("75% smaller");
    expect(percentSmaller(1000, 1000)).toBe("same size");
    expect(percentSmaller(100_000, 99_900)).toBe("under 1% smaller");
    expect(percentSmaller(1_000_000, 1000)).toBe("over 99% smaller");
    expect(percentSmaller(1000, 1500)).toBe("50% larger");
    expect(percentSmaller(0, 0)).toBe("same size");
  });
});
