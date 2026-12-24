// ===== FILE: app/src/components/ui/tool-mode-toggle.tsx =====
// Shared "multi-mode tool panel" template.
//
// NEW-UI-TOOLBAR ARC — THE ICON ROW MOVED OUT. This component used to own the
// stacked sub-mode tiles at the top of every multi-mode panel. Those tiles are
// now `SubtoolRow` in the ToolsSidebar header (features/tools/SubtoolRow.tsx),
// so what's left here is the per-mode title + lightbulb + animated body swap.
//
// `showModeRow` is a MIGRATION SHIM, not a feature. It defaults to false (the
// hoisted world) and NOTHING passes it. Pass it only where a panel renders
// somewhere the header row can't reach it — today that is nowhere, and the
// prop should be deleted outright once that stays true through a release. Do
// NOT reach for it to "keep the old look" in one panel: two panels
// disagreeing about where their sub-modes live is exactly the drift this arc
// removed.
//
// HISTORY, so nobody re-runs it: v8.45 promoted this to a "supported layout
// choice" so Perspective could show one sidebar tile and its three drag rules
// as an in-panel row. v8.46 reversed that and put the prop back where it was.
// The promotion was solving the wrong problem — the complaint that prompted it
// ("none of the three tiles highlight") was a stale FOURTH copy of the
// sub-mode axis in activateSubTool.ts, not the placement. Once that copy was
// deleted, three sibling tiles worked correctly, and the toolbar kept ONE rule
// for where modes live. See ADR-036.
//
// Everything else is unchanged: styling composes 100% from existing primitives
// (`ToolButtonGroup` / `ToolButton` carry the HOVER_RING SSOT in lib/styles.ts
// and the focus-visible keyboard ring), and the AnimatePresence
// key={activeMode} body swap is the same one Paint shipped with.
import { PanelFrameProvider, useAdaptiveDensity } from "@/components/ui/panel-density";
import { AnimatePresence, motion } from "framer-motion";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import type { ToolButtonOption } from "@/components/ui/tool-button-group";
import { SectionHeader } from "@/components/ui/section-header";
import { ToolPanel } from "@/components/ui/tool-panel";
import { settingsPanelMotion } from "@/lib/animations";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** One sub-mode of a multi-mode tool (e.g. Paint's paint / blur / pen /
 *  erase). Extends the ToolButtonGroup option (id, label, icon) with the
 *  panel-body header bits. The `icon` is now ALSO what SubtoolRow draws in the
 *  header, via toolModes.ts `modesFor()` — so a mode without an icon renders a
 *  two-letter fallback tile. Give every mode an icon. */
export interface ToolMode<T extends string = string>
  extends ToolButtonOption<T> {
  /** SectionHeader title shown while this mode is active. Defaults to `label`
   *  (e.g. Paint's four modes all title === label). */
  title?: string;
  /** SectionHeader lightbulb tooltip — the mode's explanation + shortcuts.
   *  Omit to render the body without a header row. */
  info?: React.ReactNode;
}

export interface ToolModeToggleProps<T extends string> {
  /** The tool's sub-modes. Still required even with the row hoisted: this is
   *  what resolves `activeMode` to its title/info for the header below. */
  modes: readonly ToolMode<T>[];
  activeMode: T;
  onModeChange: (mode: T) => void;
  /** Render the legacy in-panel icon row. Default false — see the shim note. */
  showModeRow?: boolean;
  /** Icon-row grid columns. Only read when `showModeRow`. Default 2. */
  columns?: 2 | 3 | 4 | 5;
  /** Disable the mode tiles (forwarded to ToolButtonGroup). Default false. */
  disabled?: boolean;
  /** Body slot — renders the active mode's settings. Mounted inside the
   *  per-mode `motion.div` (via `ToolPanel`, 16px rhythm), below the SectionHeader, so returning
   *  a fragment of siblings reproduces the pre-extraction DOM exactly. */
  children: (mode: T) => React.ReactNode;
  className?: string;
  /** The body's rhythm (`ToolPanel` density). Default `regular`.
   *  `adaptive` (UI Refinement Day 6): this toggle is the panel's outer
   *  frame and follows the Tools body's measured height, title and status
   *  included (see ToolPanel). */
  density?: "regular" | "compact" | "adaptive";
  /** A live line that belongs to the TOOL, not the mode — Select's coverage
   *  readout. Given, the title and this line sit ABOVE the animated body and
   *  stay put on a mode switch (only the mode's own controls swap, so a live
   *  region is not re-mounted and nothing above the controls moves). Omitted,
   *  the title animates with the body as before. */
  status?: React.ReactNode;
}

/**
 * Title + body-slot template for multi-mode tool panels (plus the legacy
 * icon-row behind `showModeRow`).
 * Behavior notes (all inherited, none new):
 * - keyboard: in the legacy branch each tile is a real `<button>` (ToolButton)
 *   with the shared `focus-visible` ring. Hoisted, that duty is SubtoolRow's.
 * - motion: `AnimatePresence mode="wait"` + `key={activeMode}` gives the same
 *   exit-then-enter swap the Paint panel had with four conditional divs.
 */
export function ToolModeToggle<T extends string>({
  modes,
  activeMode,
  onModeChange,
  showModeRow = false,
  columns = 2,
  disabled = false,
  children,
  className,
  density = "regular",
  status,
}: ToolModeToggleProps<T>) {
  const t = useT();
  const active = modes.find((m) => m.id === activeMode);
  const header = active?.info != null && (
    <SectionHeader title={active.title ?? active.label} info={active.info} />
  );
  const fixedHeader = status !== undefined;
  const measured = useAdaptiveDensity();
  const adaptive = density === "adaptive";
  // Inside its own adaptive frame the body is a compact ToolPanel, which
  // follows the frame (ToolPanel). Outside one, what the caller said.
  const bodyDensity = adaptive ? "compact" : density;
  const frame = (
    // The `-mt-2` existed to tuck the icon row under the panel's top padding.
    // With the row gone the title would ride too high, so it only applies in
    // the legacy branch.
    <div
      data-panel-density={adaptive ? measured : undefined}
      className={cn(
        fixedHeader && density !== "regular" ? "space-y-3" : "space-y-2",
        showModeRow && "-mt-2",
        className,
      )}
    >
      {showModeRow && (
        <ToolButtonGroup
          aria-label={t("commands.ui.mode")}
          stacked
          columns={columns}
          options={modes}
          value={activeMode}
          onChange={onModeChange}
          disabled={disabled}
        />
      )}

      {fixedHeader && (
        <div data-slot="mode-header" className="space-y-1">
          {header}
          {status}
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={activeMode} {...settingsPanelMotion}>
          {/* The panel's rhythm comes from ToolPanel, the same frame the
              single-mode panels (Eraser, Crop) use — one number, not one
              per panel. */}
          <ToolPanel density={bodyDensity}>
            {!fixedHeader && header}
            {children(activeMode)}
          </ToolPanel>
        </motion.div>
      </AnimatePresence>
    </div>
  );
  return adaptive ? <PanelFrameProvider density={measured}>{frame}</PanelFrameProvider> : frame;
}
