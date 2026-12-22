// @vitest-environment jsdom
//
// Every swatch row, 12-01-2026 (Chris): seven across, two full rows by
// default with the "+" last, and under them "Tints & Shades" — tap Ctrl over
// the row (or click the words) and the swatches become the current color
// lightened and darkened, until Ctrl is tapped again.
import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeEach, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());

import { TooltipProvider } from "@/components/ui/tooltip";
import {
  FILL_COLORS,
  GUIDE_COLORS,
  OVERLAY_COLORS,
  PALETTE,
  TEXT_COLORS,
  fitSwatchRows,
  tintsAndShades,
} from "@/lib/colors";
import { ColorSwatchGrid } from "./ColorSwatchGrid";

beforeEach(() => {
  localStorage.clear();
  window.dispatchEvent(new StorageEvent("storage", { key: "image-horse-user-colors" }));
});

function renderGrid(props: Partial<React.ComponentProps<typeof ColorSwatchGrid>> = {}) {
  const onChange = vi.fn();
  const utils = render(
    <ColorSwatchGrid label="Fill Color" colors={FILL_COLORS} value="#3b82f6" onChange={onChange} {...props} />,
    { wrapper: TooltipProvider },
  );
  const row = utils.container.querySelector('[data-slot="control-row"]')!.parentElement!;
  return { onChange, row, ...utils };
}

const radios = () =>
  Array.from(
    screen.getByRole("radiogroup", { name: "Fill Color" }).querySelectorAll('[role="radio"]'),
  ).map((r) => r.getAttribute("aria-label"));

const tapCtrl = () => {
  fireEvent.keyDown(window, { key: "Control" });
  fireEvent.keyUp(window, { key: "Control" });
};

it("the site lists fill exactly two rows of 7, with gray and brown, the + last", () => {
  expect(FILL_COLORS).toHaveLength(12); // + checkerboard + "+"
  for (const ink of [TEXT_COLORS, GUIDE_COLORS, OVERLAY_COLORS]) expect(ink).toHaveLength(13); // + "+"
  for (const list of [FILL_COLORS, TEXT_COLORS]) {
    expect(list).toContain(PALETTE.gray);
    expect(list).toContain(PALETTE.brown);
  }
  // A short list is padded, a long one trimmed (never its first color).
  expect(fitSwatchRows(["#123456"], 12)).toHaveLength(12);
  expect(fitSwatchRows(TEXT_COLORS, 12)).toEqual(TEXT_COLORS.filter((c) => c !== PALETTE.teal));
});

it("a fill row is 13 swatches + the + in a 7-column grid; an ink row 13 + the +", () => {
  const { container, unmount } = renderGrid();
  expect(radios()).toHaveLength(13);
  const grid = container.querySelector(".grid-cols-7")!;
  expect(grid.lastElementChild?.getAttribute("aria-label")).toBe("Pick a custom color");
  unmount();
  render(
    <ColorSwatchGrid label="Fill Color" colors={TEXT_COLORS} transparent={false} value="#ffffff" onChange={vi.fn()} />,
    { wrapper: TooltipProvider },
  );
  expect(radios()).toHaveLength(13);
});

it("tap Ctrl over the row: tints & shades of the color, until Ctrl again", () => {
  const { onChange, row } = renderGrid();
  fireEvent.pointerEnter(row);
  tapCtrl();
  const steps = tintsAndShades("#3b82f6");
  expect(steps).toHaveLength(14);
  expect(steps[6]).toBe("#3b82f6"); // the top row ends on the color itself
  expect(radios()).toEqual(steps.map((c, i) => `${i < 7 ? "Tint" : "Shade"} ${c}${i === 6 ? " (original)" : ""}`));
  expect(screen.queryByRole("button", { name: "Pick a custom color" })).toBeNull();
  expect(screen.getByRole("button", { name: "Fill Color Tints & Shades" }).getAttribute("aria-pressed")).toBe("true");
  // A pick stays in the mode, and the steps don't move round the pick.
  fireEvent.click(screen.getByRole("radio", { name: `Shade ${steps[9]}` }));
  expect(onChange).toHaveBeenLastCalledWith(steps[9]);
  expect(radios()).toEqual(steps.map((c, i) => `${i < 7 ? "Tint" : "Shade"} ${c}${i === 6 ? " (original)" : ""}`));
  tapCtrl();
  expect(radios()[0]).toBe("Color #ffffff");
});

it("Ctrl with another key (Ctrl+Z), or with the pointer elsewhere, does nothing", () => {
  const { row } = renderGrid();
  tapCtrl(); // pointer not on the row
  expect(radios()[0]).toBe("Color #ffffff");
  fireEvent.pointerEnter(row);
  fireEvent.keyDown(window, { key: "Control" });
  fireEvent.keyDown(window, { key: "z", ctrlKey: true });
  fireEvent.keyUp(window, { key: "Control" });
  expect(radios()[0]).toBe("Color #ffffff");
});

it("the words under the row do the same for a mouse, touch or keyboard; Escape leaves", () => {
  renderGrid({ transparent: false, colors: TEXT_COLORS, value: "#ef4444" });
  const words = screen.getByRole("button", { name: "Fill Color Tints & Shades" });
  // The name holds the words as shown, "&" included (axe
  // label-content-name-mismatch); the key is `data-key`, not text.
  expect(words.textContent).toBe("Tints & Shades");
  expect(words.querySelector("kbd")?.getAttribute("data-key")).toBe("Ctrl");
  fireEvent.click(words);
  expect(radios()[6]).toBe("Tint #ef4444 (original)");
  fireEvent.keyDown(screen.getAllByRole("radio")[0], { key: "Escape" });
  expect(radios()[0]).toBe("Color #ffffff");
});

it("Escape leaves Tints & Shades even when focus is outside the row (CodeRabbit, #550)", () => {
  renderGrid({ transparent: false, colors: TEXT_COLORS, value: "#ef4444" });
  fireEvent.click(screen.getByRole("button", { name: "Fill Color Tints & Shades" }));
  expect(radios()[6]).toBe("Tint #ef4444 (original)");
  (document.activeElement as HTMLElement | null)?.blur();
  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(radios()[0]).toBe("Color #ffffff");
});

it("a translucent fill keeps its opacity on a tint picked", () => {
  const { onChange } = renderGrid({ opacity: true, value: "#3b82f699" });
  fireEvent.click(screen.getByRole("button", { name: "Fill Color Tints & Shades" }));
  const steps = tintsAndShades("#3b82f6");
  fireEvent.click(screen.getByRole("radio", { name: `Tint ${steps[0]}` }));
  expect(onChange).toHaveBeenLastCalledWith(`${steps[0]}99`);
});

it("tints={false}: no Tints & Shades words and no Ctrl tap (Settings › Backing canvas, 12-07-2026)", () => {
  const { row } = renderGrid({ tints: false });
  expect(screen.queryByText("Tints & Shades")).toBeNull();
  const before = radios();
  fireEvent.pointerEnter(row);
  fireEvent.mouseEnter(row);
  tapCtrl();
  expect(radios()).toEqual(before);
  // The "+" is still there.
  expect(screen.getByRole("button", { name: "Pick a custom color" })).toBeTruthy();
});
