// Batch › Text: the same caption baked into every photo in the group that is
// showing. Moved out of BatchSettings.tsx (UI Refinement Day 5, 12-09-2026)
// when its compact layout pushed that file past its line cap, as Rename was
// (ticket 237). Behavior is unchanged: the same two-pass bake, the same
// baselines (re-applying replaces), the same engine calls.
import { useCallback, useEffect, useRef, useState } from "react";
import { PanelAction } from "@/components/ui/panel-action-bar";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { SectionHeader } from "@/components/ui/section-header";
import { SizeSlider } from "@/components/ui/size-slider";
import { ControlRow } from "@/components/ui/control-row";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { ControlCluster } from "@/components/ui/tool-panel";
import { SelectField } from "@/components/ui/select-field";
import { ErrorNote, SuccessCallout } from "@/components/ui/status-note";
import { toast } from "@/components/ui/sonner";
import { ColorSwatchGrid } from "@/components/ColorSwatchGrid";
import { PlacementGrid, type PlacementCell } from "@/components/PlacementGrid";
import { TEXT_COLORS, isTransparent } from "@/lib/colors";
import { getOriginal, putOriginal } from "@/lib/dexie/originalsAdapter";
import { deleteReplacedOriginal } from "@/lib/originalRefs";
import { registerExtraRootProvider } from "@/lib/extraRoots";
import { makeWorkingCopy, makeThumbnail, makeThumbnailFromPixels } from "@/lib/workingCopy";
import { measureTextAwaited } from "@/lib/engine/textMetricsCache";
import { ensureEngineFonts, faceCss } from "@/lib/engineFonts";
import { textColorAlphaEngineArg } from "@/lib/textOverlaySettings";
import { batchOutcome } from "@/lib/batchOutcome";
import { useEngineFaces } from "@/hooks/useEngineFaces";
import { useGalleryStore } from "@/stores/useGalleryStore";
import type { PhotoEntry } from "@/features/gallery/GalleryBar";
import type { ImageHorseTool } from "stamp_tool";
import { CornerRadiusControl } from "./CornerRadiusControl";
import { BatchActionRow } from "./BatchParts";
import { computeOffset, hexToRgb } from "./batchStampMath";
import { useWhoLabel } from "./useBatchGroups";

/** Batch › Text weight — a two-tile pick, the same group every other
 *  pick-one-of-N control in the panels uses. */
const WEIGHT_OPTIONS = [
  { id: "normal", label: "Normal" },
  { id: "bold", label: "Bold" },
] as const;

interface TextBatchPanelProps {
  /** The group that is showing: Text runs on it alone. */
  photos: PhotoEntry[];
  activePhotoId: string | null;
  setPhotos: React.Dispatch<React.SetStateAction<PhotoEntry[]>>;
  stampToolRef: React.MutableRefObject<ImageHorseTool | null>;
  flushToCanvas: () => void;
  syncState: () => void;
}

type TextPosition = PlacementCell;

// The twelve-entry font list that used to live here was the SECOND inert copy
// of the one #113 removed from the Text tool — `useEngineFaces` has the story.

// Background is a plain solid box only — no speech-bubble/tail here. Batch
// text is a disposable bake-and-export render per photo (see `applyToAll`
// below), so there's no live overlay for a tail-direction control to edit;
// matches the "no bubble" scope call in `commit_text`'s Rust doc comment.
const TEXT_BG_KIND_OPTIONS = [
  { id: "none", label: "None" },
  { id: "background", label: "Background" },
] as const;
type TextBgKind = (typeof TEXT_BG_KIND_OPTIONS)[number]["id"];

// The Text tool's corner presets (CornerRadiusControl's `box` variant —
// square / rounded / pill), one component so the two panels can't drift.

export function TextBatchPanel({
  photos,
  activePhotoId,
  setPhotos,
  stampToolRef,
  flushToCanvas,
  syncState,
}: TextBatchPanelProps) {
  const whoLabel = useWhoLabel();
  const [text, setText] = useState("");
  const [fontSize, setFontSize] = useState(32);
  const [bold, setBold] = useState(false);
  // The ENGINE's face id, not a CSS string — `faceCss` derives the preview.
  const [fontId, setFontId] = useState("");
  const faces = useEngineFaces(stampToolRef);
  const [textColor, setTextColor] = useState("#ffffff");
  const [bgKind, setBgKind] = useState<TextBgKind>("none");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [bgPadding, setBgPadding] = useState(8);
  const [bgCornerRadius, setBgCornerRadius] = useState(
    16, // Rounded — CornerRadiusControl's box preset
  );
  const [bgOpacity, setBgOpacity] = useState(100);
  // The last solid background, so raising the Opacity slider while the
  // background is Transparent brings that color back instead of changing
  // nothing (review of #555) — the swatch row's own rule.
  const lastSolidBg = useRef("#ffffff");
  const pickBgColor = (c: string) => {
    if (!isTransparent(c)) lastSolidBg.current = c;
    setBgColor(c);
  };
  const changeBgOpacity = (v: number) => {
    setBgOpacity(v);
    if (v > 0 && isTransparent(bgColor)) setBgColor(lastSolidBg.current);
  };
  const [position, setPosition] = useState<TextPosition>("bottom-right");
  const [margin, setMargin] = useState(24);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedCount, setAppliedCount] = useState<number | null>(null);

  // Per-photo pre-text baseline key (same idea as the logo panel): the first
  // "Apply" remembers a photo's original key; every later apply re-renders text
  // onto that baseline, so re-applying *replaces* the previous text instead of
  // stacking a second layer on top.
  const textBaselineRef = useRef<Map<string, string>>(new Map());

  // Same as the logo baselines above — invisible to the gallery, so declared.
  useEffect(
    () => registerExtraRootProvider(() => textBaselineRef.current.values()),
    [],
  );

  /** The gallery as of now — see the identical helper in BatchSettings. This
   *  panel is its own component, so it needs its own. */
  const latestPhotos = () => useGalleryStore.getState().photos;

  useEffect(() => {
    if (appliedCount === null) return;
    const t = window.setTimeout(() => setAppliedCount(null), 3000);
    return () => window.clearTimeout(t);
  }, [appliedCount]);

  const applyToAll = useCallback(async () => {
    if (!text.trim() || photos.length === 0) return;
    setRunning(true);
    setErrorMsg(null);
    setProgress({ done: 0, total: photos.length });

    try {
      const { default: init, ImageHorseTool, encode_png_pixels, resize_pixels } =
        await import("stamp_tool");
      await init();

      const [r, g, b] = hexToRgb(textColor);
      const textAlpha = textColorAlphaEngineArg(textColor); // v18: Opacity · Alt
      // Background params — 0 = none, 1 = solid rect (no bubble/tail on the
      // batch path; see the Rust `commit_text` doc comment). Padding grows
      // the box OUTWARD from the text without moving it (Rust side), so the
      // corner/margin placement math below sizes against the padded box —
      // otherwise the box would poke past the requested margin.
      const bgKindNum = bgKind === "background" ? 1 : 0;
      const [bgR, bgG, bgB] = hexToRgb(bgColor);
      const bgA = isTransparent(bgColor)
        ? 0
        : Math.round(Math.max(0, Math.min(100, bgOpacity)) * 2.55);
      const bgPad = bgKindNum === 1 ? Math.max(0, Math.round(bgPadding)) : 0;
      const bgRadius = Math.max(0, Math.round(bgCornerRadius));
      let done = 0;
      let succeeded = 0;

      // First pass: every non-active photo — render text in Rust, write to IDB.
      const others = photos.filter((p) => p.id !== activePhotoId);
      for (const photo of others) {
        try {
          // Render text onto the pre-text baseline so re-applying replaces the
          // previous text rather than stacking. First apply records the baseline.
          if (!textBaselineRef.current.has(photo.id)) {
            textBaselineRef.current.set(photo.id, photo.originalKey);
          }
          const baselineKey = textBaselineRef.current.get(photo.id)!;
          const original = await getOriginal(baselineKey);
          if (!original) {
            done++;
            setProgress({ done, total: photos.length });
            continue;
          }
          const file = new File([original.bytes], original.name, {
            type: original.mimeType,
          });
          const working = await makeWorkingCopy(file);
          const targetBytes = new Uint8Array(
            working.pixels.buffer as ArrayBuffer,
            working.pixels.byteOffset,
            working.pixels.byteLength,
          );

          const tool = new ImageHorseTool(working.width, working.height);
          let composited: Uint8Array;
          try {
            tool.load_image(targetBytes);
            // ⚠️ THIS ENGINE HAS ITS OWN FONT REGISTRY — it is thread-local
            // to a wasm INSTANCE and this is a throwaway one per photo.
            // Without this the batch bakes the fallback face while the preview
            // shows the chosen one. Idempotent; the bytes are fetched once.
            await ensureEngineFonts(tool);
            // Measure in Rust so we can corner-align without knowing glyph metrics.
            const m = await measureTextAwaited(tool, text, fontSize, bold, fontId);
            // ADR-024 b1 — AWAITED, and this is the site that made the corrected b1
            // necessary. The note here used to say a miss "becomes reachable under
            // Stage 3.5 and this is where it has to be handled". It could not have
            // been handled here: the sync miss path is
            // `Array.from(tool.measure_text(...))`, and `Array.from` of a Promise is
            // `[]` — TRUTHY — so the throw below would never fire, `m[0]` would be
            // `undefined`, and every photo in the batch would corner-align from NaN.
            // Awaiting REMOVES the miss instead of handling it; the throw is kept
            // because it is still the right answer if a tool is ever absent.
            if (!m) throw new Error("text metrics unavailable — skipping this photo");
            // Corner-align the OUTER (padded) box, then inset back to the
            // text's own top-left — commit_text always anchors to the text.
            const { dx: outerDx, dy: outerDy } = computeOffset(
              position,
              working.width,
              working.height,
              m[0] + bgPad * 2,
              m[1] + bgPad * 2,
              margin,
            );
            const dx = outerDx + bgPad;
            const dy = outerDy + bgPad;
            tool.commit_text(
              text,
              fontSize,
              r,
              g,
              b,
              bold,
              dx,
              dy,
              0,
              bgKindNum,
              bgR,
              bgG,
              bgB,
              bgA,
              bgPad,
              bgRadius,
              fontId,
              textAlpha,
            );
            // The `await` sits INSIDE the wrapper deliberately: `new Uint8Array` of a
            // Promise is an EMPTY typed array, not a throw, and `encode_png_pixels`
            // does not validate length against the width and height it is handed.
            composited = new Uint8Array(await tool.get_image_data());
          } finally {
            tool.free();
          }

          const pngBytes = encode_png_pixels(
            composited,
            working.width,
            working.height,
          );
          const pngBlob = new Blob([pngBytes.buffer as ArrayBuffer], {
            type: "image/png",
          });
          const newName = photo.name.replace(/\.[^.]+$/, "") + ".png";
          const newFile = new File([pngBlob], newName, { type: "image/png" });

          // Capture the key we're about to replace so we can prune the
          // stale IDB blob. Skip the baseline — re-apply needs it.
          const oldKey = photo.originalKey;

          const [newKey, newThumbCandidate] = await Promise.all([
            putOriginal(newFile, working.origWidth, working.origHeight),
            makeThumbnailFromPixels(
              composited,
              working.width,
              working.height,
              resize_pixels,
            ),
          ]);
          let newThumb = newThumbCandidate;
          if (newThumb.size < 200) {
            try {
              newThumb = await makeThumbnail(newFile);
            } catch (fallbackErr) {
              console.error("[batch-text] thumbnail fallback failed", fallbackErr);
            }
          }

          setPhotos((prev) =>
            prev.map((x) =>
              x.id !== photo.id
                ? x
                : {
                    ...x,
                    mimeType: "image/png",
                    byteSize: pngBlob.size,
                    originalKey: newKey,
                    thumbBlob: newThumb,
                  },
            ),
          );
          // Same guard as the logo pass; textBaselineRef holds the roots.
          void deleteReplacedOriginal({
            oldKey,
            newKey,
            photoId: photo.id,
            photos: latestPhotos(),
            extraRoots: [baselineKey, ...textBaselineRef.current.values()],
          });
          succeeded++;
        } catch (err) {
          console.error("Bulk-text: failed on photo", photo.id, err);
        }
        done++;
        setProgress({ done, total: photos.length });
      }

      // Second pass: the active photo, via the live tool so it gets an undo entry.
      const active = photos.find((p) => p.id === activePhotoId);
      if (active) {
        try {
          const tool = stampToolRef.current;
          if (tool) {
            // Re-apply replaces: reset the live canvas to the pre-text baseline
            // before rendering. First apply keeps the current canvas (so prior
            // edits survive) and just records the baseline.
            if (!textBaselineRef.current.has(active.id)) {
              textBaselineRef.current.set(active.id, active.originalKey);
            } else {
              const baselineKey = textBaselineRef.current.get(active.id)!;
              const original = await getOriginal(baselineKey);
              if (original) {
                const file = new File([original.bytes], original.name, {
                  type: original.mimeType,
                });
                const working = await makeWorkingCopy(file);
                const baseBytes = new Uint8Array(
                  working.pixels.buffer as ArrayBuffer,
                  working.pixels.byteOffset,
                  working.pixels.byteLength,
                );
                tool.load_image(baseBytes);
              }
            }
            await ensureEngineFonts(tool); // its font registry starts empty too
            const workW = await tool.width();
            const workH = await tool.height();
            const m = await measureTextAwaited(tool, text, fontSize, bold, fontId);
            // ADR-024 b1 — AWAITED, and this is the site that made the corrected b1
            // necessary. The note here used to say a miss "becomes reachable under
            // Stage 3.5 and this is where it has to be handled". It could not have
            // been handled here: the sync miss path is
            // `Array.from(tool.measure_text(...))`, and `Array.from` of a Promise is
            // `[]` — TRUTHY — so the throw below would never fire, `m[0]` would be
            // `undefined`, and every photo in the batch would corner-align from NaN.
            // Awaiting REMOVES the miss instead of handling it; the throw is kept
            // because it is still the right answer if a tool is ever absent.
            if (!m) throw new Error("text metrics unavailable — skipping this photo");
            const { dx: outerDx, dy: outerDy } = computeOffset(
              position,
              workW,
              workH,
              m[0] + bgPad * 2,
              m[1] + bgPad * 2,
              margin,
            );
            const dx = outerDx + bgPad;
            const dy = outerDy + bgPad;
            // commit_text pushes a "Text" snapshot, giving us undo support.
            tool.commit_text(
              text,
              fontSize,
              r,
              g,
              b,
              bold,
              dx,
              dy,
              0,
              bgKindNum,
              bgR,
              bgG,
              bgB,
              bgA,
              bgPad,
              bgRadius,
              fontId,
              textAlpha,
            );
            flushToCanvas();
            syncState();
            succeeded++;
          }
        } catch (err) {
          console.error("Bulk-text: failed on active photo", err);
        }
        done++;
        setProgress({ done, total: photos.length });
      }

      setAppliedCount(succeeded);
      const outcome = batchOutcome("Text applied to", succeeded, photos.length);
      (outcome.ok ? toast.success : toast.warning)(outcome.text);
    } catch (err) {
      console.error("Bulk-text: fatal error", err);
      setErrorMsg("Something went wrong.");
      toast.error("Couldn't apply the text.");
    } finally {
      setRunning(false);
    }
  }, [
    text,
    fontSize,
    bold,
    textColor,
    bgKind,
    bgColor,
    bgPadding,
    bgCornerRadius,
    bgOpacity,
    position,
    margin,
    photos,
    activePhotoId,
    fontId,
    setPhotos,
    stampToolRef,
    flushToCanvas,
    syncState,
  ]);

  // A fragment: the parts sit in ToolModeToggle's compact ToolPanel, so the
  // 12px rhythm is that frame's, not a second wrapper's.
  return (
    <>
      <SectionHeader
        title="Text"
        info="Rendered by the engine, not the browser. The font and weight below are what gets baked into every photo in the group that is showing. Applying again replaces the text instead of adding a second line. The open photo gets one undo step; the others are written over their stored files."
      />
      <textarea
        aria-label="Overlay text"
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Enter overlay text…"
        style={{ fontFamily: faceCss(fontId), fontWeight: bold ? "bold" : "normal" }}
        className="block w-full rounded-md border border-border bg-theme-muted/20 px-2 py-1.5 text-2xs text-theme-foreground placeholder:text-theme-muted-foreground focus:outline-none focus:ring-1 focus:ring-theme-primary"
      />

      <ControlCluster>
        <SizeSlider
          layout="inline"
          label="Font size"
          value={fontSize}
          onChange={setFontSize}
          min={12}
          max={96}
          unit="px"
        />
      </ControlCluster>

      {/* Family and weight, and the color: named disclosures whose closed
          summary is the value inside, so nothing set is ever out of sight.
          The pickers are the Text tool's own (Text › Font Family, the swatch
          row with Opacity · Alt). */}
      <CollapsibleSection
        density="compact"
        label="Font Family"
        summary={`${faces.find((f) => f.id === fontId)?.label ?? faces[0]?.label ?? "Default"}${bold ? " · Bold" : ""}`}
      >
        <SelectField
          aria-label="Font family"
          value={fontId}
          onChange={(e) => setFontId(e.target.value)}
          style={{ fontFamily: faceCss(fontId) }}
        >
          {faces.map((f) => (
            <option key={f.id} value={f.id} style={{ fontFamily: f.css }}>
              {f.label}
            </option>
          ))}
        </SelectField>
        <ToolButtonGroup
          aria-label="Font weight"
          options={WEIGHT_OPTIONS}
          value={bold ? "bold" : "normal"}
          onChange={(id) => setBold(id === "bold")}
        />
      </CollapsibleSection>

      <CollapsibleSection
        density="compact"
        label="Color"
        summary={
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-full border border-border" style={{ background: textColor.slice(0, 7) }} />
            {textColor.toUpperCase()}
          </span>
        }
      >
        <ColorSwatchGrid
          colors={TEXT_COLORS}
          transparent={false}
          value={textColor}
          opacity
          onChange={setTextColor}
        />
      </CollapsibleSection>

      {/* Background — plain solid box only, no speech-bubble/tail (see the
          module comment on TEXT_BG_KIND_OPTIONS above). A named disclosure:
          closed, its summary still says whether a box is drawn, so an
          enabled background is never hidden. */}
      <CollapsibleSection
        density="compact"
        label="Background"
        summary={bgKind === "none" ? "None" : `On · ${isTransparent(bgColor) ? 0 : bgOpacity}%`}
        info="A solid box behind the text. Padding grows it outward without moving the text."
      >
        <ControlRow label="Box">
          {({ labelId }) => (
            <ToolButtonGroup aria-labelledby={labelId} options={TEXT_BG_KIND_OPTIONS} value={bgKind} onChange={setBgKind} />
          )}
        </ControlRow>
        {bgKind !== "none" && (
          <>
            <ColorSwatchGrid
              label="Background Color"
              colors={TEXT_COLORS}
              value={bgColor}
              opacity={{ value: bgOpacity, onChange: changeBgOpacity }}
              onChange={pickBgColor}
            />
            <ControlCluster>
              <SizeSlider
                layout="inline"
                label="Padding"
                value={bgPadding}
                onChange={setBgPadding}
                min={0}
                max={40}
                unit="px"
              />
              <SizeSlider
                layout="inline"
                label="Opacity"
                value={bgOpacity}
                onChange={changeBgOpacity}
                min={0}
                max={100}
                unit="%"
              />
            </ControlCluster>
            <CornerRadiusControl variant="box" value={bgCornerRadius} onChange={setBgCornerRadius} />
          </>
        )}
      </CollapsibleSection>

      <PlacementGrid
        layout="inline"
        label="Placement"
        info="Which corner (or center) of each photo the text gets stamped onto."
        value={position}
        onChange={setPosition}
      />
      <ControlCluster>
        <SizeSlider
          layout="inline"
          label="Margin"
          value={margin}
          onChange={setMargin}
          min={0}
          max={80}
          unit="px"
          disabled={position === "center"}
          reason={position === "center" ? "Centered: no margin." : undefined}
        />
      </ControlCluster>

      <BatchActionRow scope="shown" foot reason={!text.trim() ? "Type the text first." : undefined}>
        <PanelAction
          onClick={applyToAll}
          disabled={!text.trim() || running || photos.length === 0}
        >
          {running
            ? `Processing ${progress.done}/${progress.total}…`
            : `Apply Text to ${whoLabel(photos.length)}`}
        </PanelAction>
      </BatchActionRow>

      {appliedCount !== null && !running && (
        <SuccessCallout>
          {`✓ Applied to ${appliedCount} image${appliedCount === 1 ? "" : "s"}`}
        </SuccessCallout>
      )}

      {errorMsg && (
        <ErrorNote>{errorMsg}</ErrorNote>
      )}
    </>
  );
}
