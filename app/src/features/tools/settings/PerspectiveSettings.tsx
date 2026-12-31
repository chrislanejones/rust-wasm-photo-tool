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
// ONE LAYOUT FOR THE THREE MODES (UI Refinement Day 4, 12-09-2026). The
// sub-mode tiles are drawn by SubtoolRow in the ToolsSidebar header (via
// toolModes.ts `modesFor()`), never here. What remains is a compact
// `ToolPanel`, top to bottom: the mode's title and lightbulb; Target (Layer /
// Object); one status line saying what the box will move; one line of
// gesture help for the mode; the actions. Only the title, the lightbulb and
// the gesture line change with the mode, so a mode switch moves nothing:
// there is no per-mode body to animate, which is why this no longer wraps
// itself in ToolModeToggle. Target sits ABOVE the status line so a long layer
// name never pushes it down. No permanent paragraph: the detail is in the
// lightbulbs.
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
import { PanelFoot } from "@/components/ui/panel-action-bar";
import { usePublishPanelActions } from "@/features/tools/panelActions";
import type { ToolMode } from "@/components/ui/tool-mode-toggle";
import { SectionHeader } from "@/components/ui/section-header";
import { ToolPanel } from "@/components/ui/tool-panel";
import { useToolStore } from "@/stores/useToolStore";
import { usePerspectiveStore } from "@/stores/usePerspectiveStore";
import type { PerspectiveMode } from "@/stores/useToolStore";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { Kbd } from "@/components/ui/kbd";
import { ControlRow } from "@/components/ui/control-row";
import type { PerspectiveScope } from "@/stores/usePerspectiveStore";
import { RichText } from "@/components/ui/rich-text";
import { t, useT } from "@/lib/i18n";

/** The Target row: what one quad moves. Two tiles, the house select group. */
const SCOPE_OPTIONS = [
  { id: "layer", get label() { return t("tools.perspective.layer"); }, icon: Layers, get title() { return t("tools.perspective.layer.title"); } },
  { id: "object", get label() { return t("tools.perspective.object"); }, icon: MousePointerClick, get title() { return t("tools.perspective.object.title"); } },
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
    get label() { return t("tools.perspective.perspective"); },
    icon: Scan,
    get info() { return t("tools.perspective.perspective.info"); },
  },
  {
    id: "distort",
    get label() { return t("tools.perspective.distort"); },
    icon: Move3d,
    get info() { return t("tools.perspective.distort.info"); },
  },
  {
    id: "skew",
    get label() { return t("tools.perspective.skew"); },
    icon: SquareDashedBottom,
    get info() { return t("tools.perspective.skew.info"); },
  },
];

/** The status line. English is one line, cut with an ellipsis; the longer
 *  translations wrap, so "stays editable" can be read. */
const STATUS_TEXT = "min-w-0 truncate [&:not(:lang(en))]:whitespace-normal [&:not(:lang(en))]:break-words";

/** One line of gesture help per mode, under the status line. The mode's
 *  `info` above says the same at length, in the lightbulb. */
const GESTURE: Record<PerspectiveMode, string> = {
  get perspective() { return t("tools.perspective.perspective.gesture"); },
  get distort() { return t("tools.perspective.distort.gesture"); },
  get skew() { return t("tools.perspective.skew.gesture"); },
};

/**
 * Reads its state straight from `usePerspectiveStore` rather than taking a
 * controls prop, which is why wiring this tool needed no AppShell change at
 * all. The overlay, this panel and the engine hook are in three different
 * subtrees; the store note explains the trade-off in full.
 */
export function PerspectiveSettings({ disabled }: { disabled: boolean }) {
  const t = useT();
  const mode = useToolStore((s) => s.perspectiveMode);
  const dirty = usePerspectiveStore((s) => s.dirty);
  const valid = usePerspectiveStore((s) => s.valid);
  const targetLabel = usePerspectiveStore((s) => s.targetLabel);
  const name = targetLabel ?? "";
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
  const off = disabled ? t("tools.noImage") : !ready ? t("tools.perspective.notReady") : undefined;
  // The scope switch rides along: "Transform layer" / "Transform object" in
  // the right-click menu are the Target row's two tiles, the lit one disabled.
  const scopeActions = [
    {
      id: "scope-layer",
      label: t("tools.perspective.layer.menu"),
      disabledReason: off ?? (scope === "layer" ? t("tools.perspective.layer.already") : undefined),
      run: () => setScope("layer"),
    },
    {
      id: "scope-object",
      label: t("tools.perspective.object.menu"),
      disabledReason: off ?? (scope === "object" ? t("tools.perspective.object.already") : undefined),
      run: () => setScope("object"),
    },
  ];
  usePublishPanelActions(
    `edit/${mode}`,
    dismissed
      ? [{ id: "place", label: t("tools.perspective.place"), disabledReason: off, run: arm }, ...scopeActions]
      : [
          {
            id: "apply",
            label: t("tools.perspective.apply"),
            disabledReason:
              off ?? blocked ?? (!dirty ? t("tools.perspective.apply.nothing") : !valid ? t("tools.perspective.apply.crossed") : undefined),
            run: () => void api?.apply(),
          },
          { id: "reset", label: t("tools.perspective.reset"), disabledReason: off ?? (!dirty ? t("tools.perspective.reset.already") : undefined), run: () => api?.reset() },
          { id: "cancel", label: t("tools.perspective.cancel"), disabledReason: off, run: () => api?.cancel() },
          ...scopeActions,
        ],
  );
  const active = PERSPECTIVE_MODES.find((m) => m.id === mode) ?? PERSPECTIVE_MODES[0];
  // What the dot and the line say, in one place. Crossed corners are said
  // here too: before, only Apply's hover title knew why it was off.
  const crossed = !dismissed && !blocked && dirty && !valid;
  const ok = vector && !blocked && !crossed;
  return (
    <ToolPanel density="adaptive" data-panel="perspective">
      <SectionHeader
        title={active.label}
        info={
          <>
            {active.info}{" "}
            <RichText
              text={t("tools.perspective.info")}
              tags={{ em: (c) => <em>{c}</em>, kbd: (c) => <Kbd>{c}</Kbd> }}
            />
          </>
        }
      />

      <ControlRow
        label={t("tools.perspective.target")}
        info={t("tools.perspective.target.info")}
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

      {/* WHAT IS ABOUT TO BE TRANSFORMED, and the mode's gesture. One line
          each, not a paragraph — but the first earns its place: the same drag
          is non-destructive on an annotation and resamples pixels on a layer,
          and nothing else on screen distinguishes the two. A long name is
          cut with an ellipsis on screen; the whole sentence stays in the text
          (read by a screen reader) and in the hover title. */}
      <div className="space-y-1">
        <div
          data-testid="perspective-status"
          className="flex min-w-0 items-center gap-2 text-xs text-theme-sidebar-muted"
        >
          <span
            aria-hidden
            className={
              ok
                ? "inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                : "inline-block h-2 w-2 shrink-0 rounded-full bg-rose-500"
            }
          />
          {dismissed ? (
            <span>{t("tools.perspective.status.none")}</span>
          ) : blocked ? (
            <span>{blocked}</span>
          ) : crossed ? (
            <span>{t("tools.perspective.status.crossed")}</span>
          ) : scope === "layer" ? (
            <span className={STATUS_TEXT} title={t("tools.perspective.status.layerTitle", { name })}>
              <RichText
                text={t(vector ? "tools.perspective.status.layerVector" : "tools.perspective.status.layer", { name })}
                tags={{ b: (text) => <strong>{text}</strong> }}
              />
            </span>
          ) : (
            <span className={STATUS_TEXT} title={t("tools.perspective.status.objectTitle", { name })}>
              <RichText
                text={t("tools.perspective.status.object", { name })}
                tags={{ b: (text) => <strong>{text}</strong> }}
              />
            </span>
          )}
        </div>
        <p data-testid="perspective-gesture" className="text-2xs text-theme-muted-foreground">
          {GESTURE[mode]}
        </p>
      </div>

      {/* Apply / Reset / Cancel, or Place box once the box is dismissed. The
          same three sit under the box on the canvas; this copy stays because
          after a Cancel it is the only way to put the box back. At the card's
          foot when there is room (PanelFoot), inline when not. */}
      <PanelFoot>
      {dismissed ? (
        <ToolButton
          stacked
          compact
          className="w-full"
          disabled={disabled || !ready}
          onClick={arm}
          title={t("tools.perspective.place.title")}
        >
          <Scan /> {t("tools.perspective.place")}
        </ToolButton>
      ) : (
        <ToolButtonGroup
          stacked
          compact
          columns={3}
          options={[
            {
              id: "apply",
              label: t("tools.perspective.apply"),
              icon: Check,
              disabled: disabled || !ready || !dirty || !valid || blocked !== null,
              title:
                blocked ??
                (!valid
                  ? t("tools.perspective.apply.untangle")
                  : t("tools.perspective.apply.title")),
            },
            {
              id: "reset",
              label: t("tools.perspective.reset"),
              icon: RotateCcw,
              disabled: disabled || !ready || !dirty,
              title: t("tools.perspective.reset.title"),
            },
            {
              id: "cancel",
              label: t("tools.perspective.cancel"),
              icon: X,
              disabled: disabled || !ready,
              title: t("tools.perspective.cancel.title"),
            },
          ]}
          onChange={(id) => {
            if (id === "apply") void api?.apply();
            else if (id === "reset") api?.reset();
            else api?.cancel();
          }}
        />
      )}
      </PanelFoot>
    </ToolPanel>
  );
}
