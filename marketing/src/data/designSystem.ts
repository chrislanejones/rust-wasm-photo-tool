/* The content of /design-system, kept apart from its presentation.
 *
 * Two halves, one per tab. The first is about the EDITOR (app/): the rules in
 * docs/06.1-UI-Consistency.md, the colors in app/src/styles.css (read through the
 * generated editorTokens.ts), the components in app/src/components/ui/. The
 * second, every export that starts SITE_, is about THIS site: its tokens in
 * marketing/src/tokens.css (read through the generated siteTokens.ts) and the
 * classes its pages are built from.
 *
 * Every claim is grounded in a file that exists.
 * `app/src/lib/editorTokens.drift.test.ts` checks that every path below is
 * still there, so a moved or deleted file fails CI instead of shipping a dead
 * link. */

import type { Line } from "../i18n/en-US/designSystem";

/** A bare size, the same in every language. */
type Px = `${number}px`;

export const REPO_BLOB = "https://github.com/chrislanejones/rust-wasm-photo-tool/blob/master/";

export interface Section { id: string; title: string }

export const SECTIONS: readonly Section[] = [
  { id: "principles", title: "Principles" },
  { id: "color", title: "Colors and themes" },
  { id: "type", title: "Typography" },
  { id: "space", title: "Spacing, layout and radii" },
  { id: "components", title: "Components" },
  { id: "states", title: "Loading and interaction states" },
  { id: "panel-anatomy", title: "Panel anatomy" },
  { id: "panel-density", title: "Density and sizing" },
  { id: "short-window-layouts", title: "Adaptive density & short windows" },
  { id: "enhance-panels", title: "Enhance chapter" },
  { id: "select-panels", title: "Select chapter" },
  { id: "create-panels", title: "Create chapter" },
  { id: "edit-panels", title: "Edit chapter" },
  { id: "batch-panels", title: "Batch chapter" },
  { id: "context-menus", title: "Contextual right-click menus" },
  { id: "top-bar", title: "Top bar" },
  { id: "a11y", title: "Accessibility and consistency" },
];

/** The section index, grouped. Every id is a SECTIONS / SITE_SECTIONS id. */
export interface SectionGroup { label: string; ids: readonly string[] }
export const SECTION_GROUPS: readonly SectionGroup[] = [
  { label: "Foundations", ids: ["principles", "color", "type", "space"] },
  { label: "Components", ids: ["components", "states"] },
  { label: "Panel patterns", ids: ["panel-anatomy", "panel-density", "short-window-layouts", "enhance-panels", "select-panels", "create-panels", "edit-panels", "batch-panels", "context-menus", "top-bar"] },
  { label: "Guidelines", ids: ["a11y"] },
];

/** Anchors inside a section that a link may name (they live on the Editor tab). */
export const EDITOR_SUB_ANCHORS: readonly string[] = ["number-fields", "known-gaps", "create-short-windows", "edit-short-windows", "adaptive-density", "commit-at-the-foot", "presets-rule", "presets-optional", "edit-family"];

/** Where the compact Enhance panels stand. One string, flipped at release. */
/** Every editor chapter shipped compact in v9.97 (#594, #596, #597, #601);
 *  the drawings show the presets rule and the commit-at-the-foot row, which
 *  come with v9.98. One string, so the five chapters cannot drift apart again
 *  (four still said "In development" after v9.97 shipped them). */
export const CHAPTER_STATUS = "Shipped in v9.97 · drawn with v9.98's presets rule";
export const ENHANCE_STATUS = CHAPTER_STATUS;

export const PRINCIPLES: readonly { title: string; body: string }[] = [
  { title: "Consistency over novelty", body: "A control looks and behaves the same everywhere it appears. A new look has to earn its place against the one people already know." },
  { title: "One primitive per pattern", body: "If components/ui has it, the editor imports it. A hand-rolled copy of something that already exists is treated as the defect, even when it looks right." },
  { title: "Honest feedback", body: "Loading, progress and errors say what is actually happening. Nothing spins forever, and an error always says what failed and offers a way out." },
  { title: "The document is the truth", body: "The engine owns the pixels and the open document. While a photo switch is in flight the UI reads nothing from the photo that is leaving." },
  { title: "Fast on the canvas", body: "Painting, dragging and handles stay under a frame. UI work that can wait moves off the pointer path." },
  { title: "Keyboard and focus first", body: "Every control is reachable from the keyboard, says what it is, and shows where focus is." },
  { title: "Local first, your call", body: "Edits run in your browser. Anything that needs a server says so, and the editor still works with it switched off." },
];

/** The swatch groups. Each name is a token in app/src/styles.css. */
export const COLOR_GROUPS: readonly { title: Line; tokens: readonly string[]; note?: Line }[] = [
  { title: "colorGroup.backgroundsAndSurfaces.title", tokens: ["bg-primary", "bg-secondary", "bg-tertiary", "bg-elevated", "popover"] },
  { title: "colorGroup.text.title", tokens: ["text-primary", "text-secondary", "text-muted"] },
  { title: "colorGroup.accentAndSelection.title", tokens: ["accent", "primary", "primary-strong", "secondary"], note: "colorGroup.accentAndSelection.note" },
  { title: "colorGroup.bordersAndFocus.title", tokens: ["border", "border-active", "input", "focus-ring"], note: "colorGroup.bordersAndFocus.note" },
  { title: "colorGroup.status.title", tokens: ["success", "warning", "destructive", "destructive-strong"] },
];

export const TYPE_SCALE: readonly { cls: string; px: string; use: Line }[] = [
  { cls: "text-2xs", px: "10px", use: "type.text2xs.use" },
  { cls: "text-xs", px: "12px", use: "type.textXs.use" },
  { cls: "text-sm", px: "14px", use: "type.textSm.use" },
  { cls: "text-lg", px: "17–20px", use: "type.textLg.use" },
];

/** R1 in docs/06.1-UI-Consistency.md: eight steps, in Tailwind units. */
export const SPACING: readonly { unit: string; px: number }[] = [
  { unit: "0.5", px: 2 }, { unit: "1", px: 4 }, { unit: "1.5", px: 6 }, { unit: "2", px: 8 },
  { unit: "3", px: 12 }, { unit: "4", px: 16 }, { unit: "6", px: 24 }, { unit: "8", px: 32 },
];

export const RADII: readonly { cls: string; px: string; use: string }[] = [
  { cls: "rounded-sm", px: "4px", use: "Chips, small inputs" },
  { cls: "rounded-md", px: "6px", use: "Fields, list rows (--radius)" },
  { cls: "rounded-lg", px: "10px", use: "Buttons, tiles, panels (--radius-lg)" },
  { cls: "rounded-full", px: "pill", use: "Pills only" },
];

export const SURFACES: readonly { name: Line; width: Line; what: Line }[] = [
  { name: "surface.desktop.name", width: "surface.desktop.width", what: "surface.desktop.what" },
  { name: "surface.dockTablet.name", width: "surface.dockTablet.width", what: "surface.dockTablet.what" },
  { name: "surface.phone.name", width: "surface.phone.width", what: "surface.phone.what" },
];

export type ComponentCategory = "Actions" | "Controls" | "Feedback" | "Surfaces";

export interface ComponentDoc {
  name: string;
  category: ComponentCategory;
  source: string;
  what: Line;
}

export const COMPONENTS: readonly ComponentDoc[] = [
  { name: "Button", category: "Actions", source: "app/src/components/ui/button.tsx", what: "component.button.what" },
  { name: "IconButton", category: "Actions", source: "app/src/components/ui/icon-button.tsx", what: "component.iconButton.what" },
  { name: "ToolButton", category: "Actions", source: "app/src/components/ui/tool-button.tsx", what: "component.toolButton.what" },
  { name: "ToggleButtonGroup", category: "Controls", source: "app/src/components/ui/toggle-button-group.tsx", what: "component.toggleButtonGroup.what" },
  { name: "ToolButtonGroup", category: "Controls", source: "app/src/components/ui/tool-button-group.tsx", what: "component.toolButtonGroup.what" },
  { name: "NumberField", category: "Controls", source: "app/src/components/ui/number-field.tsx", what: "component.numberField.what" },
  { name: "SizeSlider", category: "Controls", source: "app/src/components/ui/size-slider.tsx", what: "component.sizeSlider.what" },
  { name: "ScrubNumberField", category: "Controls", source: "app/src/components/ui/scrub-number-field.tsx", what: "component.scrubNumberField.what" },
  { name: "ControlRow", category: "Controls", source: "app/src/components/ui/control-row.tsx", what: "component.controlRow.what" },
  { name: "Skeleton", category: "Feedback", source: "app/src/components/ui/skeleton.tsx", what: "component.skeleton.what" },
  { name: "Spinner", category: "Feedback", source: "app/src/components/ui/spinner.tsx", what: "component.spinner.what" },
  { name: "StatusMark", category: "Feedback", source: "app/src/components/ui/status-mark.tsx", what: "component.statusMark.what" },
  { name: "AsyncStatus", category: "Feedback", source: "app/src/components/ui/async-status.tsx", what: "component.asyncStatus.what" },
  { name: "ModeRing", category: "Feedback", source: "app/src/components/ui/mode-ring.tsx", what: "component.modeRing.what" },
  { name: "ReasonNote", category: "Feedback", source: "app/src/components/ui/status-note.tsx", what: "component.reasonNote.what" },
  { name: "ToolPanel", category: "Surfaces", source: "app/src/components/ui/tool-panel.tsx", what: "component.toolPanel.what" },
  { name: "ControlCluster", category: "Surfaces", source: "app/src/components/ui/tool-panel.tsx", what: "component.controlCluster.what" },
  { name: "CollapsibleSection", category: "Surfaces", source: "app/src/components/ui/collapsible-section.tsx", what: "component.collapsibleSection.what" },
  { name: "WeightMeter", category: "Feedback", source: "app/src/components/ui/weight-meter.tsx", what: "component.weightMeter.what" },
  { name: "HistogramFooter", category: "Surfaces", source: "app/src/features/tools/HistogramFooter.tsx", what: "component.histogramFooter.what" },
  { name: "Dialog", category: "Surfaces", source: "app/src/components/ui/dialog.tsx", what: "component.dialog.what" },
  { name: "Tooltip", category: "Surfaces", source: "app/src/components/ui/tooltip.tsx", what: "component.tooltip.what" },
  { name: "PanelActionBar", category: "Surfaces", source: "app/src/components/ui/panel-action-bar.tsx", what: "component.panelActionBar.what" },
];

/** The shared number field's states (app/src/components/ui/scrub-number-field.tsx):
 *  one field in the tool panels and the canvas right-click menu. Shipped. */
export const NUMBER_FIELD_STATES: readonly { state: Line; looks: Line; does: Line }[] = [
  { state: "numberField.idle.state", looks: "numberField.idle.looks", does: "numberField.idle.does" },
  { state: "numberField.hover.state", looks: "numberField.hover.looks", does: "numberField.hover.does" },
  { state: "numberField.drag.state", looks: "numberField.drag.looks", does: "numberField.drag.does" },
  { state: "numberField.typing.state", looks: "numberField.typing.looks", does: "numberField.typing.does" },
  { state: "numberField.precision.state", looks: "numberField.precision.looks", does: "numberField.precision.does" },
  { state: "numberField.disabled.state", looks: "numberField.disabled.looks", does: "numberField.disabled.does" },
];

/** docs/06.1-UI-Consistency.md §8 (regular) and §12 (compact). */
export const PANEL_PARTS: readonly { part: Line; owner: string; place?: Line; rule: Line }[] = [
  { part: "panelPart.shellWidthInsets.part", owner: "ToolsSidebar", place: "panelPart.dockedBox", rule: "panelPart.shellWidthInsets.rule" },
  { part: "panelPart.chapterAndToolRail.part", owner: "ToolsSidebar", rule: "panelPart.chapterAndToolRail.rule" },
  { part: "panelPart.titleAndHint.part", owner: "SectionHeader", rule: "panelPart.titleAndHint.rule" },
  { part: "panelPart.perPhotoLock.part", owner: "PerPhotoRegion", rule: "panelPart.perPhotoLock.rule" },
  { part: "panelPart.settingsBody.part", owner: "ToolPanel", rule: "panelPart.settingsBody.rule" },
  { part: "panelPart.controls.part", owner: "ControlRow · SizeSlider · ScrubNumberField", rule: "panelPart.controls.rule" },
  { part: "panelPart.settingsMostPeopleSkip.part", owner: "CollapsibleSection", rule: "panelPart.settingsMostPeopleSkip.rule" },
  { part: "panelPart.batchScopeAndRun.part", owner: "BatchActionRow · BatchResultList", rule: "panelPart.batchScopeAndRun.rule" },
  { part: "panelPart.actions.part", owner: "PanelActionBar · PanelAction", rule: "panelPart.actions.rule" },
  { part: "panelPart.sharedFooter.part", owner: "HistogramFooter", rule: "panelPart.sharedFooter.rule" },
  { part: "panelPart.cardFooter.part", owner: "PhotoFooter", rule: "panelPart.cardFooter.rule" },
];

export const PANEL_DENSITY: readonly { aspect: string; regular: string; compact: string }[] = [
  { aspect: "Used by", regular: "a fixed panel by default; an adaptive frame whose body is 480–719px", compact: "a frame fixed as compact; an adaptive frame whose body is under 480px" },
  { aspect: "Between parts", regular: "16px", compact: "12px" },
  { aspect: "A numeric row", regular: "label and value over a full-width track", compact: "label · track · value box on one line" },
  { aspect: "Rows that belong together", regular: "stacked", compact: "a ControlCluster: tracks start and end on the same x, values share one right edge, 8px apart" },
  { aspect: "Value", regular: "a readout, or an editable box when opted in", compact: "always the editable box, 48px, no ↔ slot" },
  { aspect: "Edited ↺", regular: "after the value", compact: "a fixed slot before the value, so values never shift" },
  { aspect: "Preset values", regular: "a preset row under the track", compact: "the track keeps the preset positions; the preset row moves into the settings disclosure" },
  { aspect: "Under 200px wide", regular: "—", compact: "the track drops to its own line under label and value" },
  { aspect: "Never", regular: "—", compact: "a smaller target, a hover-only control, a missing label" },
];

/** Sizes measured in the editor (development branch), CSS px. */
export const PANEL_SIZES: readonly { what: Line; value: Line }[] = [
  { what: "panelSize.floatingToolsCard.what", value: "panelSize.floatingToolsCard.value" },
  { what: "panelSize.dockedBox1275pxWide.what", value: "panelSize.dockedBox1275pxWide.value" },
  { what: "panelSize.rhythmBetweenParts.what", value: "panelSize.rhythmBetweenParts.value" },
  { what: "panelSize.adaptiveBandsSettingsBody.what", value: "panelSize.adaptiveBandsSettingsBody.value" },
  { what: "panelSize.betweenRowsInA.what", value: "panelSize.betweenRowsInA.value" },
  { what: "panelSize.inlineRowColumns.what", value: "panelSize.inlineRowColumns.value" },
  { what: "panelSize.narrowFallback.what", value: "panelSize.narrowFallback.value" },
  { what: "panelSize.tilesAndAiAction.what", value: "panelSize.tilesAndAiAction.value" },
  { what: "panelSize.histogramFooter.what", value: "panelSize.histogramFooter.value" },
];

/** Settings content height at 1280×800, 2000×1198 photo, Light = Dark. */
export const PANEL_HEIGHTS: readonly { panel: string; before: number; after: number; note: string }[] = [
  { panel: "Resize & Compress (section closed)", before: 718, after: 419, note: "−41.6%" },
  { panel: "Resize & Compress (section open)", before: 718, after: 608, note: "−15.3%" },
  { panel: "Adjustments", before: 532, after: 298, note: "−44.0%" },
  { panel: "Levels", before: 268, after: 166, note: "−38.1%" },
  { panel: "Presets", before: 372, after: 308, note: "−17.2%" },
  { panel: "AI (idle, no keys)", before: 118, after: 124, note: "+5.1%: two 44px rows replace a row of two tiles; the target size wins" },
];

/** The height budget, measured per viewport (scripted Chromium, Dark). */
export interface HeightBudgetRow {
  viewport: string; docked: boolean; panel: string;
  card: number; body: number; histogram: number; before: number; after: number; reach: string;
}
/** Measured, not estimated: scratchpad probe (budget.cjs) against production
 *  builds of master (before) and this branch (after), 2000×1198 photo, Chromium,
 *  deviceScaleFactor 1, disclosures closed. Dark shown; Light measured the same
 *  at every row. card/body/histogram are the after build (before differs by
 *  ≤ 2px). before/after = the height the settings need with nothing cut off. */
export const HEIGHT_BUDGET: readonly HeightBudgetRow[] = [
  { viewport: "1440×900", docked: false, panel: "Resize & Compress", card: 840, body: 668, histogram: 0, before: 718, after: 419, reach: "Apply: no → yes" },
  { viewport: "1440×900", docked: false, panel: "Adjustments", card: 840, body: 413, histogram: 255, before: 532, after: 298, reach: "Auto: no → yes" },
  { viewport: "1440×900", docked: false, panel: "Levels", card: 840, body: 413, histogram: 255, before: 268, after: 166, reach: "Apply: yes → yes" },
  { viewport: "1440×900", docked: false, panel: "Presets", card: 840, body: 413, histogram: 255, before: 372, after: 308, reach: "last tile, Lift: yes → yes" },
  { viewport: "1440×900", docked: false, panel: "AI", card: 840, body: 668, histogram: 0, before: 118, after: 124, reach: "Remove Object: yes → yes" },
  { viewport: "1280×800", docked: false, panel: "Resize & Compress", card: 740, body: 568, histogram: 0, before: 718, after: 419, reach: "Apply: no → yes" },
  { viewport: "1280×800", docked: false, panel: "Adjustments", card: 740, body: 346, histogram: 222, before: 532, after: 298, reach: "Auto: no → yes" },
  { viewport: "1280×800", docked: false, panel: "Levels", card: 740, body: 346, histogram: 222, before: 268, after: 166, reach: "Apply: yes → yes" },
  { viewport: "1280×800", docked: false, panel: "Presets", card: 740, body: 346, histogram: 222, before: 372, after: 308, reach: "last tile, Lift: no → yes" },
  { viewport: "1280×800", docked: false, panel: "AI", card: 740, body: 568, histogram: 0, before: 118, after: 124, reach: "Remove Object: yes → yes" },
  { viewport: "1366×768", docked: false, panel: "Resize & Compress", card: 708, body: 536, histogram: 0, before: 718, after: 419, reach: "Apply: no → yes" },
  { viewport: "1366×768", docked: false, panel: "Adjustments", card: 708, body: 325, histogram: 211, before: 532, after: 298, reach: "Auto: no → yes" },
  { viewport: "1366×768", docked: false, panel: "Levels", card: 708, body: 325, histogram: 211, before: 268, after: 166, reach: "Apply: yes → yes" },
  { viewport: "1366×768", docked: false, panel: "Presets", card: 708, body: 325, histogram: 211, before: 372, after: 308, reach: "last tile, Lift: no → yes" },
  { viewport: "1366×768", docked: false, panel: "AI", card: 708, body: 536, histogram: 0, before: 118, after: 124, reach: "Remove Object: yes → yes" },
  { viewport: "1280×650", docked: false, panel: "Resize & Compress", card: 590, body: 418, histogram: 0, before: 718, after: 419, reach: "Apply: no → no" },
  { viewport: "1280×650", docked: false, panel: "Adjustments", card: 590, body: 246, histogram: 172, before: 532, after: 298, reach: "Auto: no → no" },
  { viewport: "1280×650", docked: false, panel: "Levels", card: 590, body: 246, histogram: 172, before: 268, after: 166, reach: "Apply: no → yes" },
  { viewport: "1280×650", docked: false, panel: "Presets", card: 590, body: 246, histogram: 172, before: 372, after: 308, reach: "last tile, Lift: no → no" },
  { viewport: "1280×650", docked: false, panel: "AI", card: 590, body: 418, histogram: 0, before: 118, after: 124, reach: "Remove Object: yes → yes" },
  { viewport: "1024×600", docked: false, panel: "Resize & Compress", card: 540, body: 368, histogram: 0, before: 718, after: 419, reach: "Apply: no → no" },
  { viewport: "1024×600", docked: false, panel: "Adjustments", card: 540, body: 213, histogram: 155, before: 532, after: 298, reach: "Auto: no → no" },
  { viewport: "1024×600", docked: false, panel: "Levels", card: 540, body: 213, histogram: 155, before: 268, after: 166, reach: "Apply: no → yes" },
  { viewport: "1024×600", docked: false, panel: "Presets", card: 540, body: 213, histogram: 155, before: 372, after: 308, reach: "last tile, Lift: no → no" },
  { viewport: "1024×600", docked: false, panel: "AI", card: 540, body: 368, histogram: 0, before: 118, after: 124, reach: "Remove Object: yes → yes" },
  { viewport: "960×700", docked: true, panel: "Resize & Compress", card: 564, body: 395, histogram: 0, before: 718, after: 419, reach: "Apply: no → no" },
  { viewport: "960×700", docked: true, panel: "Adjustments", card: 564, body: 232, histogram: 163, before: 532, after: 298, reach: "Auto: no → no" },
  { viewport: "960×700", docked: true, panel: "Levels", card: 564, body: 232, histogram: 163, before: 268, after: 166, reach: "Apply: no → yes" },
  { viewport: "960×700", docked: true, panel: "Presets", card: 564, body: 232, histogram: 163, before: 372, after: 308, reach: "last tile, Lift: no → no" },
  { viewport: "960×700", docked: true, panel: "AI", card: 564, body: 395, histogram: 0, before: 118, after: 124, reach: "Remove Object: yes → yes" },
];

/** Adaptive panel density (UI Refinement Day 6, docs/06.1 §12.13). */
export const ADAPTIVE_HEIGHTS: readonly number[] = [600, 650, 768, 900, 1080, 1200];

export const ADAPTIVE_BANDS: readonly { aspect: Line; compact: Line | Px; regular: Line | Px; comfortable: Line | Px }[] = [
  { aspect: "band.settingsBodyHeight.aspect", compact: "band.settingsBodyHeight.compact", regular: "band.settingsBodyHeight.regular", comfortable: "band.settingsBodyHeight.comfortable" },
  { aspect: "band.betweenParts.aspect", compact: "12px", regular: "16px", comfortable: "24px" },
  { aspect: "band.aNumericRow.aspect", compact: "band.aNumericRow.compact", regular: "band.aNumericRow.regular", comfortable: "band.aNumericRow.comfortable" },
  { aspect: "band.rowsInACluster.aspect", compact: "band.rowsInACluster.compact", regular: "band.rowsInACluster.regular", comfortable: "band.rowsInACluster.comfortable" },
  { aspect: "band.iconOverLabelTiles.aspect", compact: "44px", regular: "52px", comfortable: "band.iconOverLabelTiles.comfortable" },
  { aspect: "band.aSliderSPresets.aspect", compact: "band.aSliderSPresets.compact", regular: "band.aSliderSPresets.regular", comfortable: "band.aSliderSPresets.comfortable" },
  { aspect: "band.disclosuresThatOpenWhen.aspect", compact: "band.disclosuresThatOpenWhen.compact", regular: "band.disclosuresThatOpenWhen.regular", comfortable: "band.disclosuresThatOpenWhen.comfortable" },
  { aspect: "band.aPanelSCommit.aspect", compact: "band.aPanelSCommit.compact", regular: "band.aPanelSCommit.regular", comfortable: "band.aPanelSCommit.comfortable" },
  { aspect: "band.never.aspect", compact: "band.never.compact", regular: "band.never.regular", comfortable: "band.never.comfortable" },
];

/** Measured: scratchpad sweep (e2e/ui-refinement-adaptive.spec.ts, the 42-tile
 *  test), 1440 wide, Chromium, development branch. Body = the settings body's
 *  height as the panel measures it; the band is what each tile settled on. */
export const ADAPTIVE_CHAPTERS: readonly { chapter: string; short: string; shortBand: string; tall: string; tallBand: string }[] = [
  { chapter: "Enhance · Resize & Compress", short: "346", shortBand: "compact", tall: "826", tallBand: "comfortable" },
  { chapter: "Enhance · Adjustments", short: "191", shortBand: "compact", tall: "511", tallBand: "compact (regular overflows)" },
  { chapter: "Enhance · Levels, Presets", short: "191", shortBand: "compact", tall: "511", tallBand: "regular" },
  { chapter: "Enhance · AI", short: "346", shortBand: "compact", tall: "826", tallBand: "comfortable" },
  { chapter: "Select · all six tiles", short: "298", shortBand: "compact", tall: "778", tallBand: "comfortable" },
  { chapter: "Create · Brush, Pen, Shapes, Pins", short: "251", shortBand: "compact", tall: "731", tallBand: "regular (comfortable overflows)" },
  { chapter: "Create · Arrows & Diagram Shapes", short: "251", shortBand: "compact", tall: "731", tallBand: "compact (scrolls at every band)" },
  { chapter: "Create · the other eight", short: "251", shortBand: "compact", tall: "731", tallBand: "comfortable" },
  { chapter: "Edit · all ten tiles", short: "298", shortBand: "compact", tall: "778", tallBand: "comfortable" },
  { chapter: "Batch · all eight tiles", short: "298", shortBand: "compact", tall: "778", tallBand: "comfortable" },
];

/** The five Enhance panels, as the development branch builds them. Labels,
 *  ranges and actions are read from app/src/features/tools/settings/*. */
export interface EnhancePanelDoc {
  id: string;
  name: Line;
  source: string;
  /** The tile's registry description, which is also its right-click status line. */
  status: Line;
  commits: Line;
  controls: readonly Line[];
  /** What the panel publishes to the right-click menu (panelActions.ts). */
  menu: readonly Line[];
  states: readonly string[];
}
export const ENHANCE_PANELS: readonly EnhancePanelDoc[] = [
  {
    id: "resize", name: "enhance.resize.name", source: "app/src/features/tools/settings/ResizeSettings.tsx",
    status: "enhance.resize.status",
    commits: "enhance.resize.commits",
    controls: ["enhance.resize.control.1", "enhance.resize.control.2", "enhance.resize.control.3", "enhance.resize.control.4", "enhance.resize.control.5", "enhance.resize.control.6", "enhance.resize.control.7"],
    menu: ["enhance.resize.menu.1", "enhance.resize.menu.2"],
    states: ["AVIF off where the browser can't encode it, with the reason: “This browser can't encode AVIF — it would save as PNG.”", "While the weight is measured it shows ≈ and the formula estimate (a PNG below Quality 100 waits as a skeleton)", "Resize Image off at or under 2500 px: “Already within 2500 px”"],
  },
  {
    id: "adjustments", name: "enhance.adjustments.name", source: "app/src/features/tools/settings/EffectsSettings.tsx",
    status: "enhance.adjustments.status",
    commits: "enhance.adjustments.commits",
    controls: ["enhance.adjustments.control.1", "enhance.adjustments.control.2", "enhance.adjustments.control.3", "enhance.adjustments.control.4"],
    menu: ["enhance.adjustments.menu.1"],
    states: ["Each moved row shows the edited dot and its own ↺", "Escape in a value box restores it without a step"],
  },
  {
    id: "levels", name: "enhance.levels.name", source: "app/src/features/tools/settings/LevelsSettings.tsx",
    status: "enhance.levels.status",
    commits: "enhance.levels.commits",
    controls: ["enhance.levels.control.1", "enhance.levels.control.2", "enhance.levels.control.3", "enhance.levels.control.4", "enhance.levels.control.5"],
    menu: ["enhance.levels.menu.1", "enhance.levels.menu.2"],
    states: ["At the identity Reset and Apply are off: “Levels are unchanged”", "Black stays below white: a black typed past white stops one short"],
  },
  {
    id: "presets", name: "enhance.presets.name", source: "app/src/features/tools/settings/PresetsSettings.tsx",
    status: "enhance.presets.status",
    commits: "enhance.presets.commits",
    controls: ["enhance.presets.control.1", "enhance.presets.control.2", "enhance.presets.control.3", "enhance.presets.control.4"],
    menu: ["enhance.presets.menu.1"],
    states: ["The look under the pointer or focus is previewed; leaving puts the photo back"],
  },
  {
    id: "ai", name: "enhance.ai.name", source: "app/src/features/tools/settings/AISettings.tsx",
    status: "enhance.ai.status",
    commits: "enhance.ai.commits",
    controls: ["enhance.ai.control.1", "enhance.ai.control.2"],
    menu: ["enhance.ai.menu.1", "enhance.ai.menu.2"],
    states: ["Without Pro or online features the rows stay pressable and explain why", "Uploading..., then Removing..., with a spinner in the row", "An error says what failed and offers Try again"],
  },
];

/** Where the compact Select panel and the reordered top bar stand. One string, flipped at release. */
export const SELECT_STATUS = CHAPTER_STATUS;

/** The six Select tiles, as the development branch builds them
 *  (app/src/features/tools/settings/SelectSettings.tsx, selectReasons.ts). */
export interface SelectModeDoc {
  /** The engine mode, which the example picker keys on. */
  id: string;
  /** The registry tile id: the URL, the command palette and the right-click menu. */
  tileId: string;
  name: Line;
  gesture: Line;
  controls: Line;
  /** Whether the panel shows Tolerance / Edge threshold for this tile. */
  tolerance: boolean;
  edge: boolean;
  /** The gesture line shown in place of settings, for tiles with none. */
  hint: string | null;
}
export const SELECT_MODE_DOCS: readonly SelectModeDoc[] = [
  { id: "wand", tileId: "magic-wand", name: "select.wand.name", gesture: "select.wand.gesture", controls: "select.wand.controls", tolerance: true, edge: false, hint: null },
  { id: "edge", tileId: "edge-aware", name: "select.edge.name", gesture: "select.edge.gesture", controls: "select.edge.controls", tolerance: true, edge: true, hint: null },
  { id: "lasso", tileId: "magnetic-lasso", name: "select.lasso.name", gesture: "select.lasso.gesture", controls: "select.lasso.controls", tolerance: false, edge: false, hint: "Click to drop anchors; the wire follows the edge between them. Double-click closes, Esc cancels." },
  { id: "colorRange", tileId: "color-range", name: "select.colorRange.name", gesture: "select.colorRange.gesture", controls: "select.colorRange.controls", tolerance: true, edge: false, hint: null },
  { id: "rect", tileId: "rectangle", name: "select.rect.name", gesture: "select.rect.gesture", controls: "select.rect.controls", tolerance: false, edge: false, hint: "Press, drag and release to draw the rectangle. A click alone selects nothing." },
  { id: "ellipse", tileId: "ellipse", name: "select.ellipse.name", gesture: "select.ellipse.gesture", controls: "select.ellipse.controls", tolerance: false, edge: false, hint: "Press, drag and release: the ellipse fills the box you drag. A click alone selects nothing." },
];

/** Measured 12-09-2026 on the development branch against the Day 1 tip, Magic
 *  Wand with a selection, the same 1200×800 photo; Dark and Light identical.
 *  Content and scroll in CSS px. Before, Refine had no disclosure. */
export interface SelectHeightRow {
  viewport: string; body: number; before: number; closed: number; open: number | null;
  scrollBefore: number; scrollClosed: number; scrollOpen: number | null; reach: string;
}
export const SELECT_HEIGHTS: readonly SelectHeightRow[] = [
  { viewport: "1440×900", body: 620, before: 709, closed: 246, open: 434, scrollBefore: 111, scrollClosed: 0, scrollOpen: 0, reach: "0 → 6" },
  { viewport: "1366×768", body: 488, before: 709, closed: 246, open: 434, scrollBefore: 243, scrollClosed: 0, scrollOpen: 0, reach: "0 → 6" },
  { viewport: "1280×650", body: 370, before: 709, closed: 246, open: 434, scrollBefore: 361, scrollClosed: 0, scrollOpen: 86, reach: "0 → 6" },
  { viewport: "1280×600", body: 320, before: 709, closed: 246, open: 434, scrollBefore: 411, scrollClosed: 0, scrollOpen: 136, reach: "0 → 6" },
  { viewport: "200% zoom (640×400 CSS, docked; nothing selected)", body: 49, before: 762, closed: 246, open: null, scrollBefore: 735, scrollClosed: 219, scrollOpen: null, reach: "0 → 0" },
];

/** Where the compact Create panels stand. One string, flipped at release. */
export const CREATE_STATUS = CHAPTER_STATUS;

/** The Create tiles, as the development branch builds them (UI Refinement
 *  Day 3, 12-09-2026). `tileId` is the registry key under `create/`. Select
 *  objects is off the rail (reached from a selection or its route). */
export interface CreateTileDoc {
  tileId: string;
  name: Line;
  source: string;
  /** Top to bottom, what the panel shows. */
  parts: Line;
  /** What the right-click menu offers for this tile. */
  menu: Line;
  /** What only the panel has, and why. */
  panelOnly: Line;
  states: readonly { id: string; label: string }[];
}
/** The presets rule (12-10-2026; tall-only since 12-11-2026): a regular or
 *  compact panel (a laptop's) draws no preset circles; a tall one draws each
 *  slider's directly over its track, from the line's start to its end. */
const COMPACT_ROOMY = [{ id: "shut", label: "Laptop or shorter: no presets" }, { id: "open", label: "Tall: presets over each track" }] as const;
export const CREATE_TILE_DOCS: readonly CreateTileDoc[] = [
  {
    tileId: "brush", name: "create.brush.name", source: "app/src/features/tools/settings/PaintSettings.tsx",
    parts: "create.brush.parts",
    menu: "create.brush.menu",
    panelOnly: "create.brush.panelOnly",
    states: COMPACT_ROOMY,
  },
  {
    tileId: "pen", name: "create.pen.name", source: "app/src/features/tools/settings/PaintSettings.tsx",
    parts: "create.pen.parts",
    menu: "create.pen.menu",
    panelOnly: "create.pen.panelOnly",
    states: COMPACT_ROOMY,
  },
  {
    tileId: "clone-stamp", name: "create.clone-stamp.name", source: "app/src/features/tools/settings/StampSettings.tsx",
    parts: "create.clone-stamp.parts",
    menu: "create.clone-stamp.menu",
    panelOnly: "create.clone-stamp.panelOnly",
    states: COMPACT_ROOMY,
  },
  {
    tileId: "blur-brush", name: "create.blur-brush.name", source: "app/src/features/tools/settings/PaintSettings.tsx",
    parts: "create.blur-brush.parts",
    menu: "create.blur-brush.menu",
    panelOnly: "create.blur-brush.panelOnly",
    states: [{ id: "gaussian", label: "Blur" }, { id: "pixelate", label: "Pixelate" }, { id: "solid", label: "Solid" }],
  },
  {
    tileId: "eraser", name: "create.eraser.name", source: "app/src/features/tools/settings/AISettings.tsx",
    parts: "create.eraser.parts",
    menu: "create.eraser.menu",
    panelOnly: "create.eraser.panelOnly",
    states: COMPACT_ROOMY,
  },
  {
    tileId: "magic-eraser", name: "create.magic-eraser.name", source: "app/src/features/tools/settings/AISettings.tsx",
    parts: "create.magic-eraser.parts",
    menu: "create.magic-eraser.menu",
    panelOnly: "create.magic-eraser.panelOnly",
    states: COMPACT_ROOMY,
  },
  {
    tileId: "text", name: "create.text.name", source: "app/src/features/tools/settings/TextSettings.tsx",
    parts: "create.text.parts",
    menu: "create.text.menu",
    panelOnly: "create.text.panelOnly",
    states: [{ id: "shut", label: "Sections shut" }, { id: "open", label: "Background open" }],
  },
  {
    tileId: "ocr", name: "create.ocr.name", source: "app/src/features/tools/settings/TextSettings.tsx",
    parts: "create.ocr.parts",
    menu: "create.ocr.menu",
    panelOnly: "create.ocr.panelOnly",
    states: [{ id: "ready", label: "Ready" }, { id: "none", label: "No text" }],
  },
  {
    tileId: "shapes", name: "create.shapes.name", source: "app/src/features/tools/settings/ShapeSettings.tsx",
    parts: "create.shapes.parts",
    menu: "create.shapes.menu",
    panelOnly: "create.shapes.panelOnly",
    states: [{ id: "rect", label: "Rectangle" }, { id: "star", label: "Star (tall, presets over each track)" }],
  },
  {
    tileId: "pins", name: "create.pins.name", source: "app/src/features/tools/settings/ShapeSettings.tsx",
    parts: "create.pins.parts",
    menu: "create.pins.menu",
    panelOnly: "create.pins.panelOnly",
    states: [{ id: "numbers", label: "Numbers" }],
  },
  {
    tileId: "arrow", name: "create.arrow.name", source: "app/src/features/tools/settings/ShapeSettings.tsx",
    parts: "create.arrow.parts",
    menu: "create.arrow.menu",
    panelOnly: "create.arrow.panelOnly",
    states: [{ id: "arrow", label: "Arrow" }],
  },
  {
    tileId: "select-objects", name: "create.select-objects.name", source: "app/src/features/tools/settings/SelectObjectsSettings.tsx",
    parts: "create.select-objects.parts",
    menu: "create.select-objects.menu",
    panelOnly: "create.select-objects.panelOnly",
    states: [{ id: "none", label: "Nothing selected" }],
  },
  {
    tileId: "emoji", name: "create.emoji.name", source: "app/src/features/tools/settings/StampSettings.tsx",
    parts: "create.emoji.parts",
    menu: "create.emoji.menu",
    panelOnly: "create.emoji.panelOnly",
    states: [{ id: "none", label: "None picked" }, { id: "picked", label: "Picked" }],
  },
  {
    tileId: "stamps", name: "create.stamps.name", source: "app/src/features/tools/settings/StampsSettings.tsx",
    parts: "create.stamps.parts",
    menu: "create.stamps.menu",
    panelOnly: "create.stamps.panelOnly",
    states: [{ id: "approved", label: "APPROVED" }],
  },
];

/** Measured 12-09-2026: production builds of the Day 4 tip (before) and of
 *  Day 3 (after), Chromium, deviceScaleFactor 1, the same 1200×800 photo, in
 *  Light (Dark shares the layout; checked by screenshot). Content is the
 *  height the settings need, in CSS px. Create panels have no single last
 *  action, so `fits` says whether the WHOLE panel is in view without
 *  scrolling, per window: 1440×900, 1366×768, 1440×650, 1280×600, 960×650
 *  (docked), 800×600 (docked). Create's body is shorter than Edit's: its
 *  tile rail holds thirteen tiles. */
export interface CreateHeightRow { state: string; before: number; after: number; fitsBefore: string; fitsAfter: string }
export const CREATE_WINDOWS: readonly { window: string; body: number }[] = [
  { window: "1440×900", body: 551 },
  { window: "1366×768", body: 419 },
  { window: "1440×650", body: 301 },
  { window: "1280×600", body: 251 },
  { window: "960×650, docked", body: 232 },
  { window: "800×600, docked", body: 182 },
];
export const CREATE_HEIGHTS: readonly CreateHeightRow[] = [
  { state: "Brush", before: 572, after: 363, fitsBefore: "nnnnnn", fitsAfter: "yynnnn" },
  { state: "Pen", before: 417, after: 367, fitsBefore: "yynnnn", fitsAfter: "yynnnn" },
  { state: "Clone Stamp", before: 426, after: 248, fitsBefore: "ynnnnn", fitsAfter: "yyyynn" },
  { state: "Blur Brush, Blur or Pixelate", before: 413, after: 285, fitsBefore: "yynnnn", fitsAfter: "yyynnn" },
  { state: "Blur Brush, Solid", before: 432, after: 368, fitsBefore: "ynnnnn", fitsAfter: "yynnnn" },
  { state: "Eraser", before: 426, after: 248, fitsBefore: "ynnnnn", fitsAfter: "yyyynn" },
  { state: "Magic Eraser", before: 326, after: 216, fitsBefore: "yynnnn", fitsAfter: "yyyyyn" },
  { state: "Text", before: 528, after: 476, fitsBefore: "ynnnnn", fitsAfter: "ynnnnn" },
  { state: "Text, every section open", before: 1028, after: 1022, fitsBefore: "nnnnnn", fitsAfter: "nnnnnn" },
  { state: "OCR", before: 224, after: 216, fitsBefore: "yyyyyn", fitsAfter: "yyyyyn" },
  { state: "Shapes", before: 595, after: 527, fitsBefore: "nnnnnn", fitsAfter: "ynnnnn" },
  { state: "Shapes, every section open", before: 942, after: 924, fitsBefore: "nnnnnn", fitsAfter: "nnnnnn" },
  { state: "Pins", before: 479, after: 429, fitsBefore: "ynnnnn", fitsAfter: "ynnnnn" },
  { state: "Arrows & Diagram Shapes", before: 1455, after: 1243, fitsBefore: "nnnnnn", fitsAfter: "nnnnnn" },
  { state: "Emoji", before: 562, after: 496, fitsBefore: "nnnnnn", fitsAfter: "ynnnnn" },
  { state: "Stamps", before: 501, after: 461, fitsBefore: "ynnnnn", fitsAfter: "ynnnnn" },
  { state: "Select objects", before: 16, after: 16, fitsBefore: "yyyyyy", fitsAfter: "yyyyyy" },
];

/** Where the compact Edit panels stand. One string, flipped at release. */
export const EDIT_STATUS = CHAPTER_STATUS;

/** The ten Edit tiles, as the development branch builds them (UI Refinement
 *  Day 4, 12-09-2026). `tileId` is the registry key under `edit/`. */
export interface EditTileDoc {
  tileId: string;
  name: Line;
  source: string;
  /** Top to bottom, what the panel shows. */
  parts: Line;
  /** What the right-click menu offers for this tile: the panel's own buttons. */
  menu: Line;
  /** What only the panel has, and why. */
  panelOnly: Line;
  states: readonly { id: string; label: string }[];
}
export const EDIT_TILE_DOCS: readonly EditTileDoc[] = [
  {
    tileId: "crop", name: "edit.crop.name", source: "app/src/features/tools/settings/TransformCropSettings.tsx",
    parts: "edit.crop.parts",
    menu: "edit.crop.menu",
    panelOnly: "edit.crop.panelOnly",
    states: [{ id: "free", label: "Free" }, { id: "locked", label: "Ratio locked" }, { id: "noimage", label: "No image" }],
  },
  {
    tileId: "transform", name: "edit.transform.name", source: "app/src/features/tools/settings/TransformCropSettings.tsx",
    parts: "edit.transform.parts",
    menu: "edit.transform.menu",
    panelOnly: "edit.transform.panelOnly",
    states: [{ id: "ready", label: "Ready" }, { id: "noimage", label: "No image" }],
  },
  {
    tileId: "perspective", name: "edit.perspective.name", source: "app/src/features/tools/settings/PerspectiveSettings.tsx",
    parts: "edit.perspective.parts",
    menu: "edit.perspective.menu",
    panelOnly: "edit.perspective.panelOnly",
    states: [{ id: "layer", label: "Layer" }, { id: "object", label: "Object" }, { id: "crossed", label: "Corners cross" }, { id: "dismissed", label: "Box dismissed" }],
  },
  {
    tileId: "distort", name: "edit.distort.name", source: "app/src/features/tools/settings/PerspectiveSettings.tsx",
    parts: "edit.distort.parts",
    menu: "edit.distort.menu",
    panelOnly: "edit.distort.panelOnly",
    states: [{ id: "layer", label: "Layer" }, { id: "object", label: "Object" }, { id: "crossed", label: "Corners cross" }, { id: "dismissed", label: "Box dismissed" }],
  },
  {
    tileId: "skew", name: "edit.skew.name", source: "app/src/features/tools/settings/PerspectiveSettings.tsx",
    parts: "edit.skew.parts",
    menu: "edit.skew.menu",
    panelOnly: "edit.skew.panelOnly",
    states: [{ id: "layer", label: "Layer" }, { id: "object", label: "Object" }, { id: "crossed", label: "Corners cross" }, { id: "dismissed", label: "Box dismissed" }],
  },
  {
    tileId: "color-picker", name: "edit.color-picker.name", source: "app/src/features/tools/settings/TransformCropSettings.tsx",
    parts: "edit.color-picker.parts",
    menu: "edit.color-picker.menu",
    panelOnly: "edit.color-picker.panelOnly",
    states: [{ id: "off", label: "Off" }, { id: "picking", label: "Picking" }, { id: "history", label: "With history" }],
  },
  {
    tileId: "resize-layer", name: "edit.resize-layer.name", source: "app/src/features/tools/settings/LayerSettings.tsx",
    parts: "edit.resize-layer.parts",
    menu: "edit.resize-layer.menu",
    panelOnly: "edit.resize-layer.panelOnly",
    states: [
      { id: "default", label: "No mask" }, { id: "add", label: "Add mask" }, { id: "painting", label: "Painting mask" },
      { id: "idle", label: "Mask, not painting" }, { id: "overlay", label: "Overlay on" }, { id: "paste", label: "Paste pending" },
    ],
  },
  {
    tileId: "canvas-size", name: "edit.canvas-size.name", source: "app/src/components/CanvasResize.tsx",
    parts: "edit.canvas-size.parts",
    menu: "edit.canvas-size.menu",
    panelOnly: "edit.canvas-size.panelOnly",
    states: [{ id: "same", label: "Same size" }, { id: "pending", label: "New size typed" }],
  },
  {
    tileId: "guides", name: "edit.guides.name", source: "app/src/features/tools/settings/LayerSettings.tsx",
    parts: "edit.guides.parts",
    menu: "edit.guides.menu",
    panelOnly: "edit.guides.panelOnly",
    states: [{ id: "none", label: "No guides" }, { id: "locked", label: "Three, locked" }],
  },
  {
    tileId: "rulers", name: "edit.rulers.name", source: "app/src/components/RulersGridsPane.tsx",
    parts: "edit.rulers.parts",
    menu: "edit.rulers.menu",
    panelOnly: "edit.rulers.panelOnly",
    states: [{ id: "off", label: "Both off" }, { id: "square", label: "Square" }, { id: "golden", label: "Golden" }, { id: "grid", label: "Grid" }],
  },
];

/** Measured 12-09-2026: production builds of the Day 2 tip (before) and of
 *  Day 4 (after), Chromium, deviceScaleFactor 1, the same 1200×800 photo,
 *  measured in Light (Dark shares the layout; checked by screenshot). Content is the height the settings need, in CSS
 *  px. `fits` lists, per window, whether the state's last action is in view
 *  without scrolling: 1440×900, 1366×768, 1440×650, 1280×600, 960×650
 *  (docked), 800×600 (docked); "y", "n", or "-" where there is no single last
 *  action. */
export interface EditHeightRow { state: string; action: string; before: number; after: number; fitsBefore: string; fitsAfter: string }
export const EDIT_WINDOWS: readonly { window: string; body: number }[] = [
  { window: "1440×900", body: 598 },
  { window: "1366×768", body: 466 },
  { window: "1440×650", body: 348 },
  { window: "1280×600", body: 298 },
  { window: "960×650, docked", body: 277 },
  { window: "800×600, docked", body: 227 },
];
export const EDIT_HEIGHTS: readonly EditHeightRow[] = [
  { state: "Crop", action: "Apply Crop", before: 283, after: 247, fitsBefore: "yyyyyn", fitsAfter: "yyyyyy" },
  { state: "Crop, ratio locked", action: "Apply Crop", before: 290, after: 223, fitsBefore: "yyyynn", fitsAfter: "yyyyyy" },
  { state: "Transform", action: "Rotate −90°", before: 174, after: 150, fitsBefore: "yyyyyy", fitsAfter: "yyyyyy" },
  { state: "Perspective, Distort, Skew", action: "Cancel", before: 252, after: 200, fitsBefore: "yyyyyn", fitsAfter: "yyyyyy" },
  { state: "Perspective, box dismissed", action: "Place box", before: 252, after: 216, fitsBefore: "yyyyyn", fitsAfter: "yyyyyy" },
  { state: "Color Picker", action: "—", before: 179, after: 115, fitsBefore: "------", fitsAfter: "------" },
  { state: "Color Picker, three picks", action: "—", before: 344, after: 276, fitsBefore: "------", fitsAfter: "------" },
  { state: "Layers", action: "Add mask", before: 323, after: 186, fitsBefore: "yyyyyy", fitsAfter: "yyyyyy" },
  { state: "Layers, Add mask open", action: "Select subject…", before: 635, after: 436, fitsBefore: "ynnnnn", fitsAfter: "yynnnn" },
  { state: "Layers, painting a mask", action: "Remove", before: 714, after: 444, fitsBefore: "ynnnnn", fitsAfter: "yynnnn" },
  { state: "Layers, mask not painted", action: "Remove", before: 439, after: 292, fitsBefore: "yyyynn", fitsAfter: "yyyyyn" },
  { state: "Layers, overlay on", action: "Remove", before: 455, after: 406, fitsBefore: "yynnnn", fitsAfter: "yynnnn" },
  { state: "Layers, mask painted and overlay on", action: "—", before: 846, after: 664, fitsBefore: "------", fitsAfter: "------" },
  { state: "Canvas Size", action: "Resize", before: 220, after: 208, fitsBefore: "yyyyyy", fitsAfter: "yyyyyy" },
  { state: "Guides", action: "Lock", before: 285, after: 265, fitsBefore: "yyyyyy", fitsAfter: "yyyyyy" },
  { state: "Guides, three, locked", action: "Lock", before: 443, after: 426, fitsBefore: "yyyyyy", fitsAfter: "yyyyyy" },
  { state: "Rulers and Grid, both off", action: "Grid", before: 57, after: 61, fitsBefore: "yyyyyy", fitsAfter: "yyyyyy" },
  { state: "Grid, Square", action: "whole panel", before: 459, after: 422, fitsBefore: "yynnnn", fitsAfter: "yynnnn" },
  { state: "Grid, Golden", action: "whole panel", before: 401, after: 390, fitsBefore: "yynnnn", fitsAfter: "yynnnn" },
  { state: "Grid, Grid", action: "whole panel", before: 517, after: 454, fitsBefore: "ynnnnn", fitsAfter: "yynnnn" },
];

/** Where the compact Batch panels stand. One string, flipped at release. */
export const BATCH_STATUS = CHAPTER_STATUS;

/** The eight Batch tiles, as the development branch builds them
 *  (app/src/features/tools/settings/*Batch*.tsx, lib/batchScope.ts). */
export interface BatchPanelDoc {
  /** The registry tile id: batch/<id> in the URL, the palette and the menu. */
  id: string;
  name: Line;
  /** "shown": the group on screen. "both": Main and Exceptions in one pass. */
  scope: "shown" | "both";
  controls: readonly Line[];
  /** What the action does, and the guard in front of it. */
  run: Line;
  /** What it leaves behind: undo, the stored file, the results list. */
  after: Line;
  source: string;
}
export const BATCH_PANELS: readonly BatchPanelDoc[] = [
  { id: "logo", name: "batch.logo.name", scope: "shown", controls: ["batch.logo.control.1", "batch.logo.control.2", "batch.logo.control.3"], run: "batch.logo.run", after: "batch.logo.after", source: "app/src/features/tools/settings/BatchSettings.tsx" },
  { id: "text", name: "batch.text.name", scope: "shown", controls: ["batch.text.control.1", "batch.text.control.2", "batch.text.control.3", "batch.text.control.4"], run: "batch.text.run", after: "batch.text.after", source: "app/src/features/tools/settings/TextBatchPanel.tsx" },
  { id: "crop", name: "batch.crop.name", scope: "both", controls: ["batch.crop.control.1", "batch.crop.control.2", "batch.crop.control.3"], run: "batch.crop.run", after: "batch.crop.after", source: "app/src/features/tools/settings/CropBatchPanel.tsx" },
  { id: "rename", name: "batch.rename.name", scope: "shown", controls: ["batch.rename.control.1", "batch.rename.control.2", "batch.rename.control.3", "batch.rename.control.4"], run: "batch.rename.run", after: "batch.rename.after", source: "app/src/features/tools/settings/RenameBatchPanel.tsx" },
  { id: "ai-rename", name: "batch.ai-rename.name", scope: "shown", controls: ["batch.ai-rename.control.1", "batch.ai-rename.control.2", "batch.ai-rename.control.3"], run: "batch.ai-rename.run", after: "batch.ai-rename.after", source: "app/src/features/tools/settings/AIRenamePanel.tsx" },
  { id: "stripinfo", name: "batch.stripinfo.name", scope: "both", controls: ["batch.stripinfo.control.1", "batch.stripinfo.control.2"], run: "batch.stripinfo.run", after: "batch.stripinfo.after", source: "app/src/features/tools/settings/StripInfoBatchPanel.tsx" },
  { id: "resize", name: "batch.resize.name", scope: "both", controls: ["batch.resize.control.1", "batch.resize.control.2", "batch.resize.control.3", "batch.resize.control.4"], run: "batch.resize.run", after: "batch.resize.after", source: "app/src/features/tools/settings/ResizeBatchPanel.tsx" },
  { id: "redact", name: "batch.redact.name", scope: "both", controls: ["batch.redact.control.1", "batch.redact.control.2", "batch.redact.control.3"], run: "batch.redact.run", after: "batch.redact.after", source: "app/src/features/tools/settings/RedactBatchPanel.tsx" },
];

/** Measured 12-09-2026 on the development branch against the Day 4 tip: the
 *  settings' content height in CSS px, two photos, nothing open; Dark and Light
 *  identical. Content does not depend on the window; the body does. */
export const BATCH_HEIGHTS: readonly { panel: string; before: number; after: number; note: string }[] = [
  { panel: "Logo", before: 640, after: 400, note: "−38%. 591 → 382 with a logo loaded" },
  { panel: "Text", before: 769, after: 490, note: "−36%. 1088 → 781 with a background" },
  { panel: "Crop", before: 526, after: 326, note: "−38%. Output width behind a disclosure" },
  { panel: "Rename", before: 466, after: 387, note: "−17%" },
  { panel: "AI Rename", before: 122, after: 114, note: "411 → 397 once scanned" },
  { panel: "Strip info", before: 209, after: 242, note: "+33: the no-undo warning is now always shown" },
  { panel: "Resize & Compress", before: 540, after: 438, note: "−19%. 636 → 566 with results" },
  { panel: "Redact", before: 378, after: 302, note: "−20%" },
];

/** How many of the eight actions are in view without scrolling, idle. */
export const BATCH_REACH: readonly { viewport: string; body: number; before: number; after: number }[] = [
  { viewport: "1440×900", body: 620, before: 6, after: 8 },
  { viewport: "1366×768", body: 488, before: 4, after: 8 },
  { viewport: "1440×650", body: 370, before: 2, after: 4 },
  { viewport: "1440×600", body: 320, before: 2, after: 3 },
];

/** The desktop top bar, left to right (app/src/components/TopBar/TopBar.tsx). */
export const TOP_BAR_ORDER: readonly { group: string; what: string }[] = [
  { group: "History", what: "Undo, Redo." },
  { group: "Zoom", what: "Zoom out, the percent (labeled bar only), Zoom in. Right after History, with no rule between: both act on the whole document, not on a panel." },
  { group: "Panels", what: "Voice (Beta), Tools, Gallery, Review: the toggles for the side panels, centred between two rules." },
  { group: "File", what: "New, Compare, Compare two photos, Export." },
  { group: "You", what: "Settings and the account." },
];

/** Measured top bar layout (Dark and Light identical; no overlap or spill at any row). At 1275px and under the dock replaces the bar. */
export const TOP_BAR_FITS: readonly { window: Line | `${number}×${number}`; panels: Line; bar: string; layout: Line }[] = [
  { window: "1440×900", panels: "topBar.1440900.panels", bar: "1144px", layout: "topBar.1440900.layout" },
  { window: "1366×768", panels: "topBar.1366768.panels", bar: "1070px", layout: "topBar.1366768.layout" },
  { window: "topBar.1280650And1280.window", panels: "topBar.1280650And1280.panels", bar: "984px", layout: "topBar.1280650And1280.layout" },
  { window: "1280×800", panels: "topBar.1280800.panels", bar: "712px", layout: "topBar.1280800.layout" },
];

export const ASYNC_STATES: readonly { state: Line; means: Line; shows: Line }[] = [
  { state: "async.ready.state", means: "async.ready.means", shows: "async.ready.shows" },
  { state: "async.loading.state", means: "async.loading.means", shows: "async.loading.shows" },
  { state: "async.processing.state", means: "async.processing.means", shows: "async.processing.shows" },
  { state: "async.saved.state", means: "async.saved.means", shows: "async.saved.shows" },
  { state: "async.error.state", means: "async.error.means", shows: "async.error.shows" },
];

export const A11Y_RULES: readonly { title: Line; body: Line }[] = [
  { title: "a11y.wCAG21Aa.title", body: "a11y.wCAG21Aa.body" },
  { title: "a11y.aChoiceSaysWhich.title", body: "a11y.aChoiceSaysWhich.body" },
  { title: "a11y.focusYouCanSee.title", body: "a11y.focusYouCanSee.body" },
  { title: "a11y.announcedNotJustShown.title", body: "a11y.announcedNotJustShown.body" },
  { title: "a11y.targetsYouCanHit.title", body: "a11y.targetsYouCanHit.body" },
  { title: "a11y.loadingMeansLoading.title", body: "a11y.loadingMeansLoading.body" },
  { title: "a11y.oneOwnerForEach.title", body: "a11y.oneOwnerForEach.body" },
];

export const DOCS: readonly { label: Line; path: string; what: Line }[] = [
  { label: "doc.uIConsistency.label", path: "docs/06.1-UI-Consistency.md", what: "doc.uIConsistency.what" },
  { label: "doc.uIExceptions.label", path: "docs/06.3-UI-Exceptions.md", what: "doc.uIExceptions.what" },
  { label: "doc.uIInventory.label", path: "docs/06.2-UI-Inventory.md", what: "doc.uIInventory.what" },
  { label: "doc.uIOverview.label", path: "docs/06.0-UI.md", what: "doc.uIOverview.what" },
  { label: "doc.editorStylesheet.label", path: "app/src/styles.css", what: "doc.editorStylesheet.what" },
  { label: "doc.sharedClassStrings.label", path: "app/src/lib/styles.ts", what: "doc.sharedClassStrings.what" },
];

// ── the marketing site (the Marketing tab) ───────────────────────────────

/** The Figma file the "Take it with you" box opens: both tabs as layers,
 *  one page each, made from this page. `null` hides the button. */
export const FIGMA_FILE: string | null = "https://www.figma.com/design/aQ8h9OgTSYfCjUTpSJZFc6/Image-Horse-%E2%80%94-Design-System";

export const SITE_SECTIONS: readonly Section[] = [
  { id: "m-principles", title: "Principles" },
  { id: "m-color", title: "Colors" },
  { id: "m-type", title: "Typography" },
  { id: "m-space", title: "Spacing, layout and radii" },
  { id: "m-components", title: "Components" },
  { id: "m-motion", title: "Motion" },
  { id: "m-a11y", title: "Accessibility" },
];

export const SITE_SECTION_GROUPS: readonly SectionGroup[] = [
  { label: "Foundations", ids: ["m-principles", "m-color", "m-type", "m-space"] },
  { label: "Components", ids: ["m-components", "m-motion"] },
  { label: "Guidelines", ids: ["m-a11y"] },
];

export const SITE_PRINCIPLES: readonly { title: string; body: string }[] = [
  { title: "A value is a token first", body: "tokens.css holds the palette, the type scale, the spacing and the motion. The rule it sets: a new value gets a name there before anything uses it." },
  { title: "Two families and one outlier", body: "Geist sets every heading and every paragraph. JetBrains Mono is for figures, labels and code, and never for running text." },
  { title: "One theme, and it's dark", body: "The site has a single dark theme. A surface is raised by making it lighter, never by making it glow." },
  { title: "The gutter does the centering", body: "Every section pads by one gutter token that grows on wide screens, so no page needs a max-width of its own." },
  { title: "A CTA never wraps", body: "The pill button stays on one line at every width and is at least 44px tall." },
  { title: "Motion answers you", body: "Things move when you do something. A handful of named durations cover it, and under Reduce Motion they all drop to one short one." },
  { title: "Readable without JavaScript", body: "Every route is prerendered to HTML, so a search engine or a link preview gets the real page." },
];

export const SITE_COLOR_GROUPS: readonly { title: string; tokens: readonly string[]; note?: string }[] = [
  { title: "Paper", tokens: ["color-paper", "color-paper-2", "color-paper-3", "color-paper-4"], note: "The surfaces, darkest to lightest. A raised surface takes the next step up." },
  { title: "Ink", tokens: ["color-ink", "color-ink-2", "color-ink-3"], note: "Text. The contrast beside each is measured against the page background." },
  { title: "Rules", tokens: ["color-rule", "color-rule-strong"] },
  { title: "Accent and focus", tokens: ["color-accent", "color-accent-soft", "color-accent-ink", "color-accent-2", "color-focus"], note: "Amber is the one accent. accent-ink is the dark text that sits on an amber fill." },
  { title: "Bloom", tokens: ["color-bloom-1", "color-bloom-2"], note: "The two soft glows behind the page, mixed in at 16 to 30 percent. Nothing else uses them." },
  { title: "Contribution grid", tokens: ["color-grid-0", "color-grid-1", "color-grid-2", "color-grid-3", "color-grid-4"], note: "The Trail Log's squares. Level 0 is an empty day: a tinted surface, never a pure gray." },
];

export const SITE_TYPE_SCALE: readonly { token: string; use: Line }[] = [
  { token: "text-2xs", use: "siteType.text-2xs.use" },
  { token: "text-xs", use: "siteType.text-xs.use" },
  { token: "text-sm", use: "siteType.text-sm.use" },
  { token: "text-ui", use: "siteType.text-ui.use" },
  { token: "text-base", use: "siteType.text-base.use" },
  { token: "text-prose", use: "siteType.text-prose.use" },
  { token: "text-lg", use: "siteType.text-lg.use" },
  { token: "text-xl", use: "siteType.text-xl.use" },
  { token: "text-section", use: "siteType.text-section.use" },
  { token: "text-hero", use: "siteType.text-hero.use" },
  { token: "text-display", use: "siteType.text-display.use" },
  { token: "text-statement", use: "siteType.text-statement.use" },
  { token: "text-figure", use: "siteType.text-figure.use" },
];

export const SITE_SPACING: readonly string[] = [
  "space-2xs", "space-xs", "space-sm", "space-md", "space-lg", "space-xl", "space-2xl", "space-3xl", "space-4xl",
];

export const SITE_LAYOUT: readonly { token: string; use: Line }[] = [
  { token: "page-max", use: "siteLayout.page-max.use" },
  { token: "page-gutter", use: "siteLayout.page-gutter.use" },
  { token: "measure", use: "siteLayout.measure.use" },
  { token: "banner-height", use: "siteLayout.banner-height.use" },
];

export const SITE_RADII: readonly { token: string; use: Line }[] = [
  { token: "radius-xs", use: "siteRadius.radius-xs.use" },
  { token: "radius-sm", use: "siteRadius.radius-sm.use" },
  { token: "radius-md", use: "siteRadius.radius-md.use" },
  { token: "radius-pill", use: "siteRadius.radius-pill.use" },
  { token: "radius-logo", use: "siteRadius.radius-logo.use" },
];

export const SITE_COMPONENTS: readonly { name: Line; cls: string; what: Line; source: string }[] = [
  { name: "siteComponent.cTA.name", cls: ".cta", what: "siteComponent.cTA.what", source: "marketing/src/styles.css" },
  { name: "siteComponent.tag.name", cls: ".tag", what: "siteComponent.tag.what", source: "marketing/src/styles.css" },
  { name: "siteComponent.skipLink.name", cls: ".skip", what: "siteComponent.skipLink.what", source: "marketing/src/styles.css" },
];

export const SITE_MOTION: readonly { token: string; use: Line }[] = [
  { token: "dur-micro", use: "siteMotion.dur-micro.use" },
  { token: "dur-short", use: "siteMotion.dur-short.use" },
  { token: "dur-long", use: "siteMotion.dur-long.use" },
  { token: "dur-morph", use: "siteMotion.dur-morph.use" },
  { token: "dur-ambient", use: "siteMotion.dur-ambient.use" },
  { token: "dur-reduced", use: "siteMotion.dur-reduced.use" },
  { token: "ease-out", use: "siteMotion.ease-out.use" },
  { token: "ease-in", use: "siteMotion.ease-in.use" },
  { token: "ease-in-out", use: "siteMotion.ease-in-out.use" },
];

export const SITE_A11Y_RULES: readonly { title: Line; body: Line }[] = [
  { title: "siteA11y.focusYouCanSee.title", body: "siteA11y.focusYouCanSee.body" },
  { title: "siteA11y.targetsYouCanHit.title", body: "siteA11y.targetsYouCanHit.body" },
  { title: "siteA11y.skipToTheContent.title", body: "siteA11y.skipToTheContent.body" },
  { title: "siteA11y.reduceMotionIsHonored.title", body: "siteA11y.reduceMotionIsHonored.body" },
];

export const SITE_DOCS: readonly { label: string; path: string; what: Line }[] = [
  { label: "tokens.css", path: "marketing/src/tokens.css", what: "siteDoc.tokensCss.what" },
  { label: "styles.css", path: "marketing/src/styles.css", what: "siteDoc.stylesCss.what" },
  { label: "animations.css", path: "marketing/src/animations.css", what: "siteDoc.animationsCss.what" },
  { label: "Marketing README", path: "marketing/README.md", what: "siteDoc.marketingReadme.what" },
];

/** Every repo path this page links to, for the existence check. */
export const LINKED_PATHS: readonly string[] = [
  ...COMPONENTS.map((c) => c.source),
  ...DOCS.map((d) => d.path),
  ...SITE_COMPONENTS.map((c) => c.source),
  ...SITE_DOCS.map((d) => d.path),
  ...BATCH_PANELS.map((p) => p.source),
];

/** What this page, the docs or the editor still get wrong, found while
 *  measuring the compact Enhance panels. Each is open; none is hidden. */
export const KNOWN_GAPS: readonly { what: Line; detail: Line }[] = [
  { what: "gap.200ZoomStatusBar.what", detail: "gap.200ZoomStatusBar.detail" },
  { what: "gap.resizeCompressAt1280.what", detail: "gap.resizeCompressAt1280.detail" },
  { what: "gap.adjustmentsTileDescription.what", detail: "gap.adjustmentsTileDescription.detail" },
  { what: "gap.marketingScreenshots.what", detail: "gap.marketingScreenshots.detail" },
  { what: "gap.createMenuExamples.what", detail: "gap.createMenuExamples.detail" },
  { what: "gap.createOcrInfoBox.what", detail: "gap.createOcrInfoBox.detail" },
];
