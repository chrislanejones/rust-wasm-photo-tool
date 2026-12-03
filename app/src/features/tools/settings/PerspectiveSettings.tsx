// The Perspective TOOL's panel (v8.42).
//
// THREE MODES, ONE QUAD. This is the distinction the panel exists to make
// legible: Distort, Perspective and Skew are not three tools with three
// geometries — they are one four-corner quad and three different rules about
// what happens to the OTHER corners when you drag one. The rules themselves
// live in `lib/perspective.ts` (`dragCorner` / `dragEdge`) and are unit-tested
// there; this file is the picker and the two commit actions.
//
//   Distort     — the corner you grabbed moves and nothing else does. Full
//                 projective freedom, and the only mode that can produce a
//                 quad the other two cannot.
//   Perspective — the dragged corner's edge partner mirrors it, so the edge
//                 narrows or widens about its own center and the shape stays a
//                 symmetric trapezoid. This is the keystone gesture; doing it
//                 by eye in Distort is fiddly, which is why it has its own
//                 mode rather than being a modifier key.
//   Skew        — the whole edge slides along its own axis. Opposite edges
//                 stay parallel, so it is a shear, not a perspective.
//
// LAYER OR OBJECT (v9.89). The Target row picks what the quad moves: the
// whole ACTIVE layer — pixels, text and shapes together, with the text and
// shapes left editable — or one picked object. The Layers panel is the layer
// picker; this row does not repeat it. Clicking an object on the canvas
// switches to Object; clicking it again goes back to Layer.
//
// TWO TARGETS, ONE GESTURE (v8.42–v9.88). With a vector object selected — a text annotation,
// a square, a circle, any shape the app draws — the quad warps THAT,
// non-destructively: the engine stores the corners on the annotation
// (normalized, so they survive an edit or a resize) and re-renders through
// them. With nothing selected the quad warps the PIXELS under it, which is
// destructive and lands as one "Perspective" step in Review → History. The
// panel says which is about to happen rather than making the user infer it
// from what they last clicked.
//
// Shapes became reachable in v8.76. Until then this tool was, in the reporter's
// words, raster-only: text had the vector path and everything else fell through
// to the pixel warp, so a square you had just drawn stayed exactly as drawn
// while the photo underneath it was resampled.
//
// THE BUTTONS ARE IN TWO PLACES ON PURPOSE. Apply / Reset / Cancel also sit on
// the canvas, under the box (`PerspectiveActionBar`), because that is where the
// gesture is. This copy stays because a control that disappears with the box is
// not somewhere to put the only way back: after a Cancel the row below becomes
// the single button that puts the box on the canvas again.
//
// Layout follows the house template exactly — the sub-mode tiles are drawn by
// SubtoolRow in the ToolsSidebar header (via toolModes.ts `modesFor()`), and
// what remains here is ToolModeToggle's title + lightbulb + body. Do not fork
// it, and do not add a permanent explanatory paragraph: descriptions go in the
// lightbulb.
import {
  Check,
  Layers,
  MousePointerClick,
  Move3d,
  RotateCcw,
  Scan,
  SquareDashedBottom,
  X,
} from "lucide-react";
import { ToolButton } from "@/components/ui/tool-button";
import { usePublishPanelActions } from "@/features/tools/panelActions";
import { ToolModeToggle } from "@/components/ui/tool-mode-toggle";
import type { ToolMode } from "@/components/ui/tool-mode-toggle";
import { SectionHeader } from "@/components/ui/section-header";
import { useToolStore } from "@/stores/useToolStore";
import { usePerspectiveStore } from "@/stores/usePerspectiveStore";
import type { PerspectiveMode } from "@/stores/useToolStore";
import { PANEL_SECTION } from "@/lib/styles";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { Kbd } from "@/components/ui/kbd";
import { ControlRow } from "@/components/ui/control-row";
import type { PerspectiveScope } from "@/stores/usePerspectiveStore";

/** The Target row: what one quad moves. Two tiles, the house select group. */
const SCOPE_OPTIONS = [
  { id: "layer", label: "Layer", icon: Layers, title: "Warp everything on the active layer — text and shapes stay editable" },
  { id: "object", label: "Object", icon: MousePointerClick, title: "Warp one text or shape — click it on the canvas" },
] as const satisfies readonly { id: PerspectiveScope; label: string; icon: unknown; title: string }[];

/** The three drag rules, as the registry / palette / SubtoolRow consume them.
 *
 *  `info` is kept a plain STRING here for the same reason SELECT_MODES does:
 *  `toolModes.ts` `modesFor()` uses a string info as palette search terms, and
 *  a ReactNode would silently stop being searchable. */
export const PERSPECTIVE_MODES: readonly (ToolMode<PerspectiveMode> & {
  info: string;
})[] = [
  {
    id: "perspective",
    label: "Perspective",
    icon: Scan,
    info: "Drag a corner and its neighbour mirrors it, so the edge narrows about its center. This is the keystone — the gesture that makes a flat thing sit on a receding surface.",
  },
  {
    id: "distort",
    label: "Distort",
    icon: Move3d,
    info: "Drag any corner anywhere. The other three stay put — full freedom, and the only mode that reaches shapes the other two can't.",
  },
  {
    id: "skew",
    label: "Skew",
    icon: SquareDashedBottom,
    info: "Slide a whole edge along its own axis. Opposite edges stay parallel, so this shears rather than adding depth.",
  },
];

/**
 * Reads its state straight from `usePerspectiveStore` rather than taking a
 * controls prop, which is why wiring this tool needed no AppShell change at
 * all. The overlay, this panel and the engine hook are in three different
 * subtrees; the store note explains the trade-off in full.
 */
export function PerspectiveSettings({ disabled }: { disabled: boolean }) {
  const mode = useToolStore((s) => s.perspectiveMode);
  const setMode = useToolStore((s) => s.setPerspectiveMode);
  const dirty = usePerspectiveStore((s) => s.dirty);
  const valid = usePerspectiveStore((s) => s.valid);
  const targetLabel = usePerspectiveStore((s) => s.targetLabel);
  const blocked = usePerspectiveStore((s) => s.blocked);
  const vector = usePerspectiveStore((s) => s.vector);
  const scope = usePerspectiveStore((s) => s.scope);
  const setScope = usePerspectiveStore((s) => s.setScope);
  const api = usePerspectiveStore((s) => s.api);
  const dismissed = usePerspectiveStore((s) => s.dismissed);
  const arm = usePerspectiveStore((s) => s.arm);

  // `api` is null whenever the canvas hook is not mounted. Disabling on it is
  // not defensive padding — it is the honest state, and the alternative is a
  // button that silently does nothing.
  const ready = api !== null;
  // The right-click menu runs THESE buttons (panelActions.ts), under the lit
  // tile's key — Perspective, Distort and Skew are this one panel's modes.
  const off = disabled ? "No image" : !ready ? "Not ready yet" : undefined;
  // The scope switch rides along: "Transform layer" / "Transform object" in
  // the right-click menu are the Target row's two tiles, the lit one disabled.
  const scopeActions = [
    {
      id: "scope-layer",
      label: "Transform layer",
      disabledReason: off ?? (scope === "layer" ? "Already the whole layer" : undefined),
      run: () => setScope("layer"),
    },
    {
      id: "scope-object",
      label: "Transform object",
      disabledReason: off ?? (scope === "object" ? "Already one object — click another to switch" : undefined),
      run: () => setScope("object"),
    },
  ];
  usePublishPanelActions(
    `edit/${mode}`,
    dismissed
      ? [{ id: "place", label: "Place box", disabledReason: off, run: arm }, ...scopeActions]
      : [
          {
            id: "apply",
            label: "Apply",
            disabledReason:
              off ?? blocked ?? (!dirty ? "Nothing to apply" : !valid ? "The corners cross" : undefined),
            run: () => void api?.apply(),
          },
          { id: "reset", label: "Reset", disabledReason: off ?? (!dirty ? "Already a rectangle" : undefined), run: () => api?.reset() },
          { id: "cancel", label: "Cancel", disabledReason: off, run: () => api?.cancel() },
          ...scopeActions,
        ],
  );
  return (
    <div className="space-y-4">
      <ToolModeToggle
        modes={PERSPECTIVE_MODES}
        columns={3}
        activeMode={mode}
        onModeChange={setMode}
        disabled={disabled}
      >
        {() => (
          <>
            {/* WHAT IS ABOUT TO BE TRANSFORMED. One line, not a paragraph —
                but it earns its place: the same drag is non-destructive on an
                annotation and destructive on pixels, and nothing else on
                screen distinguishes the two. */}
            <div className="flex items-center gap-2 text-xs text-theme-sidebar-muted">
              <span
                aria-hidden
                className={
                  vector && !blocked
                    ? "inline-block h-2 w-2 rounded-full bg-emerald-500"
                    : "inline-block h-2 w-2 rounded-full bg-rose-500"
                }
              />
              {dismissed ? (
                <span>No box on the canvas — place one to start</span>
              ) : blocked ? (
                <span>{blocked}</span>
              ) : scope === "layer" ? (
                <span>
                  Warping layer <strong>{targetLabel}</strong>
                  {vector ? " — stays editable" : " — text & shapes stay editable"}
                </span>
              ) : (
                <span>
                  Warping <strong>{targetLabel}</strong> — stays editable
                </span>
              )}
            </div>
          </>
        )}
      </ToolModeToggle>

      {/* Actions sit OUTSIDE the ToolModeToggle body so they don't re-animate
          on every mode switch — same placement rule as SelectSettings. */}
      <div className={PANEL_SECTION}>
        <ControlRow
          label="Target"
          info="Layer warps everything on the active layer — pick the layer in Review → Layers. Object warps one text or shape: click it on the canvas. Text and shapes stay editable either way."
        >
          {({ labelId }) => (
            <ToolButtonGroup
              aria-labelledby={labelId}
              options={SCOPE_OPTIONS}
              value={scope}
              onChange={setScope}
              disabled={disabled}
            />
          )}
        </ControlRow>
        <SectionHeader
          title="Transform"
          info={
            <>
              <em>Layer</em> moves everything on the active layer as one: the
              pixels are resampled, and text and shapes keep their words and
              styles. <em>Object</em> moves one square, circle or piece of text
              — click it on the canvas. Drag the corner
              handles to shape it, or an edge handle to move a whole side.
              <Kbd>Esc</Kbd> cancels and takes the box off the canvas. Apply
              adds one <em>Perspective</em> step to Review → History, where you
              can re-select it to pick the quad back up.
            </>
          }
        />
        {dismissed ? (
          <ToolButton
            stacked
            disabled={disabled || !ready}
            onClick={arm}
            title="Put the perspective box back on the canvas"
          >
            <Scan /> Place box
          </ToolButton>
        ) : (
          <ToolButtonGroup
            stacked
            columns={3}
            options={[
              {
                id: "apply",
                label: "Apply",
                icon: Check,
                disabled: disabled || !ready || !dirty || !valid || blocked !== null,
                title:
                  blocked ??
                  (!valid
                    ? "The corners cross — untangle the quad first"
                    : "Apply the perspective transform"),
              },
              {
                id: "reset",
                label: "Reset",
                icon: RotateCcw,
                disabled: disabled || !ready || !dirty,
                title: "Reset the quad to a rectangle",
              },
              {
                id: "cancel",
                label: "Cancel",
                icon: X,
                disabled: disabled || !ready,
                title: "Cancel — take the box off the canvas (Esc)",
              },
            ]}
            onChange={(id) => {
              if (id === "apply") void api?.apply();
              else if (id === "reset") api?.reset();
              else api?.cancel();
            }}
          />
        )}
      </div>
    </div>
  );
}
