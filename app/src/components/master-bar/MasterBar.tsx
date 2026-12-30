import { motion } from "framer-motion";
import {
  Upload,
  Wrench,
  Image as ImageIcon,
  BookOpenCheck,
  Download,
} from "lucide-react";
import { useT } from "@/lib/i18n";
import { slideFromLeft } from "@/lib/animations";
import { IconButton } from "@/components/ui/icon-button";
import { MicButton } from "@/features/voice";
import { redoFeature, undoFeature } from "@/features/history/undoRedo.feature";
import { ZOOM_LIMITS, zoomInFeature, zoomOutFeature } from "@/features/canvas/zoom.feature";
import { MASTER_BAR_CHROME_H, MASTER_BAR_SHELL } from "./constants";
import type { MasterTab } from "@/stores/useUIStore";

interface Props {
  activeTab: MasterTab;
  onTab: (t: MasterTab) => void;
  /** New is an action, not a tab — opens the upload dialog. `newActive` mirrors
   *  whether that dialog is open. */
  onNew: () => void;
  newActive: boolean;
  /** Export — also an action, never a tab. Replaced the Tools panel's
   *  full-width "Download & Share {FORMAT}" footer, which spent an entire row
   *  of a 252px sidebar on one button. */
  onExport: () => void;
  canExport: boolean;
  /** Settings + user controls (rendered as-is from the desktop top bar). */
  settingsSlot: React.ReactNode;
  userSlot: React.ReactNode;
  /** The app-wide row, the same handlers the desktop top bar's left cluster
   *  gets. Without it the dock had no Undo, Redo or zoom buttons at all. */
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

const TABS = [
  { id: "tools", icon: Wrench, label: "topbar.tools" },
  { id: "gallery", icon: ImageIcon, label: "topbar.gallery" },
  { id: "review", icon: BookOpenCheck, label: "topbar.review" },
] as const;

/**
 * Compact-mode (≤1275px, BP_COMPACT) "master bar" chrome: a left strip of three rows — Mic
 * (voice commands) + Tools/Gallery/Review tabs on top, New/Export + settings/user
 * in the middle, Undo/Redo + Zoom out/Zoom in at the bottom. The active tab's content
 * (the embedded ToolsSidebar / vertical GalleryBar / embedded ReviewPanel) docks
 * flush below it. At this width the horizontal top bar and the floating side
 * panels are gone — the app is this bar + the status bar + the canvas. Lazily
 * loaded by AppShell, so its bundle only arrives the first time you go narrow.
 */
export function MasterBar({
  activeTab,
  onTab,
  onNew,
  newActive,
  onExport,
  canExport,
  settingsSlot,
  userSlot,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  zoom,
  onZoomIn,
  onZoomOut,
}: Props) {
  const t = useT();
  // GEOMETRY. The bar is a FIXED 252 wide, laid out as a 4-column CSS grid
  // (MASTER_BAR_SHELL): three rows of four buttons, each stretched to fill its
  // cell — 55x30 rectangles with a 6px gap — so the strip is used edge to edge
  // and the rows line up column for column. Deliberately NOT the round
  // tool tiles of the panel below: these are bar buttons, not tools.
  //
  //   row 1  Mic · Tools · Gallery · Review   (Mic = voice commands, features/voice)
  //   row 2  New · Export · settings · user   (the actions + account)
  //   row 3  Undo · Redo · Zoom out · Zoom in (app-wide, as on the top bar)
  //   height 1 + 12 padding + 3×30 + 2×6 gap = 115, inside MASTER_BAR_CHROME_H 116
  //
  // The height is the expensive half: the docked panel under this bar sits at
  // `top-[124px]` (= `top-2` gutter + chrome). That offset lives once, in
  // constants.ts MASTER_BAR_CONTENT_BOX, beside the chrome height itself.
  return (
    <motion.div
      variants={slideFromLeft}
      initial="hidden"
      animate="visible"
      exit="exit"
      role="region"
      aria-label={t("commands.masterBar.name")}
      className={MASTER_BAR_SHELL}
      style={{ height: MASTER_BAR_CHROME_H }}
    >
      {/* Row 1: Mic · Tools · Gallery · Review. Row 2: New · Export ·
          settings · user. Row 3: Undo · Redo · Zoom out · Zoom in. The grid
          wraps after four, so source order is layout order. */}
      {/* The shared `IconButton` + its hint tooltip, `standalone` because
          there is no group pill behind this strip.
          NOT `aria-pressed={active ?? false}`: IconButton omits the
          attribute when off, which is right for New and Export
          (actions, never toggles). */}
      {/* Microphone: voice commands (features/voice). Click or Alt+M, speak,
          and it runs. */}
      <MicButton standalone />
      {TABS.map((tab) => (
        <IconButton
          key={tab.id}
          icon={tab.icon}
          label={t(tab.label)}
          onClick={() => onTab(tab.id)}
          active={activeTab === tab.id}
          // Unlike the actions these three are one-of-three, so the two
          // that are off must say so too; IconButton omits the attribute.
          aria-pressed={activeTab === tab.id}
          // Compare mode is picked in the docked gallery, so the tab that
          // brings it back isn't a "click elsewhere" that ends compare mode
          // (features/canvas/comparePick).
          data-compare-keep={tab.id === "gallery" ? "" : undefined}
          standalone
          tooltip
        />
      ))}
      <IconButton icon={Upload} label={t("topbar.new")} onClick={onNew} active={newActive} standalone tooltip />
      <IconButton
        icon={Download}
        label={t("topbar.export")}
        onClick={onExport}
        disabled={!canExport}
        standalone
        tooltip
      />
      {/* Settings + user arrive standalone from AppShell, so they carry their
          own fill like everything else in the grid. */}
      {settingsSlot}
      {userSlot}
      {/* Row 3, the app-wide row. The top bar is not rendered at this width,
          and it was the only home Undo, Redo and the zooms had, so the dock
          had none (measured 2026-12-09: present at 1001 px, gone at 1000).
          The same features, labels, shortcuts and min/max gating as the top
          bar's left cluster. No zoom percent: the compact top bar drops it
          too, and a 55px cell has no room for it. */}
      <IconButton
        icon={undoFeature.icon}
        label={undoFeature.label}
        onClick={onUndo}
        disabled={!canUndo}
        standalone
        tooltip={{ shortcut: undoFeature.shortcut }}
      />
      <IconButton
        icon={redoFeature.icon}
        label={redoFeature.label}
        onClick={onRedo}
        disabled={!canRedo}
        standalone
        tooltip={{ shortcut: redoFeature.shortcut }}
      />
      <IconButton
        icon={zoomOutFeature.icon}
        label={zoomOutFeature.label}
        onClick={onZoomOut}
        disabled={zoom <= ZOOM_LIMITS.min}
        standalone
        tooltip={{ shortcut: zoomOutFeature.shortcut }}
      />
      <IconButton
        icon={zoomInFeature.icon}
        label={zoomInFeature.label}
        onClick={onZoomIn}
        disabled={zoom >= ZOOM_LIMITS.max}
        standalone
        tooltip={{ shortcut: zoomInFeature.shortcut }}
      />
    </motion.div>
  );
}
