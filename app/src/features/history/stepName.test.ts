import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { stepName } from "./stepName";

const RUST = resolve(__dirname, "../../../../src");
const source = readFileSync(join(__dirname, "stepName.ts"), "utf8");

/** Everything that names an undo step, by the function it is handed to. */
const NAMING =
  /\.(?:snap|snap_selection|make_snapshot|paint_begin|apply_produced_selection|store_produced_selection|click_select|apply_group_deltas|begin_\w+)\(/g;

/** The step names written in the engine's own code, its tests left out. */
function engineStepNames(): Set<string> {
  const names = new Set<string>();
  for (const file of readdirSync(RUST)) {
    if (!file.endsWith(".rs") || /_tests\.rs$|parity/.test(file)) continue;
    const code = readFileSync(join(RUST, file), "utf8").split(/#\[cfg\(test\)\]\s*(?:pub\(crate\) )?mod \w+ \{/)[0]!;
    for (const m of code.matchAll(NAMING)) {
      let depth = 1;
      let end = m.index + m[0].length;
      const from = end;
      for (; depth && end < code.length; end++) depth += code[end] === "(" ? 1 : code[end] === ")" ? -1 : 0;
      for (const s of code.slice(from, end).matchAll(/"([^"]*)"/g)) names.add(s[1]!);
    }
    // Op::label (ops.rs) and combine_label (selection.rs) are match tables.
    for (const fn of code.matchAll(/fn (?:label|combine_label)\([\s\S]*?\n {4}\}\n/g))
      for (const s of fn[0].matchAll(/=> "([^"]*)"/g)) names.add(s[1]!);
  }
  return names;
}

describe("undo step names", () => {
  const names = engineStepNames();

  it("finds the engine's names", () => {
    expect(names.size).toBeGreaterThan(80);
    for (const known of ["Crop", "Magic Wand", "Rotate Shape", "Intersect Selection", "Rotate Layer", "Current State"])
      expect(names).toContain(known);
  });

  it("has a line for every one of them", () => {
    const missing = [...names].filter((n) => n !== "Stamp {}" && !source.includes(`["${n}", `));
    expect(missing).toEqual([]);
  });

  it("reads the same in English", () => {
    for (const name of [...names, "Stamp 12"]) if (name !== "Stamp {}") expect(stepName(name)).toBe(name);
  });

  it("shows a name it doesn't know as it is", () => {
    expect(stepName("Stamp of approval")).toBe("Stamp of approval");
    expect(stepName("Something New")).toBe("Something New");
  });
});
