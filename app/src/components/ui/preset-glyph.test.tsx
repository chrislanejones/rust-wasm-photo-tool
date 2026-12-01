// @vitest-environment jsdom
//
// The preset icon set (preset-glyph.tsx, drawn by PresetRow): each glyph draws the property
// its slider sets, so Hardness and Opacity read as pictures, not bare numbers.
// Asserted on rendered DOM. Seen red by drawing every variant as `numbers`.
import { it, expect } from "vitest";
import { render } from "@testing-library/react";
import { PresetRow } from "./preset-row";
import type { PresetGlyphVariant } from "./preset-glyph";
import { strokeCornerOf } from "@/lib/shapeSloppiness";

const PRESETS = [25, 50, 75, 100] as const;

function glyphs(variant: PresetGlyphVariant, corner?: number) {
  const { container } = render(
    <PresetRow label="X" presets={PRESETS} value={50} onChange={() => {}} unit="%" variant={variant} corner={corner} />,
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
  // How far each ring strays from radius 6 about the center (8, 8).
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

it("blur: a framed picture, no numbers, blurred more at each step", () => {
  const { container } = render(
    <PresetRow label="Blur Intensity" presets={[1, 4, 10, 20]} value={4} onChange={() => {}} unit="px" variant="blur" />,
  );
  const radios = [...container.querySelectorAll('[role="radio"]')];
  expect(radios.map((r) => r.textContent)).toEqual(["", "", "", ""]);
  const sd = radios.map((r) => Number(r.querySelector("feGaussianBlur")!.getAttribute("stdDeviation")));
  expect(sd[0]).toBeLessThan(0.3); // 1 px reads as nearly sharp
  for (let i = 1; i < sd.length; i++) expect(sd[i]).toBeGreaterThan(sd[i - 1]!);
  // Each glyph its own filter id: a shared one would blur all four alike.
  const ids = radios.map((r) => r.querySelector("filter")!.id);
  expect(new Set(ids).size).toBe(4);
});

// ── stroke: a corner as thick as the preset, bent by the Corner Radius ──
const strokeRow = (corner: number, presets: readonly number[] = [0, 2, 4, 8]) =>
  [...render(
    <PresetRow label="Stroke Width" presets={presets} value={2} onChange={() => {}} variant="stroke" corner={corner} />,
  ).container.querySelectorAll('[role="radio"]')];
const bend = (radio: Element) => Number(/A([\d.]+)/.exec(radio.querySelector("path")!.getAttribute("d")!)?.[1] ?? 0);

it("stroke: 0 is 'no stroke', every other preset a corner, thicker each step", () => {
  const r = strokeRow(0);
  expect(r[0]!.querySelector(".lucide-ban"), "the Ban icon, not a corner").not.toBeNull();
  for (const x of r.slice(1)) expect(x.querySelector(".lucide-ban")).toBeNull();
  const w = r.slice(1).map((x) => Number(x.querySelector("path")!.getAttribute("stroke-width")));
  expect(w[0]).toBeLessThan(w[1]!);
  expect(w[1]).toBeLessThan(w[2]!);
  expect(r.map((x) => x.textContent)).toEqual(["", "", "", ""]);
});

it("stroke: square corner at radius 0; more radius, more bend; a circle is fully round", () => {
  expect(bend(strokeRow(0)[1]!)).toBe(0);
  const b8 = bend(strokeRow(8)[1]!);
  const b24 = bend(strokeRow(24)[1]!);
  const b64 = bend(strokeRow(64)[1]!);
  expect(b8).toBeGreaterThan(2); // visible, not a half-pixel nick
  expect(b24).toBeGreaterThan(b8);
  expect(b64).toBeGreaterThan(b24);
  expect(bend(strokeRow(Infinity)[1]!)).toBe(bend(strokeRow(500)[1]!));
});

it("strokeCornerOf: the shape's first corner; a circle round; a line or nothing square", () => {
  expect(strokeCornerOf("rect", [24, 0, 0, 0])).toBe(24);
  expect(strokeCornerOf("rect", [0, 64, 64, 64])).toBe(0);
  expect(strokeCornerOf("circle", undefined)).toBe(Infinity);
  expect(strokeCornerOf("line", [64, 64, 64, 64])).toBe(0);
  expect(strokeCornerOf(undefined, [64, 64, 64, 64])).toBe(0);
});

it("erase: growing holes onto the checkerboard", () => {
  const g = glyphs("erase");
  const sizes = g.map((s) => parseInt(s.style.width));
  for (let i = 1; i < sizes.length; i++) expect(sizes[i]).toBeGreaterThan(sizes[i - 1]!);
  for (const s of g) expect(s.classList.contains("checkerboard"), "the app's transparency pattern").toBe(true);
});

it("soft-dots: the size dots, soft", () => {
  const g = glyphs("soft-dots");
  expect(g.map((s) => parseInt(s.style.width))).toEqual([4, 6, 8, 10]);
  for (const s of g) expect(s.style.filter).toMatch(/blur/);
});

it("type-size: the numbers themselves grow, small → large", () => {
  const g = glyphs("type-size");
  expect(g.map((s) => s.textContent)).toEqual(["25", "50", "75", "100"]);
  const px = g.map((s) => parseFloat(s.style.fontSize));
  for (let i = 1; i < px.length; i++) expect(px[i]).toBeGreaterThan(px[i - 1]!);
});
