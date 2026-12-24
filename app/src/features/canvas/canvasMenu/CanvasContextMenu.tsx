// The canvas's ONE right-click entry point. It decides, per right-click,
// between the compact tile menu (every visible Create tile — Night 1's five,
// Night 2's eight) and the long-standing Radix menu (everything else, and any
// right-click while a pasted image is being placed), through
// `resolveCanvasMenu`.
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
import { useCallback, useEffect, useRef, useState, type MutableRefObject, type ReactNode, type RefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import type { StampSettings } from "@/lib/types";
import { activateSubTool } from "@/features/tools/activateSubTool";
import { subToolByKey } from "@/features/tools/toolGroups";
import type { ShapeZOrderMenu } from "@/hooks/useShapeZOrderMenu";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useToolStore } from "@/stores/useToolStore";
import { useUIStore } from "@/stores/useUIStore";
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { usePenSession } from "@/features/canvas/penSession";
import { useOcrSession } from "@/features/tools/ocrSession";
import { usePanelActionsStore } from "@/features/tools/panelActions";
import { describeCoverage } from "@/lib/selectionCoverage";
import { isPatchmatchEnabled } from "@/lib/patchmatch";
import { pinLabelKind, pinLabelText } from "@/lib/pinLabel";
import { useBreakpoint } from "@/lib/useBreakpoint";
import { nextPinNumber } from "@/lib/pinSteps";
import { CompactCanvasMenu, type CanvasMenuCommands } from "./CompactCanvasMenu";
import { FallbackCanvasMenu } from "./FallbackCanvasMenu";
import { resetTileSettings } from "./tileReset";
import {
  compactTileOf,
  imagePointAt,
  resolveCanvasMenu,
  type CompactCommandId,
} from "./resolveCanvasMenu";
import { useT } from "@/lib/i18n";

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
  /** The engine — Text's Font row offers only the faces it has registered. */
  engineRef: MutableRefObject<ImageHorseTool | null>;
  /** A pasted image is being placed: the compact menu stays out of its way. */
  pastePlacementActive: boolean;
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
  engineRef,
  pastePlacementActive,
}: CanvasContextMenuProps) {
  useT(); // resolveCanvasMenu answers in the language of the moment
  const [captured, setCaptured] = useState<Captured | null>(null);
  const anchorCount = usePenSession((s) => s.anchorCount);
  const editing = usePenSession((s) => s.editing);
  const setToolSettings = useToolStore((s) => s.setToolSettings);
  // Night 2's inputs — each read from the store the sidebar reads.
  const emoji = useToolStore((s) => s.toolSettings.emoji);
  const pinKind = useToolStore((s) => pinLabelKind(s.toolSettings.pinLabel));
  const pinSequence = useAnnotationStore((s) => s.pinSequence);
  const pinNext = useAnnotationStore((s) => s.pinNext);
  const canRenumber = useAnnotationStore((s) => s.pinSequence.gaps && s.renumberPins !== null);
  const ocrExtract = useOcrSession((s) => s.extract);
  const ocrBusy = useOcrSession((s) => s.busy);
  const ocrAiEnabled = useOcrSession((s) => s.aiEnabled);
  const online = useUIStore((s) => s.onlineFeaturesEnabled);
  const tierPending = useUIStore((s) => s.tierPending);
  // The same test AppShell mounts the Tools panel by: in the dock layout it
  // is the Tools TAB, and `showTools` alone does not put it on screen.
  const dock = useBreakpoint().dock;
  const toolsPanelOpen = useUIStore((s) => (dock ? s.masterTab === "tools" : s.showTools));
  const shape = useToolStore((s) => s.toolSettings.shape);
  // Night 4: the lit panel's own published actions, and Select's coverage.
  const panelActions = usePanelActionsStore((s) => (subToolKey ? s.byKey[subToolKey] : undefined));
  const coverage = useToolStore((s) => s.selectionCoverage);
  const { onOpenChange: onShapeMenuOpenChange } = shapeZMenu;

  // A deferred open (a right-click mid-stroke opens on pointerup) that has
  // not fired yet. Anything that closes the menu — a tool or photo switch
  // included — cancels it, so it can never open on the next tool or photo.
  const pendingOpen = useRef<(() => void) | null>(null);
  const cancelPendingOpen = useCallback(() => {
    if (pendingOpen.current) window.removeEventListener("pointerup", pendingOpen.current);
    pendingOpen.current = null;
  }, []);
  useEffect(() => cancelPendingOpen, [cancelPendingOpen]);

  const close = useCallback(() => {
    cancelPendingOpen();
    setCaptured(null);
    onShapeMenuOpenChange(false);
  }, [onShapeMenuOpenChange, cancelPendingOpen]);

  // A photo switch invalidates the captured point (it was a pixel of the OLD
  // photo), and so does a tool switch from ANYWHERE ELSE: the menu was
  // resolved for one tile, and with every Create tile compact now, staying
  // open would show another tile's settings against a point captured for
  // the first. The one exception is a switch the menu makes itself (Eraser's
  // Switch to Brush): same photo, same point, and the panel re-renders as
  // the new tile on purpose. Subscriptions rather than effects-on-props, so
  // a stale capture can never re-appear when the user switches back.
  const ownSwitch = useRef(false);
  useEffect(() => {
    const offPhoto = useGalleryStore.subscribe((s, prev) => {
      if (s.activePhotoId !== prev.activePhotoId) close();
    });
    const offTool = useToolStore.subscribe((s, prev) => {
      if (s.activeSubTool === prev.activeSubTool) return;
      if (ownSwitch.current && compactTileOf(s.activeSubTool)) return;
      close();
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
      pastePlacementActive,
      magicEraserAvailable: isPatchmatchEnabled(),
      ocr: {
        panelReady: ocrExtract !== null,
        busy: ocrBusy,
        online,
        plan: ocrAiEnabled ? "ok" : tierPending ? "pending" : "none",
      },
      shape,
      emoji,
      pins: {
        next: pinLabelText(nextPinNumber(pinSequence.max, pinNext), pinKind),
        canRenumber,
      },
      toolsPanelOpen,
      panelActions,
      selection: coverage ? describeCoverage(coverage) : undefined,
      photoCount: commands.photoCount,
    });

  // While a pasted image is being placed the long-standing menu opens, as it
  // always did, so the trigger stays enabled for it.
  const compactTile = docReady && !pastePlacementActive ? compactTileOf(subToolKey) : undefined;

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
      cancelPendingOpen();
      const openLater = () => {
        pendingOpen.current = null;
        capture(clientX, clientY);
      };
      pendingOpen.current = openLater;
      window.addEventListener("pointerup", openLater, { once: true });
      return;
    }
    capture(clientX, clientY);
  };

  const run = (id: CompactCommandId) => {
    const p = captured?.point;
    if (id.startsWith("panel:")) {
      // Read at press time: the panel's handler as it is NOW, or nothing if
      // the panel closed meanwhile — never a stale closure.
      const key = subToolKey;
      const action = key
        ? usePanelActionsStore.getState().byKey[key]?.find((a) => `panel:${a.id}` === id)
        : undefined;
      if (action && action.disabledReason === undefined) action.run();
      close();
      return;
    }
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
      case "reset-magic-eraser":
        setToolSettings((s) => resetTileSettings(s, "magic-eraser"));
        return;
      case "reset-text":
        setToolSettings((s) => resetTileSettings(s, "text"));
        return;
      case "reset-shape-style":
        setToolSettings((s) => resetTileSettings(s, "shapes"));
        return;
      case "reset-stamp":
        setToolSettings((s) => resetTileSettings(s, "stamps"));
        return;
      // The Tools panel's OWN Extract Text (ocrSession.ts): its gates, its
      // toasts, its job, and its result where the panel shows it. Read at
      // press time, so a panel that closed meanwhile is never called.
      case "ocr-extract":
        useOcrSession.getState().extract?.();
        break;
      case "open-tools-panel":
        if (dock) useUIStore.getState().setMasterTab("tools");
        else useUIStore.getState().setShowTools(true);
        break;
      case "pins-renumber": {
        // Re-checked at press time: a pin removed since the menu opened can
        // leave no gap, and then there is nothing to renumber.
        const a = useAnnotationStore.getState();
        if (a.pinSequence.gaps) a.renumberPins?.();
        break;
      }
      case "switch-to-brush": {
        const brush = subToolByKey("create/brush");
        ownSwitch.current = true;
        try {
          if (brush) activateSubTool(brush); // the panel re-renders as Brush
        } finally {
          ownSwitch.current = false;
        }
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
          engineRef={engineRef}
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
