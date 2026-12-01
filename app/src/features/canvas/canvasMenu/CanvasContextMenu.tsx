// The canvas's ONE right-click entry point. It decides, per right-click,
// between the compact tile menu (five Create tiles, Night 1) and the
// long-standing Radix menu (everything else), through `resolveCanvasMenu`.
//
// One trigger, never two: the Radix ContextMenuTrigger stays the element's
// only contextmenu handler. When the lit tile has a compact menu the trigger
// is `disabled` (which also stops Radix's touch long-press from opening the
// old menu underneath) and this component's handler takes the event instead.
//
// What is captured AT OPEN, and dropped on close or on a photo switch: the
// client point, the image pixel under it (or none), and the photo it belongs
// to. "Sample color here" and "Set clone source here" act on that pixel, not
// on wherever the pointer is when the item is clicked.
import { useCallback, useEffect, useState, type ReactNode, type RefObject } from "react";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import type { StampSettings } from "@/lib/types";
import { activateSubTool } from "@/features/tools/activateSubTool";
import { subToolByKey } from "@/features/tools/toolGroups";
import type { ShapeZOrderMenu } from "@/hooks/useShapeZOrderMenu";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useToolStore } from "@/stores/useToolStore";
import { usePenSession } from "@/features/canvas/penSession";
import { CompactCanvasMenu, type CanvasMenuCommands } from "./CompactCanvasMenu";
import { FallbackCanvasMenu } from "./FallbackCanvasMenu";
import { resetTileSettings } from "./tileReset";
import {
  compactTileOf,
  imagePointAt,
  resolveCanvasMenu,
  type CompactCommandId,
} from "./resolveCanvasMenu";

interface Captured {
  clientX: number;
  clientY: number;
  /** The image pixel under the right-click, or null outside the image. */
  point: { x: number; y: number } | null;
}

export interface CanvasContextMenuProps {
  /** The canvas host (`<main id="main-canvas">`). Wrapped by the trigger. */
  children: ReactNode;
  subToolKey: string | undefined;
  /** An image is loaded and no photo switch is in flight. */
  docReady: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  shapeZMenu: ShapeZOrderMenu;
  commands: CanvasMenuCommands;
  stampSettings: StampSettings;
  onStampSettingsChange: (s: StampSettings) => void;
  cloneSourceSet: boolean;
  setCloneSourceAt: (x: number, y: number) => void;
  clearCloneSource: () => void;
  /** Pick the color at an image pixel — the eyedropper's own pick. */
  sampleColorAt: (x: number, y: number) => void | Promise<void>;
}

export function CanvasContextMenu({
  children,
  subToolKey,
  docReady,
  canvasRef,
  shapeZMenu,
  commands,
  stampSettings,
  onStampSettingsChange,
  cloneSourceSet,
  setCloneSourceAt,
  clearCloneSource,
  sampleColorAt,
}: CanvasContextMenuProps) {
  const [captured, setCaptured] = useState<Captured | null>(null);
  const anchorCount = usePenSession((s) => s.anchorCount);
  const editing = usePenSession((s) => s.editing);
  const setToolSettings = useToolStore((s) => s.setToolSettings);
  const { onOpenChange: onShapeMenuOpenChange } = shapeZMenu;

  const close = useCallback(() => {
    setCaptured(null);
    onShapeMenuOpenChange(false);
  }, [onShapeMenuOpenChange]);

  // A photo switch invalidates the captured point (it was a pixel of the OLD
  // photo), and so does the lit tile leaving the five. Subscriptions rather
  // than effects-on-props, so a stale capture can never re-appear when the
  // user switches back.
  useEffect(() => {
    const offPhoto = useGalleryStore.subscribe((s, prev) => {
      if (s.activePhotoId !== prev.activePhotoId) close();
    });
    const offTool = useToolStore.subscribe((s, prev) => {
      if (s.activeSubTool !== prev.activeSubTool && !compactTileOf(s.activeSubTool)) close();
    });
    return () => {
      offPhoto();
      offTool();
    };
  }, [close]);

  const capture = useCallback(
    (clientX: number, clientY: number) => {
      const c = canvasRef.current;
      const point = c ? imagePointAt(clientX, clientY, c.getBoundingClientRect(), c.width, c.height) : null;
      setCaptured({ clientX, clientY, point });
    },
    [canvasRef],
  );

  const resolutionFor = (point: Captured["point"], gestureActive: boolean) =>
    resolveCanvasMenu({
      subToolKey,
      docReady,
      target: shapeZMenu.targetId !== null && point ? "shape" : point ? "canvas" : "outside",
      gestureActive,
      pen: { anchorCount, editing },
      cloneSourceSet,
    });

  const compactTile = docReady ? compactTileOf(subToolKey) : undefined;

  const onContextMenu = (e: React.MouseEvent) => {
    // Both surfaces offer the shape's stacking moves, so the hit test runs
    // for every right-click. It resolves a worker round trip later; the menu
    // shows the moves when it lands.
    shapeZMenu.onContextMenu(e);
    const { clientX, clientY, buttons } = e;
    const r = resolutionFor(null, (buttons & 1) !== 0);
    if (r.surface === "fallback") return; // the Radix trigger opens its menu
    e.preventDefault();
    if (r.surface === "defer") {
      // A stroke or a pen drag is in flight. Opening now would end it under
      // the menu; open where it was asked for once the button comes up.
      window.addEventListener("pointerup", () => capture(clientX, clientY), { once: true });
      return;
    }
    capture(clientX, clientY);
  };

  const run = (id: CompactCommandId) => {
    const p = captured?.point;
    const finish = usePenSession.getState().finish;
    switch (id) {
      case "sample-color":
        if (p) void sampleColorAt(p.x, p.y); // the Color row shows the result
        return;
      case "reset-brush":
        setToolSettings((s) => resetTileSettings(s, "brush"));
        return;
      case "reset-blur":
        setToolSettings((s) => resetTileSettings(s, "blur-brush"));
        return;
      case "reset-eraser":
        setToolSettings((s) => resetTileSettings(s, "eraser"));
        return;
      case "switch-to-brush": {
        const brush = subToolByKey("create/brush");
        if (brush) activateSubTool(brush); // the panel re-renders as Brush
        return;
      }
      // Pen: the overlay's own finish — Escape's, Enter's, and a cancel.
      case "pen-finish":
        finish?.("commit-open");
        break;
      case "pen-close":
        finish?.("commit-close", true);
        break;
      case "pen-cancel":
        finish?.("cancel");
        break;
      case "clone-set-source":
        if (p) setCloneSourceAt(p.x, p.y);
        break;
      case "clone-clear-source":
        clearCloneSource();
        break;
    }
    close();
  };

  const resolution = captured ? resolutionFor(captured.point, false) : null;
  const open = captured !== null && resolution?.surface === "compact";

  return (
    <>
      <ContextMenu onOpenChange={shapeZMenu.onOpenChange}>
        <ContextMenuTrigger asChild disabled={compactTile !== undefined} onContextMenu={onContextMenu}>
          {children}
        </ContextMenuTrigger>
        <FallbackCanvasMenu commands={commands} shapeZMenu={shapeZMenu} />
      </ContextMenu>
      {open && subToolKey && resolution?.surface === "compact" && (
        <CompactCanvasMenu
          open
          anchor={{ x: captured.clientX, y: captured.clientY }}
          subToolKey={subToolKey}
          resolution={resolution}
          commands={commands}
          shapeZMenu={shapeZMenu}
          stampSettings={stampSettings}
          onStampSettingsChange={onStampSettingsChange}
          onCommand={run}
          onClose={close}
          onReopenAt={(e) => {
            close();
            onContextMenu(e);
          }}
        />
      )}
    </>
  );
}
