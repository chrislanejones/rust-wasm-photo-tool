// The upper, tile-specific settings of the five compact canvas menus.
//
// Every value here is the LIVE setting the sidebar panel shows — read from and
// written to the same store fields (useToolStore.toolSettings, and the stamp
// settings through AppShell's `handleStampSettingsChange`, which is also what
// pushes them to the engine). There is no second copy to drift, so the menu
// and the sidebar move together. Editing a setting writes the store only: no
// engine op, no history step.
//
// Ranges match the ones already enforced elsewhere — the sidebar sliders' own
// min/max and the Ctrl+] / Ctrl+[ clamps in AppShell — so the menu cannot set
// a value the panel could not.
import type { MutableRefObject } from "react";
import type { ImageHorseTool } from "stamp_tool";
import type { DiagramShapeName, ShapeName, StampSettings, ToolSettings } from "@/lib/types";
import { useToolStore } from "@/stores/useToolStore";
import { useAnnotationStore } from "@/stores/useAnnotationStore";
import { useEngineFaces } from "@/hooks/useEngineFaces";
import { faceCss } from "@/lib/engineFonts";
import { DIAGRAM_SHAPES } from "@/lib/diagramShapes";
import { SHAPE_NAME_KIND } from "@/lib/drawEditState";
import { shapeKindLabel } from "@/lib/perspectiveTarget";
import { STAMP_PRESETS, stampWord } from "@/lib/stamps";
import { pinLabelKind, pinLabelText, type PinLabelStyle } from "@/lib/pinLabel";
import { FILL_COLORS, FILL_PALETTE_KEY, TRANSPARENT, isTransparent, keepAlpha, rgbOf } from "@/lib/colors";
import { nextPinNumber, parsePinLabel } from "@/lib/pinSteps";
import {
  MenuChoiceRow,
  MenuColorRow,
  MenuNumberRow,
  MenuReadoutRow,
  MenuSelectRow,
  MenuTextRow,
} from "./menuControls";
import type { CompactTile } from "./resolveCanvasMenu";
import { t, useT } from "@/lib/i18n";
import { labelFor } from "@/features/registry/defineFeature";
import { stabilizerFeature, type StabilizerLevel } from "@/features/tools/settings/stabilizer.feature";

// The panel's own levels (stabilizer.feature.ts), text only: the menu row is
// narrower than the panel's icon tiles, and it has always been words.
const stabilizerOptions = () => stabilizerFeature.setting.options.map(({ id, label }) => ({ id, label }));
type Stabilizer = StabilizerLevel;

const BLUR_EFFECTS = [
  {
    id: "gaussian",
    get label() {
      return t("canvas.menu.effect.blur");
    },
  },
  {
    id: "pixelate",
    get label() {
      return t("canvas.menu.effect.pixelate");
    },
  },
  {
    id: "solid",
    get label() {
      return t("canvas.menu.effect.solid");
    },
  },
] as const;
type BlurMode = NonNullable<ToolSettings["blurMode"]>;

const PEN_FILL = [
  {
    id: "none",
    get label() {
      return t("canvas.menu.fill.none");
    },
  },
  {
    id: "solid",
    get label() {
      return t("canvas.menu.fill.solid");
    },
  },
] as const;

// Night 2's tiles. Every option list below is DERIVED from the table the
// sidebar already uses — shape names from `shapeKindLabel`, diagram shapes
// from DIAGRAM_SHAPES, stamp presets from STAMP_PRESETS — never re-typed.
// Ranges are the sidebar sliders' own min/max (or, for a preset slider, its
// first and last preset, which is what bounds that slider).

/** The Shapes tab's six tiles, in the panel's order. */
const SHAPE_TILES = ["rect", "circle", "line", "diamond", "star", "triangle"] as const;
// "Rectangle", as the panel's tile reads — the engine's own label for kind 0
// is "Square", which is not what the user picked.
const shapeOptions = () =>
  SHAPE_TILES.map((id) => ({
    id,
    label: id === "rect" ? t("canvas.menu.shape.rectangle") : shapeKindLabel(SHAPE_NAME_KIND[id]),
  }));

/** Arrows & Diagram Shapes: the two line arrows, then the 30 diagram shapes.
 *  One pick, as the panel's four rows are one pick. */
type ArrowPick = "arrow-single" | "arrow-double" | DiagramShapeName;
const arrowOptions = (): readonly { id: ArrowPick; label: string }[] => [
  { id: "arrow-single", label: t("canvas.menu.shape.arrow") },
  { id: "arrow-double", label: t("canvas.menu.shape.doubleArrow") },
  ...DIAGRAM_SHAPES.map((d) => ({ id: d.id, label: d.label })),
];

const TEXT_WEIGHT = [
  {
    id: "normal",
    get label() {
      return t("canvas.menu.weight.regular");
    },
  },
  {
    id: "bold",
    get label() {
      return t("canvas.menu.weight.bold");
    },
  },
] as const;

/** The Background section's Style tiles, same ids and order. */
const TEXT_BACKGROUND = [
  {
    id: "none",
    get label() {
      return t("canvas.menu.background.none");
    },
  },
  {
    id: "rect",
    get label() {
      return t("canvas.menu.background.plate");
    },
  },
  {
    id: "bubble",
    get label() {
      return t("canvas.menu.background.bubble");
    },
  },
] as const;

const PIN_LABELS = [
  {
    id: "numbers",
    get label() {
      return t("canvas.menu.labels.numbers");
    },
  },
  {
    id: "letters",
    get label() {
      return t("canvas.menu.labels.letters");
    },
  },
  {
    id: "roman",
    get label() {
      return t("canvas.menu.labels.roman");
    },
  },
] as const;

const STAMP_CUSTOM = "custom";

/** Select's Combine — the Review panel's Combine section, the store field
 *  every selection gesture reads (`selectionCombine`: 0 replace, 1 add,
 *  2 subtract, 3 intersect). Same order as that section's strip. */
const COMBINE = [
  {
    id: "0",
    get label() {
      return t("canvas.combine.newShort");
    },
  },
  {
    id: "1",
    get label() {
      return t("canvas.combine.add");
    },
  },
  {
    id: "2",
    get label() {
      return t("canvas.combine.subtract");
    },
  },
  {
    id: "3",
    get label() {
      return t("canvas.combine.intersect");
    },
  },
] as const;

function CombineRow() {
  const t = useT();
  const combine = useToolStore((s) => s.selectionCombine);
  const setCombine = useToolStore((s) => s.setSelectionCombine);
  return (
    <MenuChoiceRow
      label={t("canvas.combine.title")}
      options={COMBINE}
      value={String(combine) as (typeof COMBINE)[number]["id"]}
      onChange={(id) => setCombine(Number(id) as 0 | 1 | 2 | 3)}
    />
  );
}

function StabilizerChoice() {
  useT(); // the labels come from the stabilizer's feature definition
  const value = useToolStore((s) => s.toolSettings.paintStabilizer) ?? "off";
  const setToolSettings = useToolStore((s) => s.setToolSettings);
  return (
    <MenuChoiceRow
      label={labelFor(stabilizerFeature, "contextMenu")}
      options={stabilizerOptions()}
      value={value}
      onChange={(v: Stabilizer) => setToolSettings((p) => ({ ...p, paintStabilizer: v }))}
    />
  );
}

/** Text's Font row: only the faces the engine has registered (useEngineFaces
 *  — the one list; see its header). `fontFamily` follows the id, as in the
 *  panel. */
function FontRow({ engineRef }: { engineRef: MutableRefObject<ImageHorseTool | null> }) {
  const t = useT();
  const faces = useEngineFaces(engineRef);
  const fontId = useToolStore((s) => s.toolSettings.textFontId) ?? "";
  const setToolSettings = useToolStore((s) => s.setToolSettings);
  const options = faces.map((f) => ({ id: f.id, label: f.label }));
  // The stored id before the engine reports it (first open): still shown.
  const value = options.some((o) => o.id === fontId) ? fontId : (options[0]?.id ?? "");
  return (
    <MenuSelectRow
      label={t("canvas.menu.row.font")}
      options={options}
      value={value}
      onChange={(id) => setToolSettings((p) => ({ ...p, textFontId: id, fontFamily: faceCss(id) }))}
      optionStyle={(id) => ({ fontFamily: faceCss(id) })}
    />
  );
}

/** Pins' Next field: the panel's own rules (PinStepsControls) — a number or
 *  a letter, and "after the last" stored as null so it never goes stale. */
function NextPinRow({ style }: { style: PinLabelStyle }) {
  const t = useT();
  const { max } = useAnnotationStore((s) => s.pinSequence);
  const pinNext = useAnnotationStore((s) => s.pinNext);
  const setPinNext = useAnnotationStore((s) => s.setPinNext);
  const shown = pinLabelText(nextPinNumber(max, pinNext), pinLabelKind(style));
  return (
    <MenuTextRow
      label={t("canvas.menu.row.nextLabel")}
      value={shown}
      // "MMMDCCCLXXXVIII" (3888) is the longest Roman label.
      maxLength={15}
      onChange={(text) => {
        const n = parsePinLabel(text, style);
        if (n !== null) setPinNext(n > max ? null : n);
      }}
    />
  );
}

export function TileSettings({
  tile,
  subToolKey,
  stampSettings,
  onStampSettingsChange,
  engineRef,
}: {
  tile: CompactTile;
  /** The registry key — the "panel" adapter's rows depend on its chapter. */
  subToolKey: string;
  stampSettings: StampSettings;
  onStampSettingsChange: (s: StampSettings) => void;
  /** The engine, for the faces it can render (Text's Font). */
  engineRef: MutableRefObject<ImageHorseTool | null>;
}) {
  const t = useT();
  const s = useToolStore((st) => st.toolSettings);
  const setToolSettings = useToolStore((s) => s.setToolSettings);
  const set = <K extends keyof ToolSettings>(k: K, v: ToolSettings[K]) =>
    setToolSettings((p) => ({ ...p, [k]: v }));

  switch (tile) {
    case "brush":
      return (
        <>
          <MenuColorRow
            label={t("canvas.menu.row.color")}
            value={s.brushColor}
            onChange={(v) => set("brushColor", v)}
            opacity={{ value: s.brushOpacity, onChange: (v) => set("brushOpacity", Math.max(1, v)) }}
          />
          <MenuNumberRow label={t("canvas.menu.row.size")} value={s.brushSize} min={1} max={50} unit="px" onChange={(v) => set("brushSize", v)} />
          <MenuNumberRow label={t("canvas.menu.row.opacity")} value={s.brushOpacity} min={1} max={100} unit="%" onChange={(v) => set("brushOpacity", v)} />
          <MenuNumberRow label={t("canvas.menu.row.hardness")} value={s.brushHardness} min={0} max={100} unit="%" onChange={(v) => set("brushHardness", v)} />
          <StabilizerChoice />
        </>
      );
    case "pen":
      return (
        <>
          <MenuColorRow label={t("canvas.menu.row.strokeColor")} value={s.strokeColor} onChange={(v) => set("strokeColor", v)} opacity />
          <MenuNumberRow label={t("canvas.menu.row.strokeWidth")} value={s.strokeWidth} min={1} max={40} unit="px" onChange={(v) => set("strokeWidth", v)} />
          <MenuChoiceRow
            label={t("canvas.menu.row.fill")}
            options={PEN_FILL}
            value={s.fillMode === "none" ? "none" : "solid"}
            onChange={(v) => set("fillMode", v as ToolSettings["fillMode"])}
          />
          {s.fillMode !== "none" && (
            <MenuColorRow label={t("canvas.menu.row.fillColor")} value={s.fillColor} onChange={(v) => set("fillColor", v)} transparent opacity />
          )}
        </>
      );
    case "clone-stamp":
      return (
        <>
          <MenuNumberRow
            label={t("canvas.menu.row.size")}
            value={stampSettings.brushSize}
            min={4}
            max={64}
            unit="px"
            onChange={(v) => onStampSettingsChange({ ...stampSettings, brushSize: v })}
          />
          <MenuNumberRow
            label={t("canvas.menu.row.opacity")}
            value={Math.round(stampSettings.opacity * 100)}
            min={1}
            max={100}
            unit="%"
            onChange={(v) => onStampSettingsChange({ ...stampSettings, opacity: v / 100 })}
          />
          <MenuNumberRow
            label={t("canvas.menu.row.hardness")}
            value={Math.round(stampSettings.hardness * 100)}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => onStampSettingsChange({ ...stampSettings, hardness: v / 100 })}
          />
        </>
      );
    case "blur-brush": {
      const mode: BlurMode = s.blurMode ?? "gaussian";
      return (
        <>
          <MenuNumberRow label={t("canvas.menu.row.size")} value={s.blurSize} min={4} max={128} unit="px" onChange={(v) => set("blurSize", v)} />
          {/* The one mode-appropriate parameter, as the sidebar shows it. */}
          {mode === "gaussian" && (
            <MenuNumberRow label={t("canvas.menu.row.intensity")} value={s.blurIntensity} min={1} max={20} unit="px" onChange={(v) => set("blurIntensity", v)} />
          )}
          {mode === "pixelate" && (
            <MenuNumberRow label={t("canvas.menu.row.blockSize")} value={s.pixelSize ?? 16} min={4} max={64} unit="px" onChange={(v) => set("pixelSize", v)} />
          )}
          {mode === "solid" && (
            <MenuColorRow label={t("canvas.menu.row.color")} value={s.redactColor ?? "#000000"} onChange={(v) => set("redactColor", v)} />
          )}
          <MenuChoiceRow label={t("canvas.menu.row.effect")} options={BLUR_EFFECTS} value={mode} onChange={(v: BlurMode) => set("blurMode", v)} />
        </>
      );
    }
    case "eraser":
      return (
        <>
          <MenuNumberRow label={t("canvas.menu.row.size")} value={s.eraserSize} min={1} max={100} unit="px" onChange={(v) => set("eraserSize", v)} />
          <MenuNumberRow label={t("canvas.menu.row.opacity")} value={s.eraserOpacity} min={1} max={100} unit="%" onChange={(v) => set("eraserOpacity", v)} />
          <MenuNumberRow label={t("canvas.menu.row.hardness")} value={s.eraserHardness} min={0} max={100} unit="%" onChange={(v) => set("eraserHardness", v)} />
          <StabilizerChoice />
        </>
      );
    case "magic-eraser":
      // The Eraser's own brush (one physical brush, two jobs — AISettings),
      // size and hardness only: it paints a binary mask, so no opacity.
      return (
        <>
          <MenuNumberRow label={t("canvas.menu.row.brushSize")} value={s.eraserSize} min={1} max={100} unit="px" onChange={(v) => set("eraserSize", v)} />
          <MenuNumberRow label={t("canvas.menu.row.hardness")} value={s.eraserHardness} min={0} max={100} unit="%" onChange={(v) => set("eraserHardness", v)} />
        </>
      );
    case "text":
      return (
        <>
          <FontRow engineRef={engineRef} />
          <MenuNumberRow label={t("canvas.menu.row.fontSize")} value={s.fontSize} min={8} max={120} unit="px" onChange={(v) => set("fontSize", v)} />
          <MenuColorRow label={t("canvas.menu.row.textColor")} value={s.textColor} onChange={(v) => set("textColor", v)} opacity />
          <MenuSelectRow label={t("canvas.menu.row.weight")} options={TEXT_WEIGHT} value={s.fontWeight ?? "normal"} onChange={(v) => set("fontWeight", v)} />
          <MenuChoiceRow label={t("canvas.menu.row.background")} options={TEXT_BACKGROUND} value={s.bgKind} onChange={(v) => set("bgKind", v)} />
        </>
      );
    case "ocr":
      // No settings: OCR has an action, not a style. The status line says
      // whether it can run.
      return null;
    case "shapes": {
      const shape = (SHAPE_TILES as readonly string[]).includes(s.shape ?? "rect")
        ? (s.shape as (typeof SHAPE_TILES)[number])
        : "rect";
      const pick = (
        <MenuSelectRow label={t("canvas.menu.row.shape")} options={shapeOptions()} value={shape} onChange={(v: ShapeName) => set("shape", v)} />
      );
      // The line has no interior: its one color is its stroke, and its width
      // is the Arrows tab's (StrokeFirst in ShapeSettings).
      if (shape === "line") {
        return (
          <>
            {pick}
            <MenuColorRow label={t("canvas.menu.row.stroke")} value={s.strokeColor} onChange={(v) => set("strokeColor", v)} opacity />
            <MenuNumberRow label={t("canvas.menu.row.strokeWidth")} value={s.strokeWidth} min={1} max={10} unit="px" onChange={(v) => set("strokeWidth", v)} />
          </>
        );
      }
      const noFill = s.shapeFillMode === "none";
      // An outline-only shape can't lose its stroke too (ShapeStrokeSection).
      const least = noFill ? 1 : 0;
      return (
        <>
          {pick}
          <MenuColorRow
            label={t("canvas.menu.row.fill")}
            colors={FILL_COLORS}
            paletteKey={FILL_PALETTE_KEY}
            transparent
            opacity
            value={noFill ? TRANSPARENT : s.shapeFillColor}
            // As the panel's Fill Color: transparent IS no fill, and a shape
            // with no stroke either then gets one (ShapeStrokeSection's rule).
            onChange={(v) =>
              setToolSettings((p) =>
                isTransparent(v)
                  ? { ...p, shapeFillMode: "none", shapeStrokeWidth: p.shapeStrokeWidth || 2 }
                  : { ...p, shapeFillMode: "solid", shapeFillColor: v },
              )
            }
          />
          <MenuColorRow
            label={t("canvas.menu.row.stroke")}
            value={s.shapeStrokeColor}
            opacity
            display={s.shapeStrokeWidth > 0 ? undefined : t("canvas.menu.stroke.none")}
            // A color picked while the stroke is None turns it on at 2 px,
            // as the panel does: a click that changed nothing would read broken.
            onChange={(v) =>
              setToolSettings((p) => ({ ...p, shapeStrokeColor: v, shapeStrokeWidth: p.shapeStrokeWidth || 2 }))
            }
          />
          <MenuNumberRow
            label={t("canvas.menu.row.strokeWidth")}
            value={s.shapeStrokeWidth}
            min={least}
            max={8}
            unit="px"
            onChange={(v) => set("shapeStrokeWidth", v)}
          />
        </>
      );
    }
    case "pins":
      return (
        <>
          <MenuColorRow label={t("canvas.menu.row.color")} value={s.strokeColor} onChange={(v) => set("strokeColor", v)} opacity />
          {/* A pin's size IS the Stroke Width slider (ShapeSettings). */}
          <MenuNumberRow label={t("canvas.menu.row.size")} value={s.strokeWidth} min={1} max={10} unit="px" onChange={(v) => set("strokeWidth", v)} />
          <NextPinRow style={s.pinLabel ?? "numbers"} />
          <MenuChoiceRow label={t("canvas.menu.row.labels")} options={PIN_LABELS} value={s.pinLabel ?? "numbers"} onChange={(v) => set("pinLabel", v)} />
        </>
      );
    case "arrow": {
      const shape = s.arrowShape ?? "arrow";
      const value: ArrowPick = shape === "arrow" ? `arrow-${s.arrowStyle ?? "single"}` : shape;
      return (
        <>
          <MenuSelectRow
            label={t("canvas.menu.row.shape")}
            options={arrowOptions()}
            value={value}
            onChange={(v) =>
              setToolSettings((p) =>
                v === "arrow-single" || v === "arrow-double"
                  ? { ...p, arrowShape: "arrow", arrowStyle: v === "arrow-double" ? "double" : "single" }
                  : { ...p, arrowShape: v },
              )
            }
          />
          <MenuColorRow label={t("canvas.menu.row.stroke")} value={s.strokeColor} onChange={(v) => set("strokeColor", v)} opacity />
          <MenuNumberRow label={t("canvas.menu.row.width")} value={s.strokeWidth} min={1} max={10} unit="px" onChange={(v) => set("strokeWidth", v)} />
        </>
      );
    }
    case "emoji":
      return (
        <>
          <MenuReadoutRow label={t("canvas.menu.row.emoji")}>
            {s.emoji ? <span className="text-base leading-none">{s.emoji}</span> : <span className="text-text-muted">{t("canvas.menu.emoji.none")}</span>}
          </MenuReadoutRow>
          <MenuNumberRow label={t("canvas.menu.row.size")} value={s.emojiSize} min={16} max={128} unit="px" onChange={(v) => set("emojiSize", v)} />
        </>
      );
    case "panel":
      // Night 4's shared adapter: only Select has a store-backed row worth
      // a compact control; every other chapter's settings stay in its panel.
      return subToolKey.startsWith("select/") ? <CombineRow /> : null;
    case "stamps": {
      const preset = STAMP_PRESETS.find(
        (p) => p.label === stampWord(s.stampLabel) && rgbOf(p.color) === rgbOf(s.stampColor),
      );
      return (
        <>
          <MenuSelectRow
            label={t("canvas.menu.row.stamp")}
            options={[
              ...STAMP_PRESETS.map((p) => ({ id: p.id, label: p.name })),
              ...(preset ? [] : [{ id: STAMP_CUSTOM, label: t("canvas.menu.stamp.custom") }]),
            ]}
            value={preset?.id ?? STAMP_CUSTOM}
            onChange={(id) => {
              const p = STAMP_PRESETS.find((x) => x.id === id);
              if (p) setToolSettings((prev) => ({ ...prev, stampLabel: p.label, stampColor: keepAlpha(p.color, prev.stampColor) }));
            }}
          />
          {/* Live, as the panel's Word field is. 24 = its MAX_STAMP_CHARS. */}
          <MenuTextRow label={t("canvas.menu.row.word")} value={s.stampLabel} maxLength={24} live placeholder={t("canvas.menu.word.example")} onChange={(v) => set("stampLabel", v)} />
          <MenuColorRow label={t("canvas.menu.row.color")} value={s.stampColor} onChange={(v) => set("stampColor", v)} opacity />
          <MenuNumberRow label={t("canvas.menu.row.size")} value={s.stampSize} min={16} max={160} unit="px" onChange={(v) => set("stampSize", v)} />
        </>
      );
    }
  }
}
