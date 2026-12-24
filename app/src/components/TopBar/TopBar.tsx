// app/src/components/TopBar/TopBar.tsx
import { useState } from "react";
import { BlackFridayBanner } from "@/features/black-friday";
import type { ImageMeta } from "@/components/ImageMetaPanel";
import { motion } from "framer-motion";
import { slideFromTop, springStandard, instantTransition } from "@/lib/animations";
import {
  PANEL_OPEN_GUTTER,
  topBarCompact,
  topBarCompactAt,
  topBarFoldsUser,
  topBarFoldsUserAt,
  topBarRow,
  topBarRowAt,
} from "@/lib/layout";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ToggleButtonGroup,
  type ToggleGroupItem,
} from "@/components/ui/toggle-button-group";
import {
  // New and Export are a PAIR, so they read as one: the same arrow-and-line
  // mark, mirrored. Up = images coming in, down = the file going out. `Upload`
  // and `Download` are different drawings that happened to mean related
  // things, which made the pair look like two unrelated buttons.
  ArrowUpFromLine,
  Image,
  Wrench,
  BookOpenCheck,
  ArrowDownFromLine,
  GitCompareArrows,
} from "lucide-react";
import { redoFeature, undoFeature } from "@/features/history/undoRedo.feature";
import { ZOOM_LIMITS, zoomInFeature, zoomOutFeature } from "@/features/canvas/zoom.feature";
import { useGalleryStore } from "@/stores/useGalleryStore";
import { useScreenshotCompareStore } from "@/stores/useScreenshotCompareStore";
import { toggleCompareMode } from "@/features/canvas/comparePick";
import { IconButton } from "@/components/ui/icon-button";
import { useVoiceToggleItem } from "@/features/voice";
import { CompareIcon } from "@/components/icons/CompareIcon";
import { UserMenu } from "@/components/UserMenu";
import { SubscriptionButton } from "@/components/SubscriptionButton";
import type { SuperUserControls } from "@/components/SuperUserPane";
import type { GeneralControls } from "@/components/GeneralPane";
import type { OpenRasterControls } from "@/components/ExportPane";
import { BUTTON_PILL } from "@/lib/styles";
import { shortcutLabel } from "@/lib/platform";
import { useT } from "@/lib/i18n";

/** One button group in the bar: the shared pill, kept on one row. */
const GROUP_PILL = `flex items-center shrink-0 ${BUTTON_PILL}`;
// The compact bar's two pills (Undo/Redo, Zoom) are a tint behind their
// buttons with no padding, so they take no more room than the flat compact row
// did: just above BP_COMPACT with both panels docked the bar is ~433 px and
// the full pill padding pushed the row past its right edge.
const COMPACT_PILL = "flex items-center shrink-0 rounded-lg bg-bg-tertiary";

interface TopBarProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  showUpload: boolean;
  showTools: boolean;
  showGallery: boolean;
  showHistory: boolean;
  onToggleUpload: () => void;
  onToggleTools: () => void;
  onToggleGallery: () => void;
  onToggleHistory: () => void;
  /** Export — an ACTION, not a toggle: it fires the download rather than
   *  opening a panel, so it never renders active. It replaced the Tools
   *  panel's full-width "Download & Share {FORMAT}" footer, which took a whole
   *  row of the sidebar for one button, and now sits beside New in the right
   *  cluster's icon pair rather than in the labeled center group. */
  onExport: () => void;
  canExport: boolean;
  /** A/B compare — a TOGGLE between New and Export. It used to be a button at
   *  the bottom of Enhance › Compress only; here it works over every tool.
   *  `canCompare` is false with no photo, no stored upload baseline, or in the
   *  Batch editor, where there is no single before/after. */
  compareActive: boolean;
  canCompare: boolean;
  onToggleCompare: () => void;
  /** Shared window width (from useBreakpoint) — drives the compact / narrow
   *  collapse; TopBar no longer owns a resize listener. */
  winWidth: number;
  /** Side panels are overlay drawers (window < BP_NARROW) — when true the bar
   *  stays full-bleed instead of padding to clear the panels. */
  drawerMode: boolean;
  /** Reduce Motion — make the panel-clearance padding snap instantly. */
  reduceMotion?: boolean;
  /** App-wide preferences for the Settings → General tab. */
  general: GeneralControls;
  /** Admin-only: adds the Super User tab to the Settings modal. */
  superUser?: SuperUserControls | null;
  /** Live-tool access for the Settings → Import / Export (.ora) tab. */
  openRaster: OpenRasterControls;
  /** Settings › Current Image. */
  imageMeta?: ImageMeta;
}

export function TopBar({
  zoom,
  onZoomIn,
  onZoomOut,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  showUpload,
  showTools,
  showGallery,
  showHistory,
  onExport,
  canExport,
  compareActive,
  canCompare,
  onToggleCompare,
  onToggleUpload,
  onToggleTools,
  onToggleGallery,
  onToggleHistory,
  winWidth,
  drawerMode,
  reduceMotion,
  general,
  superUser,
  openRaster,
  imageMeta,
}: TopBarProps) {
  const t = useT();
  const photoCount = useGalleryStore((s) => s.photos.length);
  // Voice leads the panel toggles, in their group. Null when Settings ›
  // Security › Voice commands is off (ADR-115): the group is the three again.
  const voiceItem = useVoiceToggleItem();
  // On while compare mode is picking in the gallery or two photos are compared.
  const comparingOther = useScreenshotCompareStore((s) => s.picking || s.otherId !== null);
  // Collapse the top bar to icon-only buttons (and drop the zoom %) whenever
  // its labeled layout doesn't fit its own width (layout.ts `topBarCompact`).
  // Undo/Redo stay at every width (Chris, 12-03-2026: "App-wide: undo, redo,
  // zoom in, zoom out"); they used to drop out below BP_COMPACT.
  const settledCompact = topBarCompact(winWidth, showTools, showHistory, drawerMode);
  // While a panel closes, the side padding is still springing down, so the
  // bar is narrower than settledCompact assumes. Stay compact until the
  // padding being drawn leaves room for the labeled layout.
  // The first frame after the toggle renders before the spring reports any
  // padding, so the change is caught here, in the same render: from the wider
  // of the old and new padding (React's "adjust state on a prop change").
  const padLeft = !drawerMode && showTools ? PANEL_OPEN_GUTTER : 12;
  const padRight = !drawerMode && showHistory ? PANEL_OPEN_GUTTER : 12;
  const [springCompact, setSpringCompact] = useState(false);
  // The user button folds into Settings below 1040 px with both panels docked
  // (layout.ts `topBarFoldsUser`; Chris, 12-17-2026). Same spring rule as
  // compact: it stays folded until the padding being drawn leaves room.
  const settledFold = topBarFoldsUser(winWidth, showTools, showHistory, drawerMode);
  const [springFold, setSpringFold] = useState(false);
  // Compact has two shapes. Where the grouped icons fit (layout.ts
  // TOPBAR_MIN_ICONS) it is the labeled bar's groups with the labels and the
  // zoom % left out; only narrower is it the one ungrouped row. Same spring rule.
  const settledRow = topBarRow(winWidth, showTools, showHistory, drawerMode);
  const [springRow, setSpringRow] = useState(false);
  const [prevPad, setPrevPad] = useState([padLeft, padRight]);
  if (prevPad[0] !== padLeft || prevPad[1] !== padRight) {
    setPrevPad([padLeft, padRight]);
    const wideLeft = Math.max(prevPad[0]!, padLeft);
    const wideRight = Math.max(prevPad[1]!, padRight);
    setSpringCompact(topBarCompactAt(winWidth, wideLeft, wideRight));
    setSpringFold(topBarFoldsUserAt(winWidth, wideLeft, wideRight));
    setSpringRow(topBarRowAt(winWidth, wideLeft, wideRight));
  }
  const compact = settledCompact || springCompact;
  const foldUser = settledFold || springFold;
  const row = compact && (settledRow || springRow);
  const pill = row ? COMPACT_PILL : GROUP_PILL;

  // New and Export are NOT in here any more (Chris, 2026-09-11). They were the
  // two odd ones out in a group of panel toggles — New opens a dialog, Export
  // fires a download — and one of them (Export) had to permanently report
  // `active: false` to sit here at all. They are an icon-only pair in the
  // right cluster now, shaped exactly like Undo/Redo, so the center group is
  // what it claims to be: the three side panels, labeled.
  // Voice is first: an action (start listening), not a panel, but it sits
  // with them as one group (Chris, 12-06-2026: "making the mic a button in
  // that button group ... voice with these - Tools Gallery Review"). It had
  // its own pill just before this group.
  const toggleButtons: ToggleGroupItem[] = [
    ...(voiceItem ? [voiceItem] : []),
    {
      key: "T",
      icon: Wrench,
      label: t("topbar.tools"),
      active: showTools,
      onToggle: onToggleTools,
      tooltip: { label: t("topbar.tools"), shortcut: "Alt + T" },
    },
    {
      key: "I",
      icon: Image,
      label: t("topbar.gallery"),
      active: showGallery,
      onToggle: onToggleGallery,
      tooltip: { label: t("topbar.gallery"), shortcut: "Alt + G" },
      compareKeep: true,
    },
    {
      key: "R",
      icon: BookOpenCheck,
      label: t("topbar.review"),
      active: showHistory,
      onToggle: onToggleHistory,
      tooltip: { label: t("topbar.review"), shortcut: "Alt + R" },
    },
  ];

  return (
    <motion.div
      variants={slideFromTop}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="fixed top-3 left-0 right-0 z-[var(--z-topbar)] pointer-events-none"
    >
      <motion.div
        animate={{
          paddingLeft: padLeft,
          paddingRight: padRight,
        }}
        transition={reduceMotion ? instantTransition : springStandard}
        onUpdate={(v) => {
          const l = parseFloat(String(v.paddingLeft));
          const r = parseFloat(String(v.paddingRight));
          setSpringCompact(topBarCompactAt(winWidth, l, r));
          setSpringFold(topBarFoldsUserAt(winWidth, l, r));
          setSpringRow(topBarRowAt(winWidth, l, r));
        }}
        onAnimationComplete={() => {
          setSpringCompact(false);
          setSpringFold(false);
          setSpringRow(false);
        }}
      >
        <div className="pointer-events-auto relative">
          {/* The toolbar role is on the bar's own surface, not the fixed
              wrapper, so the Black Friday garland below can sit beside the
              toolbar instead of being announced as one of its controls. */}
          <div
            role="toolbar"
            aria-label={t("topbar.controls")}
            className={
              row
                ? // THE ROW (the narrowest compact bar): no groups. Every button is a direct child of one
                  // row and `justify-between` spreads them across the bar —
                  // the pills, the dividers and the three-column grid all go.
                  // (Chris, 2026-09-08: "remove the button groups and just make
                  // top buttons with space-between".)
                  // px-2, not the wide bar's px-4: at 1001 px with both
                  // panels docked the bar is 433 px and the row (with the
                  // voice mic) needs 422 of it (topbar-sides.spec.ts).
                  "flex items-center justify-between px-2 py-2.5 bg-bg-secondary/90 backdrop-blur-sm rounded-xl border border-border"
                : // The side columns are equal (so the tabs sit dead center)
                  // whenever both fit; when the right cluster needs more than
                  // half, it takes its own width and the tabs slide left
                  // rather than being drawn over (12-03-2026).
                  "grid grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)] items-center gap-3 px-4 py-2.5 bg-bg-secondary/90 backdrop-blur-sm rounded-xl border border-border"
            }
          >
            {/* Left cluster: Undo / Redo, then Zoom, at every width. The two
                app-wide groups (Chris, 12-03-2026: "App-wide: undo, redo, zoom
                in, zoom out") used to sit one at each end of the bar; UI
                Refinement Day 2 (12-09-2026) puts Zoom right after History so
                the controls that act on the whole document read as one run:
                Undo · Redo | Zoom out · % · Zoom in | Voice · Tools · Gallery ·
                Review | New · Compare · Export · Settings · user. Two separate
                pills, side by side, no divider between them: the gap separates
                them and a rule would add an outline the bar does not need.
                The same JSX moved, not a copy: same handlers, the same
                min/max gating, the same tooltip. The canvas right-click menu's
                App-wide row keeps History left and Zoom right — a different
                surface with its own pattern. See the shape note on Zoom. */}
            <div className={row ? "contents" : "flex items-center gap-3 min-w-0"}>
              {/* A pill at EVERY width, compact included (2b): this and
                  Zoom are the two groups Chris asked for, so they reverse the
                  09-08 "no groups when compact" call; the rest stay flat. */}
              <div className={pill}>
                <IconButton
                  icon={undoFeature.icon}
                  label={undoFeature.label}
                  onClick={onUndo}
                  disabled={!canUndo}
                  tooltip={{ shortcut: undoFeature.shortcut }}
                />
                <IconButton
                  icon={redoFeature.icon}
                  label={redoFeature.label}
                  onClick={onRedo}
                  disabled={!canRedo}
                  tooltip={{ shortcut: redoFeature.shortcut }}
                />
              </div>

              {/* Zoom */}
              <Tooltip>
                <TooltipTrigger asChild>
                  {/* THE REVIEW PANEL'S SECTION TOGGLES ARE THE REFERENCE for
                      every group in this bar (Chris, 2026-08-20). All five —
                      Undo/Redo, this one, the Tools/Gallery/Review toggles, the
                      New/Export pair and the cog/user pair — are that container copied
                      literally, `p-1 rounded-lg bg-bg-tertiary`, holding its
                      30px `rounded-md` buttons. The bar used to run three radii
                      and two heights across four clusters; one box is what makes
                      it read as a single object rather than four adjacent
                      widgets. Note the buttons and their container do NOT share
                      a radius, and should not: 6px inside 10px is the nesting,
                      and it is the panel's, not an invention here. */}
                  <div className={pill}>
                    <IconButton
                      icon={zoomOutFeature.icon}
                      label={zoomOutFeature.label}
                      onClick={onZoomOut}
                      disabled={zoom <= ZOOM_LIMITS.min}
                    />
                    {/* The % shows whenever the bar isn't compact. Compact hides
                        it; the buttons stay (Undo/Redo no longer drop out below
                        BP_COMPACT to make room for it). */}
                    {!compact && (
                      <span className="text-xs font-semibold font-mono w-12 text-center tabular-nums text-text-primary">
                        {Math.round(zoom * 100)}%
                      </span>
                    )}
                    <IconButton
                      icon={zoomInFeature.icon}
                      label={zoomInFeature.label}
                      onClick={onZoomIn}
                      disabled={zoom >= ZOOM_LIMITS.max}
                    />
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p className="font-semibold">{t("topbar.zoom")}</p>
                  <p className="text-muted-foreground text-xs">
                    {shortcutLabel("Alt + Scroll")} · {shortcutLabel("Alt + =")} /{" "}
                    {shortcutLabel("Alt + −")}
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>

            {/* Center cluster: Voice + the three panel toggles, one group, flanked by dividers and
                kept dead-centered on the bar by the grid's 1fr/auto/1fr cols. */}
            <div className={row ? "contents" : "flex items-center gap-3"}>
              {!row && <div className="w-px h-6 bg-border shrink-0" />}
              <ToggleButtonGroup
                mode="toggle"
                items={toggleButtons}
                compact={compact}
                bare={row}
                equalWidth={!compact}
              />
              {!row && <div className="w-px h-6 bg-border shrink-0" />}
            </div>

            {/* Right cluster: New/Compare/Export, then Settings + the Clerk
                user menu, anchored right. (Zoom led it until 12-09-2026; it
                is in the left cluster now, after Undo/Redo.)

                Settings + user used to float loose against the bar background
                while every other control sat in a group — the same near-miss
                the toggle group had, one channel over. They are a group now:
                same `p-1 rounded-lg bg-bg-tertiary` container as Undo/Redo and
                Zoom, and `grouped` turns off their standalone fill so the
                container's own shows through. */}
            <div className={row ? "contents" : "flex items-center justify-end gap-3 min-w-0"}>
              {/* New / Compare / Export, no labels, in the Undo/Redo box.
                  New mirrors a panel so it can report `active`; Compare is a
                  real toggle (the A/B overlay); Export fires a download and
                  never does, and disables instead when there is nothing
                  loaded. */}
              <div className={row ? "contents" : GROUP_PILL}>
                <IconButton
                  icon={ArrowUpFromLine}
                  label={t("topbar.new")}
                  onClick={onToggleUpload}
                  active={showUpload}
                  standalone={row}
                  tooltip={{ shortcut: "Alt + N" }}
                />
                <IconButton
                  icon={CompareIcon}
                  label={t("topbar.compare")}
                  onClick={onToggleCompare}
                  active={compareActive}
                  aria-pressed={compareActive}
                  disabled={!canCompare}
                  standalone={row}
                  tooltip={{
                    label: compareActive ? t("topbar.compare.hide") : t("topbar.compare.show"),
                    shortcut: "Alt + C",
                  }}
                />
                {/* Screenshot compare (Night 10-23): the open photo against
                    another one. A button of its own rather than a Compare ▾
                    menu: the repo has no dropdown primitive, and the A/B
                    toggle's Alt + C and pressed state stay as they were.
                    A toggle since 11-07-2026 (it was a dialog): on, the
                    gallery opens and two ticks pick the pair; off ends it
                    (features/canvas/comparePick). */}
                <IconButton
                  icon={GitCompareArrows}
                  label={t("topbar.comparePhotos")}
                  onClick={() => toggleCompareMode()}
                  active={comparingOther}
                  aria-pressed={comparingOther}
                  disabled={photoCount < 2}
                  standalone={row}
                  tooltip={{ label: comparingOther ? t("topbar.comparePhotos.stop") : t("topbar.comparePhotos") }}
                  // Its own click toggles compare off; the "click elsewhere"
                  // exit must not end it first and have this turn it back on.
                  data-compare-keep=""
                />
                <IconButton
                  icon={ArrowDownFromLine}
                  label={t("topbar.export")}
                  onClick={onExport}
                  disabled={!canExport}
                  standalone={row}
                  tooltip={{ shortcut: "Alt + E" }}
                />
              </div>

              {!row && <div className="w-px h-6 bg-border shrink-0" />}

              <div className={row ? "contents" : GROUP_PILL}>
                <SubscriptionButton
                  general={general}
                  superUser={superUser}
                  openRaster={openRaster}
                  imageMeta={imageMeta}
                  grouped={!row}
                  holdsAccount={foldUser}
                />
                {/* Folded into Settings below 1040 px with both panels
                    docked: signed in, the avatar spilled past the bar's edge
                    there. The Settings footer holds the account. */}
                {!foldUser && <UserMenu grouped={!row} />}
              </div>
            </div>
          </div>
          {/* Black Friday weekend only: a "Black Friday" garland
              hung from the bar's bottom edge, the bar's full length. A
              sibling of the toolbar, not inside it. Renders nothing the rest
              of the year. See features/black-friday. */}
          <BlackFridayBanner placement="bar" />
        </div>
      </motion.div>
    </motion.div>
  );
}
