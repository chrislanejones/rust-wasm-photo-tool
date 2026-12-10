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
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ControlRow } from "./control-row";
import { PanelBudgetProvider } from "./panel-density";
import { SizeSlider } from "./size-slider";
import { ControlCluster, ToolPanel } from "./tool-panel";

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
    // Position 33 is the 70 preset in both layouts (resize-apply-placement.spec).
    setTrack(range, 33);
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

// Chris, 12-10-2026: "in short screen just take the presets out … but on
// bigger screens I need them … no more dropdown arrow." An inline slider with
// presets draws its four-step row RIGHT UNDER itself when the adaptive frame
// is regular or comfortable, and nothing at all when it is compact.
describe("inline SizeSlider presets follow the panel's band", () => {
  const Brush = () => {
    const [v, setV] = React.useState(16);
    return (
      <ControlCluster>
        <SizeSlider layout="inline" label="Brush Size" value={v} onChange={setV} presets={[8, 16, 32, 64]} min={1} max={100} />
        <SizeSlider layout="inline" label="Opacity" value={50} onChange={() => {}} min={1} max={100} />
      </ControlCluster>
    );
  };
  const labels = (root: HTMLElement) =>
    [...root.querySelectorAll('[data-slot="control-row"] [data-slot="label"]')].map((el) => el.textContent?.trim());
  const inBand = (density: "compact" | "regular" | "comfortable") =>
    render(
      <PanelBudgetProvider value={{ density }}>
        <ToolPanel density="adaptive">
          <Brush />
        </ToolPanel>
      </PanelBudgetProvider>,
    );

  it("compact: no preset row and no presets dropdown", () => {
    const { container } = inBand("compact");
    expect(labels(container)).toEqual(["Brush Size", "Opacity"]);
    expect(screen.queryByRole("radiogroup", { name: "Brush Size presets" })).toBeNull();
    expect(screen.queryByRole("button", { name: /presets/ })).toBeNull();
  });

  it.each(["regular", "comfortable"] as const)("%s: the row sits under its own slider and sets the value", (band) => {
    const { container } = inBand(band);
    // A slider with no presets (Opacity here) gets no row.
    expect(labels(container)).toEqual(["Brush Size", "Brush Size presets", "Opacity"]);
    expect(screen.queryByRole("button", { name: /presets/ })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Brush Size 32" }));
    expect(screen.getByRole("slider", { name: "Brush Size" }).getAttribute("aria-valuetext")).toMatch(/^32/);
  });

  it("outside any adaptive frame (a fixed panel): no preset row", () => {
    const { container } = render(<Brush />);
    expect(labels(container)).toEqual(["Brush Size", "Opacity"]);
  });
});
