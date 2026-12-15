// @vitest-environment jsdom
//
// The Export "Under N KB" wiring: what invalidates a measurement, and where
// Resize… leads. The real undo-in-the-dialog case is in
// e2e/export-size-limit.spec.ts; this pins the key's inputs.
import { renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, expect, it, vi } from "vitest";

vi.hoisted(() => {
  vi.stubEnv("VITE_CONVEX_URL", "");
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", "");
});
afterAll(() => vi.unstubAllEnvs());
import { useExportSizeLimit } from "./useExportSizeLimit";
import { useUIStore } from "@/stores/useUIStore";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useZipRecipeStore } from "@/stores/useZipRecipeStore";

type Args = Parameters<typeof useExportSizeLimit>[0];

function args(state: Partial<{ historyNode: number; undoCount: number; redoCount: number }>, dock = false): Args {
  return {
    stamp: { toolRef: { current: null }, state: { historyNode: 1, undoCount: 1, redoCount: 0, width: 100, height: 100, layers: [], ...state } } as unknown as Args["stamp"],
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

// ── The size a recipe on Selected starts from ──────────────────────────────
// The recipe's own format picks the capture (useCanvasActions.exportAsInner),
// so with "Include canvas" and a transparent backing a JPEG recipe writes the
// photo only while a PNG dialog would write the padded canvas.

afterEach(() => {
  useZipRecipeStore.getState().setRecipeId(null);
  useUIStore.getState().setExportDialogOpen(false);
});

function canvasArgs(format: Args["exportFormat"], exportDims: { width: number; height: number }) {
  const photoOnly = vi.fn(async () => ({ width: 600, height: 400, free: vi.fn() }));
  const a: Args = {
    ...args({}),
    stamp: {
      toolRef: { current: { export_dims_excluding_background: photoOnly } },
      state: { historyNode: 1, undoCount: 1, redoCount: 0, width: 1000, height: 800, layers: [] },
    } as unknown as Args["stamp"],
    exportFormat: format,
    exportCanvasBackground: true,
    canvasBgTransparent: true,
    exportDims,
  };
  return { a, photoOnly };
}

it("a recipe that writes another format starts its Size row from the capture that format makes", async () => {
  useUIStore.getState().setExportDialogOpen(true);
  // PNG keeps the transparent canvas: the dialog's size is the whole canvas.
  const { a, photoOnly } = canvasArgs("png", { width: 1000, height: 800 });
  const { result, rerender } = renderHook((x: Args) => useExportSizeLimit(x), { initialProps: a });
  expect(result.current.size).toEqual({ width: 1000, height: 800 });

  // A WebP recipe keeps the canvas too: the dialog's size, no extra composite.
  useZipRecipeStore.getState().setRecipeId("builtin:article");
  rerender(a);
  expect(result.current.size).toEqual({ width: 1000, height: 800 });
  expect(photoOnly).not.toHaveBeenCalled();

  // A JPEG recipe can't write the transparent canvas: it captures the photo only.
  useZipRecipeStore.getState().setRecipeId("builtin:product");
  rerender(a);
  await waitFor(() => expect(result.current.size).toEqual({ width: 600, height: 400 }));
  expect(photoOnly).toHaveBeenCalledTimes(1);
});

it("the other way round: a JPEG dialog's photo-only size, a WebP recipe's whole canvas", () => {
  useUIStore.getState().setExportDialogOpen(true);
  const { a, photoOnly } = canvasArgs("jpeg", { width: 600, height: 400 });
  useZipRecipeStore.getState().setRecipeId("builtin:article");
  const { result } = renderHook(() => useExportSizeLimit(a));
  expect(result.current.size).toEqual({ width: 1000, height: 800 });
  expect(photoOnly).not.toHaveBeenCalled();
});
