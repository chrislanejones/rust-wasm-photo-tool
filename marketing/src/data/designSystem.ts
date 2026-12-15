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
export const COLOR_GROUPS: readonly { title: string; tokens: readonly string[]; note?: string }[] = [
  { title: "Backgrounds and surfaces", tokens: ["bg-primary", "bg-secondary", "bg-tertiary", "bg-elevated", "popover"] },
  { title: "Text", tokens: ["text-primary", "text-secondary", "text-muted"] },
  { title: "Accent and selection", tokens: ["accent", "primary", "primary-strong", "secondary"], note: "primary-strong is the ink of a selected tile. The light accent is too pale to be read as text on its own tint." },
  { title: "Borders and focus", tokens: ["border", "border-active", "input", "focus-ring"], note: "Focus is neutral ink, not the accent: the accent already means \"selected\"." },
  { title: "Status", tokens: ["success", "warning", "destructive", "destructive-strong"] },
];

export const TYPE_SCALE: readonly { cls: string; px: string; use: string }[] = [
  { cls: "text-2xs", px: "10px", use: "Keyboard chips, dense counters, footers" },
  { cls: "text-xs", px: "12px", use: "Most panel text: labels, buttons, helper lines" },
  { cls: "text-sm", px: "14px", use: "Body copy in dialogs and section headers" },
  { cls: "text-lg", px: "17–20px", use: "Headings only (fluid)" },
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

export const SURFACES: readonly { name: string; width: string; what: string }[] = [
  { name: "Desktop", width: "wide windows", what: "The full editor: the tool rail, the side panels, the gallery and the review panel, floating over the canvas." },
  { name: "Dock / tablet", width: "about 960px", what: "The same tools in a compact layout, for a snapped window or a tablet. Panels tighten; nothing is removed." },
  { name: "Phone", width: "about 390px", what: "The Mobile version: browse the gallery, add photos and download. It does not have the editing tools." },
];

export type ComponentCategory = "Actions" | "Controls" | "Feedback" | "Surfaces";

export interface ComponentDoc {
  name: string;
  category: ComponentCategory;
  source: string;
  what: string;
}

export const COMPONENTS: readonly ComponentDoc[] = [
  { name: "Button", category: "Actions", source: "app/src/components/ui/button.tsx", what: "The one text button: default, ghost, secondary and link variants on a size axis." },
  { name: "IconButton", category: "Actions", source: "app/src/components/ui/icon-button.tsx", what: "A single square icon button: the top bar's Undo, Redo, Zoom and Settings." },
  { name: "ToolButton", category: "Actions", source: "app/src/components/ui/tool-button.tsx", what: "A tile in a tool grid; selected, idle and disabled are three separate looks." },
  { name: "ToggleButtonGroup", category: "Controls", source: "app/src/components/ui/toggle-button-group.tsx", what: "A row of buttons in a pill. Independent toggles announce aria-pressed; as a choice (mode=\"select\") it is a radio group. A count rides in a badge after the word (Batch's Main | Exceptions), and is still read as \"Main · 4\"." },
  { name: "ToolButtonGroup", category: "Controls", source: "app/src/components/ui/tool-button-group.tsx", what: "A grid of options. Passing a value makes it a radio group: one Tab stop, arrow keys. Perspective's Target row (Layer | Object) is one." },
  { name: "NumberField", category: "Controls", source: "app/src/components/ui/number-field.tsx", what: "A labeled number box, its word attached with a real label so a screen reader says what the number is." },
  { name: "SizeSlider", category: "Controls", source: "app/src/components/ui/size-slider.tsx", what: "A slider with a readout; arrow keys step by one even when the track uses presets. layout=\"inline\" puts label · track · value box on one line (compact panels); valueScale shows a decimal, as Levels' Midtones 1.00 does." },
  { name: "ScrubNumberField", category: "Controls", source: "app/src/components/ui/scrub-number-field.tsx", what: "The one editable number: drag sideways to change it, click to type, Escape puts it back. Hover only changes how it looks. See Number fields under Loading and interaction states." },
  { name: "ControlRow", category: "Controls", source: "app/src/components/ui/control-row.tsx", what: "Label on the left, live value on the right, the control underneath, and the reason under that when it is off. layout=\"inline\" is one line: label, control, then a fixed reset slot and the value." },
  { name: "Skeleton", category: "Feedback", source: "app/src/components/ui/skeleton.tsx", what: "Content that exists but hasn't arrived. Still under Reduce Motion." },
  { name: "Spinner", category: "Feedback", source: "app/src/components/ui/spinner.tsx", what: "Work in progress inside a button or line. Keeps turning under Reduce Motion: a frozen spinner reads as a hang." },
  { name: "StatusMark", category: "Feedback", source: "app/src/components/ui/status-mark.tsx", what: "One mark per meaning: complete, working, attention, failed, backed up, on this device." },
  { name: "AsyncStatus", category: "Feedback", source: "app/src/components/ui/async-status.tsx", what: "The five states of anything that waits, in one view." },
  { name: "ModeRing", category: "Feedback", source: "app/src/components/ui/mode-ring.tsx", what: "The still gold ring that says a mode is on: Compare round the gallery, Alt over Fill Color or Corner Radius. It doesn't animate; words beside it say what the mode is." },
  { name: "ReasonNote", category: "Feedback", source: "app/src/components/ui/status-note.tsx", what: "Why a control is off right now. Muted, not a warning: a step is missing." },
  { name: "ToolPanel", category: "Surfaces", source: "app/src/components/ui/tool-panel.tsx", what: "The vertical rhythm of a tool panel's body: header, controls, sections and actions, 16px apart, or 12px with density=\"compact\". density=\"adaptive\" makes it a panel frame that follows the height of the Tools settings body: 12px compact, 16px regular, 24px comfortable. It owns no padding, scroll or border." },
  { name: "ControlCluster", category: "Surfaces", source: "app/src/components/ui/tool-panel.tsx", what: "Inline rows that share columns, so every track starts and ends on the same x and every value lines up. Under 200px wide a row's track drops to its own line." },
  { name: "CollapsibleSection", category: "Surfaces", source: "app/src/components/ui/collapsible-section.tsx", what: "Settings most people never change, closed by default. Named for what is inside, and its summary shows the value while closed. autoOpen opens it from a density up (Resize's Method at comfortable, Select's Refine from regular); a click wins until the tool changes, and it never shuts under focus or during work (holdOpen)." },
  { name: "WeightMeter", category: "Feedback", source: "app/src/components/ui/weight-meter.tsx", what: "One labelled reading over a 6px track whose fill is clamped to it, in the success, warning or destructive tone. Measuring shows a same-size skeleton; an unknown size shows a dash and says so, never an invented number. Resize & Compress shows two: Image weight against Google's PageSpeed limit, and Than upload." },
  { name: "HistogramFooter", category: "Surfaces", source: "app/src/features/tools/HistogramFooter.tsx", what: "The one histogram under Adjustments, Levels and Presets, outside the scrolling body so it stays put: a third of the card less 13px, never under 144px. When pinning it would leave the settings under that same 144px (a short window, 200% zoom) it joins the end of the scroll instead. The same chart as Review's." },
  { name: "Dialog", category: "Surfaces", source: "app/src/components/ui/dialog.tsx", what: "The modal primitive, with the shared scrim and focus trap." },
  { name: "Tooltip", category: "Surfaces", source: "app/src/components/ui/tooltip.tsx", what: "Hover and focus hints. The native title attribute is not used as a tooltip." },
  { name: "PanelActionBar", category: "Surfaces", source: "app/src/components/ui/panel-action-bar.tsx", what: "The actions at the foot of a settings panel: Apply Crop, Reset and Apply, Reset and Auto. An action that acts at once is never dressed as an Apply: Resize's Resize Image and Compress Image are icon-over-label action tiles, and its Apply is a separate full-width button, last. A panel's one commit says `foot`: on the card's lower edge when the settings leave room, inline after them when they don't, the same element either way." },
];

/** The shared number field's states (app/src/components/ui/scrub-number-field.tsx):
 *  one field in the tool panels and the canvas right-click menu. Shipped. */
export const NUMBER_FIELD_STATES: readonly { state: string; looks: string; does: string }[] = [
  { state: "Idle", looks: "muted border, mono digits, an empty ↔ slot", does: "shows the current value" },
  { state: "Hover", looks: "accent border, faint fill, the ↔ glyph, a resize cursor", does: "nothing — no value change, no history" },
  { state: "Drag", looks: "stronger accent fill", does: "a press that moves 4px scrubs: sideways distance maps onto the step, clamped; Escape or a cancel puts it back" },
  { state: "Typing", looks: "the neutral dashed focus ring round the box", does: "a click without dragging selects the number; Enter applies, Escape cancels, half-typed values never apply" },
  { state: "Precision", looks: "a slider under the number", does: "the same value, shown by a toggle (or Alt inside the menu)" },
  { state: "Disabled", looks: "dimmed", does: "no pointer or key edits" },
];

/** docs/06.1-UI-Consistency.md §8 (regular) and §12 (compact). */
export const PANEL_PARTS: readonly { part: string; owner: string; rule: string }[] = [
  { part: "Shell, width, insets", owner: "ToolsSidebar · the docked box", rule: "260px floating card, 252px docked. No second padding and no decorative outline; it keeps its clip, close button and shadow" },
  { part: "Chapter and tool rail", owner: "ToolsSidebar", rule: "The same in every panel" },
  { part: "Title and hint", owner: "SectionHeader", rule: "The tool's own name and one lightbulb. No repeated title, no wall of instructions" },
  { part: "Per-photo lock", owner: "PerPhotoRegion", rule: "Inert while a photo switch is in flight; past 300 ms the controls become same-size skeletons in place" },
  { part: "Settings body", owner: "ToolPanel", rule: "Compact (12px), regular (16px) or, for an adaptive frame, comfortable (24px) rhythm, picked from the body's own height. The card's one scroll region" },
  { part: "Controls", owner: "ControlRow · SizeSlider · ScrubNumberField", rule: "Label, flexible track, value in a stable column; a narrow fallback" },
  { part: "Settings most people skip", owner: "CollapsibleSection", rule: "Secondary controls only. Closed, its summary says the value inside" },
  { part: "Batch scope and run", owner: "BatchActionRow · BatchResultList", rule: "Batch only. Which photos the run takes, in words, right above its one action; afterwards a counted summary and a row per photo" },
  { part: "Actions", owner: "PanelActionBar · PanelAction", rule: "Immediate actions act now; a draft has one real commit. Never a fake Apply, never one action twice" },
  { part: "Shared footer", owner: "HistogramFooter", rule: "Adjustments, Levels and Presets share one histogram with stable loading geometry" },
  { part: "Card footer", owner: "PhotoFooter", rule: "Names the photo on every tool and cues each switch" },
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
export const PANEL_SIZES: readonly { what: string; value: string }[] = [
  { what: "Floating Tools card", value: "260px wide; 228px of settings inside the body's padding" },
  { what: "Docked box (1000px wide or less)", value: "252px wide; 218px of settings" },
  { what: "Rhythm between parts", value: "12px compact, 16px regular, 24px comfortable" },
  { what: "Adaptive bands (settings body height)", value: "compact under 480px, regular 480–719px, comfortable 720px and up; 32px of hysteresis on the way down" },
  { what: "Between rows in a cluster", value: "8px compact, 12px regular, 16px comfortable" },
  { what: "Inline row columns", value: "label (its own width) · track (the rest) · reset slot 16px + value box 48px, 6px apart" },
  { what: "Narrow fallback", value: "under 200px of cluster width the track takes its own line" },
  { what: "Tiles and AI action rows", value: "never under 44px tall" },
  { what: "Histogram footer", value: "a third of the card less 13px, at least 144px; pinned only while the settings keep 144px too" },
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

export const ADAPTIVE_BANDS: readonly { aspect: string; compact: string; regular: string; comfortable: string }[] = [
  { aspect: "Settings body height", compact: "under 480px", regular: "480–719px", comfortable: "720px and up" },
  { aspect: "Between parts", compact: "12px", regular: "16px", comfortable: "24px" },
  { aspect: "A numeric row", compact: "label · track · value box on one line", regular: "label and value box over a full-width track", comfortable: "the same, with more room between rows" },
  { aspect: "Rows in a cluster", compact: "8px apart", regular: "12px apart", comfortable: "16px apart" },
  { aspect: "Icon-over-label tiles", compact: "44px", regular: "52px", comfortable: "64px, a 24px icon" },
  { aspect: "A slider's presets (the presets rule)", compact: "not drawn: label · track · number box only", regular: "not drawn either (a laptop's Tools body)", comfortable: "directly over its own track, first circle at the line's start, last at its end" },
  { aspect: "Disclosures that open when they fit", compact: "shut", regular: "Select's Refine", comfortable: "Refine, Resize's Resampling" },
  { aspect: "A panel's commit", compact: "on the card's lower edge if the settings leave room; else inline, reached by scrolling", regular: "the same: it follows the room, not the band", comfortable: "the same: it follows the room, not the band" },
  { aspect: "Never", compact: "a smaller target or a dropped control", regular: "a sticky footer, or a density change after a click", comfortable: "a band that overflows while it settles: it steps down" },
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
  name: string;
  source: string;
  /** The tile's registry description, which is also its right-click status line. */
  status: string;
  commits: string;
  controls: readonly string[];
  /** What the panel publishes to the right-click menu (panelActions.ts). */
  menu: readonly string[];
  states: readonly string[];
}
export const ENHANCE_PANELS: readonly EnhancePanelDoc[] = [
  {
    id: "resize", name: "Resize & Compress", source: "app/src/features/tools/settings/ResizeSettings.tsx",
    status: "Set new dimensions and shrink the file — one panel, both scores",
    commits: "Apply (the footer) writes the size and quality you set, one undo step. Resize Image and Compress Image act at once, without Apply.",
    controls: ["W and H (named width and height) with the aspect lock, on one row", "Scale, 10–100%, the track keeping the 10 / 25 / 50 / 75 / 100 positions", "Quality, 10–100, the track keeping 50 / 70 / 80 / 90", "Scale's and Quality's presets over their tracks in a tall window, none otherwise (the presets rule)", "Resampling, closed by default, showing its method (Lanczos3) while closed: Method", "Format preview: WebP, JPEG, PNG, AVIF. A preview of the weight, not a conversion", "Image weight: one meter, ≈ size / Google's limit, Pass or Over in words, and how much smaller than the upload"],
    menu: ["Resize Image", "Compress Image"],
    states: ["AVIF off where the browser can't encode it, with the reason: “This browser can't encode AVIF — it would save as PNG.”", "While the weight is measured it shows ≈ and the formula estimate (a PNG below Quality 100 waits as a skeleton)", "Resize Image off at or under 2500 px: “Already within 2500 px”"],
  },
  {
    id: "adjustments", name: "Adjustments", source: "app/src/features/tools/settings/EffectsSettings.tsx",
    status: "Brightness, contrast, saturation, shadows and sharpen",
    commits: "The photo updates as you drag; each release is one undo step. No Apply button. Reset puts all seven back as one step; Auto sets four from the histogram as one step.",
    controls: ["Tone: Brightness (−100–100), Contrast (10–300), Saturation (0–300), Shadows, Highlights", "Detail, after a gap: Blur and Sharpen (0–100%)", "Reset | Auto", "The shared histogram footer"],
    menu: ["Reset adjustments"],
    states: ["Each moved row shows the edited dot and its own ↺", "Escape in a value box restores it without a step"],
  },
  {
    id: "levels", name: "Levels", source: "app/src/features/tools/settings/LevelsSettings.tsx",
    status: "Set the black point, white point and midtones, with a live preview",
    commits: "A preview session over a copy: Apply makes it one undo step. Leave the panel without Apply and the photo goes back.",
    controls: ["Black point (0–254)", "Midtones, shown as a decimal: 1.00, typed 1.5, steps of 0.01 (the engine gets ×100)", "White point (1–255)", "Reset | Apply", "The shared histogram footer"],
    menu: ["Apply levels", "Reset levels"],
    states: ["At the identity Reset and Apply are off: “Levels are unchanged”", "Black stays below white: a black typed past white stops one short"],
  },
  {
    id: "presets", name: "Presets", source: "app/src/features/tools/settings/PresetsSettings.tsx",
    status: "One-click color looks, previewed on your photo before you commit",
    commits: "Hover or focus previews a look; a click applies it as one undo step.",
    controls: ["Twelve tiles, three columns: Enhance, Vivid, Fade, Dark, Warm, Cool, Mono, Noir, Airy, Moody, Recover, Lift", "Each tile an icon and a word, at least 44px tall", "“Hover a preset to try it on your photo.”", "The shared histogram footer"],
    menu: ["Every look, each one undo step"],
    states: ["The look under the pointer or focus is previewed; leaving puts the photo back"],
  },
  {
    id: "ai", name: "AI", source: "app/src/features/tools/settings/AISettings.tsx",
    status: "Background removal and object removal, run on a model",
    commits: "Remove Background runs at once. Remove Object asks for a mask first, then Remove Object runs it. Both upload the photo to a model, so both need Pro and the online features switched on.",
    controls: ["Remove Background and Remove Object: two full-width rows, icon first, the gold key at the end, 44px tall", "Masking: Brush Size, Undo Stroke | Clear Mask, Cancel | Remove Object"],
    menu: ["Remove Background (Pro)", "Remove Object (Pro)"],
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
  name: string;
  gesture: string;
  controls: string;
  /** Whether the panel shows Tolerance / Edge threshold for this tile. */
  tolerance: boolean;
  edge: boolean;
  /** The gesture line shown in place of settings, for tiles with none. */
  hint: string | null;
}
export const SELECT_MODE_DOCS: readonly SelectModeDoc[] = [
  { id: "wand", tileId: "magic-wand", name: "Magic Wand", gesture: "Click a color: the connected pixels within Tolerance are selected.", controls: "Tolerance, 0–120", tolerance: true, edge: false, hint: null },
  { id: "edge", tileId: "edge-aware", name: "Edge-aware", gesture: "Click: a wand fill that stops at strong edges.", controls: "Tolerance, 0–120, and Edge threshold, 10–255 (lower stops at fainter edges)", tolerance: true, edge: true, hint: null },
  { id: "lasso", tileId: "magnetic-lasso", name: "Magnetic Lasso", gesture: "Click to drop anchors; the wire follows the edge between them. Double-click closes, Esc cancels.", controls: "None: a gesture line instead", tolerance: false, edge: false, hint: "Click to drop anchors; the wire follows the edge between them. Double-click closes, Esc cancels." },
  { id: "colorRange", tileId: "color-range", name: "Color Range", gesture: "Click a color: every pixel within Tolerance is selected, connected or not.", controls: "Tolerance, 0–120", tolerance: true, edge: false, hint: null },
  { id: "rect", tileId: "rectangle", name: "Rectangle", gesture: "Press, drag and release. A click alone selects nothing.", controls: "None: a gesture line instead", tolerance: false, edge: false, hint: "Press, drag and release to draw the rectangle. A click alone selects nothing." },
  { id: "ellipse", tileId: "ellipse", name: "Ellipse", gesture: "Press, drag and release: the ellipse fills the box you drag.", controls: "None: a gesture line instead", tolerance: false, edge: false, hint: "Press, drag and release: the ellipse fills the box you drag. A click alone selects nothing." },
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
  name: string;
  source: string;
  /** Top to bottom, what the panel shows. */
  parts: string;
  /** What the right-click menu offers for this tile. */
  menu: string;
  /** What only the panel has, and why. */
  panelOnly: string;
  states: readonly { id: string; label: string }[];
}
/** The presets rule (12-10-2026; tall-only since 12-11-2026): a regular or
 *  compact panel (a laptop's) draws no preset circles; a tall one draws each
 *  slider's directly over its track, from the line's start to its end. */
const COMPACT_ROOMY = [{ id: "shut", label: "Laptop or shorter: no presets" }, { id: "open", label: "Tall: presets over each track" }] as const;
export const CREATE_TILE_DOCS: readonly CreateTileDoc[] = [
  {
    tileId: "brush", name: "Brush", source: "app/src/features/tools/settings/PaintSettings.tsx",
    parts: "Title; Color (13 swatches and +, with the Opacity and Tints & Shades line); one cluster of inline rows: Brush Size, Opacity, Hardness; Stroke Stabilizer as four compact tiles; Each slider’s presets over its track when the window is tall, none otherwise (a laptop included).",
    menu: "Color, Size (1–50 px), Opacity, Hardness, Stabilizer.",
    panelOnly: "The preset circles: one click to a size the menu reaches by typing.",
    states: COMPACT_ROOMY,
  },
  {
    tileId: "pen", name: "Pen", source: "app/src/features/tools/settings/PaintSettings.tsx",
    parts: "Title; Stroke Color; Stroke Width (1–40 px), inline; Background (None or a color) and its color; Stroke Stabilizer, compact; Each slider’s presets over its track when the window is tall, none otherwise (a laptop included).",
    menu: "Stroke color, Stroke width, Fill and Fill color; while a path is drawn, its own Close and Cancel.",
    panelOnly: "The Stabilizer and the presets.",
    states: COMPACT_ROOMY,
  },
  {
    tileId: "clone-stamp", name: "Clone Stamp", source: "app/src/features/tools/settings/StampSettings.tsx",
    parts: "Title (its lightbulb: Alt-click the source, then paint); one cluster: Brush Size (4–64 px), Hardness, Opacity; Stroke Stabilizer, compact; Each slider’s presets over its track when the window is tall, none otherwise (a laptop included).",
    menu: "Size, Opacity, Hardness.",
    panelOnly: "The Stabilizer and the presets.",
    states: COMPACT_ROOMY,
  },
  {
    tileId: "blur-brush", name: "Blur Brush", source: "app/src/features/tools/settings/PaintSettings.tsx",
    parts: "Title; Blur, Pixelate or Solid as three compact tiles; one cluster: Brush Size with Blur Intensity (Blur) or Block Size (Pixelate); Solid's color grid; Stroke Stabilizer, compact; Each slider’s presets over its track when the window is tall, none otherwise (a laptop included).",
    menu: "Effect, Size, Intensity or Block size, and Solid's color.",
    panelOnly: "The Stabilizer and the presets.",
    states: [{ id: "gaussian", label: "Blur" }, { id: "pixelate", label: "Pixelate" }, { id: "solid", label: "Solid" }],
  },
  {
    tileId: "eraser", name: "Eraser", source: "app/src/features/tools/settings/AISettings.tsx",
    parts: "Title; one cluster: Eraser Size (1–100 px), Opacity, Hardness; Stroke Stabilizer, compact; Each slider’s presets over its track when the window is tall, none otherwise (a laptop included). The same panel as Enhance's AI eraser, now compact in both tabs.",
    menu: "Size, Opacity, Hardness, Stabilizer.",
    panelOnly: "The presets.",
    states: COMPACT_ROOMY,
  },
  {
    tileId: "magic-eraser", name: "Magic Eraser", source: "app/src/features/tools/settings/AISettings.tsx",
    parts: "Title; one cluster: Brush Size (1–100 px), Hardness; Stroke Stabilizer, compact; Each slider’s presets over its track when the window is tall, none otherwise (a laptop included).",
    menu: "Brush size, Hardness.",
    panelOnly: "The Stabilizer and the presets.",
    states: COMPACT_ROOMY,
  },
  {
    tileId: "text", name: "Text", source: "app/src/features/tools/settings/TextSettings.tsx",
    parts: "Title; Text Color; Font Size (8–120 px), inline; Font Family; Font Weight; each slider’s presets over its track when the window is tall, none otherwise (a laptop included); then five compact disclosures, each naming its value while shut: Background, Stroke, Drop Shadow, Text in Box, Placement. Inside, every number is an inline row in a cluster.",
    menu: "Font size, Text color, Weight, Background.",
    panelOnly: "Font Family, the background's padding, tail, opacity and border, Stroke, Drop Shadow, Text in Box and Placement: a panel's worth, not a menu's.",
    states: [{ id: "shut", label: "Sections shut" }, { id: "open", label: "Background open" }],
  },
  {
    tileId: "ocr", name: "OCR", source: "app/src/features/tools/settings/TextSettings.tsx",
    parts: "Title; Extract Text (Pro) and the line saying whether it can run; the text it read, with Copy, or “No text detected.”",
    menu: "Extract Text, the panel's own action. OCR has no style, so no settings rows.",
    panelOnly: "The text it read.",
    states: [{ id: "ready", label: "Ready" }, { id: "none", label: "No text" }],
  },
  {
    tileId: "shapes", name: "Shapes", source: "app/src/features/tools/settings/ShapeSettings.tsx",
    parts: "Title; Shape (compact tiles); Fill Color; Points (star only) and Corner Radius; Sloppiness, inline; Stroke, a disclosure that says “None” or the width while shut; each slider’s presets over its track when the window is tall, none otherwise (a laptop included); Placement.",
    menu: "Shape, Fill, Stroke and Stroke width (0–8 px, 1–8 with no fill; a line 1–10 px).",
    panelOnly: "Corner Radius, Points, Sloppiness, the presets and Placement.",
    states: [{ id: "rect", label: "Rectangle" }, { id: "star", label: "Star (tall, presets over each track)" }],
  },
  {
    tileId: "pins", name: "Pins", source: "app/src/features/tools/settings/ShapeSettings.tsx",
    parts: "Title; Pin label style (Numbers, Letters, Roman) as compact tiles; Drop, Leader and Next (the next label); Color; Size (1–10 px), inline; each slider’s presets over its track when the window is tall, none otherwise (a laptop included); Placement.",
    menu: "Color, Size, Next label, Labels.",
    panelOnly: "The presets and Placement.",
    states: [{ id: "numbers", label: "Numbers" }],
  },
  {
    tileId: "arrow", name: "Arrows & Diagram Shapes", source: "app/src/features/tools/settings/ShapeSettings.tsx",
    parts: "Title; Stroke Color; Stroke Width, inline; the Arrows tiles, then Flowchart, Basic and Block arrows, compact; with a diagram shape in hand, Sloppiness and its Fill; each slider’s presets over its track when the window is tall, none otherwise (a laptop included); Placement.",
    menu: "Shape, Stroke, Width.",
    panelOnly: "The diagram shapes' fill, Sloppiness, the presets and Placement.",
    states: [{ id: "arrow", label: "Arrow" }],
  },
  {
    tileId: "select-objects", name: "Select objects", source: "app/src/features/tools/settings/SelectObjectsSettings.tsx",
    parts: "The title alone; its lightbulb says how to pick (click, Shift-click, a box, Ctrl+A) and that the bar on the canvas aligns, distributes and deletes. Off the rail: reached by its route.",
    menu: "No tile rows: picked objects are aligned, distributed and deleted from the bar on the canvas.",
    panelOnly: "Nothing.",
    states: [{ id: "none", label: "Nothing selected" }],
  },
  {
    tileId: "emoji", name: "Emoji", source: "app/src/features/tools/settings/StampSettings.tsx",
    parts: "Title; the emoji picker; one status line (“Selected · click the canvas to place it”, or “Pick an emoji, then click the canvas”), not a tinted card; Size (16–128 px), inline; each slider’s presets over its track when the window is tall, none otherwise (a laptop included).",
    menu: "The emoji picked (a readout) and Size.",
    panelOnly: "The picker and the presets.",
    states: [{ id: "none", label: "None picked" }, { id: "picked", label: "Picked" }],
  },
  {
    tileId: "stamps", name: "Stamps", source: "app/src/features/tools/settings/StampsSettings.tsx",
    parts: "Title; Color; Stamp (compact tiles); Word; Size (16–160 px), inline; each slider’s presets over its track when the window is tall, none otherwise (a laptop included); Placement.",
    menu: "Stamp, Word, Color, Size.",
    panelOnly: "The presets and Placement.",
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
  name: string;
  source: string;
  /** Top to bottom, what the panel shows. */
  parts: string;
  /** What the right-click menu offers for this tile: the panel's own buttons. */
  menu: string;
  /** What only the panel has, and why. */
  panelOnly: string;
  states: readonly { id: string; label: string }[];
}
export const EDIT_TILE_DOCS: readonly EditTileDoc[] = [
  {
    tileId: "crop", name: "Crop", source: "app/src/features/tools/settings/TransformCropSettings.tsx",
    parts: "Title; Ratio with its state beside the label (“Free” or “4:3 · locked”); six ratio tiles, three across (Free, 1:1, 4:3, 3:2, 16:9, 9:16); Apply Crop, with the reason under it while it is off.",
    menu: "Apply Crop, off with “Drag a crop box first” until there is one.",
    panelOnly: "The ratio: picking one draws a centered box through the engine, which the menu has no place for.",
    states: [{ id: "free", label: "Free" }, { id: "locked", label: "Ratio locked" }, { id: "noimage", label: "No image" }],
  },
  {
    tileId: "transform", name: "Transform", source: "app/src/features/tools/settings/TransformCropSettings.tsx",
    parts: "Title; four action tiles, two by two: Flip H, Flip V, Rotate 90°, Rotate −90°. Actions, so none stays lit. Rotate −90° is three clockwise turns, so it is three undo steps.",
    menu: "Rotate 90°, Rotate −90°, Flip horizontal, Flip vertical: the same handlers.",
    panelOnly: "Nothing.",
    states: [{ id: "ready", label: "Ready" }, { id: "noimage", label: "No image" }],
  },
  {
    tileId: "perspective", name: "Perspective", source: "app/src/features/tools/settings/PerspectiveSettings.tsx",
    parts: "Title; Target (Layer or Object); one status line saying what the box moves; one gesture line; Apply, Reset, Cancel (Place box once the box is dismissed). Perspective, Distort and Skew draw this same panel; only the title, the lightbulb and the gesture line change.",
    menu: "Apply, Reset, Cancel (or Place box), then Transform layer and Transform object, each with the panel's reason when off.",
    panelOnly: "Nothing: the corners are dragged on the canvas.",
    states: [{ id: "layer", label: "Layer" }, { id: "object", label: "Object" }, { id: "crossed", label: "Corners cross" }, { id: "dismissed", label: "Box dismissed" }],
  },
  {
    tileId: "distort", name: "Distort", source: "app/src/features/tools/settings/PerspectiveSettings.tsx",
    parts: "The Perspective panel, titled Distort: drag any corner anywhere, the other three stay put.",
    menu: "As Perspective.",
    panelOnly: "Nothing.",
    states: [{ id: "layer", label: "Layer" }, { id: "object", label: "Object" }, { id: "crossed", label: "Corners cross" }, { id: "dismissed", label: "Box dismissed" }],
  },
  {
    tileId: "skew", name: "Skew", source: "app/src/features/tools/settings/PerspectiveSettings.tsx",
    parts: "The Perspective panel, titled Skew: drag an edge along its own axis, opposite edges stay parallel.",
    menu: "As Perspective.",
    panelOnly: "Nothing.",
    states: [{ id: "layer", label: "Layer" }, { id: "object", label: "Object" }, { id: "crossed", label: "Corners cross" }, { id: "dismissed", label: "Box dismissed" }],
  },
  {
    tileId: "color-picker", name: "Color Picker", source: "app/src/features/tools/settings/TransformCropSettings.tsx",
    parts: "Title; Activate Eyedropper (pressed: “Click image to pick”); the picked swatch and its hex, with one line under it (“brush & text color”, or while picking, “Hover to magnify · click to pick”); Recent Colors with Clear, one row per pick, ✕ to forget one. Session only.",
    menu: "Activate Eyedropper or Stop picking, and Copy the hex (the menu's own action).",
    panelOnly: "Recent Colors: a list to pick from, not a button.",
    states: [{ id: "off", label: "Off" }, { id: "picking", label: "Picking" }, { id: "history", label: "With history" }],
  },
  {
    tileId: "resize-layer", name: "Layers", source: "app/src/features/tools/settings/LayerSettings.tsx",
    parts: "Title; Layer (one inline select, its entries saying hidden, masked, tinted, and what they hold); Move, Resize, and Add mask or Paint mask; then Layer Mask while the layer has one, and Color Overlay, a named disclosure whose summary is “Off” or the color and strength.",
    menu: "Move, Resize layer, and on a masked layer Paint mask, Invert, Apply and Remove mask.",
    panelOnly: "Add mask (it opens a choice of four), the mask brush's Size and Feather, and Color Overlay's swatches and Strength.",
    states: [
      { id: "default", label: "No mask" }, { id: "add", label: "Add mask" }, { id: "painting", label: "Painting mask" },
      { id: "idle", label: "Mask, not painting" }, { id: "overlay", label: "Overlay on" }, { id: "paste", label: "Paste pending" },
    ],
  },
  {
    tileId: "canvas-size", name: "Canvas Size", source: "app/src/components/CanvasResize.tsx",
    parts: "Title; one line “W [ ] H [ ] [lock]”, the Resize panel's; Scale with its preset circles; Remove (destructive) and Resize side by side. It grows or shrinks the backing canvas: the photo keeps its native resolution, centered, and nothing is resampled.",
    menu: "Remove canvas.",
    panelOnly: "The new size: typed in the panel. (The menu's old “Fit canvas to image” is gone: it could never run.)",
    states: [{ id: "same", label: "Same size" }, { id: "pending", label: "New size typed" }],
  },
  {
    tileId: "guides", name: "Guides", source: "app/src/features/tools/settings/LayerSettings.tsx",
    parts: "Title, with “Locked” beside it while locked; H, V, Clear and Lock, two by two (three actions and a toggle); Guide Color; the guides, counted, one row each with ✕.",
    menu: "Add horizontal guide, Add vertical guide, Clear guides, Lock or Unlock guides.",
    panelOnly: "Guide Color and the list.",
    states: [{ id: "none", label: "No guides" }, { id: "locked", label: "Three, locked" }],
  },
  {
    tileId: "rulers", name: "Rulers and Grid", source: "app/src/components/RulersGridsPane.tsx",
    parts: "Title; Rulers and Grid, two independent toggles; Units while the rulers show; then, while the grid shows, Layout (Square, Golden, Grid), its numbers as inline rows (Spacing 8–200 px; or Columns and Rows 1–16; Golden has none) and Opacity (5–100%, steps of 5), and fourteen fixed colors.",
    menu: "Show or Hide rulers, Show or Hide grid.",
    panelOnly: "Units, Layout, the numbers and the color.",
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
  name: string;
  /** "shown": the group on screen. "both": Main and Exceptions in one pass. */
  scope: "shown" | "both";
  controls: readonly string[];
  /** What the action does, and the guard in front of it. */
  run: string;
  /** What it leaves behind: undo, the stored file, the results list. */
  after: string;
  source: string;
}
export const BATCH_PANELS: readonly BatchPanelDoc[] = [
  { id: "logo", name: "Logo", scope: "shown", controls: ["Logo: a drop target, then one row with its name, size, Replace and ×", "Logo size (a share of each photo's width), Opacity, Margin", "Placement: a 3×3 grid of dots"], run: "Apply Logo to the shown group. Waits for a logo.", after: "One undo step per photo.", source: "app/src/features/tools/settings/BatchSettings.tsx" },
  { id: "text", name: "Text", scope: "shown", controls: ["The text", "Font size", "Font Family, Color and Background, each a disclosure that says its value while closed", "Placement and Margin"], run: "Apply Text to the shown group. Waits for some text.", after: "One undo step per photo.", source: "app/src/features/tools/settings/TextBatchPanel.tsx" },
  { id: "crop", name: "Crop", scope: "both", controls: ["Ratio: seven text tiles in one row", "Output width, a disclosure: Keep, 1080px or 1440px", "Keep: which part survives, a 3×3 grid of dots"], run: "Crop every photo, each group to its own ratio, in one pass. Frames dragged by hand are kept.", after: "Full resolution, from the stored original.", source: "app/src/features/tools/settings/CropBatchPanel.tsx" },
  { id: "rename", name: "Rename", scope: "shown", controls: ["Name pattern with tokens", "Start # and Pad digits", "Find & Replace, a disclosure", "Preview: the first four names, then Show all"], run: "Rename the shown group.", after: "Names only; the pictures are not touched.", source: "app/src/features/tools/settings/RenameBatchPanel.tsx" },
  { id: "ai-rename", name: "AI Rename", scope: "shown", controls: ["Scan, marked Local: the photos are described on this device", "Name pattern, Start # and Pad digits", "Preview of the proposed names"], run: "Two steps: Scan proposes, Rename applies. Nothing is renamed by the scan.", after: "Names only.", source: "app/src/features/tools/settings/AIRenamePanel.tsx" },
  { id: "stripinfo", name: "Strip info", scope: "both", controls: ["Camera info: Remove location, Remove all, Leave as is (per group)", "A warning line: no undo"], run: "Asks first, naming how many photos lose what. Off when every group is on Leave as is.", after: "Replaces the stored files, with no undo. The pictures do not change; a turned photo keeps its orientation tag.", source: "app/src/features/tools/settings/StripInfoBatchPanel.tsx" },
  { id: "resize", name: "Resize & Compress", scope: "both", controls: ["Fit: Width or Long edge", "Size: Keep, 1080, 1600, 2048, or a custom size", "Format: Keep, JPEG, WebP, AVIF, PNG", "Quality, and Under (KiB, optional)"], run: "Resize every photo, each group with its own settings, in one pass.", after: "Never writes a larger file: a photo that would grow is kept as it was, and the results say so.", source: "app/src/features/tools/settings/ResizeBatchPanel.tsx" },
  { id: "redact", name: "Redact", scope: "both", controls: ["Style: Pixelate, Blur, Solid, then its one setting", "Position, a disclosure: Same spot or Pinned to a corner", "The box count and Clear boxes"], run: "Draw the boxes on one photo; the run redacts the same place on every photo. Off until there is a box.", after: "Replaces the stored files, with no undo; the warning stays on screen.", source: "app/src/features/tools/settings/RedactBatchPanel.tsx" },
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

/** Measured top bar layout (Dark and Light identical; no overlap or spill at any row). */
export const TOP_BAR_FITS: readonly { window: string; panels: string; bar: string; layout: string }[] = [
  { window: "1440×900", panels: "Tools", bar: "1144px", layout: "Labeled, percent shown" },
  { window: "1366×768", panels: "Tools", bar: "1070px", layout: "Labeled, percent shown" },
  { window: "1280×650 and 1280×600", panels: "Tools", bar: "984px", layout: "Labeled, percent shown" },
  { window: "1280×800", panels: "Tools and Gallery", bar: "712px", layout: "Compact, percent hidden" },
  { window: "1100×800", panels: "Tools", bar: "804px", layout: "Compact, percent hidden" },
  { window: "1001×800", panels: "Tools and Gallery", bar: "433px", layout: "Compact, percent hidden" },
];

export const ASYNC_STATES: readonly { state: string; means: string; shows: string }[] = [
  { state: "Ready", means: "nothing pending", shows: "nothing extra" },
  { state: "Loading", means: "fetching something that exists", shows: "skeletons in place of what it will fill" },
  { state: "Processing", means: "computing something new", shows: "the source stays visible and inert; progress when the length is known" },
  { state: "Saved", means: "a result landed somewhere durable", shows: "a check mark, briefly" },
  { state: "Error", means: "it didn't work", shows: "what failed, in words, and an action, usually Try again" },
];

export const A11Y_RULES: readonly { title: string; body: string }[] = [
  { title: "WCAG 2.1 AA", body: "The bar for every surface. Contrast pairs are measured, and the measurements are written next to the tokens." },
  { title: "A choice says which choice", body: "Exclusive options are a named radio group with aria-checked. aria-pressed is only for independent toggles." },
  { title: "Focus you can see", body: "A dashed outline in neutral ink on every interactive element. Selected, hover and focus each use their own channel, so they never look alike." },
  { title: "Announced, not just shown", body: "A failure is an alert. A validation line that changes while you type is polite, so it never interrupts every keystroke." },
  { title: "Targets you can hit", body: "Touch targets are sized for a finger, and pinned by a test." },
  { title: "Loading means loading", body: "A region that is loading says so to a screen reader and is inert until it isn't; an error replaces the progress instead of sitting beside it." },
  { title: "One owner for each value", body: "A value is per photo, per tool or app-wide, and the UI reads it from that owner, never from a copy that may describe the photo that is leaving." },
];

export const DOCS: readonly { label: string; path: string; what: string }[] = [
  { label: "UI Consistency", path: "docs/06.1-UI-Consistency.md", what: "The ten rules, the scales, and when a control is a toggle or a radio group" },
  { label: "UI Exceptions", path: "docs/06.3-UI-Exceptions.md", what: "Every place that breaks a rule on purpose, and why" },
  { label: "UI Inventory", path: "docs/06.2-UI-Inventory.md", what: "What the UI is actually built from, counted" },
  { label: "UI overview", path: "docs/06.0-UI.md", what: "Where to start, and the UI work that shipped" },
  { label: "Editor stylesheet", path: "app/src/styles.css", what: "The tokens: colors, fonts, radii, elevation, motion" },
  { label: "Shared class strings", path: "app/src/lib/styles.ts", what: "Tile states, the hover ring, confirm buttons" },
];

// ── the marketing site (the Marketing tab) ───────────────────────────────

/** The two Figma files, one per tab. `null` hides that tab's button. */
export const FIGMA_FILES: { editor: string | null; marketing: string | null } = {
  editor: "https://www.figma.com/design/FDdCTUAv9LPdVy5lHwCwtA/Image-Horse-%E2%80%94-Design-System",
  marketing: "https://www.figma.com/design/u596SNiguDyjqlXObV2BZi/Image-Horse-Marketing-%E2%80%94-Design-System",
};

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

export const SITE_TYPE_SCALE: readonly { token: string; use: string }[] = [
  { token: "text-2xs", use: "The smallest labels: tile names and counts" },
  { token: "text-xs", use: "Tags, eyebrows and mono labels" },
  { token: "text-sm", use: "Buttons and small notes" },
  { token: "text-ui", use: "Anything you act on: buttons, tables, lists" },
  { token: "text-base", use: "Copy that sits beside controls and gets scanned" },
  { token: "text-prose", use: "Long-form reading. Blog posts and nothing else" },
  { token: "text-lg", use: "The deck under a page title" },
  { token: "text-xl", use: "A release headline" },
  { token: "text-section", use: "Section headings" },
  { token: "text-hero", use: "The home page hero" },
  { token: "text-display", use: "A statement of 50 characters or fewer" },
  { token: "text-statement", use: "The closing line above every footer" },
  { token: "text-figure", use: "One number set larger than any headline: the $0 on Pricing" },
];

export const SITE_SPACING: readonly string[] = [
  "space-2xs", "space-xs", "space-sm", "space-md", "space-lg", "space-xl", "space-2xl", "space-3xl", "space-4xl",
];

export const SITE_LAYOUT: readonly { token: string; use: string }[] = [
  { token: "page-max", use: "The widest the content column gets, matched to the home page's product shot" },
  { token: "page-gutter", use: "The side padding of every section. Past the column's width it grows, and that growth is the centering" },
  { token: "measure", use: "The line length of a blog post" },
  { token: "banner-height", use: "What every page's top padding clears: the nav plus the announcement bar" },
];

export const SITE_RADII: readonly { token: string; use: string }[] = [
  { token: "radius-xs", use: "Keycaps and code chips" },
  { token: "radius-sm", use: "Small boxes: a swatch, the skip link" },
  { token: "radius-md", use: "Cards and panels" },
  { token: "radius-pill", use: "Buttons and tags" },
  { token: "radius-logo", use: "The horse mark, as a proportion, so it has the same corner at any size" },
];

export const SITE_COMPONENTS: readonly { name: string; cls: string; what: string; source: string }[] = [
  { name: "CTA", cls: ".cta", what: "The pill button. Fill is the main action, outline is the second, and a large size is for heroes.", source: "marketing/src/styles.css" },
  { name: "Tag", cls: ".tag", what: "A mono pill for a label: where code runs, the kind of change, the latest release.", source: "marketing/src/styles.css" },
  { name: "Tile", cls: ".trail-tile", what: "A filter button with a count under its label. The Trail Log's months use it, and so do the two tabs on this page.", source: "marketing/src/trail.css" },
  { name: "Action button", cls: ".arch-btn", what: "A large outline button for a download or a doc, stacked in a pair at the end of a page.", source: "marketing/src/architecture.css" },
  { name: "Next cards", cls: ".tp-next", what: "The cards at the end of a page that say where to go next.", source: "marketing/src/tool-page.css" },
  { name: "Skip link", cls: ".skip", what: "The first Tab stop on every page. It stays off screen until it has focus, then jumps past the nav.", source: "marketing/src/styles.css" },
];

export const SITE_MOTION: readonly { token: string; use: string }[] = [
  { token: "dur-micro", use: "Hover and press: a color or a border changing" },
  { token: "dur-short", use: "Something arriving, like the phone menu" },
  { token: "dur-long", use: "A bigger landing: the home page's tool buttons settling" },
  { token: "dur-morph", use: "The nav bar condensing as you scroll" },
  { token: "dur-ambient", use: "A slow loop for something idling, not something responding" },
  { token: "dur-reduced", use: "What every animation and transition drops to under Reduce Motion" },
  { token: "ease-out", use: "A thing arriving" },
  { token: "ease-in", use: "A thing leaving. Defined, and nothing uses it yet" },
  { token: "ease-in-out", use: "A toggle between two states" },
];

export const SITE_A11Y_RULES: readonly { title: string; body: string }[] = [
  { title: "Focus you can see", body: "A 2px amber ring just outside the control's edge, on everything that takes focus." },
  { title: "Targets you can hit", body: "The pill buttons, the action buttons and the tabs are at least 44px tall, the size a finger needs." },
  { title: "Skip to the content", body: "The first Tab stop on every page is a link past the nav." },
  { title: "Reduce Motion is honored", body: "Every animation and transition drops to 150ms and runs once. Nothing loops." },
  { title: "Dark by declaration", body: "The page says it is dark, so the browser's own scrollbars and form controls match it." },
];

export const SITE_DOCS: readonly { label: string; path: string; what: string }[] = [
  { label: "tokens.css", path: "marketing/src/tokens.css", what: "Every token, with the reason for each one written beside it" },
  { label: "styles.css", path: "marketing/src/styles.css", what: "The shared classes: nav, buttons, tags, the home page" },
  { label: "animations.css", path: "marketing/src/animations.css", what: "Every animation, and the Reduce Motion rule" },
  { label: "Marketing README", path: "marketing/README.md", what: "How to run the site and how a release reaches it" },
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
export const KNOWN_GAPS: readonly { what: string; detail: string }[] = [
  { what: "200% zoom, status bar", detail: "Its labels run into each other." },
  { what: "Resize & Compress at 1280×650", detail: "Needs 419px, gets 418px: Apply sits 1px under the fold. Reported, not tuned away." },
  { what: "Adjustments tile description", detail: "Its registry line (also its right-click status line) reads “Brightness, contrast, saturation, shadows and sharpen”; the panel also has Highlights and Blur." },
  { what: "Marketing screenshots", detail: "The home page's “Today” frames were taken before the compact panels and still show the earlier Enhance layout." },
  { what: "Create menu examples", detail: "The Enhance menus above are read from panelActions; the Create examples have not been re-checked field by field since #553." },
  { what: "Create › OCR info box", detail: "Found by the Day 5 audit of the 42 tiles: its info callout keeps a border-border outline, the one boxed row left in a tool panel." },
  { what: "Figma", detail: "The Figma file predates the compact panels and has not been updated for them." },
];
