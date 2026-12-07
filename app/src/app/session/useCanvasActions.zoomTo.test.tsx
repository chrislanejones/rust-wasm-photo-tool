// @vitest-environment jsdom
//
// The set-zoom road (12-07-2026): useCanvasActions registers `zoomTo(percent)`
// in the view store while it is mounted, so voice ("zoom to 150") sets the
// engine's zoom the way the zoom buttons do: through the engine, then a
// state sync. Clamped to the engine's own limits. Not in Batch, whose view
// keeps its own zoom.
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useViewStore, ZOOM_MAX_PERCENT, ZOOM_MIN_PERCENT } from "@/stores/useViewStore";
import { useToolStore } from "@/stores/useToolStore";
import { useCanvasActions } from "./useCanvasActions";

vi.mock("@/components/ui/sonner", () => ({ toast: Object.assign(vi.fn(), { info: vi.fn(), error: vi.fn(), success: vi.fn() }) }));

const set_zoom = vi.fn();
const syncState = vi.fn();
const stamp = { toolRef: { current: { set_zoom } }, syncState } as never;

function mount() {
  return renderHook(() =>
    useCanvasActions({ stamp, exportFormat: "png" as never, quality: 90, exportCanvasBackground: false, canvasBgTransparent: false }),
  );
}

beforeEach(() => {
  set_zoom.mockReset();
  syncState.mockReset();
  useViewStore.setState({ zoomTo: null });
  useToolStore.setState({ activeTool: "brush" });
});

describe("zoomTo", () => {
  it("is registered while mounted, and gone after", () => {
    const view = mount();
    expect(useViewStore.getState().zoomTo).toBeTypeOf("function");
    view.unmount();
    expect(useViewStore.getState().zoomTo).toBeNull();
  });

  it("150 % sets the engine's zoom to 1.5 and syncs", () => {
    mount();
    expect(useViewStore.getState().zoomTo!(150)).toBe(true);
    expect(set_zoom).toHaveBeenCalledWith(1.5);
    expect(syncState).toHaveBeenCalledOnce();
  });

  it("clamps to the engine's limits", () => {
    mount();
    useViewStore.getState().zoomTo!(5000);
    expect(set_zoom).toHaveBeenLastCalledWith(ZOOM_MAX_PERCENT / 100);
    useViewStore.getState().zoomTo!(1);
    expect(set_zoom).toHaveBeenLastCalledWith(ZOOM_MIN_PERCENT / 100);
  });

  it("does nothing in Batch (its view has its own zoom)", () => {
    useToolStore.setState({ activeTool: "emoji" });
    mount();
    expect(useViewStore.getState().zoomTo!(150)).toBe(false);
    expect(set_zoom).not.toHaveBeenCalled();
  });
});
