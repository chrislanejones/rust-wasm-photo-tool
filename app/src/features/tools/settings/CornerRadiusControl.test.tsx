// @vitest-environment jsdom
//
// Corner Radius, mock-up F (Chris, 11-25-2026): hold Alt over the row and the
// presets become the corners; pick one and the slider and presets move that
// corner only, until All. The arrow squares every corner.
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PanelFrameProvider } from "@/components/ui/panel-density";
import { defaultToolSettings } from "@/lib/defaultToolSettings";
import type { ToolSettings } from "@/lib/types";
import { useCornerFocusStore } from "@/stores/useCornerFocusStore";
import { CornerRadiusControl } from "./CornerRadiusControl";

beforeEach(() => useCornerFocusStore.setState({ corner: null }));

function renderControl(shape: string, cornerRadii: ToolSettings["cornerRadii"] = [24, 24, 24, 24]) {
  const onChange = vi.fn();
  const settings = { ...defaultToolSettings, cornerRadii };
  const utils = render(<CornerRadiusControl shape={shape} settings={settings} onChange={onChange} />, {
    wrapper: TooltipProvider,
  });
  const row = utils.container.firstElementChild as HTMLElement;
  const holdAlt = () => {
    fireEvent.pointerEnter(row);
    fireEvent.keyDown(window, { key: "Alt" });
  };
  const letGo = () => fireEvent.keyUp(window, { key: "Alt" });
  return { onChange, holdAlt, letGo, rerender: (s: ToolSettings) =>
    utils.rerender(<CornerRadiusControl shape={shape} settings={s} onChange={onChange} />), settings };
}

const label = () =>
  document.querySelector('[data-slot="control-row"] [data-slot="label"]')?.textContent;

it("hold Alt: the presets become All + each corner, with its radius", () => {
  const { holdAlt, letGo } = renderControl("rect", [24, 0, 8, 24]);
  expect(screen.queryByRole("radiogroup", { name: "Corner" })).toBeNull();
  holdAlt();
  const tiles = Array.from(
    screen.getByRole("radiogroup", { name: "Corner" }).querySelectorAll('[role="radio"]'),
  ).map((t) => t.getAttribute("aria-label"));
  expect(tiles).toEqual([
    "All corners, mixed", "Top Left, 24 px", "Top Right, 0 px", "Bottom Right, 8 px", "Bottom Left, 24 px",
  ]);
  letGo();
  expect(screen.queryByRole("radiogroup", { name: "Corner" })).toBeNull();
});

it("pick a corner: the slider and presets move that corner only, until All", () => {
  const { holdAlt, letGo, onChange } = renderControl("rect");
  holdAlt();
  fireEvent.click(screen.getByRole("radio", { name: "Top Right, 24 px" }));
  letGo();
  expect(label()).toBe("Corner Radius · Top Right");
  expect(useCornerFocusStore.getState().corner).toBe(1);
  fireEvent.click(screen.getByRole("radio", { name: / 64px$/ }));
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ cornerRadii: [24, 64, 24, 24] }));
  holdAlt();
  fireEvent.click(screen.getByRole("radio", { name: /^All corners/ }));
  letGo();
  expect(label()).toBe("Corner Radius");
  fireEvent.click(screen.getByRole("radio", { name: / 8px$/ }));
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ cornerRadii: [8, 8, 8, 8] }));
});

it("the triangle has three corners; the star none to pick", () => {
  const tri = renderControl("triangle");
  tri.holdAlt();
  expect(
    Array.from(screen.getByRole("radiogroup", { name: "Corner" }).querySelectorAll('[role="radio"]')),
  ).toHaveLength(4);
  tri.letGo();
  document.body.innerHTML = "";
  const star = renderControl("star");
  star.holdAlt();
  expect(screen.queryByRole("radiogroup", { name: "Corner" })).toBeNull();
});

it("the reset arrow squares every corner and goes back to All", () => {
  const { holdAlt, letGo, onChange } = renderControl("rect");
  holdAlt();
  fireEvent.click(screen.getByRole("radio", { name: "Bottom Left, 24 px" }));
  letGo();
  fireEvent.click(screen.getByRole("button", { name: /^Reset Corner Radius/ }));
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ cornerRadii: [0, 0, 0, 0] }));
  expect(useCornerFocusStore.getState().corner).toBeNull();
});

// Landing fixes (CodeRabbit on #517): the swap must not drop keyboard focus,
// and the Alt hint must reach a keyboard / screen reader.
it("Alt with a preset focused moves focus to the picked corner; letting go returns it to the slider", () => {
  const { holdAlt, letGo } = renderControl("rect");
  (screen.getByRole("radio", { name: "Corner Radius 24px" }) as HTMLElement).focus();
  holdAlt();
  expect(document.activeElement?.getAttribute("aria-label")).toBe("All corners, 24 px");
  letGo();
  expect(document.activeElement).toBe(screen.getByRole("slider"));
});

it("the slider's description carries the Alt hint", () => {
  renderControl("rect");
  const ids = screen.getByRole("slider").getAttribute("aria-describedby")?.split(" ") ?? [];
  expect(ids.map((id) => document.getElementById(id)?.textContent)).toContain(
    "Hold Alt (⌥) to round one corner at a time",
  );
});

// The small print under the track (Chris, 12-01-2026): the Alt form, said
// where it can be clicked — the same RowModeButton as the swatch rows.
it("'One corner · Alt' under the track opens the corners without the key; a pick closes them", () => {
  renderControl("rect");
  const one = screen.getByRole("button", { name: /^Corner Radius: one corner at a time/ });
  expect(one.textContent).toBe("One corner");
  expect(one.querySelector("kbd")?.getAttribute("data-key")).toBe("Alt");
  expect(one.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(one);
  expect(screen.getByRole("radiogroup", { name: "Corner" })).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "Top Right, 24 px" }));
  expect(screen.queryByRole("radiogroup", { name: "Corner" })).toBeNull();
  // The small print now names the corner being edited, lit, and so does its name.
  const lit = screen.getByRole("button", { name: /^Corner Radius: Top Right, one corner at a time/ });
  expect(lit.textContent).toBe("Top Right");
  expect(lit.querySelector("kbd")?.getAttribute("data-key")).toBe("Alt");
  expect(lit.getAttribute("aria-pressed")).toBe("true");
});

// Its name holds the words it shows, picked or not (axe
// label-content-name-mismatch, 12-22-2026): once a corner is picked the small
// print reads "Top Right", and the name used to stay "one corner at a time".
it("the small print's name holds its words, before and after a corner is picked", () => {
  renderControl("rect");
  const small = () => screen.getByRole("button", { name: /^Corner Radius: / });
  const holdsWords = () => {
    const b = small();
    return (b.getAttribute("aria-label") ?? "").toLowerCase().includes((b.textContent ?? "").toLowerCase());
  };
  expect(small().textContent).toBe("One corner");
  expect(holdsWords()).toBe(true);
  fireEvent.click(small());
  fireEvent.click(screen.getByRole("radio", { name: "Top Right, 24 px" }));
  expect(small().textContent).toBe("Top Right");
  expect(small().getAttribute("aria-label")).toMatch(/^Corner Radius: Top Right, one corner at a time\. /);
  expect(holdsWords()).toBe(true);
});

it("Escape closes corners opened by a click", () => {
  renderControl("rect");
  fireEvent.click(screen.getByRole("button", { name: /^Corner Radius: one corner at a time/ }));
  fireEvent.keyDown(screen.getByRole("radio", { name: /^All corners/ }), { key: "Escape" });
  expect(screen.queryByRole("radiogroup", { name: "Corner" })).toBeNull();
});

it("the star has no small print: no corners to pick", () => {
  renderControl("star");
  expect(screen.queryByRole("button", { name: /one corner at a time/ })).toBeNull();
});

/** A tall adaptive frame (comfortable): the presets rule draws presets over
 *  the track. A regular frame, a laptop's, draws none. */
function Roomy({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <PanelFrameProvider density="comfortable">{children}</PanelFrameProvider>
    </TooltipProvider>
  );
}

it("the box variant is a slider; roomy, 0 · 16 · 64 · Pill sit over it and set the radius", () => {
  const onChange = vi.fn();
  render(<CornerRadiusControl variant="box" value={16} onChange={onChange} />, { wrapper: Roomy });
  expect(screen.getByRole("slider", { name: "Corner Radius" })).toBeTruthy();
  const group = screen.getByRole("radiogroup", { name: "Corner Radius presets" });
  const names = Array.from(group.querySelectorAll('[role="radio"]')).map((r) => r.getAttribute("aria-label"));
  expect(names).toEqual(["Corner Radius 0px", "Corner Radius 16px", "Corner Radius 64px", "Corner Radius 999px"]);
  expect(screen.getByRole("radio", { name: "Corner Radius 16px" }).getAttribute("aria-checked")).toBe("true");
  fireEvent.click(screen.getByRole("radio", { name: "Corner Radius 999px" }));
  expect(onChange).toHaveBeenLastCalledWith(999);
  fireEvent.click(screen.getByRole("button", { name: "Reset Corner Radius" }));
  expect(onChange).toHaveBeenLastCalledWith(0);
});

it("the box variant, compact: the slider and its number box, no presets", () => {
  render(
    <TooltipProvider>
      <PanelFrameProvider density="compact">
        <CornerRadiusControl variant="box" value={16} onChange={vi.fn()} />
      </PanelFrameProvider>
    </TooltipProvider>,
  );
  expect(screen.getByRole("slider", { name: "Corner Radius" })).toBeTruthy();
  expect(screen.getByRole("spinbutton", { name: "Corner Radius value" })).toBeTruthy();
  expect(screen.queryByRole("radiogroup", { name: /presets$/ })).toBeNull();
});

it("the box variant shows the stored radius, and lights a preset only when it matches (CodeRabbit, #550)", () => {
  // The Text tool's default bgCornerRadius is 8: not a preset.
  render(<CornerRadiusControl variant="box" value={8} onChange={vi.fn()} />, { wrapper: Roomy });
  expect((screen.getByRole("spinbutton", { name: "Corner Radius value" }) as HTMLInputElement).value).toBe("8");
  for (const r of screen.getAllByRole("radio")) expect(r.getAttribute("aria-checked")).toBe("false");
});

it("the box variant says Pill at the 999 sentinel, and lights the Pill preset", () => {
  render(<CornerRadiusControl variant="box" value={999} onChange={vi.fn()} />, { wrapper: Roomy });
  expect(document.querySelector('[data-slot="control-row"] [data-slot="label"]')!.textContent).toBe("Corner Radius · Pill");
  expect(screen.getByRole("radio", { name: "Corner Radius · Pill 999px" }).getAttribute("aria-checked")).toBe("true");
});

// The addendum (12-10-2026): the old bucketing (PILL_FROM = 200) called any
// radius from 200 a pill; on a big box 500 is a rounded rectangle. Only the
// 999 sentinel is a pill.
it("the box variant at 500: no '· Pill', no lit preset, the number kept", () => {
  render(<CornerRadiusControl variant="box" value={500} onChange={vi.fn()} />, { wrapper: Roomy });
  expect(label()).toBe("Corner Radius");
  for (const r of screen.getAllByRole("radio")) expect(r.getAttribute("aria-checked")).toBe("false");
  expect((screen.getByRole("spinbutton", { name: "Corner Radius value" }) as HTMLInputElement).value).toBe("500");
});

// Density controls presentation, not capability: the corners are an editing
// mode, so Alt and the pin work in a compact panel, over the same track.
function compactControl() {
  const onChange = vi.fn();
  const utils = render(
    <TooltipProvider>
      <PanelFrameProvider density="compact">
        <CornerRadiusControl shape="rect" settings={{ ...defaultToolSettings, cornerRadii: [24, 24, 24, 24] }} onChange={onChange} />
      </PanelFrameProvider>
    </TooltipProvider>,
  );
  return { onChange, row: utils.container.firstElementChild as HTMLElement };
}

it("compact: no presets, but Alt still opens the corners over the same track", () => {
  const { row } = compactControl();
  const track = screen.getByRole("slider", { name: "Corner Radius" });
  expect(screen.queryByRole("radiogroup", { name: "Corner Radius presets" })).toBeNull();
  fireEvent.pointerEnter(row);
  fireEvent.keyDown(window, { key: "Alt" });
  expect(screen.getByRole("radiogroup", { name: "Corner" })).toBeTruthy();
  expect(screen.getByRole("slider", { name: "Corner Radius" })).toBe(track);
  fireEvent.keyUp(window, { key: "Alt" });
  expect(screen.queryByRole("radiogroup", { name: "Corner" })).toBeNull();
  expect(screen.queryByRole("radiogroup", { name: "Corner Radius presets" })).toBeNull();
});

it("compact: 'One corner · Alt' pins the corners; a pick edits that corner by slider and typing", () => {
  const { onChange } = compactControl();
  fireEvent.click(screen.getByRole("button", { name: /^Corner Radius: one corner at a time/ }));
  fireEvent.click(screen.getByRole("radio", { name: "Top Right, 24 px" }));
  expect(screen.queryByRole("radiogroup", { name: "Corner" })).toBeNull();
  // One line: the label stays short; the range and its box name the corner.
  expect(label()).toBe("Corner Radius");
  expect(screen.getByRole("slider", { name: "Corner Radius · Top Right" })).toBeTruthy();
  const box = screen.getByRole("spinbutton", { name: "Corner Radius · Top Right value" }) as HTMLInputElement;
  fireEvent.focus(box);
  fireEvent.change(box, { target: { value: "40" } });
  fireEvent.blur(box);
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ cornerRadii: [24, 40, 24, 24] }));
});
