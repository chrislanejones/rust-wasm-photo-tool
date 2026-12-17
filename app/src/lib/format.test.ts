import { describe, expect, it } from "vitest";
import { formatBytes, GB, KB, MB } from "./format";

// #204 (Chris, 12-16): KB and MB mean 1,000 and 1,000,000, everywhere. This is
// the formatter behind the status bar, the gallery tiles, the viewer and Image
// info, so every one of them reads a file the way Export's "Under N KB" does.
describe("formatBytes: decimal units", () => {
  it("names the units once: 1 KB = 1,000 bytes, 1 MB = 1,000,000, 1 GB = 1,000,000,000", () => {
    expect([KB, MB, GB]).toEqual([1_000, 1_000_000, 1_000_000_000]);
  });

  it("counts bytes below 1 KB", () => {
    expect(formatBytes(999)).toBe("999 B");
  });

  it("rounds to whole KB below 1 MB: 1,500 bytes is 2 KB, 150,000 is 150 KB", () => {
    expect(formatBytes(1_000)).toBe("1 KB");
    expect(formatBytes(1_500)).toBe("2 KB");
    expect(formatBytes(1_499)).toBe("1 KB");
    expect(formatBytes(150_000)).toBe("150 KB");
    // A 1,024-byte reading would have said 146 KB.
    expect(formatBytes(150_000)).not.toBe("146 KB");
  });

  it("one decimal of MB from 1,000,000 bytes, and never '1000 KB'", () => {
    expect(formatBytes(2_500_000)).toBe("2.5 MB");
    expect(formatBytes(1_000_000)).toBe("1.0 MB");
    expect(formatBytes(999_600)).toBe("1.0 MB");
    // 5 MiB is 5.2 MB.
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.2 MB");
  });

  it("nothing to say for no size", () => {
    expect(formatBytes(null)).toBeNull();
    expect(formatBytes(undefined)).toBeNull();
    expect(formatBytes(0)).toBeNull();
  });
});
