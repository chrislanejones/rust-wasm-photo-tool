// @vitest-environment jsdom
//
// Resize & Compress's Scale × Quality grid: what a cell writes, what lights it,
// the keyboard, and the change of room. Real layout is e2e/resize-grid.spec.ts.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useState } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PanelBudgetProvider, type PanelBudget } from "@/components/ui/panel-density";
import { ResizeSettings } from "./ResizeSettings";
import { useResizeView } from "./resizeView";

vi.mock("@/lib/encodeSupport", () => ({ canEncode: async () => false }));
vi.mock("@/lib/webPerf", () => ({ getImageWeight: async () => null, googleImageLimitBytes: () => 20_000 }));

const TALL: PanelBudget = { density: "comfortable", extraFits: true };
const onResize = vi.fn();
const onResizeOnly = vi.fn();

type Over = Partial<Parameters<typeof ResizeSettings>[0]> & { budget?: PanelBudget };
function Panel({ budget = TALL, ...over }: Over) {
  const [q, setQ] = useState(75);
  return (
    <TooltipProvider>
      <PanelBudgetProvider value={budget}>
        <ResizeSettings
          disabled={false}
          imageWidth={4000}
          imageHeight={3000}
          currentByteSize={900_000}
          currentMime="image/jpeg"
          originalByteSize={900_000}
          activePhotoId="A"
          quality={q}
          appliedQuality={75}
          onQualityChange={setQ}
          onQualityCommit={vi.fn()}
          onResize={onResize}
          onResizeOnly={onResizeOnly}
          exportFormat="webp"
          onExportFormatChange={vi.fn()}
          compressProgress={{ completed: 0, total: 0 }}
          {...over}
        />
      </PanelBudgetProvider>
    </TooltipProvider>
  );
}

const box = (name: RegExp) => screen.getByRole("spinbutton", { name }) as HTMLInputElement;
const dims = () => `${box(/^width$/i).value}×${box(/^height$/i).value}`;
const cell = (scale: number, quality: number) =>
  screen.getByRole("gridcell", { name: new RegExp(`^${scale} percent scale, quality ${quality},`) });
const lit = () => screen.getAllByRole("gridcell").filter((c) => c.getAttribute("aria-selected") === "true");
const readout = () => screen.getByTestId("resize-grid-readout").textContent;
const pick = (scale: number, quality: number) => fireEvent.click(cell(scale, quality));

beforeEach(() => {
  useResizeView.setState({ view: "grid" });
  vi.clearAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

it("one click sets both drafts from the photo's size, never from the last pick, and commits nothing", async () => {
  render(<Panel />);
  expect(lit()).toHaveLength(0); // 100%, but quality 75 is no column
  pick(50, 70);
  expect(dims()).toBe("2000×1500");
  expect(box(/^Quality value$/).value).toBe("70");
  expect(lit()).toEqual([cell(50, 70)]);
  expect(readout()).toContain("2000×1500 · Quality 70%");
  pick(75, 70);
  expect(dims()).toBe("3000×2250");
  for (let i = 0; i < 3; i++) pick(50, 70);
  expect(dims()).toBe("2000×1500");
  expect(onResize).not.toHaveBeenCalled();
  expect(onResizeOnly).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Apply Resize & Compression" }));
  });
  expect(onResize).toHaveBeenCalledTimes(1);
  expect(onResize).toHaveBeenCalledWith(2000, 1500, 3);
});

it.each([
  ["portrait", 3000, 4000],
  ["odd sides", 1333, 777],
  ["one pixel", 1, 1],
])("%s: a cell writes exactly what the Scale box writes", (_name, imageWidth, imageHeight) => {
  render(<Panel imageWidth={imageWidth} imageHeight={imageHeight} />);
  for (const scale of [25, 50, 75, 100]) {
    pick(scale, 80);
    const fromGrid = dims();
    const scaleBox = box(/^Scale value$/);
    fireEvent.focus(scaleBox);
    fireEvent.change(scaleBox, { target: { value: "10" } });
    fireEvent.change(scaleBox, { target: { value: String(scale) } });
    fireEvent.keyDown(scaleBox, { key: "Enter" });
    expect(dims(), `${scale}%`).toBe(fromGrid);
  }
});

it("a custom value clears the check, with no snapping; an unlocked shape goes back in proportion on a pick", () => {
  render(<Panel />);
  pick(50, 70);
  // 2001 of 4000 still reads 50% on the slider.
  fireEvent.change(box(/^width$/i), { target: { value: "2001" } });
  expect(box(/^width$/i).value).toBe("2001");
  expect(lit()).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Lock aspect ratio" }));
  fireEvent.change(box(/^width$/i), { target: { value: "2000" } });
  fireEvent.change(box(/^height$/i), { target: { value: "700" } });
  expect(lit()).toHaveLength(0);
  pick(50, 70);
  expect(dims()).toBe("2000×1500");
});

it("hover and focus describe a cell and change nothing; leaving puts the draft back", async () => {
  vi.useFakeTimers();
  const measureApply = vi.fn(async () => ({ bytes: 312_000, kept: false }));
  render(<Panel measureApply={measureApply} />);
  pick(50, 70);
  expect(screen.getByTestId("resize-grid-weight").textContent).toBe("JPEG …");
  await act(async () => { await vi.advanceTimersByTimeAsync(400); });
  expect(screen.getByTestId("resize-grid-weight").textContent).toBe("JPEG 312 KB");
  measureApply.mockClear();

  fireEvent.pointerEnter(cell(25, 90));
  expect(readout()).toBe("1000×750 · Quality 90%"); // no size: that one was never measured
  await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
  expect(measureApply).not.toHaveBeenCalled();
  expect(dims()).toBe("2000×1500");
  fireEvent.pointerLeave(screen.getByRole("grid"));
  expect(readout()).toBe("2000×1500 · Quality 70%JPEG 312 KB");

  // A new pick never shows the last one's size.
  pick(75, 70);
  expect(screen.getByTestId("resize-grid-weight").textContent).toBe("JPEG …");
});

it("is one Tab stop; arrows move without picking and stop at the edges", () => {
  render(<Panel />);
  const stops = () => screen.getAllByRole("gridcell").filter((c) => c.tabIndex === 0);
  expect(stops()).toEqual([cell(25, 50)]);
  pick(50, 70);
  expect(stops()).toEqual([cell(50, 70)]);
  act(() => cell(50, 70).focus());
  fireEvent.pointerEnter(cell(50, 70)); // a mouse resting there
  const press = (key: string, init = {}) => fireEvent.keyDown(document.activeElement!, { key, ...init });
  press("ArrowDown");
  expect(document.activeElement).toBe(cell(75, 70));
  expect(readout()).toBe("3000×2250 · Quality 70%");
  expect(dims()).toBe("2000×1500");
  press("End");
  press("ArrowRight");
  expect(document.activeElement).toBe(cell(75, 90));
  press("Home", { ctrlKey: true });
  press("ArrowUp");
  expect(document.activeElement).toBe(cell(25, 50));
  expect(stops()).toHaveLength(1);
  act(() => (document.activeElement as HTMLElement).blur());
  expect(stops()).toEqual([cell(50, 70)]);
  expect(readout()).toContain("2000×1500 · Quality 70%");
});

it("no room: the grid goes, focus moves to Scale, the drafts and the same sliders stay; room brings the grid back", () => {
  const { rerender } = render(<Panel />);
  pick(50, 70);
  const scale = screen.getByRole("slider", { name: "Scale" });
  const quality = screen.getByRole("slider", { name: "Quality" });
  expect(screen.queryAllByRole("radiogroup", { name: / presets$/ })).toHaveLength(0);
  act(() => cell(50, 70).focus());
  rerender(<Panel budget={{ density: "regular", extraFits: true }} />);
  expect(screen.queryByRole("grid")).toBeNull();
  expect(screen.queryByRole("radiogroup", { name: "Quick values" })).toBeNull();
  expect(document.activeElement).toBe(scale);
  expect(dims()).toBe("2000×1500");
  // Tall, but not tall enough for the grid: the circles, as before.
  rerender(<Panel budget={{ density: "comfortable", extraFits: false }} />);
  expect(screen.getAllByRole("radiogroup", { name: / presets$/ })).toHaveLength(2);
  expect(screen.queryByRole("radiogroup", { name: "Quick values" })).toBeNull();
  rerender(<Panel />);
  expect(lit()).toEqual([cell(50, 70)]);
  expect(screen.getByRole("slider", { name: "Scale" })).toBe(scale);
  expect(screen.getByRole("slider", { name: "Quality" })).toBe(quality);
  // Focus elsewhere is left alone.
  act(() => box(/^width$/i).focus());
  rerender(<Panel budget={{ density: "compact" }} />);
  expect(document.activeElement).toBe(box(/^width$/i));
});

it("opens on Sliders, 10% included, and the switch goes both ways", () => {
  useResizeView.setState(useResizeView.getInitialState());
  render(<Panel />);
  expect(screen.queryByRole("grid")).toBeNull();
  expect(screen.getByRole("radio", { name: "Scale 10%" })).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "Grid" }));
  expect(screen.getAllByRole("gridcell")).toHaveLength(16);
  fireEvent.click(screen.getByRole("radio", { name: "Sliders" }));
  expect(screen.queryByRole("grid")).toBeNull();
});
