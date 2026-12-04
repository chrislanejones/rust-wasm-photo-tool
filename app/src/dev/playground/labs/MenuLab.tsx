// Menu Lab: the canvas context menu exactly as the editor decides it. The
// fixture's canvas state goes through the real resolver (resolveCanvasMenu),
// and the surface it picks is the one that renders: the compact menu, the
// long-standing Radix menu, or "deferred" while a stroke is in flight.
//
// MOCK ENGINE. Every app-wide command and tile command is a recorder that
// logs its id; nothing paints, samples or exports. What a command DOES to a
// document is covered by the editor's specs (canvas-menu-*.spec.ts).
import { useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { CompactCanvasMenu } from "@/features/canvas/canvasMenu/CompactCanvasMenu";
import { FallbackCanvasMenu } from "@/features/canvas/canvasMenu/FallbackCanvasMenu";
import { resolveCanvasMenu } from "@/features/canvas/canvasMenu/resolveCanvasMenu";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import type { ImageHorseTool } from "stamp_tool";
import type { StampSettings } from "@/lib/types";
import { MENU_FIXTURES, STAMP_FIXTURE } from "../fixtures";
import { mockShapeZMenu, recorderCommands, type Log } from "../model";

export function MenuLab({ fixture, log, tile }: { fixture: string; log: Log; tile: string }) {
  const state = MENU_FIXTURES[fixture];
  const commands = useMemo(() => recorderCommands(state, log), [state, log]);
  const shapeZMenu = useMemo(() => mockShapeZMenu(state, log), [state, log]);
  const engineRef = useRef<ImageHorseTool | null>(null); // no engine: the Text tile lists no font faces
  const [stamp, setStamp] = useState<StampSettings>(STAMP_FIXTURE);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);

  const resolution = resolveCanvasMenu({
    subToolKey: tile,
    docReady: state.docReady,
    target: state.target,
    gestureActive: state.gestureActive,
    pen: { anchorCount: 0, editing: false },
    magicEraserAvailable: true,
    ocr: { panelReady: true, busy: false, online: true, plan: "ok" },
    shape: "rect",
    pins: { next: "1", canRenumber: false },
    toolsPanelOpen: false,
    photoCount: state.photoCount,
  });
  const describe =
    resolution.surface === "compact"
      ? `compact · tile ${resolution.tile} · ${resolution.status}`
      : resolution.surface === "fallback"
        ? `fallback (${resolution.reason})`
        : "defer: opens when the stroke ends";

  const openAt = (x: number, y: number) => {
    log(`open ${describe}`);
    setAnchor({ x, y });
  };
  const onStageContextMenu = (e: ReactMouseEvent) => {
    if (resolution.surface === "fallback") {
      log(`open ${describe}`);
      return; // the Radix trigger opens the long-standing menu
    }
    e.preventDefault();
    openAt(e.clientX, e.clientY);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-text-secondary" data-testid="menu-resolution">
        Resolves to: <strong>{describe}</strong>
      </p>
      <ContextMenu>
        <ContextMenuTrigger asChild disabled={resolution.surface !== "fallback"} onContextMenu={onStageContextMenu}>
          <div
            data-testid="menu-stage"
            className="h-64 rounded-xl border border-dashed border-border bg-bg-tertiary grid place-items-center text-sm text-text-secondary select-none"
          >
            Right-click here
          </div>
        </ContextMenuTrigger>
        <FallbackCanvasMenu commands={commands} shapeZMenu={shapeZMenu} />
      </ContextMenu>
      <button
        type="button"
        className="px-3 py-1.5 rounded-md border border-border text-sm"
        onClick={(e) => {
          const r = (e.currentTarget.previousElementSibling as HTMLElement).getBoundingClientRect();
          openAt(r.left + r.width / 2, r.top + r.height / 2);
        }}
        disabled={resolution.surface !== "compact"}
      >
        Open at centre
      </button>
      {anchor && resolution.surface === "compact" && (
        <CompactCanvasMenu
          open
          anchor={anchor}
          subToolKey={tile}
          resolution={resolution}
          commands={commands}
          shapeZMenu={shapeZMenu}
          stampSettings={stamp}
          onStampSettingsChange={(s) => {
            log(`onStampSettingsChange ${JSON.stringify(s)}`);
            setStamp(s);
          }}
          engineRef={engineRef}
          onCommand={(id) => log(`tile command ${id}`)}
          onClose={() => setAnchor(null)}
          onReopenAt={(e) => {
            e.preventDefault();
            openAt(e.clientX, e.clientY);
          }}
        />
      )}
    </div>
  );
}
