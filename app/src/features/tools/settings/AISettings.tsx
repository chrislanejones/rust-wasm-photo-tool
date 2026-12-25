// AI tool panel. Background Removal and Object Removal are wired to the
// Replicate + Convex pipeline (useAIJob). Text Extract (OCR) moved to the
// Text tool (TextSettings.tsx) — it's a text-shaped feature, not an
// image-shaped one, and it has its own dedicated useAIJob instance there now.
// 4x Upscale has NO placeholder anywhere any more: its grayed tile lived in
// the Quick Adjust grid, and that grid was retired when Enhance › Presets
// landed. There is no surface for it in the editor until it is built.
//
// Object Removal paints its mask ON THE CANVAS (ObjectRemovalOverlay), not in
// a popup. The old ObjectRemovalModal re-drew the frame onto a private canvas
// inside a portal and asked the user to paint there, at a third scale, beside
// the image they were actually editing. The mask bytes are unchanged — same
// strokes, same rasterizer, same black/white PNG at native resolution — only
// the surface moved. This panel keeps the controls (brush size, undo, clear,
// cancel, confirm) and the store holds the paint.
import { toast } from "@/components/ui/sonner";
import { useT, type MessageKey } from "@/lib/i18n";
import { RichText } from "@/components/ui/rich-text";
import { useEffect, useRef, useState } from "react";
import { Scissors, Eraser, BroomSparkles, Undo2 } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { StabilizerRow } from "./StabilizerRow";
import { Kbd } from "@/components/ui/kbd";
import { ControlCluster, ToolPanel } from "@/components/ui/tool-panel";
import { SizeSlider } from "@/components/ui/size-slider";
import { SectionHeader } from "@/components/ui/section-header";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import type { MutableRefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import type { ToolSettings } from "@/lib/types";
import { useAIJob, type AIResultPixels } from "@/hooks/useAIJob";
import { useToolStore, type EraserMode } from "@/stores/useToolStore";
import { isPatchmatchEnabled } from "@/lib/patchmatch";
import {
  buildObjectRemovalMaskPng,
  hasMaskPaint,
  pngDimensions,
} from "@/lib/objectRemovalMask";
import { useUIStore } from "@/stores/useUIStore";
import { usePublishPanelActions } from "@/features/tools/panelActions";
import { ErrorNote } from "@/components/ui/status-note";

const OPACITY_PRESETS = [25, 50, 75, 100] as const;
const HARDNESS_PRESETS = [25, 50, 75, 100] as const;
const ERASER_SIZE_PRESETS = [8, 16, 32, 64] as const;
/** Object Removal's mask brush, in IMAGE pixels. Spans the popup's old 8-120
 *  range so a mask painted before this change would be painted the same way
 *  now. */
const MASK_BRUSH_PRESETS = [8, 40, 80, 120] as const;

type LiveType = "rembg" | "inpaint";

// Deliberately NOT ToolModeToggle — that component mysteriously fails to
// re-render its render-prop body in this file's sibling TextSettings.tsx
// (root cause never pinned down after real investigation; see that file's
// history). A plain SectionHeader + a switch on `mode` is the proven-working
// pattern used there instead, so it's used here too rather than risk the bug.
//
// This array outlived the hoist: the TILES it fed now render in the header
// (SubtoolRow, via toolModes.ts LEGACY_SUBMODES.ai), but the per-mode
// title/info below is still resolved from here.
/** `title` and `info` are dictionary keys. */
const ERASER_MODES = [
  // Header reads "Eraser", matching the sub-tool tile. It said "Brush",
  // which named the implement rather than the tool and sat directly above
  // a "Brush Size" field, so the panel opened on the same word twice.
  { id: "brush", title: "aiTool.eraser", info: "aiTool.eraser.info" },
  { id: "magic", title: "aiTool.magic", info: "aiTool.magic.soon.info" },
] as const satisfies readonly { id: EraserMode; title: MessageKey; info: MessageKey }[];

interface AISettingsProps {
  aiEnabled?: boolean;
  activePhotoId: string | null;
  stampToolRef: MutableRefObject<ImageHorseTool | null>;
  /** Called with decoded RGBA pixels when an image model finishes. */
  onAIResult: (r: AIResultPixels) => void;
  /** Brush Eraser settings — this tool drives the canvas eraser directly
   *  (useEffectiveTool routes `activeTool === "ai"` to eraserTool in Brush
   *  mode, magicEraserTool in Magic Eraser mode), same size/hardness/opacity
   *  fields Paint's old Eraser sub-mode used (Magic Eraser reuses size +
   *  hardness only — see the `mode === "magic"` branch below). */
  settings: ToolSettings;
  onChange: (s: ToolSettings) => void;
}

/** Eraser tool (id "ai" — repurposed from AI). Brush eraser first (drag on
 *  canvas), then the AI-powered removal actions: Magic Eraser (local
 *  PatchMatch), Background Removal, Object Removal — Replicate-backed ->
 *  Paid tier only (see lib/tiers.ts). */
export function AISettings({
  aiEnabled = false,
  activePhotoId,
  stampToolRef,
  onAIResult,
  settings,
  onChange,
}: AISettingsProps) {
  const t = useT();
  const { run, retry, phase, busy, error } = useAIJob(onAIResult);
  const [lastType, setLastType] = useState<LiveType | null>(null);
  // Object Removal's mask lives in the tool store, because the surface it is
  // painted on (the canvas) is in a different subtree from these controls.
  const masking = useToolStore((s) => s.objectRemovalMasking);
  const setMasking = useToolStore((s) => s.setObjectRemovalMasking);
  const strokes = useToolStore((s) => s.objectRemovalStrokes);
  const maskBrush = useToolStore((s) => s.objectRemovalBrush);
  const setMaskBrush = useToolStore((s) => s.setObjectRemovalBrush);
  const undoStroke = useToolStore((s) => s.undoObjectRemovalStroke);
  const clearStrokes = useToolStore((s) => s.clearObjectRemovalStrokes);
  const setMaskBusy = useToolStore((s) => s.setObjectRemovalBusy);
  // Lives in the shared tool store (not local state) so canvas routing
  // (useEffectiveTool) can see which sub-mode is selected — the prerequisite
  // for Magic Eraser to receive paint strokes once that routing lands.
  const mode = useToolStore((s) => s.eraserMode);
  // The two Replicate modes have no row: they share the "AI" header below.
  const activeModeInfo = ERASER_MODES.find((m) => m.id === mode) ?? ERASER_MODES[0];
  // Magic Eraser — SHIPPED ON since v7.46; `ih_patchmatch` is a "0" kill
  // switch (see lib/patchmatch.ts), and this mode calls the same
  // remove_object that SelectSettings' Remove Object button does, on
  // release. With the switch killed (or on a wasm build without the export)
  // the tile falls back to ERASER_MODES' static "Coming soon" text below.
  const patchmatchEnabled = isPatchmatchEnabled();
  const headerInfo =
    mode === "magic" && patchmatchEnabled
      ? t("aiTool.magic.info")
      : t(activeModeInfo.info);

  /** The two Replicate-backed actions. They are ONE sub-tool (Enhance › AI)
   *  and both render together.
   *
   *  They used to be two exclusive modes picked from this panel's own tile row
   *  — but that row moved into the sub-tool header, and the five-group
   *  restructure then gave the header the GROUP's sub-tools instead of this
   *  tool's modes. Enhance › AI pins `eraserMode` to "rembg", and nothing was
   *  left that could set "inpaint", so Object Removal became unreachable.
   *  Rendering both buttons removes the dependence on a mode picker that no
   *  longer exists — and they were never really exclusive: they are two
   *  buttons, not two states. */
  const isReplicate = mode === "rembg" || mode === "inpaint";

  // Background and object removal upload the image — not offered while the
  // "Everything in your browser" switch is on (useAIJob refuses them too).
  const onlineFeaturesEnabled = useUIStore((s) => s.onlineFeaturesEnabled);
  // Signed in, tier not answered yet (app/session/useUserMode.ts): a press
  // then is "one moment", never the Paid-plan pitch to someone who has it.
  const tierPending = useUIStore((s) => s.tierPending);
  const canRun =
    aiEnabled && onlineFeaturesEnabled && !!activePhotoId && !!stampToolRef.current;

  /** Remove Background / Remove Object pressed — from the tiles below or the
   *  canvas menu (panelActions.ts), one handler, one set of gates. */
  const pressAi = (id: "rembg" | "inpaint") => {
    if (!aiEnabled) {
      toast.info(
        tierPending
          ? t("toast.checkingPlan")
          : t("toast.ai.needsPaid"),
      );
      return;
    }
    if (!onlineFeaturesEnabled) {
      toast.info(t("toast.ai.onlineOff"));
      return;
    }
    if (!canRun) return;
    if (id === "rembg") void runModel("rembg");
    else startMasking();
  };


  const runModel = async (type: "rembg") => {
    const tool = stampToolRef.current;
    if (!tool || !activePhotoId) return;
    const png = new Uint8Array(await tool.export_png());
    setLastType(type);
    void run(type, activePhotoId, png);
  };

  /** Put the canvas into mask-painting mode. Nothing is exported here: the
   *  popup had to capture the frame up front because it drew its own copy of
   *  it, and capturing early is what made its mask describe a document state
   *  that could already have moved on. The real canvas needs no copy, so the
   *  ONE engine read happens at confirm time instead — see below. */
  const startMasking = () => {
    if (!stampToolRef.current || !activePhotoId) return;
    // Deliberately touches NO job state — `lastType` is set at confirm, the
    // way the popup's own confirm did. Setting it here instead looked
    // harmless and was not: `lastType` + `phase` are read together, so
    // entering the mode after ANY finished job made the pair read
    // ("inpaint", "done") and the exit effect below fired on the spot. The
    // brush was unreachable for the rest of the session.
    setMasking(true);
  };

  const cancelMasking = () => setMasking(false);

  const confirmObjRemoval = async () => {
    const tool = stampToolRef.current;
    if (!tool || !activePhotoId || !hasMaskPaint(strokes)) return;
    // ATOMIC CAPTURE. One engine call, one document state: the source PNG is
    // read once, and the mask is rasterized to THAT PNG's own dimensions. The
    // mask therefore cannot be sized to a frame the source is not — which is
    // the failure mode a display-sized or separately-measured mask has, and
    // it is silent (the model erases the wrong region rather than erroring).
    const png = new Uint8Array(await tool.export_png());
    const { width, height } = await pngDimensions(png);
    const maskPng = await buildObjectRemovalMaskPng(strokes, width, height);
    setLastType("inpaint");
    // Masking stays ON while the model runs, so the painted region is still
    // visible over the object it is removing; the overlay stops taking the
    // pointer. The effect below drops both when the job lands.
    setMaskBusy(true);
    void run("inpaint", activePhotoId, png, maskPng);
  };

  const inpaintBusy = busy && lastType === "inpaint";
  /** At least one stroke exists — the same gate the popup's `hasMask` state
   *  was, derived from the strokes rather than tracked alongside them. */
  const painted = hasMaskPaint(strokes);

  // Leave mask mode when the inpaint job finishes, fails, or this panel goes
  // away (tool switch, sign-out, the AI sub-tool losing its Replicate mode).
  // A live overlay whose panel is gone would take every canvas click with no
  // way to confirm or cancel — the one way this mode could strand a user.
  const replicateAvailable = isReplicate && aiEnabled && onlineFeaturesEnabled;
  useEffect(() => {
    if (!replicateAvailable) setMasking(false);
  }, [replicateAvailable, setMasking]);

  // Watches the TRANSITION out of busy, not the value of `phase`. `phase` is
  // sticky — it sits on "done"/"error" until the next job starts — so a rule
  // written against it fires on state left over from the last run rather than
  // on this run ending. This arms only once a mask job is actually in flight
  // and fires only when that job stops being in flight.
  const inpaintRanRef = useRef(false);
  useEffect(() => {
    if (!masking) return;
    if (inpaintBusy) {
      inpaintRanRef.current = true;
      return;
    }
    if (inpaintRanRef.current) {
      inpaintRanRef.current = false;
      setMasking(false);
    }
  }, [masking, inpaintBusy, setMasking]);

  useEffect(() => () => setMasking(false), [setMasking]);

  // The canvas menu's Remove Background / Remove Object (panelActions.ts):
  // the tiles' own handler, the same gold key, the same "pressable whatever
  // the account" rule. Off only where the tiles are off. Not while a mask is
  // being painted — the panel replaces the tiles then, and so does the menu.
  const aiOff = busy ? t("panelAction.working") : !activePhotoId ? t("panelAction.noImage") : undefined;
  usePublishPanelActions(isReplicate && !masking ? "enhance/ai" : null, [
    { id: "rembg", label: t("aiTool.removeBackground"), pro: true, disabledReason: aiOff, run: () => pressAi("rembg") },
    { id: "inpaint", label: t("aiTool.removeObject"), pro: true, disabledReason: aiOff, run: () => pressAi("inpaint") },
  ]);

  return (
    // The four mode tiles moved to the ToolsSidebar header (SubtoolRow), which
    // reads/writes this same `eraserMode` via toolModes.ts. `-mt-2` went with
    // them — it only existed to tuck that row under the panel's top padding.
    // Enhance › AI is compact (UI Refinement Day 1, 12-09-2026), and the
    // Create erasers that share this file since Day 3.
    <ToolPanel density="adaptive">
      {/* The AI sub-tool owns BOTH Replicate actions, so its header names the
          sub-tool rather than whichever mode happens to be set. Brush and
          Magic Eraser are their own Create sub-tools and keep their own. */}
      {isReplicate ? (
        <SectionHeader
          title={t("aiTool.title")}
          info={t("aiTool.info")}
        />
      ) : (
        <SectionHeader title={t(activeModeInfo.title)} info={headerInfo} />
      )}

      {mode === "brush" && (
        <>
          {/* Local, free, no sign-in — useEffectiveTool routes activeTool
              "ai" to eraserTool while this panel is in Brush mode (magic
              mode below routes to magicEraserTool instead). */}
          <ControlCluster>
            <SizeSlider
              layout="inline"
              label={t("aiTool.eraser.size")}
              value={settings.eraserSize}
              min={1}
              max={100}
              onChange={(v) => onChange({ ...settings, eraserSize: v })}
              presets={ERASER_SIZE_PRESETS}
              // Its dots are holes onto the checkerboard: erasing reveals
              // transparency.
              variant="erase"
            />
            <SizeSlider
              layout="inline"
              label={t("aiTool.opacity")}
              min={1}
              max={100}
              value={settings.eraserOpacity}
              onChange={(v) => onChange({ ...settings, eraserOpacity: v })}
              presets={OPACITY_PRESETS}
              variant="opacity"
              unit="%"
            />
            <SizeSlider
              layout="inline"
              label={t("aiTool.hardness")}
              min={0}
              max={100}
              value={settings.eraserHardness}
              onChange={(v) => onChange({ ...settings, eraserHardness: v })}
              presets={HARDNESS_PRESETS}
              variant="hardness"
              unit="%"
            />
          </ControlCluster>
          {/* The engine has ALWAYS honoured this on the eraser — `erase_down`
              takes `settings.paintStabilizer` (usePaintTool.ts:91-98) and
              `types.ts:39` already documents the setting as "shared by the
              Paint brush and the Eraser". There was simply no control, so a
              working feature was unreachable from this panel. Visible in the
              panel, exactly as in Paint (#283). */}
          <StabilizerRow
            compact
            value={settings.paintStabilizer}
            onChange={(paintStabilizer) => onChange({ ...settings, paintStabilizer })}
          />
        </>
      )}

      {mode === "magic" &&
        (patchmatchEnabled ? (
          <>
            {/* Local, free, no sign-in — drag over the object, release, it's
                gone. No opacity control: the brush paints a binary
                selection mask (hard-edge day-1, see the Rust doc comment on
                `paint_selection_mask`), not alpha-blended pixels, so an
                opacity slider would promise a gradient this mode doesn't
                have. Same size/hardness fields Brush Eraser uses above —
                one physical brush, two different jobs. */}
            <ControlCluster>
              <SizeSlider
                layout="inline"
                label={t("aiTool.brushSize")}
                value={settings.eraserSize}
                min={1}
                max={100}
                onChange={(v) => onChange({ ...settings, eraserSize: v })}
                presets={ERASER_SIZE_PRESETS}
              />
              <SizeSlider
                layout="inline"
                label={t("aiTool.hardness")}
                min={0}
                max={100}
                value={settings.eraserHardness}
                onChange={(v) => onChange({ ...settings, eraserHardness: v })}
                presets={HARDNESS_PRESETS}
                variant="hardness"
                unit="%"
              />
            </ControlCluster>
            {/* Last, matching Brush Eraser above. The mask drag is the same
                paint stroke engine, so the same leash applies. */}
            <StabilizerRow
              compact
              value={settings.paintStabilizer}
              onChange={(paintStabilizer) => onChange({ ...settings, paintStabilizer })}
            />
          </>
        ) : (
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-theme-muted/40 px-2 py-0.5 text-2xs font-bold uppercase tracking-wider text-theme-foreground/70">
              {t("aiTool.magic.soon")}
            </span>
          </div>
        ))}

      {isReplicate && (
        <>

          {/* The same stacked tile group Select → Wand's Selection row uses,
              in ACTION mode (no `value`, so nothing ever lights). These were
              two hand-rolled `bg-purple-600` buttons with white text — a
              color that is in no theme token and a shape that matched nothing
              else in the sidebar, which is why they read as a different app.
              The key badge replaces the inline `Lock` glyph: same message,
              same corner as `Create AI Image`, and it no longer competes with
              the spinner for the row. */}
          {masking ? (
            /* ── Mask painting is live: the canvas is the surface ──────────
               These replace the two action tiles rather than sitting under
               them. While a mask is being painted, starting Background
               Removal is not a thing the user can coherently want, and the
               popup that used to own these controls made the same choice by
               covering the panel. */
            /* No card round it (12-09-2026): the bordered box was the only
               nested card in the sidebar. The mode is said in words — the
               lead-in names it — and the canvas shows the mask itself. */
            <div className="space-y-3" role="group" aria-label={t("aiTool.mask")} data-slot="mask-controls">
              <p className="text-2xs leading-relaxed text-text-secondary">
                <RichText
                  text={t("aiTool.mask.help")}
                  tags={{
                    lead: (text) => <span className="font-semibold text-text-primary">{text}</span>,
                    key: (text) => <Kbd>{text}</Kbd>,
                  }}
                />
              </p>
              <ControlCluster>
                <SizeSlider
                  layout="inline"
                  label={t("aiTool.brushSize")}
                  value={maskBrush}
                  min={8}
                  max={120}
                  onChange={setMaskBrush}
                  presets={MASK_BRUSH_PRESETS}
                  disabled={inpaintBusy}
                  reason={inpaintBusy ? t("aiTool.mask.locked") : undefined}
                />
              </ControlCluster>
              <div className="flex items-center gap-2">
                <Button
                  className="flex-1"
                  onClick={undoStroke}
                  disabled={!painted || inpaintBusy}
                  title={t("aiTool.mask.undo.title")}
                >
                  {/* "Undo Stroke", not "Undo": the top bar already has an
                      Undo, and two controls with the same accessible name
                      doing different things is exactly what a screen-reader
                      user cannot disambiguate. Same reason for Clear Mask. */}
                  <Undo2 /> {t("aiTool.mask.undo")}
                </Button>
                <Button
                  className="flex-1"
                  onClick={clearStrokes}
                  disabled={!painted || inpaintBusy}
                  title={t("aiTool.mask.clear.title")}
                >
                  <Eraser /> {t("aiTool.mask.clear")}
                </Button>
              </div>
              <div className="flex items-center gap-2">
                {/* Stays ENABLED while the job runs, and says what it does
                    then: the mask is already uploaded, so this dismisses the
                    overlay rather than cancelling the removal. Disabling it
                    would leave a mouse-only user behind a surface that takes
                    every canvas click until a job that may never settle does.
                    Escape is the keyboard twin and is never gated. */}
                <Button className="flex-1" onClick={cancelMasking}>
                  {inpaintBusy ? t("aiTool.mask.hide") : t("aiTool.mask.cancel")}
                </Button>
                <Button
                  size="large"
                  className="flex-1"
                  onClick={() => void confirmObjRemoval()}
                  disabled={!painted || !canRun || inpaintBusy}
                >
                  {inpaintBusy ? <Spinner size={14} /> : <BroomSparkles />}
                  {inpaintBusy
                    ? phase === "uploading"
                      ? t("aiTool.uploading")
                      : t("aiTool.removing")
                    : t("aiTool.removeObject")}
                </Button>
              </div>
            </div>
          ) : (
          // Two full-width rows, icon first, the gold key at the row's end
          // (12-09-2026; were two stacked tiles whose labels wrapped). Still
          // ACTION mode: two buttons, not a choice. Each row keeps the 44px
          // touch target (min-h-11, 06.1 §3) the stacked tiles met: the rows
          // are shorter than the tiles were, never smaller than a target.
          <ToolButtonGroup<"rembg" | "inpaint">
            columns={1}
            align="start"
            className="[&_button]:min-h-11"
            // Visible and pressable whatever the account (10-07): the key
            // badge in the corner says it's a Paid feature, and pressing it
            // without one explains why instead of a greyed-out tile and a
            // warning paragraph.
            disabled={busy || !activePhotoId}
            onChange={pressAi}
            options={[
              {
                id: "rembg",
                label:
                  lastType === "rembg" && phase === "uploading"
                    ? t("aiTool.uploading")
                    : lastType === "rembg" && phase === "running"
                      ? t("aiTool.removing")
                      : t("aiTool.removeBackground"),
                icon:
                  busy && lastType === "rembg"
                    ? () => <Spinner size={14} />
                    : Scissors,
                pro: true,
                title: t("aiTool.removeBackground.title"),
              },
              {
                id: "inpaint",
                label:
                  lastType === "inpaint" && phase === "uploading"
                    ? t("aiTool.uploading")
                    : lastType === "inpaint" && phase === "running"
                      ? t("aiTool.removing")
                      : t("aiTool.removeObject"),
                icon:
                  busy && lastType === "inpaint"
                    ? () => <Spinner size={14} />
                    : BroomSparkles,
                pro: true,
                title: t("aiTool.removeObject.title"),
              },
            ]}
          />
          )}
          {lastType === "rembg" && error && (
            // An error is never only a message: it says what failed and offers
            // the way back (Plan C §3).
            <div className="space-y-2">
              <ErrorNote>{error}</ErrorNote>
              <Button size="xs" variant="secondary" onClick={retry} disabled={busy}>
                {t("aiTool.retry")}
              </Button>
            </div>
          )}
          {lastType === "rembg" && phase === "done" && !error && (
            <p role="status" className="text-2xs text-success">
              {t("aiTool.removeBackground.done")}
            </p>
          )}

          {lastType === "inpaint" && error && (
            // An error is never only a message: it says what failed and offers
            // the way back (Plan C §3).
            <div className="space-y-2">
              <ErrorNote>{error}</ErrorNote>
              <Button size="xs" variant="secondary" onClick={retry} disabled={busy}>
                {t("aiTool.retry")}
              </Button>
            </div>
          )}
          {lastType === "inpaint" && phase === "done" && !error && (
            <p role="status" className="text-2xs text-success">
              {t("aiTool.removeObject.done")}
            </p>
          )}
        </>
      )}
    </ToolPanel>
  );
}
