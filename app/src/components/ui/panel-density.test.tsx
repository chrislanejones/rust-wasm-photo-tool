// @vitest-environment jsdom
//
// Adaptive panel density (UI Refinement Day 6, 12-09-2026). Pinned here: the
// band policy (thresholds, hysteresis, unknown sizes), that an adaptive frame
// resolves from the sidebar's budget and is exactly compact without one, that
// a density change never remounts a slider (same input, focus and value), the
// disclosure policy (follows the height while untouched, a click wins, never
// closes under focus, holdOpen), the observer's cleanup, and the dialog
// boundary. Geometry is measured in e2e/ui-refinement-adaptive.spec.ts.
import { describe, it, expect, afterEach, vi } from "vitest";
import * as React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  DENSITY_HYSTERESIS_PX,
  DENSITY_THRESHOLDS,
  atLeast,
  resolvePanelDensity,
  type PanelDensity,
} from "@/lib/panelDensity";
import {
  PanelBudgetProvider,
  PanelDensityBoundary,
  usePanelBudget,
} from "./panel-density";
import { ControlCluster, ToolPanel } from "./tool-panel";
import { SizeSlider } from "./size-slider";
import { CollapsibleSection } from "./collapsible-section";
import { ToolButton } from "./tool-button";

afterEach(cleanup);

describe("resolvePanelDensity", () => {
  const { regular: R, comfortable: C } = DENSITY_THRESHOLDS;
  const H = DENSITY_HYSTERESIS_PX;

  it("goes up at the thresholds from nothing", () => {
    expect(resolvePanelDensity(R - 1, null)).toBe("compact");
    expect(resolvePanelDensity(R, null)).toBe("regular");
    expect(resolvePanelDensity(C - 1, null)).toBe("regular");
    expect(resolvePanelDensity(C, null)).toBe("comfortable");
  });

  it("comes down only past the hysteresis, so a drag across a line does not thrash", () => {
    expect(resolvePanelDensity(R - 1, "regular")).toBe("regular");
    expect(resolvePanelDensity(R - H, "regular")).toBe("regular");
    expect(resolvePanelDensity(R - H - 1, "regular")).toBe("compact");
    expect(resolvePanelDensity(C - H, "comfortable")).toBe("comfortable");
    expect(resolvePanelDensity(C - H - 1, "comfortable")).toBe("regular");
    // A big drop lands where it belongs in one step.
    expect(resolvePanelDensity(200, "comfortable")).toBe("compact");
    // Oscillating within the band keeps it.
    let d: PanelDensity = resolvePanelDensity(R, null);
    for (const b of [R - 10, R + 5, R - 20, R + 1, R - H]) d = resolvePanelDensity(b, d);
    expect(d).toBe("regular");
  });

  it("an unknown or zero budget keeps what there is, compact when nothing", () => {
    expect(resolvePanelDensity(null, null)).toBe("compact");
    expect(resolvePanelDensity(0, "comfortable")).toBe("comfortable");
    expect(resolvePanelDensity(Number.NaN, "regular")).toBe("regular");
  });

  it("atLeast orders the bands", () => {
    expect(atLeast("comfortable", "regular")).toBe(true);
    expect(atLeast("regular", "comfortable")).toBe(false);
    expect(atLeast("compact", "compact")).toBe(true);
  });
});

function Panel({ density, children }: { density?: PanelDensity; children: React.ReactNode }) {
  const body = <ToolPanel density="adaptive">{children}</ToolPanel>;
  return density ? <PanelBudgetProvider value={{ density }}>{body}</PanelBudgetProvider> : body;
}

describe("ToolPanel density=adaptive", () => {
  it("is exactly compact with no sidebar budget (Settings dialog, playground, menus)", () => {
    const { container } = render(<Panel>x</Panel>);
    const frame = container.querySelector<HTMLElement>('[data-slot="tool-panel"]')!;
    expect(frame.dataset.density).toBe("compact");
    expect(frame.dataset.panelDensity).toBe("compact");
    expect(frame.className).toContain("space-y-3");
  });

  it("takes the sidebar's band, with a scale step per band", () => {
    for (const [d, cls] of [["compact", "space-y-3"], ["regular", "space-y-4"], ["comfortable", "space-y-6"]] as const) {
      const { container, unmount } = render(<Panel density={d}>x</Panel>);
      const frame = container.querySelector<HTMLElement>('[data-slot="tool-panel"]')!;
      expect(frame.dataset.panelDensity).toBe(d);
      expect(frame.className).toContain(cls);
      unmount();
    }
  });

  it("a fixed compact panel never adapts, even inside the sidebar", () => {
    const { container } = render(
      <PanelBudgetProvider value={{ density: "comfortable" }}>
        <ToolPanel density="compact">x</ToolPanel>
      </PanelBudgetProvider>,
    );
    const frame = container.querySelector<HTMLElement>('[data-slot="tool-panel"]')!;
    expect(frame.dataset.density).toBe("compact");
    expect(frame.dataset.panelDensity).toBeUndefined();
  });

  it("compact parts inside the frame follow it; regular tiles never drop below regular", () => {
    const { container } = render(
      <Panel density="comfortable">
        <ToolPanel density="compact">
          <ToolButton stacked compact>a</ToolButton>
          <ToolButton stacked>b</ToolButton>
        </ToolPanel>
      </Panel>,
    );
    const [a, b] = container.querySelectorAll<HTMLElement>("button");
    expect(a.dataset.tileDensity).toBe("comfortable");
    expect(b.dataset.tileDensity).toBe("comfortable");
    const inner = container.querySelectorAll<HTMLElement>('[data-slot="tool-panel"]')[1];
    expect(inner.dataset.panelDensity).toBe("comfortable");
    cleanup();
    const { container: c2 } = render(
      <Panel density="compact">
        <ToolButton stacked compact>a</ToolButton>
        <ToolButton stacked>b</ToolButton>
      </Panel>,
    );
    const [a2, b2] = c2.querySelectorAll<HTMLElement>("button");
    expect(a2.dataset.tileDensity).toBe("compact");
    expect(b2.dataset.tileDensity).toBe("regular");
  });

  it("a dialog or menu inside the panel keeps its own layout (the boundary)", () => {
    const { container } = render(
      <Panel density="comfortable">
        <PanelDensityBoundary>
          <ToolButton stacked compact>a</ToolButton>
        </PanelDensityBoundary>
      </Panel>,
    );
    expect(container.querySelector<HTMLElement>("button")!.dataset.tileDensity).toBe("compact");
  });

  it("changing band keeps the SAME slider input: value, focus and the typed field survive", () => {
    const onChange = vi.fn();
    const ui = (d: PanelDensity) => (
      <Panel density={d}>
        <ControlCluster>
          <SizeSlider layout="inline" label="Contrast" value={42} min={-100} max={100} onChange={onChange} />
        </ControlCluster>
      </Panel>
    );
    const { rerender } = render(ui("compact"));
    const range = screen.getByRole("slider", { name: "Contrast" });
    const box = screen.getByRole("spinbutton", { name: "Contrast value" });
    box.focus();
    rerender(ui("comfortable"));
    expect(screen.getByRole("slider", { name: "Contrast" })).toBe(range);
    expect(screen.getByRole("spinbutton", { name: "Contrast value" })).toBe(box);
    expect(document.activeElement).toBe(box);
    expect((range as HTMLInputElement).value).toBe("42");
    // Exactly one of each: no duplicate inputs or ids.
    expect(screen.getAllByRole("slider")).toHaveLength(1);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("CollapsibleSection autoOpen / holdOpen", () => {
  const section = (d: PanelDensity, extra: Partial<React.ComponentProps<typeof CollapsibleSection>> = {}) => (
    <Panel density={d}>
      <CollapsibleSection density="compact" label="Method & presets" summary="Lanczos3" autoOpen="regular" {...extra}>
        <input aria-label="inside" />
      </CollapsibleSection>
    </Panel>
  );
  const header = () => screen.getByRole("button", { name: /Method & presets/ });

  it("follows the height live while untouched", () => {
    const { rerender } = render(section("compact"));
    expect(header().getAttribute("aria-expanded")).toBe("false");
    rerender(section("regular"));
    expect(header().getAttribute("aria-expanded")).toBe("true");
    rerender(section("compact"));
    expect(header().getAttribute("aria-expanded")).toBe("false");
    // aria-controls always points at the region, hidden while shut.
    const region = document.getElementById(header().getAttribute("aria-controls")!)!;
    expect(region.hidden).toBe(true);
  });

  it("a person's click wins over any later height", () => {
    const { rerender, container } = render(section("regular"));
    fireEvent.click(header());
    expect(header().getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector<HTMLElement>('[data-slot="collapsible"]')!.dataset.auto).toBe("chosen");
    rerender(section("comfortable"));
    expect(header().getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(header());
    rerender(section("compact"));
    expect(header().getAttribute("aria-expanded")).toBe("true");
  });

  it("never closes under focus: the close waits until focus leaves", () => {
    const { rerender } = render(
      <>
        {section("regular")}
        <button>elsewhere</button>
      </>,
    );
    const inside = screen.getByLabelText("inside");
    act(() => inside.focus());
    rerender(
      <>
        {section("compact")}
        <button>elsewhere</button>
      </>,
    );
    expect(header().getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(inside);
    act(() => screen.getByRole("button", { name: "elsewhere" }).focus());
    expect(header().getAttribute("aria-expanded")).toBe("false");
  });

  it("holdOpen keeps a running operation in view at any height", () => {
    const { rerender } = render(section("compact", { holdOpen: true, autoOpen: "regular" }));
    expect(header().getAttribute("aria-expanded")).toBe("true");
    rerender(section("compact", { holdOpen: false, autoOpen: "regular" }));
    expect(header().getAttribute("aria-expanded")).toBe("false");
  });

  it("a legacy caller (defaultOpen only) reads it once, as before", () => {
    const ui = (open: boolean) => (
      <CollapsibleSection label="Placement" defaultOpen={open}>
        <span>x</span>
      </CollapsibleSection>
    );
    const { rerender } = render(ui(false));
    rerender(ui(true));
    expect(screen.getByRole("button", { name: /Placement/ }).getAttribute("aria-expanded")).toBe("false");
  });
});

describe("usePanelBudget", () => {
  /** A ResizeObserver we fire by hand, and a frame queue we flush by hand. */
  function harness() {
    const observe = vi.fn();
    const disconnect = vi.fn();
    let fire: (() => void) | undefined;
    class RO {
      constructor(cb: () => void) {
        fire = cb;
      }
      observe = observe;
      disconnect = disconnect;
      unobserve() {}
    }
    let frames: FrameRequestCallback[] = [];
    vi.stubGlobal("ResizeObserver", RO);
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    const flush = () =>
      act(() => {
        const run = frames;
        frames = [];
        run.forEach((f) => f(0));
      });
    return { observe, disconnect, resize: () => act(() => fire!()), flush };
  }
  const size = { client: 300, scroll: 300 };
  function Probe({ tool = "a", adaptive = true }: { tool?: string; adaptive?: boolean }) {
    const ref = React.useRef<HTMLDivElement>(null);
    const { density } = usePanelBudget(ref, tool);
    return (
      <div ref={ref} data-testid="body" data-seen={density}>
        <div data-panel-density={adaptive ? density : undefined} />
      </div>
    );
  }
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  const stubSizes = () => {
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => size.client);
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(() => size.scroll);
  };

  it("measures one box, resolves its band, writes the budget, and disconnects on unmount", () => {
    const h = harness();
    stubSizes();
    size.client = 300;
    size.scroll = 300;
    const { unmount } = render(<Probe />);
    const body = screen.getByTestId("body");
    expect(h.observe).toHaveBeenCalledTimes(1);
    expect(body.dataset.panelBudget).toBe("300");
    expect(body.dataset.measuredDensity).toBe("compact");
    // Never the frame's CSS hook: the body holds fixed panels too.
    expect(body.dataset.panelDensity).toBeUndefined();
    size.client = size.scroll = 800;
    h.resize();
    h.flush();
    expect(body.dataset.seen).toBe("comfortable");
    size.client = size.scroll = 700; // inside comfortable's hysteresis
    h.resize();
    h.flush();
    expect(body.dataset.seen).toBe("comfortable");
    unmount();
    expect(h.disconnect).toHaveBeenCalledTimes(1);
  });

  it("FIT: a panel that overflows its band steps down until it fits, and only down", () => {
    harness();
    stubSizes();
    size.client = 800;
    size.scroll = 900; // the comfortable layout does not fit
    render(<Probe />);
    const body = screen.getByTestId("body");
    expect(body.dataset.heightBand).toBe("comfortable");
    // Each step is checked before paint: comfortable → regular → compact
    // while it still overflows.
    expect(body.dataset.seen).toBe("compact");
    expect(body.dataset.fitCapped).toBe("true");
  });

  it("FIT: stops at the first band that fits", () => {
    harness();
    stubSizes();
    size.client = 800;
    // Fits once it is regular (the mock: content shrinks as density drops).
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(function (this: HTMLElement) {
      return this.dataset.seen === "comfortable" ? 900 : 780;
    });
    render(<Probe />);
    expect(screen.getByTestId("body").dataset.seen).toBe("regular");
  });

  it("FIT: a fixed panel's overflow is not stepped down, and a new tool tries its band again", () => {
    harness();
    stubSizes();
    size.client = 800;
    size.scroll = 900;
    const { rerender } = render(<Probe adaptive={false} />);
    expect(screen.getByTestId("body").dataset.seen).toBe("comfortable");
    rerender(<Probe tool="b" />);
    expect(screen.getByTestId("body").dataset.seen).toBe("compact");
    size.scroll = 700;
    rerender(<Probe tool="c" />);
    expect(screen.getByTestId("body").dataset.seen).toBe("comfortable");
  });

  it("FIT: a cap set while the body was briefly short lifts once the body grows past the hysteresis", () => {
    const h = harness();
    stubSizes();
    // The rail above has not settled yet: a comfortable-band body that is
    // momentarily too short for the panel.
    size.client = 740;
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(() => 800);
    render(<Probe />);
    expect(screen.getByTestId("body").dataset.seen).toBe("compact");
    // The rail settles: same band, 80px more body. The panel fits now.
    size.client = 820;
    h.resize();
    h.flush();
    expect(screen.getByTestId("body").dataset.heightBand).toBe("comfortable");
    expect(screen.getByTestId("body").dataset.seen).toBe("comfortable");
  });

  it("FIT: says when its window is open, so a test can wait for it to close", () => {
    const h = harness();
    stubSizes();
    size.client = 800;
    size.scroll = 700; // comfortable, and it fits
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    render(<Probe />);
    const body = screen.getByTestId("body");
    expect(body.dataset.fitSettling).toBe("true");
    now.mockReturnValue(10_000);
    h.flush();
    expect(body.dataset.fitSettling).toBe("false");
  });

  it("FIT: a same-band shrink after the settle window restarts the fit check", () => {
    const h = harness();
    stubSizes();
    size.client = 650;
    size.scroll = 600; // regular, and it fits
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    render(<Probe />);
    const body = screen.getByTestId("body");
    expect(body.dataset.seen).toBe("regular");
    // Long after the window closed, the window gets shorter: still regular,
    // but the panel no longer fits.
    now.mockReturnValue(10_000);
    size.client = 500;
    h.resize();
    h.flush();
    expect(body.dataset.heightBand).toBe("regular");
    // Judged once the body has held its size.
    now.mockReturnValue(10_200);
    h.flush();
    expect(body.dataset.seen).toBe("compact");
  });

  it("FIT: a click inside the body ends the window at once, so a section opened right away never changes the density", () => {
    const h = harness();
    stubSizes();
    size.client = 800;
    size.scroll = 700;
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    render(<Probe />);
    const body = screen.getByTestId("body");
    expect(body.dataset.seen).toBe("comfortable");
    // Well inside the window: the person opens a section and it overflows.
    now.mockReturnValue(200);
    fireEvent.pointerDown(body);
    size.scroll = 1200;
    h.flush();
    now.mockReturnValue(400);
    h.flush();
    expect(body.dataset.seen).toBe("comfortable");
    expect(body.dataset.fitCapped).toBe("false");
  });

  it("FIT: after the settle window, content growth (a section opened) never changes the density", () => {
    const h = harness();
    stubSizes();
    size.client = 800;
    size.scroll = 700;
    const now = vi.spyOn(performance, "now").mockReturnValue(0);
    render(<Probe />);
    expect(screen.getByTestId("body").dataset.seen).toBe("comfortable");
    now.mockReturnValue(10_000);
    size.scroll = 1200;
    h.flush();
    expect(screen.getByTestId("body").dataset.seen).toBe("comfortable");
  });
});
