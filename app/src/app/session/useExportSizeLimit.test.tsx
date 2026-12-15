// @vitest-environment jsdom
//
// The Export "Under N KB" wiring: what invalidates a measurement, and where
// Resize… leads. The real undo-in-the-dialog case is in
// e2e/export-size-limit.spec.ts; this pins the key's inputs.
import { renderHook } from "@testing-library/react";
import { afterAll, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());
import { useExportSizeLimit } from "./useExportSizeLimit";
import { useUIStore } from "@/stores/useUIStore";
import { useGalleryStore } from "@/stores/useGalleryStore";

type Args = Parameters<typeof useExportSizeLimit>[0];

function args(state: Partial<{ historyNode: number; undoCount: number; redoCount: number }>, dock = false): Args {
  return {
    stamp: { toolRef: { current: null }, state: { historyNode: 1, undoCount: 1, redoCount: 0, ...state } } as unknown as Args["stamp"],
    exportFormat: "webp",
    quality: 80,
    exportCanvasBackground: false,
    canvasBgTransparent: false,
    exportDims: { width: 100, height: 100 },
    stem: () => "photo",
    close: vi.fn(),
    dock,
  };
}

it("an undo, a redo or a layer change is a new measurement", () => {
  const { result, rerender } = renderHook((a: Args) => useExportSizeLimit(a), { initialProps: args({}) });
  const before = result.current.docKey;
  // Undo: the history node and the counts move, nothing else does.
  rerender(args({ historyNode: 0, undoCount: 0, redoCount: 1 }));
  expect(result.current.docKey).not.toBe(before);
  const afterUndo = result.current.docKey;
  rerender(args({ historyNode: 0, undoCount: 0, redoCount: 1 }));
  expect(result.current.docKey).toBe(afterUndo);
  useGalleryStore.getState().bumpLayerRevision();
  rerender(args({ historyNode: 0, undoCount: 0, redoCount: 1 }));
  expect(result.current.docKey).not.toBe(afterUndo);
});

it("Resize… closes Export and shows Tools, in either layout", () => {
  useUIStore.getState().setShowTools(false);
  const wide = args({});
  renderHook(() => useExportSizeLimit(wide)).result.current.onResize();
  expect(wide.close).toHaveBeenCalled();
  expect(useUIStore.getState().showTools).toBe(true);

  useUIStore.getState().setMasterTab("gallery");
  const docked = args({}, true);
  renderHook(() => useExportSizeLimit(docked)).result.current.onResize();
  expect(useUIStore.getState().masterTab).toBe("tools");
});
