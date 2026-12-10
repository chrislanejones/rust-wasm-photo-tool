// The pending paste's actions, and which of their two homes shows them.
//
// A paste stacked as a layer gets a bar under its box (PastePlacementBar):
// Resize & Compress, Fill / Fit, New image, Delete, Place. The bar shows only
// where it has room under the box. A paste too big for that (the box down to
// the gallery strip or the window's edge) opens Tools › Layers instead, whose
// Layers section then heads with the same actions (PastePlacementPanel), and
// the bar steps aside while that panel is showing.
//
// Moved out of AppShell (its line ratchet), like the other session hooks.
import { useCallback } from "react";
import { pasteBarPlacement, type PastePlacementActions } from "@/features/canvas/pastePlacementActions";
import { activateSubTool } from "@/features/tools/activateSubTool";
import { subToolByKey } from "@/features/tools/toolGroups";
import type { PastePlacementRect, usePastePlacementTool } from "@/hooks/usePastePlacementTool";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";

const LAYERS_TILE = "edit/resize-layer";

interface Opts {
  pastePlacement: ReturnType<typeof usePastePlacementTool>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  /** Adds files to the gallery — "New gallery image" in the import dialog. */
  addPhotos: (files: File[]) => Promise<unknown> | void;
  /** Narrow layouts show one panel at a time, behind tabs. */
  dock: boolean;
  /** The start / New surface is up; in the dock layout it hides the panels. */
  startSurfaceOpen: boolean;
  /** The lit sub-tool's id, e.g. "resize-layer" for Tools › Layers. */
  activeSubToolId: string | undefined;
}

export function usePasteActions({
  pastePlacement,
  canvasRef,
  addPhotos,
  dock,
  startSurfaceOpen,
  activeSubToolId,
}: Opts) {
  const activeTool = useToolStore((s) => s.activeTool);
  // Whether Tools is on screen — the same test AppShell mounts it by.
  const toolsVisible = useUIStore((s) =>
    dock ? s.masterTab === "tools" && s.dockDrawerOpen && !startSurfaceOpen : s.showTools,
  );

  /** Tools › Layers, opened for a pending paste. The tool switch this takes
   *  carries the placement over instead of committing it. */
  const openLayersForPaste = useCallback(() => {
    const t = subToolByKey(LAYERS_TILE);
    if (!t || t.subTool.comingSoon) return;
    if (useToolStore.getState().activeTool !== t.subTool.tool) pastePlacement.keepThroughToolSwitch();
    activateSubTool(t);
    const ui = useUIStore.getState();
    if (dock) ui.setMasterTab("tools");
    else ui.setShowTools(true);
  }, [pastePlacement, dock]);

  /** Call right after placing a paste: when its bar has no room under the
   *  box, open Layers. Measured a frame later, once the import dialog is gone
   *  and the canvas has its size. */
  const offerActions = useCallback(
    (placed: PastePlacementRect | null) => {
      if (!placed) return;
      requestAnimationFrame(() => {
        const canvas = canvasRef.current;
        if (canvas && !pasteBarPlacement(placed, canvas).fits) openLayersForPaste();
      });
    },
    [canvasRef, openLayersForPaste],
  );

  /** "New image": undo the paste (and its layer), add the file to the gallery
   *  instead — what "New gallery image" in the dialog does. */
  const { pastedFile, cancel } = pastePlacement;
  const asNewImage = useCallback(() => {
    if (!pastedFile) return;
    cancel();
    void addPhotos([pastedFile]);
  }, [pastedFile, cancel, addPhotos]);

  // Only for a paste: Resize Layer has no source to compress or file to send,
  // and keeps its Enter / Esc / click-away.
  const pendingPaste: PastePlacementActions | null =
    pastePlacement.rect && pastePlacement.sourceSize
      ? {
          sourceSize: pastePlacement.sourceSize,
          canCompress: pastePlacement.canCompress,
          onCompress: () => void pastePlacement.compress(),
          filled: pastePlacement.filled,
          onFitFill: () => pastePlacement.fitTo(pastePlacement.filled ? "fit" : "fill"),
          onNewImage: pastedFile ? asNewImage : undefined,
          onDelete: cancel,
          onPlace: () => void pastePlacement.commit(),
        }
      : null;

  const layersPanelShowing = toolsVisible && activeTool === "arrow" && activeSubToolId === LAYERS_TILE.split("/")[1];

  return { pendingPaste, layersPanelShowing, offerActions };
}
