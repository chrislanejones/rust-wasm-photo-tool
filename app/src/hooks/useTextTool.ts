import { useCallback, useEffect, useRef, useState } from "react";
import { useTextBoxStore } from "@/stores/useTextBoxStore";
import { noteCommit, registerAnnotationCommit } from "@/lib/annotationEdits";
import { layoutOnly } from "@/lib/ownsKeys";
import type { ImageHorseTool } from "stamp_tool";
import type { ToolSettings } from "@/lib/types";
import { parseColorSync, warmColorParser } from "@/lib/colorParser";
import { isTransparent } from "@/lib/colors";
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { measureTextAwaited, textInkOffsetBgAwaited } from "@/lib/engine/textMetricsCache";
import { faceCss } from "@/lib/engineFonts";
import { findForeignAnnotation } from "@/lib/annotationHitTest";
import { followLabels, removeText } from "@/hooks/usePinSteps";
import { useTextEditEnd } from "@/hooks/useTextEditEnd";
import { noBoxPreviewWidth, textAlignEngineArg, textAlignFromEngine, textBorderEngineArgs, textColorAlphaEngineArg, textStrokeEngineArgs } from "@/lib/textOverlaySettings";
import { holdTextAlignForEdit, holdTextLookForEdit, releaseTextEditHold, useToolStore } from "@/stores/useToolStore";
import { textLookOf, type AnnotationLook } from "@/lib/textLook";
import { placeStamp } from "@/lib/stamps";
import { joinedSetters } from "@/lib/commitSteps";
import { alignShiftFrom } from "@/lib/textPreviewLayout";

interface TextInput {
  screenX: number;
  screenY: number;
  canvasX: number;
  canvasY: number;
  text: string;
  rotation: number; // degrees, clockwise (matches CSS rotate())
  /** Snapshot of the style at the time the input opened. When editing an
   *  existing annotation we want to preserve its original style rather than
   *  whatever the toolbar currently shows. */
  fontSize: number;
  fontWeight: string;
  textColor: string;
}

/** Shape of one entry returned from `tool.get_text_annotations()`. */
interface AnnotationMeta extends AnnotationLook {
  id: number;
  text: string;
  x: number;
  y: number;
  font_size: number;
  /** Reflow width in canvas px; 0 = don't wrap. Absent on annotations from
   *  before v8.40, hence optional. */
  wrap_width?: number;
  /** Box height in canvas px; 0 = size the box to the text. Absent on
   *  annotations from before v8.41, hence optional. */
  box_height?: number;
  r: number;
  g: number;
  b: number;
  /** The text color's alpha 0-255 (v18, ADR-114); absent before it. */
  a?: number;
  bold: boolean;
  /** Engine typeface id; `""` = the embedded Liberation Sans. Absent on
   *  annotations from before v8.76, hence optional — `annotations_to_json`
   *  always writes it now, but a payload can outlive a reload. */
  font_id?: string;
  /** Where the text sits in its box, `row * 3 + column` (v16). */
  align?: number;
  rotation_deg: number;
  tile_w: number;
  tile_h: number;
  tile_offset_x: number;
  tile_offset_y: number;
  background_kind: number;
  bg_padding: number;
}

interface UseTextToolOptions {
  toolRef: React.RefObject<ImageHorseTool | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  settings: ToolSettings;
  flushToCanvas: () => void;
  syncState: () => void;
  active: boolean;
}

/**
 * Parse a color string to RGB bytes. Routes through the Rust `parse_color`
 * WASM export so we accept the same forms (#rgb, #rrggbb, #rrggbbaa, rgb(),
 * rgba()) as the swatch grid's + button. Alpha is dropped HERE: it travels
 * on its own, as `set_text_color_alpha` (v18, ADR-114). Falls back to a minimal #rrggbb parser only if WASM
 * hasn't loaded yet (extremely unlikely — useTextTool is always reached
 * after the WASM tool is constructed).
 */
function hexToRgb(input: string): [number, number, number] {
  const parsed = parseColorSync(input);
  if (parsed) return [parsed.r, parsed.g, parsed.b];
  // Cold-cache fallback for the very first text commit after a hard refresh.
  const h = input.replace("#", "");
  if (h.length < 6) return [0, 0, 0];
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

const BG_KIND_MAP = { none: 0, rect: 1, bubble: 2 } as const;

/** The typing overlay's CSS padding (screen px) — single source shared with
 *  CanvasArea's textarea style so the ink-anchor mapping below can't desync
 *  from the box's actual layout. */
export const TEXT_OVERLAY_PAD_X = 4;
export const TEXT_OVERLAY_PAD_Y = 2;

/** How far a centered or right-aligned text's anchor sits from where the
 *  left-aligned ink mapping puts it, canvas px (ADR-104 addendum).
 *
 *  Left text is anchored on its first glyph's ink: the commit maps the
 *  preview's glyphs onto the engine's. Lines placed INSIDE a box can't be
 *  anchored that way, because the engine aligns within its content width
 *  (`text::side_padding` a side) and the textarea within its own padding
 *  (TEXT_OVERLAY_PAD_X), so the two content boxes differ and the gap grows
 *  with the font size. For those the BOX is the anchor instead:
 *    center → the tile's box sits exactly where the preview's box was;
 *    right  → the content's right edges line up.
 *  A text with NO box (11-14-2026): the engine aligns its lines against the
 *  widest one, while the textarea aligns them inside its own content width
 *  (`noBoxPreviewWidth` less its padding). So the anchor is that content
 *  box: center → the engine's block center sits on the textarea's content
 *  center; right → their right edges meet. The block is the engine's own
 *  widest line (`text::measure`), placed after the first glyph's bearing,
 *  which the ink mapping already took off. 0 for left. editAnnotation subtracts the same shift, so commit → re-edit
 *  → commit doesn't drift. */
async function alignAnchorShift(
  tool: ImageHorseTool,
  text: string,
  fontSize: number,
  bold: boolean,
  fontId: string,
  align: number,
  wrapWidth: number,
  scaleX: number,
): Promise<number> {
  const column = align % 3;
  if (column === 0) return 0;
  const padX = TEXT_OVERLAY_PAD_X / (scaleX || 1);
  if (wrapWidth <= 0) {
    const [size, plain] = await Promise.all([
      measureTextAwaited(tool, text, fontSize, bold, fontId),
      textInkOffsetBgAwaited(tool, text, fontSize, bold, 0, 0, fontId),
    ]);
    const ctx = document.createElement("canvas").getContext("2d");
    if (!size || !size[0] || !plain || !ctx) return 0;
    const s = scaleX || 1;
    // The textarea's content width, canvas px, measured as CanvasArea does.
    const fs = fontSize * s;
    ctx.font = `${bold ? "bold" : "normal"} ${fs}px ${faceCss(fontId)}`;
    const content = (noBoxPreviewWidth(text, fs, (l) => ctx.measureText(l).width) - 2 * TEXT_OVERLAY_PAD_X) / s;
    return alignShiftFrom(column, wrapWidth, fontSize, size, plain, content, padX);
  }
  // The arithmetic lives in lib/textPreviewLayout so the open textarea can run
  // it too (ADR-106): the preview is laid out where this commit will land.
  const plain = await textInkOffsetBgAwaited(tool, text, fontSize, bold, 0, 0, fontId);
  return alignShiftFrom(column, wrapWidth, fontSize, undefined, plain, 0, padX);
}

export function useTextTool({
  toolRef,
  canvasRef,
  containerRef,
  settings,
  flushToCanvas,
  syncState,
  active,
}: UseTextToolOptions) {
  const [textInput, setTextInput] = useState<TextInput | null>(null);
  const textInputRef = useRef<TextInput | null>(null);
  textInputRef.current = textInput;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const [pendingText, setPendingText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastPositionRef = useRef<Omit<TextInput, "text"> | null>(null);
  /** When non-null, commitText updates the existing annotation instead of
   *  creating a new one. */
  const editingAnnotationId = useRef<number | null>(null);
  const { cancel: cancelEdit, opened: openedText } = useTextEditEnd({ textInputRef, editingAnnotationId, setTextInput, toolRef, flushToCanvas });
  /** Parsed annotation list — refreshed after every add/update/remove. */
  const [annotations, setAnnotations] = useState<AnnotationMeta[]>([]);
  /** Annotation id currently under the cursor (text-tool hover). */
  const [hoveredAnnotationId, setHoveredAnnotationId] = useState<number | null>(
    null,
  );

  const refreshAnnotations = useCallback(async () => {
    const tool = toolRef.current;
    if (!tool) {
      setAnnotations([]);
      return;
    }
    try {
      // The `raw` variable is doing real work here. Un-awaited it would be a
      // Promise, `JSON.parse` would throw on "[object Promise]", the catch below
      // would swallow it, and the annotation list would silently empty — the
      // loud failure converted back into a quiet one by a catch written for
      // malformed JSON.
      const raw = await tool.get_text_annotations();
      const parsed: AnnotationMeta[] = JSON.parse(raw);
      setAnnotations(parsed);
    } catch {
      setAnnotations([]);
    }
  }, [toolRef]);

  // A Smart Callout's label that moved (or re-sized with its text) redraws
  // its leader (lib/callouts.ts), against the engine's lists, not this one.
  // The bump re-reads both lists everywhere.
  const prevAnnotations = useRef(annotations);
  useEffect(() => {
    const before = prevAnnotations.current;
    prevAnnotations.current = annotations;
    const tool = toolRef.current;
    if (!tool || before === annotations || !before.length) return;
    void (async () => {
      if (!(await followLabels(tool, before))) return;
      flushToCanvas();
      useAnnotationStore.getState().bumpAnnotations();
    })();
  }, [annotations, toolRef, flushToCanvas]);

  useEffect(() => {
    if (!active) return;
    const handler = (e: CustomEvent<{ text: string }>) =>
      setPendingText(e.detail.text);
    window.addEventListener("prefill-text", handler as EventListener);
    return () =>
      window.removeEventListener("prefill-text", handler as EventListener);
  }, [active]);

  // Warm the Rust color parser so the first text-commit's hex→rgb runs
  // entirely through WASM (rather than the JS fallback).
  useEffect(() => {
    warmColorParser();
  }, []);

  // Keep annotations roughly in sync after photo loads or external mutations.
  useEffect(() => {
    // `void`: an effect cannot await, and this is a plain list reload with
    // nothing sequenced after it.
    if (active) void refreshAnnotations();
  }, [active, refreshAnnotations]);

  // After an undo/redo/jump in the history layer, the WASM annotation vector
  // may have changed even though no JS-side text op fired. Refresh and drop
  // any stale edit/hover state pointing at an annotation that no longer
  // exists at this history step.
  // Was a `text-annotations-changed` window event before stage 4; now driven by
  // the annotation-revision counter in the store. prevRev skips the mount run so
  // this fires only on an actual bump (matching the old event-only semantics).
  const annotationsRevision = useAnnotationStore((s) => s.annotationsRevision);
  const prevAnnotationsRev = useRef(annotationsRevision);
  useEffect(() => {
    if (prevAnnotationsRev.current === annotationsRevision) return;
    prevAnnotationsRev.current = annotationsRevision;
    const tool = toolRef.current;
    if (!tool) return;
    // ADR-024 Stage 3.5. An effect callback cannot be `async` — React reads the
    // returned Promise as its cleanup — so this is an async IIFE with a
    // cancellation flag. The flag is load-bearing: this fires on every
    // undo/redo/history jump, so behind the worker two revisions can be in
    // flight and land in either order, and a stale one would tear down the text
    // input for an annotation the newer revision had just confirmed still
    // exists. Same shape as `useDrawingTools`' revision effect (v8.9).
    let cancelled = false;
    void (async () => {
      let list: AnnotationMeta[] = [];
      try {
        list = JSON.parse(await tool.get_text_annotations());
      } catch {
        list = [];
      }
      if (cancelled) return;
      setAnnotations(list);
      // Drop the editing input if it points at a vanished annotation.
      if (editingAnnotationId.current !== null) {
        const stillThere = list.some((a) => a.id === editingAnnotationId.current);
        if (!stillThere) {
          editingAnnotationId.current = null;
          textInputRef.current = null;
          setTextInput(null);
          tool.set_editing_text(-1);
          releaseTextEditHold();
        }
      }
      // Drop stale hover.
      setHoveredAnnotationId((prev) =>
        prev === null || list.some((a) => a.id === prev) ? prev : null,
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [annotationsRevision, toolRef]);

  const commitText = useCallback(async () => {
    const ti = textInputRef.current;
    if (!ti) return;
    const editingId = editingAnnotationId.current;
    // ⚠️ Read the reflow width HERE, synchronously, for the same reason `ti`
    // and `editingId` are captured here: everything below this line is behind
    // an `await`, and clicking the canvas to commit ALSO opens a new text
    // input, which resets the width. Reading it at the point of use lost the
    // drag every time (committed annotation came back `wrap_width: 0` while a
    // direct engine call proved the setter itself worked).
    const wrapWidthAtCommit = useTextBoxStore.getState().wrapWidth;
    // Same capture, same reason, for the vertical axis (v8.41).
    const boxHeightAtCommit = useTextBoxStore.getState().boxHeight;
    // …and the Text in Box cell: it is put back to the saved preference once
    // this commit is done, so read it now.
    const alignAtCommit = textAlignEngineArg(settingsRef.current.textAlign);
    textInputRef.current = null;
    editingAnnotationId.current = null;
    setTextInput(null);
    const tool = toolRef.current;
    if (!tool) return;

    // Stop suppressing the baked tile — the committed annotation should render.
    tool.set_editing_text(-1);

    if (!ti.text.trim()) {
      // Empty text — if we were editing an existing annotation, remove it.
      if (editingId !== null) {
        // The emptied text is gone: its held look (and color) goes with it.
        releaseTextEditHold();
        await removeText(tool, editingId); // a callout's label takes the callout
        // A deleted text can't stay the Align target.
        useAnnotationStore
          .getState()
          .setSelectedObject((prev) =>
            prev?.type === "text" && prev.id === editingId ? null : prev,
          );
        await refreshAnnotations();
        flushToCanvas();
        syncState();
      }
      return;
    }

    // r,g,b ride on the create/edit call; the alpha (`#rrggbbaa`, the Text
    // Color row's Opacity · Alt) on its own joined setter below (v18).
    const [r, g, b] = hexToRgb(ti.textColor);
    const textAlpha = textColorAlphaEngineArg(ti.textColor);
    const bold = ti.fontWeight === "bold";

    // Pull background settings from the current toolSettings snapshot.
    const s = settingsRef.current;
    // The ENGINE's typeface id. `""` = the embedded Liberation Sans, which is
    // what a settings object written before v8.76 (or a panel that never
    // touched the dropdown) means. `TextSettings` only ever offers a face the
    // engine reports it HAS — see `engineFonts.ts` on why that ordering is
    // load-bearing for the metrics cache.
    const fontId = s.textFontId ?? "";
    const bgKind = BG_KIND_MAP[s.bgKind];
    const [bgR, bgG, bgB] = hexToRgb(s.bgColor);
    // The checkerboard swatch: a box with no paint — what a border-only
    // box (a stamp outline) is drawn on.
    const bgA = isTransparent(s.bgColor)
      ? 0
      : Math.round(Math.max(0, Math.min(100, s.bgOpacity)) * 2.55);
    const bgPadding = Math.max(0, Math.round(s.bgPadding));
    const bgCornerRadius = Math.max(0, Math.round(s.bgCornerRadius));
    // Tail angle in degrees, normalized to 0-359 for the Rust u32 param.
    const bgTail = ((Math.round(s.bgTail) % 360) + 360) % 360;

    // Ink-anchor mapping (ALL background kinds): the engine renders the
    // first line's glyph ink `text_ink_offset_bg` px inside the tile
    // (≈0.25·fontSize pad + ascent inset, plus the bubble tail margin +
    // bg_padding for background kinds), while the overlay shows the glyphs
    // at its content box (constant CSS padding). Without compensation the
    // committed rect/bubble lands `bg_padding` / `tail margin + bg_padding`
    // px below-right of its preview. Shift the stored anchor so engine ink
    // == overlay ink; editAnnotation applies the exact inverse, so re-edit
    // cycles don't drift.
    let x = Math.round(ti.canvasX);
    let y = Math.round(ti.canvasY);
    {
      const canvas = canvasRef.current;
      if (canvas) {
        const cr = canvas.getBoundingClientRect();
        const scaleX = cr.width / canvas.width || 1;
        const scaleY = cr.height / canvas.height || 1;
        // ADR-024 b1. The AWAITED twin, not the render-path form: this is the
        // commit path, it can wait, and a miss here commits text at the
        // uncorrected anchor — off its own preview.
        const ink = await textInkOffsetBgAwaited(
          tool,
          ti.text,
          ti.fontSize,
          bold,
          bgKind,
          bgPadding,
          fontId,
        );
        // NOT `?? [0, 0]`. A zero offset is not a neutral default here — it is
        // a wrong correction, and it would land committed text `bg_padding` +
        // tail-margin px off from its preview, which is the exact drift this
        // block exists to cancel. With no metric, apply no correction and keep
        // the uncorrected anchor, the same as the `if (canvas)` miss above.
        if (ink) {
          const shift = await alignAnchorShift(tool, ti.text, ti.fontSize, bold, fontId, alignAtCommit, wrapWidthAtCommit, scaleX);
          x = Math.round(ti.canvasX + TEXT_OVERLAY_PAD_X / scaleX - ink[0] + shift);
          y = Math.round(ti.canvasY + TEXT_OVERLAY_PAD_Y / scaleY - ink[1]);
        }
      }
    }

    // One commit is ONE undo step and one op-log gesture: the create/edit call,
    // then the setters for what it can't carry, joined into its step
    // (lib/commitSteps). As separate steps, a dragged box committed as three,
    // and the op log, which records them as fewer gestures, was then retired as
    // missing an edit, so a reload lost the box (33a, ADR-024-F7).
    //
    // v8.76 — the typeface: `update_text_annotation` takes no font parameter
    // (it PRESERVES the annotation's own), so an edit that changes the face
    // has to say so. v8.40 / v8.41 — the box's reflow width and HEIGHT, kept
    // adjacent on purpose: the two are one box, and the failure mode of this
    // pair is one of them being added and the other quietly forgotten. Rust
    // no-ops each when unchanged, so they're free on an ordinary commit.
    const targetId: number | null = await joinedSetters(
      tool,
      async () => {
        if (editingId !== null) {
          await tool.update_text_annotation(
            editingId,
            ti.text,
            ti.fontSize,
            r,
            g,
            b,
            bold,
            x,
            y,
            ti.rotation,
            bgKind,
            bgR,
            bgG,
            bgB,
            bgA,
            bgPadding,
            bgCornerRadius,
            bgTail,
          );
          return editingId;
        }
        return await tool.add_text_annotation(
          ti.text,
          ti.fontSize,
          r,
          g,
          b,
          bold,
          x,
          y,
          ti.rotation,
          bgKind,
          bgR,
          bgG,
          bgB,
          bgA,
          bgPadding,
          bgCornerRadius,
          bgTail,
          fontId,
        );
      },
      [
        async (id) => {
          if (id !== null && typeof tool.set_text_font === "function") await tool.set_text_font(id, fontId);
        },
        async (id) => {
          if (id !== null && typeof tool.set_text_wrap_width === "function") await tool.set_text_wrap_width(id, wrapWidthAtCommit);
        },
        async (id) => {
          if (id !== null && typeof tool.set_text_box_height === "function") await tool.set_text_box_height(id, boxHeightAtCommit);
        },
        // v16 — the line alignment in the box (ADR-104), same contract.
        async (id) => {
          if (id !== null) await tool.set_text_align(id, alignAtCommit);
        },
        // The soft drop shadow and the outline, same contract. These used to
        // run after the joined call, each its own snapshot, so a fresh text
        // with the shadow on was "Add Text" + "Text Shadow" (+ "Text Stroke"):
        // two or three undo steps for one commit (PARKING_LOT 08-28).
        async (id) => {
          if (id === null || id < 0) return;
          await tool.set_text_shadow(
            id,
            s.shadowBox,
            s.shadowText,
            s.shadowColor,
            Math.round(Math.max(0, Math.min(100, s.shadowOpacity)) * 2.55),
            Math.round(s.shadowOffsetX),
            Math.round(s.shadowOffsetY),
            Math.max(0, Math.round(s.shadowBlur)),
          );
        },
        async (id) => {
          if (id !== null && id >= 0) await tool.set_text_stroke(id, ...textStrokeEngineArgs(s));
        },
        // v17 — the box border (ADR-109), same contract.
        async (id) => {
          if (id !== null && id >= 0) await tool.set_text_border(id, ...textBorderEngineArgs(s));
        },
        // v18 — the text color's alpha (ADR-114), same contract.
        async (id) => {
          if (id !== null && id >= 0 && typeof tool.set_text_color_alpha === "function") await tool.set_text_color_alpha(id, textAlpha);
        },
      ],
    );
    releaseTextEditHold();
    await refreshAnnotations();
    flushToCanvas();
    syncState();
    // Was a `text-committed` window CustomEvent before stage 4.
    useAnnotationStore.getState().commitText(ti.text);
    // The just-committed text becomes the Align/Placement target, so the
    // grid (and numpad 1-9) can place it immediately after typing.
    if (targetId !== null && targetId >= 0) {
      useAnnotationStore.getState().setSelectedObject({
        key: `t${targetId}`,
        type: "text",
        id: targetId,
        label: "Text",
      });
    }
  }, [toolRef, canvasRef, flushToCanvas, syncState, refreshAnnotations]);

  /** Open the textarea on top of an existing annotation for re-editing. */
  const editAnnotation = useCallback(
    async (ann: AnnotationMeta) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const cr = canvas.getBoundingClientRect();
      const ctr = container.getBoundingClientRect();
      const scaleX = cr.width / canvas.width;
      const scaleY = cr.height / canvas.height;
      // Exact inverse of commitText's ink-anchor mapping (ALL background
      // kinds): the stored (x, y) is the engine tile origin; the overlay box
      // opens shifted so its glyphs sit exactly on the baked ink. Uses the
      // annotation's STORED kind/padding — the values its tile was built
      // with. Symmetry with the commit side means edit→commit round-trips
      // never drift.
      let boxX = ann.x;
      let boxY = ann.y;
      if (toolRef.current) {
        // ADR-024 b1. Awaited twin — the exact inverse of the commit mapping,
        // so a miss here makes re-edit cycles drift.
        const ink = await textInkOffsetBgAwaited(
          toolRef.current,
          ann.text,
          ann.font_size,
          ann.bold,
          ann.background_kind,
          ann.bg_padding,
          // The annotation's OWN face, not the panel's current pick — a
          // re-edit has to invert the mapping the commit applied, and the
          // commit used whatever face this annotation was written in.
          ann.font_id ?? "",
        );
        // Same reasoning as the commit path: no metric means no correction,
        // not a zero one. This is the exact inverse of the mapping applied on
        // commit, so a bogus value here makes re-edit cycles drift.
        if (ink) {
          const shift = await alignAnchorShift(
            toolRef.current, ann.text, ann.font_size, ann.bold, ann.font_id ?? "",
            ann.align ?? 0, ann.wrap_width ?? 0, scaleX || 1,
          );
          boxX = ann.x + ink[0] - TEXT_OVERLAY_PAD_X / (scaleX || 1) - shift;
          boxY = ann.y + ink[1] - TEXT_OVERLAY_PAD_Y / (scaleY || 1);
        }
      }
      const screenX = cr.left - ctr.left + boxX * scaleX;
      const screenY = cr.top - ctr.top + boxY * scaleY;
      const look = textLookOf(ann);
      const next: TextInput = {
        screenX,
        screenY,
        canvasX: boxX,
        canvasY: boxY,
        text: ann.text,
        rotation: ann.rotation_deg,
        fontSize: ann.font_size,
        fontWeight: ann.bold ? "bold" : "normal",
        // v18: with its alpha; a 0% text keeps its RGB (`textLookOf`).
        textColor: look.textColor,
      };
      lastPositionRef.current = {
        screenX,
        screenY,
        canvasX: boxX,
        canvasY: boxY,
        rotation: ann.rotation_deg,
        fontSize: ann.font_size,
        fontWeight: next.fontWeight,
        textColor: next.textColor,
      };
      editingAnnotationId.current = ann.id;
      openedText.current = ann.text;
      // v8.40 — reopen the box at the width it was committed with, so dragging
      // a corner CONTINUES the previous reflow instead of resetting it. The
      // engine is the source of truth for the width (annotations JSON); this
      // slice only mirrors it for the editing session.
      useTextBoxStore.getState().setWrapWidth(ann.wrap_width ?? 0);
      // v8.41 — and at the height, same reasoning. `?? 0` is load-bearing for
      // both: an annotation written before its axis existed has no field, and
      // 0 is exactly what it meant ("size the box to the text").
      useTextBoxStore.getState().setBoxHeight(ann.box_height ?? 0);
      // …and where the text sits in that box. The panel shows THIS text's
      // cell while it is open, so committing without touching the grid keeps
      // it, and a grid change stays with this text; closing the editor puts
      // the saved choice back (restoreTextAlignPreference).
      holdTextAlignForEdit(textAlignFromEngine(ann.align));
      // …and its whole look, its color included, for the same reason: a
      // commit reads the panel, so the panel has to hold what this text
      // already is (ADR-109). The Text Color row then builds its opacity
      // steps from THIS text's color, not the panel's last one.
      holdTextLookForEdit(look);
      textInputRef.current = next;
      setTextInput(next);
      // Suppress this annotation's baked tile while the textarea overlay is
      // open, so the user doesn't see a doubled copy underneath the editor.
      toolRef.current?.set_editing_text(ann.id);
      flushToCanvas();
      // Opening a text for editing — from the canvas OR the Reselect list —
      // makes it the object the Align/Placement grid acts on.
      useAnnotationStore.getState().setSelectedObject({
        key: `t${ann.id}`,
        type: "text",
        id: ann.id,
        label: "Text",
      });
      setTimeout(() => textareaRef.current?.focus(), 10);
    },
    [canvasRef, containerRef, toolRef, flushToCanvas, openedText],
  );

  /** Open an existing text annotation for editing by id (Reselect list).
   *  Reads a fresh annotation list so geometry is current. */
  const selectAnnotation = useCallback(
    async (id: number) => {
      const tool = toolRef.current;
      if (!tool) return;
      let list: AnnotationMeta[];
      try {
        list = JSON.parse(await tool.get_text_annotations());
      } catch {
        list = [];
      }
      const ann = list.find((a) => a.id === id);
      if (ann) await editAnnotation(ann);
    },
    [toolRef, editAnnotation],
  );

  /** Place the Stamps panel's stamp centered on (x, y), one undo step, and
   *  make it the selected object, as a committed text is. */
  const stampAt = useCallback(
    async (tool: ImageHorseTool, x: number, y: number) => {
      const { stampLabel, stampColor, stampSize } = settingsRef.current;
      const id = await placeStamp(tool, { label: stampLabel, color: stampColor, size: stampSize }, x, y);
      if (id === null) return;
      await refreshAnnotations();
      flushToCanvas();
      syncState();
      useAnnotationStore.getState().setSelectedObject({ key: `t${id}`, type: "text", id, label: "Stamp" });
    },
    [refreshAnnotations, flushToCanvas, syncState],
  );

  const onCanvasClick = useCallback(
    async (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!active) return;
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const tool = toolRef.current;
      const cr = canvas.getBoundingClientRect();
      const ctr = container.getBoundingClientRect();
      const screenX = e.clientX - ctr.left;
      const screenY = e.clientY - ctr.top;
      const canvasX = ((e.clientX - cr.left) * canvas.width) / cr.width;
      const canvasY = ((e.clientY - cr.top) * canvas.height) / cr.height;

      // Hit-test existing annotations first.
      if (tool) {
        // ⚠️ ORDINARY AWAITS, NOT A CAPTURE — deliberately. This looks like the
        // pen hit-test that became `capture_pen_hit` in v7.94 and is NOT the
        // same problem: `commitText()` MUTATES between the two reads (it can
        // `remove_text_annotation`), so the id is read pre-commit and the
        // geometry post-commit ON PURPOSE, and a single atomic call would have
        // to sit on one side of the commit or the other. `find` returning
        // undefined is a HANDLED case — it falls through to a fresh text input,
        // which is right for emptying a text and clicking where it used to be.
        // See docs/engine-worker-capture-sweep.md (git history; moved out of the repo 2026-09-17), "Capture 4 is withdrawn".
        //
        // Un-awaited, `hitId` would be a Promise and `Promise >= 0` is false —
        // no crash, just a click on existing text silently opening a NEW blank
        // box instead of editing it.
        const hitId = await tool.text_annotation_at(
          Math.round(canvasX),
          Math.round(canvasY),
        );
        if (hitId >= 0) {
          // AWAITED: the read below must see the post-commit list.
          if (textInputRef.current) await commitText();
          // Parse fresh list so we pick up the latest geometry.
          let list: AnnotationMeta[];
          try {
            list = JSON.parse(await tool.get_text_annotations());
          } catch {
            list = [];
          }
          const ann = list.find((a) => a.id === hitId);
          if (ann) {
            await editAnnotation(ann);
            return;
          }
        } else {
          // #50 — A MISS NOW MEANS A MISS.
          //
          // `text_annotation_at` answers for the ACTIVE layer only, but the
          // canvas composites every visible layer. So -1 has two meanings and
          // this code used to collapse them into one: click a text that lives
          // on another layer, get -1, fall through, and open a fresh blank box
          // ON TOP of the thing you were aiming at. That is the whole of the
          // reported "crosstalk".
          //
          // Ask the other visible layers before deciding the canvas is empty.
          // If one of them has ink here, do nothing at all — the click was
          // aimed at something, and inventing a new annotation over it is the
          // one response that is certainly wrong.
          //
          // Costs N engine reads on a MISS only; a hit on the active layer
          // (the common case) returns above without touching this path.
          const foreign = await findForeignAnnotation(
            tool,
            Math.round(canvasX),
            Math.round(canvasY),
          );
          if (foreign) return;
        }
      }

      // Stamps (ADR-109): a miss places the panel's stamp instead of opening
      // a blank box. A hit already opened that stamp for editing above.
      if (useToolStore.getState().textMode === "stamps") {
        if (textInputRef.current) await commitText();
        if (tool) await stampAt(tool, canvasX, canvasY);
        return;
      }

      // Else open a fresh blank text input at the click position.
      if (textInputRef.current) await commitText();
      const { fontSize, fontWeight, textColor } = settingsRef.current;
      const pos = {
        screenX,
        screenY,
        canvasX,
        canvasY,
        rotation: 0,
        fontSize,
        fontWeight,
        textColor,
      };
      lastPositionRef.current = pos;
      const next: TextInput = { ...pos, text: pendingText };
      editingAnnotationId.current = null;
      // New text sizes its box to itself until a handle says otherwise.
      useTextBoxStore.getState().clearWrapWidth();
      textInputRef.current = next;
      setTextInput(next);
      if (pendingText) setPendingText("");
      setTimeout(() => textareaRef.current?.focus(), 10);
    },
    [
      active,
      canvasRef,
      containerRef,
      toolRef,
      commitText,
      pendingText,
      editAnnotation,
      stampAt,
    ],
  );

  const setTextPosition = useCallback(
    (canvasX: number, canvasY: number) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const cr = canvas.getBoundingClientRect();
      const ctr = container.getBoundingClientRect();
      const scaleX = cr.width / canvas.width;
      const scaleY = cr.height / canvas.height;
      const screenX = cr.left - ctr.left + canvasX * scaleX;
      const screenY = cr.top - ctr.top + canvasY * scaleY;
      setTextInput((prev) => {
        if (!prev) return prev;
        const next = { ...prev, canvasX, canvasY, screenX, screenY };
        textInputRef.current = next;
        return next;
      });
    },
    [canvasRef, containerRef],
  );

  const setTextRotation = useCallback((rotation: number) => {
    setTextInput((prev) => {
      if (!prev) return prev;
      const next = { ...prev, rotation };
      textInputRef.current = next;
      return next;
    });
  }, []);

  // Allow the toolbar font-size slider to live-resize the open input.
  const setTextFontSize = useCallback((fontSize: number) => {
    setTextInput((prev) => {
      if (!prev) return prev;
      const next = { ...prev, fontSize };
      textInputRef.current = next;
      return next;
    });
  }, []);

  /** Live-update the open input's color. Called from AppShell when the
   *  toolbar ColorSwatchGrid fires onChange. */
  const setTextColor = useCallback((textColor: string) => {
    setTextInput((prev) => {
      if (!prev) return prev;
      const next = { ...prev, textColor };
      textInputRef.current = next;
      return next;
    });
  }, []);

  // The same setter, for callers without AppShell's handle (voice): only
  // while a box is open, as AppShell only calls it then.
  const boxOpen = textInput !== null;
  useEffect(() => {
    if (!boxOpen) return;
    useTextBoxStore.setState({ setLiveTextColor: setTextColor });
    return () => {
      if (useTextBoxStore.getState().setLiveTextColor === setTextColor) useTextBoxStore.setState({ setLiveTextColor: null });
    };
  }, [boxOpen, setTextColor]);

  /** Live-update the open input's font weight. */
  const setTextFontWeight = useCallback((fontWeight: string) => {
    setTextInput((prev) => {
      if (!prev) return prev;
      const next = { ...prev, fontWeight };
      textInputRef.current = next;
      return next;
    });
  }, []);

  // Every writer of size / weight / color reaches an open input, not only the
  // sidebar's wrapped setter (AppShell's handleToolSettingsChange): the canvas
  // menu's Text rows and its "Reset text style" write the store directly.
  // A repeat from the sidebar sets the same value again, which is a no-op.
  useEffect(
    () =>
      useToolStore.subscribe((s, prev) => {
        const a = s.toolSettings;
        const b = prev.toolSettings;
        if (a === b || !textInputRef.current) return;
        if (a.textColor !== b.textColor) setTextColor(a.textColor);
        if (a.fontWeight !== b.fontWeight) setTextFontWeight(a.fontWeight);
        if (a.fontSize !== b.fontSize) setTextFontSize(a.fontSize);
      }),
    [setTextColor, setTextFontWeight, setTextFontSize],
  );

  // FIX (issue #4): fall back to canvas center when no previous click position
  // exists. Previously this silently stashed pendingText and nothing visible
  // happened when the user clicked a recent text in a fresh session.
  const reopenWith = useCallback(
    async (text: string) => {
      const { fontSize, fontWeight, textColor } = settingsRef.current;
      const pos = lastPositionRef.current;
      if (pos) {
        if (textInputRef.current) await commitText();
        const next: TextInput = {
          ...pos,
          fontSize,
          fontWeight,
          textColor,
          text,
        };
        editingAnnotationId.current = null;
        textInputRef.current = next;
        setTextInput(next);
        setTimeout(() => textareaRef.current?.focus(), 10);
        return;
      }
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        setPendingText(text);
        return;
      }
      const cr = canvas.getBoundingClientRect();
      const ctr = container.getBoundingClientRect();
      const canvasX = canvas.width / 2;
      const canvasY = canvas.height / 2;
      const screenX = cr.left - ctr.left + cr.width / 2;
      const screenY = cr.top - ctr.top + cr.height / 2;
      const fallback = {
        screenX,
        screenY,
        canvasX,
        canvasY,
        rotation: 0,
        fontSize,
        fontWeight,
        textColor,
      };
      lastPositionRef.current = fallback;
      if (textInputRef.current) await commitText();
      editingAnnotationId.current = null;
      const next: TextInput = { ...fallback, text };
      textInputRef.current = next;
      setTextInput(next);
      setTimeout(() => textareaRef.current?.focus(), 10);
    },
    [commitText, canvasRef, containerRef],
  );

  const onTextKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        cancelEdit();
      } else if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        // A keydown handler cannot await: noted, for a photo switch to wait for.
        noteCommit(commitText());
      }
    },
    [commitText, cancelEdit],
  );

  const onTextChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setTextInput((prev) => {
        if (!prev) return prev;
        const next = { ...prev, text: e.target.value };
        textInputRef.current = next;
        return next;
      });
    },
    [],
  );

  // No-op: commit-on-blur was causing premature closes whenever the user
  // clicked the right-side TextSettings panel (font, color, weight). Commit
  // is now driven by:
  //   • Enter (without Shift)  → commitText
  //   • Escape                 → cancel without commit
  //   • Pointerdown outside the textarea AND outside `[data-text-panel]`
  //     AND outside `[data-text-overlay]` → commitText
  const onTextBlur = useCallback(() => {
    /* intentionally empty — see comment above */
  }, []);

  // The canvas menu's Copy / Export commit an open text first
  // (lib/annotationEdits.ts); commitText is a no-op with nothing open.
  useEffect(() => registerAnnotationCommit(commitText), [commitText]);

  // Outside-pointerdown listener: commits the text when the user clicks
  // anywhere that isn't the textarea, the TextSettings panel, or the text
  // overlay (chevrons/handles). Only mounted while textInput is active.
  useEffect(() => {
    if (!textInput) return;
    const handler = (e: PointerEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      // 1. The textarea itself.
      if (textareaRef.current && textareaRef.current.contains(target)) return;
      // 2. The right-side TextSettings panel.
      if (target.closest("[data-text-panel]") || layoutOnly(target)) return;
      // 3. The text-input overlay (handles, dashed border, etc).
      if (target.closest("[data-text-overlay]")) return;
      // A DOM pointerdown listener cannot await: noted, as above.
      noteCommit(commitText());
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [textInput, commitText]);

  /** ADR-024 a10 — drops a hover result whose mouse-move has been superseded. */
  const hoverSeq = useRef(0);

  /** Move-cursor hover over the canvas: highlight the annotation under the
   *  pointer (and only while the text tool is active).
   *
   *  ADR-024 a10: a pure hit-test read, so DROP-STALE. Un-awaited, `id` is a
   *  Promise and `id >= 0` is `false` for it, so `next` would be `null` on
   *  every move — the hover highlight would simply never appear again, which
   *  reads as "that feature was removed" rather than as a bug. */
  const onCanvasHover = useCallback(
    async (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!active) {
        if (hoveredAnnotationId !== null) setHoveredAnnotationId(null);
        return;
      }
      const tool = toolRef.current;
      const canvas = canvasRef.current;
      if (!tool || !canvas) return;
      const cr = canvas.getBoundingClientRect();
      const cx = ((e.clientX - cr.left) * canvas.width) / cr.width;
      const cy = ((e.clientY - cr.top) * canvas.height) / cr.height;
      const seq = ++hoverSeq.current;
      const id = await tool.text_annotation_at(Math.round(cx), Math.round(cy));
      if (seq !== hoverSeq.current) return; // a later move owns the highlight
      const next = id >= 0 ? id : null;
      if (next !== hoveredAnnotationId) setHoveredAnnotationId(next);
    },
    [active, toolRef, canvasRef, hoveredAnnotationId],
  );

  /** Reselect's ✕ on a text row (a callout's label takes the callout). */
  const deleteAnnotation = useCallback(async (id: number) => {
    if (toolRef.current) await removeText(toolRef.current, id);
    flushToCanvas();
    syncState();
    useAnnotationStore.getState().bumpAnnotations(); // the lists re-read
  }, [toolRef, flushToCanvas, syncState]);
  return {
    deleteAnnotation,
    textInput,
    textareaRef,
    onCanvasClick,
    onCanvasHover,
    onTextKeyDown,
    onTextChange,
    onTextBlur,
    reopenWith,
    setTextPosition,
    setTextRotation,
    setTextFontSize,
    setTextColor,
    setTextFontWeight,
    annotations,
    refreshAnnotations,
    selectAnnotation,
    hoveredAnnotationId,
    // NB: `editingAnnotationId` is deliberately NOT returned. It used to be
    // exposed as `editingAnnotationId.current`, which read a ref during render:
    // the value could never trigger a re-render in the consumer, so it was
    // guaranteed to go stale. AppShell (the only caller) never read it.
  };
}
