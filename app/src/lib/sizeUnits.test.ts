import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { decimalKb, limitBytes, limitThatFits } from "@/lib/exportUnderLimit";
import { kib } from "@/lib/batchResize";
import { binarySize } from "@/lib/fileSavings";

// One unit rule per surface, said where the number is (12-14). Whether the
// site should settle on one unit is Chris's call; this pins what ships:
//
//   Export › Under N KB          1 KB  = 1,000 bytes, and the box says so
//   Batch › Resize & Compress    1 KiB = 1,024 bytes, labelled KiB
//   Batch › file savings         1,024-byte units, labelled KiB / MiB
//
// A label never says "KB" for a 1,024-byte count, and Export never counts
// 1,024. 150,000 bytes is the same file everywhere; only the label differs.
const FILE = 150_000;

describe("size units: one rule per surface", () => {
  it("Export counts decimal KB: 150 KB is 150,000 bytes, and 150,000 bytes reads 150 KB", () => {
    expect(limitBytes(150)).toBe(150_000);
    expect(decimalKb(FILE)).toBe("150 KB");
    // One byte over a whole KB is the next KB up, so label and verdict agree.
    expect(decimalKb(FILE + 1)).toBe("151 KB");
    expect(limitThatFits(FILE + 1)).toBe(151);
  });

  it("Batch counts KiB and says KiB: the same file is 146 KiB", () => {
    expect(kib(FILE)).toBe("146 KiB");
    expect(binarySize(FILE)).toBe("146 KiB");
    expect(binarySize(8.4 * 1024 * 1024)).toBe("8.4 MiB");
  });

  it("no Batch surface labels a size KB or MB, and Export's box names its byte count", () => {
    const root = resolve(__dirname, "../..");
    const read = (p: string) =>
      readFileSync(resolve(root, p), "utf8")
        // Comments may talk about either unit; only what renders counts.
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
    for (const p of ["src/features/tools/settings/ResizeBatchPanel.tsx", "src/lib/batchResize.ts", "src/lib/fileSavings.ts"]) {
      expect(read(p), p).not.toMatch(/\d?\s(KB|MB)\b|"(KB|MB)"/);
    }
    expect(read("src/features/tools/settings/ResizeBatchPanel.tsx")).toContain('label="Under (KiB, optional)"');
    expect(read("src/components/ExportSizeLimit.tsx")).toContain("(1 KB = 1,000 bytes)");
  });
});
