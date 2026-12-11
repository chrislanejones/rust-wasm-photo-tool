// @vitest-environment jsdom
//
// Keep-or-width (presets rule addendum, 12-10-2026): one slider whose left
// end is Keep (null in the store), with no dead gap between Keep and the
// least legal width, and every width up to the max reachable.
import * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PanelFrameProvider, type PanelDensity } from "@/components/ui/panel-density";
import { KeepOrWidthSlider, keepOrWidth } from "./BatchParts";

afterEach(cleanup);

describe("keepOrWidth", () => {
  it("0, negatives, blank and non-numbers are Keep", () => {
    for (const w of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) expect(keepOrWidth(w, false, 16, 16384)).toBeNull();
  });
  it("from Keep, anything in the gap lands on the minimum", () => {
    expect(keepOrWidth(1, true, 16, 16384)).toBe(16);
    expect(keepOrWidth(15, true, 16, 16384)).toBe(16);
  });
  it("from a width, a step into the gap is Keep", () => {
    expect(keepOrWidth(15, false, 16, 16384)).toBeNull();
  });
  it("legal widths are kept, rounded, and clamped to the max", () => {
    expect(keepOrWidth(16, false, 16, 16384)).toBe(16);
    expect(keepOrWidth(1234.4, false, 16, 16384)).toBe(1234);
    expect(keepOrWidth(99999, false, 16, 16384)).toBe(16384);
    expect(keepOrWidth(5000, false, 16, 3072)).toBe(3072);
  });
});

function Harness({ density = "compact", start = null, max, onChange }: {
  density?: PanelDensity; start?: number | null; max?: number; onChange?: (w: number | null) => void;
}) {
  const [v, setV] = React.useState<number | null>(start);
  return (
    <TooltipProvider>
      <PanelFrameProvider density={density}>
        <KeepOrWidthSlider label="Size" name="Output size" value={v} widths={[1080, 1600, 2048]} max={max}
          onChange={(w) => { onChange?.(w); setV(w); }} />
      </PanelFrameProvider>
    </TooltipProvider>
  );
}
const track = () => screen.getByRole("slider", { name: "Output size" }) as HTMLInputElement;
const box = () => screen.getByRole("spinbutton", { name: "Output size value" }) as HTMLInputElement;
const type = (v: string) => { fireEvent.focus(box()); fireEvent.change(box(), { target: { value: v } }); fireEvent.blur(box()); };

describe("KeepOrWidthSlider", () => {
  it("Keep is announced as Keep and named in the label", () => {
    render(<Harness />);
    expect(track().getAttribute("aria-valuetext")).toBe("Keep");
    expect(document.querySelector('[data-slot="label"]')!.textContent).toBe("Size · Keep");
  });

  it("the arrows cross the gap both ways: Keep → 16 → Keep", () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    fireEvent.keyDown(track(), { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(16);
    expect(track().getAttribute("aria-valuetext")).toBe("16px");
    fireEvent.keyDown(track(), { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(track().getAttribute("aria-valuetext")).toBe("Keep");
  });

  it("the track's ends are Keep and the max; a width past the last shortcut is reachable", () => {
    const onChange = vi.fn();
    render(<Harness start={1080} onChange={onChange} />);
    fireEvent.change(track(), { target: { value: "1000" } });
    expect(onChange).toHaveBeenLastCalledWith(16384);
    type("5000");
    expect(onChange).toHaveBeenLastCalledWith(5000);
    fireEvent.change(track(), { target: { value: "0" } });
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it("typed: 0 is Keep, 1234 is 1234, past the max clamps", () => {
    const onChange = vi.fn();
    render(<Harness start={1080} max={3072} onChange={onChange} />);
    type("1234");
    expect(onChange).toHaveBeenLastCalledWith(1234);
    type("0");
    expect(onChange).toHaveBeenLastCalledWith(null);
    type("9000");
    expect(onChange).toHaveBeenLastCalledWith(3072);
  });

  it("tall: Keep and the shortcuts sit over the track; regular and compact: none, same track", () => {
    const { rerender } = render(<Harness density="comfortable" start={1600} />);
    const t = track();
    const names = Array.from(screen.getByRole("radiogroup").querySelectorAll('[role="radio"]')).map((r) => r.textContent);
    expect(names).toEqual(["Keep", "1080", "1600", "2048"]);
    rerender(<Harness density="regular" start={1600} />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(track()).toBe(t);
    rerender(<Harness density="compact" start={1600} />);
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(track()).toBe(t);
  });

  it("the reset arrow goes back to Keep", () => {
    const onChange = vi.fn();
    render(<Harness start={1600} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /^Reset Size/ }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
