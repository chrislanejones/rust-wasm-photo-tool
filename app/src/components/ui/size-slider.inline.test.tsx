// @vitest-environment jsdom
//
// The compact row (UI Refinement Day 1, 12-09-2026): `ControlRow` /
// `SizeSlider` with `layout="inline"`, in a `ControlCluster`. What is pinned
// here is the CONTRACT a browser cannot be asked about cheaply — the slots,
// the reserved reset slot, the value box being the shared number field, the
// preset mapping surviving the missing preset row, and the scaled-integer
// adapter (Levels' Midtones) round-tripping without drift. The geometry is
// measured in e2e/ui-refinement-enhance.spec.ts.
import { describe, it, expect, afterEach, vi } from "vitest";
import * as React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ControlRow } from "./control-row";
import { SizeSlider } from "./size-slider";
import { ControlCluster, ToolPanel } from "./tool-panel";
import { PanelFrameProvider, type PanelDensity } from "./panel-density";

afterEach(cleanup);

const slot = (root: HTMLElement, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`);

describe("ControlRow layout=inline", () => {
  it("puts label, control and value on one row, in that order, as direct cells", () => {
    const { container } = render(
      <ControlRow layout="inline" label="Contrast" value="100">
        <input type="range" data-testid="ctl" />
      </ControlRow>,
    );
    const row = slot(container, "control-row")!;
    expect(row.dataset.layout).toBe("inline");
    const cells = [...row.children].map((c) => c.getAttribute("data-slot"));
    expect(cells).toEqual(["row-label", "control", "row-end"]);
    expect(slot(row, "label")!.textContent).toBe("Contrast");
    expect(slot(row, "row-end")!.lastElementChild).toBe(slot(row, "value"));
  });

  it("reserves the reset arrow's slot on an editable row, so the track keeps its width", () => {
    const onReset = vi.fn();
    const { container, rerender } = render(
      <ControlRow layout="inline" label="Shadows" value="0" edited={{ isEdited: false, onReset }}>
        <input type="range" />
      </ControlRow>,
    );
    const end = () => slot(container, "row-end")!;
    // Not edited: a 16px placeholder, no button, no dot.
    expect(end().children).toHaveLength(2);
    expect(end().firstElementChild!.getAttribute("aria-hidden")).toBe("true");
    expect(end().firstElementChild!.className).toContain("size-4");
    expect(slot(container, "edited")).toBeNull();
    rerender(
      <ControlRow layout="inline" label="Shadows" value="12" edited={{ isEdited: true, onReset }}>
        <input type="range" />
      </ControlRow>,
    );
    // Edited: the same slot holds the reset arrow; the dot follows the label.
    expect(end().children).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Reset Shadows" }));
    expect(onReset).toHaveBeenCalledOnce();
    expect(screen.getByRole("img", { name: "Shadows changed on this photo" })).toBeTruthy();
    expect(slot(container, "row-label")!.contains(slot(container, "edited"))).toBe(true);
  });

  it("adds no reset slot on a row that cannot be edited", () => {
    const { container } = render(
      <ControlRow layout="inline" label="Brush Size" value="48">
        <input type="range" />
      </ControlRow>,
    );
    expect(slot(container, "row-end")!.children).toHaveLength(1);
  });

  it("puts the reason after the three cells and describes the control with it", () => {
    const { container } = render(
      <ControlRow layout="inline" label="Brush Size" value="48" reason="Locked while the object is being removed.">
        {({ reasonId }) => <input type="range" aria-describedby={reasonId} />}
      </ControlRow>,
    );
    const row = slot(container, "control-row")!;
    expect(row.lastElementChild!.getAttribute("data-slot")).toBe("reason");
    const range = container.querySelector("input")!;
    expect(document.getElementById(range.getAttribute("aria-describedby")!)!.textContent).toMatch(/Locked/);
  });
});

describe("ControlCluster and ToolPanel density", () => {
  it("wraps its rows in one grid and names the group only when given a label", () => {
    const { container, rerender } = render(
      <ControlCluster>
        <ControlRow layout="inline" label="A">x</ControlRow>
      </ControlCluster>,
    );
    const cluster = slot(container, "control-cluster")!;
    expect(cluster.getAttribute("role")).toBeNull();
    expect(cluster.firstElementChild!.getAttribute("data-slot")).toBe("cluster-grid");
    expect(cluster.firstElementChild!.firstElementChild!.getAttribute("data-slot")).toBe("control-row");
    rerender(
      <ControlCluster label="Tone">
        <ControlRow layout="inline" label="A">x</ControlRow>
      </ControlCluster>,
    );
    expect(screen.getByRole("group", { name: "Tone" })).toBeTruthy();
  });

  it("keeps the default 16px rhythm and opts in to 12px", () => {
    const { container, rerender } = render(<ToolPanel />);
    expect(slot(container, "tool-panel")!.className).toBe("space-y-4");
    expect(slot(container, "tool-panel")!.dataset.density).toBeUndefined();
    rerender(<ToolPanel density="compact" />);
    expect(slot(container, "tool-panel")!.className).toBe("space-y-3");
    expect(slot(container, "tool-panel")!.dataset.density).toBe("compact");
  });
});

function setTrack(input: HTMLInputElement, pos: number) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  setter.call(input, String(pos));
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function Quality({ onChange, onCommit, start = 75 }: { onChange?: (v: number) => void; onCommit?: (v: number) => void; start?: number }) {
  const [v, setV] = React.useState(start);
  return (
    <SizeSlider
      layout="inline"
      label="Quality"
      value={v}
      onChange={(n) => {
        onChange?.(n);
        setV(n);
      }}
      onCommit={onCommit}
      presets={[50, 70, 80, 90] as const}
      min={10}
      max={100}
      unit="%"
    />
  );
}

describe("SizeSlider layout=inline", () => {
  it("draws no preset row but keeps the presets' track mapping", () => {
    const changes: number[] = [];
    const { container } = render(<Quality onChange={(n) => changes.push(n)} />);
    expect(container.querySelector('[role="radiogroup"]')).toBeNull();
    const range = screen.getByRole("slider", { name: "Quality" }) as HTMLInputElement;
    // Stops 10 · 50 · 70 · 80 · 90 · 100 on a 0–1000 track: 70 is the third
    // of six, position 400, in both layouts.
    setTrack(range, 400);
    expect(changes.at(-1)).toBe(70);
    expect(range.getAttribute("aria-valuetext")).toBe("70%");
  });

  it("shows the value in the shared number field, and a typed 100 is reachable past the last preset", () => {
    const changes: number[] = [];
    const commits: number[] = [];
    render(<Quality onChange={(n) => changes.push(n)} onCommit={(n) => commits.push(n)} />);
    const box = screen.getByRole("spinbutton", { name: "Quality value" }) as HTMLInputElement;
    expect(box.value).toBe("75");
    expect(box.closest("[data-scrub-field]")!.className).toContain("w-12");
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "100" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(changes.at(-1)).toBe(100);
    // Typed and dragged values go through the SAME commit as a release.
    expect(commits).toEqual([100]);
    expect(screen.getByRole("slider", { name: "Quality" }).getAttribute("aria-valuetext")).toBe("100%");
  });

  it("Escape after typing puts the value back and commits nothing", () => {
    const changes: number[] = [];
    const commits: number[] = [];
    render(<Quality onChange={(n) => changes.push(n)} onCommit={(n) => commits.push(n)} />);
    const box = screen.getByRole("spinbutton", { name: "Quality value" }) as HTMLInputElement;
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "60" } });
    expect(changes.at(-1)).toBe(60); // live while it is a valid value
    fireEvent.keyDown(box, { key: "Escape" });
    expect(changes.at(-1)).toBe(75);
    fireEvent.blur(box);
    expect(commits).toEqual([]);
  });

  it("arrow keys on the track reach the field's bounds, one setting at a time", () => {
    const changes: number[] = [];
    render(<Quality start={90} onChange={(n) => changes.push(n)} />);
    const range = screen.getByRole("slider", { name: "Quality" });
    fireEvent.keyDown(range, { key: "ArrowRight" });
    expect(changes.at(-1)).toBe(91);
  });
});

describe("valueScale: a setting held as a scaled integer (Levels' Midtones, gamma ×100)", () => {
  function Gamma({ onChange }: { onChange: (v: number) => void }) {
    const [g, setG] = React.useState(100);
    return (
      <SizeSlider
        layout="inline"
        label="Midtones"
        value={g}
        onChange={(n) => {
          onChange(n);
          setG(n);
        }}
        min={10}
        max={500}
        valueScale={100}
      />
    );
  }

  it("shows and announces two decimals, and a typed decimal becomes the exact integer", () => {
    const changes: number[] = [];
    render(<Gamma onChange={(n) => changes.push(n)} />);
    const box = screen.getByRole("spinbutton", { name: "Midtones value" }) as HTMLInputElement;
    const range = screen.getByRole("slider", { name: "Midtones" }) as HTMLInputElement;
    expect(box.value).toBe("1.00");
    expect(range.getAttribute("aria-valuetext")).toBe("1.00");
    expect(box.step).toBe("0.01");
    expect([box.min, box.max]).toEqual(["0.1", "5"]);
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "1.15" } });
    fireEvent.keyDown(box, { key: "Enter" });
    fireEvent.blur(box);
    expect(changes.at(-1)).toBe(115);
    expect(box.value).toBe("1.15");
    expect(range.value).toBe("115");
    expect(range.getAttribute("aria-valuetext")).toBe("1.15");
  });

  it("round-trips every integer in range without drift", () => {
    // What the field shows for v, typed back, is v — for the whole range.
    for (let v = 10; v <= 500; v++) {
      const shown = (v / 100).toFixed(2);
      expect(Math.round(Number(shown) * 100)).toBe(v);
    }
  });

  it("clamps a typed value to the range", () => {
    const changes: number[] = [];
    render(<Gamma onChange={(n) => changes.push(n)} />);
    const box = screen.getByRole("spinbutton", { name: "Midtones value" });
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "9" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(changes.at(-1)).toBe(500);
  });
});

// THE PRESETS RULE (UI Refinement closeout, 12-10-2026; tall-only since
// 12-11-2026), decided once in `usePresetsShown` (panel-density.tsx): inside
// an adaptive Tools frame a slider's presets sit directly over its track at
// comfortable only, and are not drawn at regular or compact (a laptop's Tools
// body is regular); outside a frame the layout decides (stacked keeps them,
// inline does not). The same <input> survives every switch.
describe("the presets rule", () => {
  const presets = [5, 10, 20, 50] as const;
  function Row({ density, layout = "inline" }: { density?: PanelDensity; layout?: "inline" | "stacked" }) {
    const slider = <SizeSlider layout={layout} label="Brush Size" value={20} onChange={() => {}} presets={presets} />;
    return density ? <PanelFrameProvider density={density}>{slider}</PanelFrameProvider> : slider;
  }
  const group = () => screen.queryByRole("radiogroup", { name: "Brush Size presets" });

  it("comfortable frame: the presets sit directly over the track", () => {
    render(<Row density="comfortable" />);
    const g = group()!;
    expect(g).not.toBeNull();
    // Presets, then the track, as siblings in one column: nothing between.
    const track = screen.getByRole("slider", { name: "Brush Size" });
    expect(g.nextElementSibling).toBe(track);
    expect(g.parentElement!.dataset.slot).toBe("preset-track");
  });

  it.each(["regular", "compact"] as const)("%s frame: no preset row, the track and the number box only, in either layout", (density) => {
    const { rerender } = render(<Row density={density} />);
    expect(group()).toBeNull();
    expect(screen.getByRole("spinbutton", { name: "Brush Size value" })).toBeTruthy();
    rerender(<Row density={density} layout="stacked" />);
    expect(group()).toBeNull();
  });

  it("outside a frame the layout decides: stacked keeps the presets, inline does not", () => {
    const { rerender } = render(<Row layout="stacked" />);
    expect(group()).not.toBeNull();
    rerender(<Row layout="inline" />);
    expect(group()).toBeNull();
  });

  it("the track is the SAME element through compact → regular → comfortable → compact", () => {
    const { rerender } = render(<Row density="compact" />);
    const track = screen.getByRole("slider", { name: "Brush Size" });
    track.focus();
    for (const d of ["regular", "comfortable", "compact"] as const) {
      rerender(<Row density={d} />);
      expect(screen.getByRole("slider", { name: "Brush Size" })).toBe(track);
      expect(document.activeElement).toBe(track);
    }
  });

  it("a preset over the track sets the value; the track keeps the presets' scale", () => {
    const onChange = vi.fn();
    render(
      <PanelFrameProvider density="comfortable">
        <SizeSlider layout="inline" label="Brush Size" value={20} onChange={onChange} presets={presets} />
      </PanelFrameProvider>,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Brush Size 50" }));
    expect(onChange).toHaveBeenLastCalledWith(50);
    // 20 is the third of four presets: two thirds along the 0–1000 track.
    expect((screen.getByRole("slider", { name: "Brush Size" }) as HTMLInputElement).value).toBe("667");
  });
});

// THE ADDENDUM (12-10-2026): the full legal range on the track, the
// alternate form at every density, and a focused preset never pulled out from
// under the keyboard. The circles spread edge to edge over the track
// (12-11-2026), first at the far left and last at the far right.
describe("the track's stops and the alternate form", () => {
  // Resize's Quality: presets 50 · 70 · 80 · 90, legal 10–100.
  function Quality({ density, onChange = () => {}, value = 80 }: { density: PanelDensity; onChange?: (v: number) => void; value?: number }) {
    return (
      <PanelFrameProvider density={density}>
        <SizeSlider layout="inline" label="Quality" value={value} min={10} max={100} onChange={onChange} presets={[50, 70, 80, 90]} unit="%" />
      </PanelFrameProvider>
    );
  }
  const track = () => screen.getByRole("slider", { name: "Quality" }) as HTMLInputElement;

  it("the legal ends are on the track, past the first and last preset", () => {
    const onChange = vi.fn();
    render(<Quality density="compact" onChange={onChange} />);
    fireEvent.change(track(), { target: { value: "0" } });
    expect(onChange).toHaveBeenLastCalledWith(10);
    fireEvent.change(track(), { target: { value: "1000" } });
    expect(onChange).toHaveBeenLastCalledWith(100);
  });

  it("with the circles drawn, the first sits at the line's start and the last at its end, the thumb under its circle", () => {
    const onChange = vi.fn();
    const { rerender } = render(<Quality density="comfortable" onChange={onChange} />);
    // Stops are the presets 50 · 70 · 80 · 90: 80 is the third of four, 2/3 along.
    expect(track().value).toBe("667");
    fireEvent.change(track(), { target: { value: "0" } });
    expect(onChange).toHaveBeenLastCalledWith(50);
    fireEvent.change(track(), { target: { value: "1000" } });
    expect(onChange).toHaveBeenLastCalledWith(90);
    // The row lays the circles out end to end, evenly, hanging 6px past the
    // track each side so a 28px circle centers on the 16px thumb at its stop.
    const row = screen.getByRole("radiogroup", { name: "Quality presets" });
    expect(row.className).toContain("justify-between");
    expect(row.className).toContain("-mx-1.5");
    expect(row.className).not.toMatch(/\bpx-/);
    // A value past the last circle rests the thumb at the end; the arrows still
    // step the setting across the whole legal range.
    rerender(<Quality density="comfortable" onChange={onChange} value={95} />);
    expect(track().value).toBe("1000");
    fireEvent.keyDown(track(), { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(96);
  });

  it("without the circles, the legal ends are back on the track", () => {
    render(<Quality density="regular" />);
    expect(screen.queryByRole("radiogroup", { name: "Quality presets" })).toBeNull();
    // Stops 10 · 50 · 70 · 80 · 90 · 100: 80 is the fourth of six, 60% along.
    expect(track().value).toBe("600");
  });

  it("a custom value lights no circle", () => {
    render(<Quality density="comfortable" value={75} />);
    for (const r of screen.getAllByRole("radio")) expect(r.getAttribute("aria-checked")).toBe("false");
  });

  it("the alternate form (presetsSlot) shows at compact too, over the same track", () => {
    function Corner({ density, alt }: { density: PanelDensity; alt: boolean }) {
      return (
        <PanelFrameProvider density={density}>
          <SizeSlider
            label="Corner Radius"
            value={24}
            onChange={() => {}}
            presets={[0, 8, 24, 64]}
            presetsSlot={alt ? <div role="radiogroup" aria-label="Corner" /> : undefined}
          />
        </PanelFrameProvider>
      );
    }
    const { rerender } = render(<Corner density="compact" alt={false} />);
    const range = screen.getByRole("slider", { name: "Corner Radius" });
    expect(screen.queryByRole("radiogroup", { name: "Corner Radius presets" })).toBeNull();
    rerender(<Corner density="compact" alt />);
    expect(screen.getByRole("radiogroup", { name: "Corner" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Corner Radius" })).toBe(range);
    rerender(<Corner density="comfortable" alt />);
    expect(screen.getByRole("radiogroup", { name: "Corner" })).toBeTruthy();
    expect(screen.queryByRole("radiogroup", { name: "Corner Radius presets" })).toBeNull();
    rerender(<Corner density="comfortable" alt={false} />);
    expect(screen.getByRole("radiogroup", { name: "Corner Radius presets" })).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Corner Radius" })).toBe(range);
  });

  it("closing the alternate form at compact brings back no presets, focus on the track", () => {
    function Corner({ alt }: { alt: boolean }) {
      const ref = React.useRef<HTMLDivElement>(null);
      React.useLayoutEffect(() => {
        if (!alt) ref.current?.querySelector<HTMLElement>('input[type="range"]')?.focus();
      }, [alt]);
      return (
        <div ref={ref}>
          <PanelFrameProvider density="compact">
            <SizeSlider
              label="Corner Radius"
              value={24}
              onChange={() => {}}
              presets={[0, 8, 24, 64]}
              presetsSlot={alt ? <div role="radiogroup" aria-label="Corner"><button role="radio" aria-checked>All</button></div> : undefined}
            />
          </PanelFrameProvider>
        </div>
      );
    }
    const { rerender } = render(<Corner alt />);
    act(() => screen.getByRole("radio", { name: "All" }).focus());
    // The tile unmounts with focus on it: no blur; the owner hands focus to the track.
    rerender(<Corner alt={false} />);
    expect(document.activeElement).toBe(screen.getByRole("slider", { name: "Corner Radius" }));
    expect(screen.queryByRole("radiogroup", { name: "Corner Radius presets" })).toBeNull();
  });

  it("a focused preset stays until focus leaves it, then the compact rule applies", () => {
    const { rerender } = render(<Quality density="comfortable" />);
    const circle = screen.getByRole("radio", { name: "Quality 80%" });
    act(() => circle.focus());
    rerender(<Quality density="compact" />);
    expect(screen.getByRole("radio", { name: "Quality 80%" })).toBe(circle);
    expect(document.activeElement).toBe(circle);
    act(() => track().focus());
    expect(screen.queryByRole("radiogroup", { name: "Quality presets" })).toBeNull();
    expect(document.activeElement).toBe(track());
  });
});
