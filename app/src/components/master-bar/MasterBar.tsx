import { motion } from "framer-motion";
import {
  Upload,
  Wrench,
  Image as ImageIcon,
  BookOpenCheck,
  Download,
} from "lucide-react";
import { slideFromLeft } from "@/lib/animations";
import { IconButton } from "@/components/ui/icon-button";
import { MicButton } from "@/features/voice";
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
}

const TABS: { id: MasterTab; icon: typeof Wrench; label: string }[] = [
  { id: "tools", icon: Wrench, label: "Tools" },
  { id: "gallery", icon: ImageIcon, label: "Gallery" },
  { id: "review", icon: BookOpenCheck, label: "Review" },
];

/**
 * Compact-mode (≤1000px) "master bar" chrome: a left strip of two rows — Mic
 * (voice commands) + Tools/Gallery/Review tabs on top, New/Export + settings/user
 * below. The active tab's content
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
}: Props) {
  // GEOMETRY. The bar is a FIXED 252 wide, laid out as a 4-column CSS grid
  // (MASTER_BAR_SHELL): two rows of four buttons, each stretched to fill its
  // cell — 55x30 rectangles with a 6px gap — so the strip is used edge to edge
  // and the two rows line up column for column. Deliberately NOT the round
  // tool tiles of the panel below: these are bar buttons, not tools.
  //
  //   row 1  Mic · Tools · Gallery · Review   (Mic = voice commands, features/voice)
  //   row 2  New · Export · settings · user   (the actions + account)
  //   height 1 + 12 padding + 30 + 6 gap + 30 = 79, inside MASTER_BAR_CHROME_H 80
  //
  // The height is the expensive half: the docked panel under this bar sits at
  // `top-[88px]` (= `top-2` gutter + chrome). That offset lives once, in
  // constants.ts MASTER_BAR_CONTENT_BOX, beside the chrome height itself.
  return (
    <motion.div
      variants={slideFromLeft}
      initial="hidden"
      animate="visible"
      exit="exit"
      role="region"
      aria-label="Master bar"
      className={MASTER_BAR_SHELL}
      style={{ height: MASTER_BAR_CHROME_H }}
    >
      {/* Row 1: Mic · Tools · Gallery · Review. Row 2: New · Export ·
          settings · user. The grid wraps after four, so source order is
          layout order. */}
      {/* The shared `IconButton` + its hint tooltip, `standalone` because
          there is no group pill behind this strip.
          NOT `aria-pressed={active ?? false}`: IconButton omits the
          attribute when off, which is right for New and Export
          (actions, never toggles). */}
      {/* Microphone: voice commands (features/voice). Click or Alt+M, speak,
          and it runs. */}
      <MicButton standalone />
      {TABS.map((t) => (
        <IconButton
          key={t.id}
          icon={t.icon}
          label={t.label}
          onClick={() => onTab(t.id)}
          active={activeTab === t.id}
          // Unlike the actions these three are one-of-three, so the two
          // that are off must say so too; IconButton omits the attribute.
          aria-pressed={activeTab === t.id}
          // Compare mode is picked in the docked gallery, so the tab that
          // brings it back isn't a "click elsewhere" that ends compare mode
          // (features/canvas/comparePick).
          data-compare-keep={t.id === "gallery" ? "" : undefined}
          standalone
          tooltip
        />
      ))}
      <IconButton icon={Upload} label="New" onClick={onNew} active={newActive} standalone tooltip />
      <IconButton
        icon={Download}
        label="Export"
        onClick={onExport}
        disabled={!canExport}
        standalone
        tooltip
      />
      {/* Settings + user arrive standalone from AppShell, so they carry their
          own fill like everything else in the grid. */}
      {settingsSlot}
      {userSlot}
    </motion.div>
  );
}
