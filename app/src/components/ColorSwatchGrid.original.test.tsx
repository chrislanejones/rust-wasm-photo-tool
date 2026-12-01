// @vitest-environment jsdom
//
// Chris, 12-01-2026: every picker gets Opacity · Alt (bound to the setting's
// own opacity where it has one), and while a mode is on the color the row
// started on wears a dashed border like the "+" — in black or white,
// whichever reads on that swatch in the current theme.
import { fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeEach, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());

import { TooltipProvider } from "@/components/ui/tooltip";
import { ColorSwatchGrid } from "./ColorSwatchGrid";

const COLORS = ["#ffffff", "#3b82f6", "#000000"] as const;
beforeEach(() => localStorage.clear());

function grid(props: Partial<React.ComponentProps<typeof ColorSwatchGrid>> = {}) {
  const onChange = vi.fn();
  const utils = render(
    <ColorSwatchGrid label="Stroke Color" colors={COLORS} value="#3b82f6" onChange={onChange} {...props} />,
    { wrapper: TooltipProvider },
  );
  const row = utils.container.querySelector('[data-slot="control-row"]')!.parentElement!;
  return { onChange, row };
}
const radio = (name: string | RegExp) => screen.getByRole("radio", { name });
const dashed = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="radio"]')).filter((b) =>
    b.className.includes("border-dashed"),
  );
const tapCtrl = () => {
  fireEvent.keyDown(window, { key: "Control" });
  fireEvent.keyUp(window, { key: "Control" });
};

it("no mode on: nothing is marked", () => {
  grid({ opacity: true });
  expect(dashed()).toHaveLength(0);
});

it("Tints & Shades: the color itself (top row, last) is the dashed original", () => {
  const { row } = grid();
  fireEvent.pointerEnter(row);
  tapCtrl();
  const marked = dashed();
  expect(marked).toHaveLength(1);
  expect(marked[0].getAttribute("aria-label")).toBe("Tint #3b82f6 (original)");
  // A pick moves the lit ring, never the original.
  fireEvent.click(screen.getAllByRole("radio", { name: /^Shade / })[2]);
  expect(dashed()[0].getAttribute("aria-label")).toBe("Tint #3b82f6 (original)");
});

it("Opacity: the step the row started on is the original — 60, not 100 — and stays put", () => {
  const { row, onChange } = grid({ opacity: true, value: "#3b82f699" });
  fireEvent.pointerEnter(row);
  fireEvent.keyDown(window, { key: "Alt" });
  expect(dashed().map((b) => b.getAttribute("aria-label"))).toEqual(["Opacity 60% (original)"]);
  fireEvent.click(radio("Opacity 30%"));
  expect(onChange).toHaveBeenLastCalledWith("#3b82f64d");
  expect(dashed().map((b) => b.getAttribute("aria-label"))).toEqual(["Opacity 60% (original)"]);
});

it("a bound opacity: the row shows and sets the setting's own percent; the color stays opaque", () => {
  const onOpacity = vi.fn();
  const { row, onChange } = grid({ opacity: { value: 40, onChange: onOpacity } });
  expect(screen.getByRole("button", { name: /Stroke Color opacity 40%/ })).toBeTruthy();
  fireEvent.pointerEnter(row);
  fireEvent.keyDown(window, { key: "Alt" });
  expect(dashed().map((b) => b.getAttribute("aria-label"))).toEqual(["Opacity 40% (original)"]);
  fireEvent.click(radio("Opacity 70%"));
  expect(onOpacity).toHaveBeenLastCalledWith(70);
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.keyUp(window, { key: "Alt" });
  // Picking a color with a bound opacity emits plain #rrggbb.
  fireEvent.click(radio("Color #000000"));
  expect(onChange).toHaveBeenLastCalledWith("#000000");
});

it("the original's dashes and the step numbers use black on pale swatches (the light-mode fix)", () => {
  const { row } = grid({ opacity: true, value: "#ffffff" });
  fireEvent.pointerEnter(row);
  fireEvent.keyDown(window, { key: "Alt" });
  const original = radio("Opacity 100% (original)");
  expect(original.style.borderColor).toBe("rgb(0, 0, 0)");
  const number = original.querySelector("span[aria-hidden]") as HTMLElement;
  expect(number.style.color).toBe("rgb(0, 0, 0)");
});

// Review of #555: on a see-through step the dashes sit on the bare
// checkerboard ring (the color fills only the inside), so they are inked
// for the checker — black on light mode's — not for the blended color,
// which picked white dashes for 60% black and made them vanish.
it("a see-through original's dashes are inked for the checker ring they sit on", () => {
  const { row } = grid({ opacity: true, value: "#00000099" });
  fireEvent.pointerEnter(row);
  fireEvent.keyDown(window, { key: "Alt" });
  const original = radio("Opacity 60% (original)");
  expect(original.style.borderColor).toBe("rgb(0, 0, 0)");
});
