import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { decimalKb, limitBytes, limitThatFits } from "@/lib/exportUnderLimit";
import { kb, underBytes } from "@/lib/batchResize";
import { decimalSize } from "@/lib/fileSavings";
import { formatBytes } from "@/lib/format";
import { chrome } from "../../../shared/i18n/editor/en-US/chrome";
import { text } from "../../../shared/i18n/editor/en-US/text";

// One rule for file sizes (#204, Chris 12-16): KB and MB mean 1,000 and
// 1,000,000, everywhere. Export's "Under N KB" already counted that way; Batch ›
// Resize & Compress counted 1,024 and said KiB until this change.
//
//   Export › Under N KB          1 KB = 1,000 bytes, and the box says so
//   Batch › Resize & Compress    1 KB = 1,000 bytes, labelled KB
//   Batch › file savings         KB / MB, decimal
//   Every other size readout     KB / MB, decimal (lib/format.ts)
//
// 150,000 bytes is 150 KB on every surface.
const FILE = 150_000;

describe("size units: one rule everywhere", () => {
  it("Export counts decimal KB: 150 KB is 150,000 bytes, and 150,000 bytes reads 150 KB", () => {
    expect(limitBytes(150)).toBe(150_000);
    expect(decimalKb(FILE)).toBe("150 KB");
    // One byte over a whole KB is the next KB up, so label and verdict agree.
    expect(decimalKb(FILE + 1)).toBe("151 KB");
    expect(limitThatFits(FILE + 1)).toBe(151);
  });

  it("Batch counts the same KB as Export: Under 150 is 150,000 bytes, and the file reads 150 KB", () => {
    expect(underBytes({ underKB: 150 })).toBe(limitBytes(150));
    expect(kb(FILE)).toBe(decimalKb(FILE));
    expect(kb(FILE + 1)).toBe(decimalKb(FILE + 1));
    expect(decimalSize(FILE)).toBe("150 KB");
    expect(decimalSize(8_400_000)).toBe("8.4 MB");
    expect(formatBytes(FILE)).toBe("150 KB");
  });

  it("Batch's box says KB, and Export's box names its byte count", () => {
    const root = resolve(__dirname, "../..");
    expect(read(resolve(root, "src/features/tools/settings/ResizeBatchPanel.tsx"))).toContain('label={t("batch.resize.under")}');
    expect(text["batch.resize.under"]).toBe("Under (KB, optional)");
    expect(read(resolve(root, "src/components/ExportSizeLimit.tsx"))).toContain('t("exportLimit.unit.note")');
    expect(chrome["exportLimit.unit.note"]).toBe("(1 KB = 1,000 bytes)");
  });

  it("nothing the app renders says KiB or MiB", () => {
    const src = resolve(__dirname, "..");
    const offenders = sources(src)
      .filter((p) => /\b(KiB|MiB|GiB)\b/.test(read(p)))
      .map((p) => relative(src, p));
    expect(offenders).toEqual([]);
  });
});

/** The file with comments taken out: comments may talk about either unit;
 *  only what renders counts. */
function read(p: string): string {
  return readFileSync(p, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\s\/\/ .*$/gm, "");
}

/** Every non-test TypeScript source under `dir`. */
function sources(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...sources(p));
    else if (/\.tsx?$/.test(name) && !/\.(test|spec)\.tsx?$/.test(name) && !name.endsWith(".d.ts")) out.push(p);
  }
  return out;
}
