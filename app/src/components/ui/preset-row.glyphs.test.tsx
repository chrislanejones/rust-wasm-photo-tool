// @vitest-environment jsdom
//
// The preset row's icon set (preset-row.tsx): each glyph draws the property
// its slider sets, so Hardness and Opacity read as pictures, not bare numbers.
// Asserted on rendered DOM. Seen red by drawing every variant as `numbers`.
import { it, expect } from "vitest";
import { render } from "@testing-library/react";
import { PresetRow, type PresetGlyph } from "./preset-row";

const PRESETS = [25, 50, 75, 100] as const;

function glyphs(variant: PresetGlyph) {
  const { container } = render(
    <PresetRow label="X" presets={PRESETS} value={50} onChange={() => {}} unit="%" variant={variant} />,
  );
  return [...container.querySelectorAll<HTMLElement>('[role="radio"] > span')];
}

it("hardness: the same size dot every time, feathered → crisp, no numbers", () => {
  const g = glyphs("hardness");
  expect(g.map((s) => s.textContent)).toEqual(["", "", "", ""]);
  expect(new Set(g.map((s) => s.style.width)).size, "one size: only the edge varies").toBe(1);
  // A soft edge is a radial gradient whose solid core is the preset; 100 is a
  // plain disc.
  expect(g[0]!.style.width).toBe("16px");
  expect(g[0]!.style.background).toMatch(/radial-gradient.*25%/);
  expect(g[2]!.style.background).toMatch(/radial-gradient.*75%/);
  expect(g[3]!.style.background).not.toMatch(/gradient/);
});

it("opacity: the same size dot every time, faint → solid", () => {
  const g = glyphs("opacity");
  expect(new Set(g.map((s) => s.style.width)).size).toBe(1);
  const fills = g.map((s) => Number((s.firstElementChild as HTMLElement).style.opacity));
  expect(fills).toEqual([0.25, 0.5, 0.75, 1]);
});

it("dots: grow with the preset (size)", () => {
  const widths = glyphs("dots").map((s) => parseInt(s.style.width));
  expect(widths).toEqual([4, 6, 8, 10]);
});

it("numbers: still print the value", () => {
  expect(glyphs("numbers").map((s) => s.textContent)).toEqual(["25", "50", "75", "100"]);
});

it("every glyph keeps its spoken name", () => {
  const { getByRole } = render(
    <PresetRow label="Hardness" presets={PRESETS} value={50} onChange={() => {}} unit="%" variant="hardness" />,
  );
  expect(getByRole("radio", { name: "Hardness 75%" })).toBeTruthy();
  expect(getByRole("radio", { name: "Hardness 50%" }).getAttribute("aria-checked")).toBe("true");
});

it("sloppiness: a ring, no numbers; 0 is a closed true circle, each step less round", () => {
  const { container } = render(
    <PresetRow label="Sloppiness" presets={[0, 25, 50, 100]} value={0} onChange={() => {}} unit="%" variant="sloppiness" />,
  );
  const radios = [...container.querySelectorAll('[role="radio"]')];
  expect(radios.map((r) => r.textContent)).toEqual(["", "", "", ""]);
  const paths = radios.map((r) => r.querySelector("path")!.getAttribute("d")!);
  // How far each ring strays from radius 6 about the centre (8, 8).
  const stray = paths.map((d) => {
    const nums = [...d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map((m) => Math.hypot(Number(m[1]) - 8, Number(m[2]) - 8));
    return Math.max(...nums.map((r) => Math.abs(r - 6)));
  });
  expect(paths[0]).toMatch(/Z$/);
  expect(stray[0]).toBeLessThan(0.01);
  expect(stray[1]).toBeGreaterThan(stray[0]!);
  expect(stray[2]).toBeGreaterThan(stray[1]!);
  expect(stray[3]).toBeGreaterThan(stray[2]!);
  expect(paths[3]).not.toMatch(/Z$/); // the top preset's loop is left open
  expect(radios[2]!.getAttribute("aria-label")).toBe("Sloppiness 50%");
});
