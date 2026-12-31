// Validation lanes: which change needs which checks.
//
//   L0 cosmetic   CSS, icons, copy, docs, className/label-only TSX edits
//   L1 feature    React UI, panels, menus, sliders, shortcuts, marketing, backend functions
//   L2 engine     Rust, WASM, canvas, brushes, image operations, worker communication
//   L3 critical   undo, persistence, recovery, saved formats, shared/validation infrastructure
//
// HOW A FILE GETS ITS LANE. LANE_RULES is ordered; the FIRST rule whose glob
// matches wins. A change takes the HIGHEST lane of any of its files. A file no
// rule matches is L3: an unknown change is escalated, never guessed down.
//
// WHICH BROWSER SPECS RUN. AREAS maps source to the e2e specs that exercise it
// (explicit, reviewed); scripts/gate/classify.mjs adds specs found through the
// changed files' data-testid / aria-label strings, and any changed spec runs
// itself. Every L1+ change also runs the smoke suite (e2e/smoke.spec.ts).
//
// Editing this file, the classifier or CI is itself L3 (rule 1).

export const LANES = {
  L0: { name: "Cosmetic", budget: "30–90 s" },
  L1: { name: "Standard feature", budget: "2–5 min" },
  L2: { name: "Engine", budget: "5–15 min" },
  L3: { name: "Critical", budget: "full validation" },
};

export const LANE_RULES = [
  // ── L3: the validation and build machinery itself ─────────────────────────
  {
    lane: "L3",
    why: "validation / build / CI infrastructure",
    paths: [
      ".github/**",
      ".githooks/**",
      "scripts/gate/**",
      "scripts/build-wasm.sh",
      "scripts/guardrails.sh",
      "scripts/gate-run*.sh",
      "scripts/e2e-coverage-check.mjs",
      "scripts/*-audit.mjs",
      "scripts/ui-ratchet-counts.mjs",
      "scripts/write-build-info.sh",
      "scripts/deploy-sentinel.sh",
      "scripts/live-backend-check*",
      "scripts/vercel-ignore-build*.sh",
      "scripts/css-build-warnings.sh",
      "playwright*.config.ts",
      "e2e/guard/**",
      "vitest.config.ts",
      "app/vitest.config.ts",
      "app/vitest.setup.ts",
      "eslint.config*.mjs",
      ".fallowrc.jsonc",
      ".gitignore",
      "package.json",
      "app/package.json",
      "marketing/package.json",
      "pnpm-lock.yaml",
      "pnpm-workspace.yaml",
      "Cargo.toml",
      "Cargo.lock",
      "rust-toolchain.toml",
      ".cargo/**",
      "vercel.json",
      "marketing/vercel.json",
      "app/vite.config.ts",
      "app/tsconfig*.json",
      "app/index.html",
      "app/src/main.tsx",
    ],
  },
  // ── L3: undo, persistence, recovery, saved formats ───────────────────────
  {
    lane: "L3",
    why: "undo / persistence / recovery / saved format",
    paths: [
      "src/ops.rs",
      "src/ops_engine_parity.rs",
      "src/history.rs",
      "src/capture.rs",
      "tests/oplog_*.rs",
      "tests/replay_*.rs",
      "tests/history_*.rs",
      "tests/fixtures/**",
      "e2e/fixtures/pre-v974/**",
      "app/src/lib/dexie/**",
      "app/src/lib/oplog*",
      "app/src/lib/editArchive*",
      "app/src/lib/editPersistence*",
      "app/src/lib/openraster/**",
      "app/src/lib/ihorse/**", // the .ihorse project file, ADR-117
      "app/src/lib/psd/**", // Photoshop .psd, built in (docs/22)
      "app/src/lib/layered/**", // the LayeredDocument bridge PSD and plugins share
      "app/src/lib/sync/**",
      "app/src/lib/restoreLayerStack*",
      "app/src/lib/pendingEdits*",
      "app/src/lib/originals*",
      "app/src/lib/originalRefs*",
      "app/src/lib/workingCopy*",
      "app/src/lib/undo*",
      "app/src/lib/historyForks*",
      "app/src/lib/commitSteps*",
      "app/src/lib/tilesFlush*",
      "app/src/lib/saveStatus*",
      "app/src/lib/trash*",
      "app/src/lib/idbResilience*",
      "app/src/lib/pwa/**",
      "app/src/stores/storage/**",
      "app/src/stores/persistence*",
      "app/src/stores/useUndoHistoryStore*",
      "app/src/stores/useHistoryBranchStore*",
      "app/src/hooks/useHistory*",
      "app/src/hooks/useEditPersistence*",
      "app/src/hooks/usePhotoSwitching*",
      "app/src/hooks/useLoadedDocument*",
      "app/src/hooks/useTabClaim*",
      "app/src/features/canvas/HistoryBranches*",
      "convex/schema.ts",
      "convex/_generated/**",
    ],
  },
  // ── L3: the shared feature-registration contract ─────────────────────────
  // Every surface reads it (palette, both canvas menus, top bar), and palette
  // ids are persisted. One feature's own `*.feature.ts` is not this: it is L1.
  {
    lane: "L3",
    why: "shared feature-registration contract",
    paths: ["app/src/features/registry/**"],
  },
  // ── L0: prose ─────────────────────────────────────────────────────────────
  {
    lane: "L0",
    why: "documentation",
    paths: ["**/*.md", "docs/**", "LICENSE", ".design-sync/**"],
  },
  // ── L0: Mouse Companion, a separate C++ desktop app ──────────────────────
  // Nothing in Image Horse builds, imports or ships it, so none of these
  // checks can see a mistake in it. Its own are: ctest (mouse-companion/README.md).
  {
    lane: "L0",
    why: "separate desktop app (its own ctest)",
    paths: ["mouse-companion/**"],
  },
  // ── L2: engine, canvas, brushes, image operations, workers ───────────────
  {
    lane: "L2",
    why: "engine / canvas / image operations",
    paths: [
      "src/**",
      "tests/**",
      "benches/**",
      "e2e/fixtures/**",
      "app/src/lib/engine/**",
      "app/src/workers/**",
      "app/src/lib/webgpu/**",
      "app/src/hooks/stamp_tool.d.ts",
      "app/src/hooks/engineLoadQueue.ts",
      "app/src/hooks/useEngine*",
      "app/src/hooks/useCanvasCoords*",
      "app/src/hooks/usePaintTool*",
      "app/src/hooks/useCloneStamp*",
      "app/src/hooks/useMagicEraserTool*",
      "app/src/hooks/useBrushPreview*",
      "app/src/hooks/useColorPicker*",
      "app/src/hooks/useTransforms*",
      "app/src/features/canvas/CanvasArea.tsx",
      "app/src/features/canvas/overlayFrame*",
      "app/src/lib/stroke*",
      "app/src/lib/engine*",
      "app/src/lib/exportImage*",
      "app/src/lib/redactEngine*",
      "app/src/lib/patchmatch*",
      "app/src/lib/rasterizeSvg*",
      "app/src/lib/codecWorkerClient*",
      "app/src/lib/applyEncode*",
      "app/src/lib/avifEncoder*",
      "app/src/lib/objectRemovalMask*",
      "app/src/lib/smartEdge*",
      "app/src/lib/photoLimits*",
      "app/src/lib/screenshotDiff*",
      "app/src/lib/perspective*",
    ],
  },
  // ── L0: styling, icons, static assets ────────────────────────────────────
  {
    lane: "L0",
    why: "styling / icons / static assets",
    paths: [
      "**/*.css",
      "app/src/components/icons/**",
      "app/src/**/*Icons.tsx",
      "app/src/**/*icons.tsx",
      "app/public/**",
      "public/**",
      "marketing/public/**",
    ],
  },
  // ── L1: the developer playground (dev only; never in the build) ──────────
  // Its unit tests and the typecheck cover it; ensureApp() proves after every
  // build that none of it shipped (scripts/gate/check-no-playground.mjs).
  {
    lane: "L1",
    why: "developer playground and scaffolding (dev only)",
    paths: ["app/playground.html", "app/src/dev/**", "scripts/create-feature.mjs"],
  },
  // ── L1: everything else we know ──────────────────────────────────────────
  {
    lane: "L1",
    why: "application feature",
    paths: ["app/src/**", "app/public/**", "shared/**", "e2e/**", "marketing/**", "convex/**", "scripts/**"],
  },
];

// ── Source → browser specs ──────────────────────────────────────────────────
// Globs on the left, spec globs (relative to e2e/) on the right. Keep these
// to the specs that actually drive the area; the smoke suite covers the rest.
export const AREAS = [
  {
    area: "Brush & paint",
    paths: [
      "app/src/features/tools/settings/PaintSettings*",
      "app/src/features/tools/settings/Stabilizer*",
      "app/src/features/tools/settings/stabilizer*",
      "app/src/hooks/usePaintTool*",
      "app/src/hooks/useBrushPreview*",
      "app/src/hooks/useCloneStamp*",
      "app/src/hooks/useMagicEraserTool*",
      "app/src/lib/brushCursorSize*",
      "app/src/lib/stroke*",
      "app/src/lib/maskCursor*",
      "src/paint*.rs",
      "src/stabilizer.rs",
    ],
    specs: ["brush-color-exact.spec.ts", "fast-drags-are-not-dropped.spec.ts", "async-dropped.spec.ts"],
  },
  {
    area: "Canvas context menu",
    paths: [
      "app/src/features/canvas/canvasMenu/**",
      "app/src/hooks/useShapeZOrderMenu*",
      "app/src/features/canvas/ShapeZOrderMenuItems*",
    ],
    specs: ["canvas-context-menu*.spec.ts"],
  },
  {
    area: "Top bar",
    paths: ["app/src/components/TopBar/**", "app/src/components/master-bar/**", "app/src/components/UserMenu*"],
    specs: ["topbar-sides.spec.ts", "zoom-reset-pan.spec.ts", "redo-ctrl-y.spec.ts"],
  },
  {
    area: "Tool rail & panels",
    paths: [
      "app/src/features/tools/Tool*",
      "app/src/features/tools/Subtool*",
      "app/src/features/tools/toolGroups*",
      "app/src/features/tools/toolModes*",
      "app/src/features/tools/toolModules*",
      "app/src/features/tools/activateSubTool*",
      "app/src/features/tools/panelActions*",
      "app/src/features/tools/PerPhotoRegion*",
      "app/src/hooks/useScrollMore*",
    ],
    specs: [
      "one-tile-per-subtool.spec.ts",
      "collapsed-section-names.spec.ts",
      "pane-header-row.spec.ts",
      "ui-night3-panels.spec.ts",
    ],
  },
  {
    area: "Keyboard shortcuts",
    paths: ["app/src/app/useKeyboardShortcuts*", "app/src/components/shortcutGroups*", "app/src/components/ShortcutModal*"],
    specs: ["redo-ctrl-y.spec.ts", "gallery-keyboard-actions.spec.ts", "zoom-reset-pan.spec.ts"],
  },
  {
    area: "Text",
    paths: [
      "app/src/hooks/useTextTool*",
      "app/src/hooks/useTextEditEnd*",
      "app/src/hooks/useRecentTexts*",
      "app/src/features/tools/settings/TextSettings*",
      "app/src/lib/text*",
      "app/src/stores/useTextBoxStore*",
      "app/src/features/canvas/TextBorderPreview*",
      "src/text.rs",
      "src/fonts.rs",
    ],
    specs: ["text-*.spec.ts"],
  },
  {
    area: "Shapes",
    paths: [
      "app/src/features/tools/settings/ShapeSettings*",
      "app/src/features/tools/settings/CornerRadiusControl*",
      "app/src/features/tools/settings/diagramShapeIcons*",
      "app/src/features/canvas/Shape*",
      "app/src/features/canvas/shape*",
      "app/src/features/canvas/DrawPreviewOverlay*",
      "app/src/lib/shape*",
      "app/src/lib/diagramShapes*",
      "app/src/lib/cornerRadiusHandles*",
      "app/src/lib/drawPreview*",
      "app/src/lib/drawEditState*",
      "app/src/hooks/useDrawingTools*",
      "src/annotations.rs",
      "src/diagram.rs",
      "src/drawing.rs",
    ],
    specs: ["shape-*.spec.ts", "shapes-*.spec.ts", "diagram-shapes.spec.ts"],
  },
  {
    area: "Pins & callouts",
    paths: [
      "app/src/features/tools/settings/PinStepsControls*",
      "app/src/hooks/usePinSteps*",
      "app/src/lib/pinSteps*",
      "app/src/lib/pinLabel*",
      "app/src/lib/callouts*",
      "app/src/lib/bubbleTail*",
      "app/src/features/canvas/CalloutLabelInput*",
    ],
    specs: ["pin-steps.spec.ts", "create-pins-pen.spec.ts", "callout-leader.spec.ts", "smart-callout.spec.ts"],
  },
  {
    area: "Export",
    paths: [
      "app/src/components/ExportPane*",
      "app/src/components/DownloadDialog*",
      "app/src/components/ExportFileNameField*",
      "app/src/components/ZipRecipePicker*",
      "app/src/hooks/useExport*",
      "app/src/lib/export*",
      "app/src/lib/zipEntry*",
      "app/src/lib/encodeSupport*",
      "app/src/lib/sizeDelta*",
      "app/src/lib/applyRecipe*",
      "app/src/stores/useZipRecipeStore*",
    ],
    specs: [
      "export-*.spec.ts",
      "zip-export.spec.ts",
      "png-compress-estimate.spec.ts",
      "pasted-export-name.spec.ts",
    ],
  },
  {
    area: "Gallery",
    paths: [
      "app/src/features/gallery/**",
      "app/src/components/MediaTile*",
      "app/src/lib/galleryManifest*",
      "app/src/lib/galleryMark*",
      "app/src/stores/useGalleryStore*",
    ],
    specs: ["gallery-*.spec.ts", "phone-grid-thumbs.spec.ts", "import-skeleton.spec.ts"],
  },
  {
    area: "Batch",
    paths: [
      "app/src/features/tools/settings/*Batch*",
      "app/src/features/canvas/Batch*",
      "app/src/features/canvas/batchLayout*",
      "app/src/lib/batch*",
      "app/src/stores/useBatch*",
    ],
    specs: ["batch-*.spec.ts", "bulk-night.spec.ts"],
  },
  {
    area: "Selection",
    paths: [
      "app/src/features/tools/settings/Select*",
      "app/src/features/tools/settings/selectReasons*",
      "app/src/features/tools/selectModes*",
      "app/src/features/canvas/SelectionOverlay*",
      "app/src/features/canvas/LassoOverlay*",
      "app/src/features/canvas/ObjectRemovalOverlay*",
      "app/src/lib/select*",
      "app/src/lib/objectSelection*",
      "src/selection*.rs",
      "src/livewire.rs",
    ],
    specs: ["select-*.spec.ts"],
  },
  {
    area: "Multi-select & alignment",
    paths: [
      "app/src/features/canvas/AnnotationSelectionLayer*",
      "app/src/features/canvas/reselectMulti*",
      "app/src/lib/annotation*",
      "app/src/stores/useAnnotationStore*",
      "src/annotation_group.rs",
      "src/annotation_region.rs",
    ],
    specs: ["annotation-multiselect.spec.ts"],
  },
  {
    area: "Layers & paste",
    paths: [
      "app/src/features/tools/settings/LayerSettings*",
      "app/src/features/tools/settings/PastePlacementPanel*",
      "app/src/components/LayersCanvasPane*",
      "app/src/hooks/useLayer*",
      "app/src/hooks/useMoveLayerTool*",
      "app/src/hooks/usePastePlacementTool*",
      "app/src/features/canvas/PastePlacement*",
      "app/src/features/canvas/pastePlacementActions*",
      "app/src/lib/pasted*",
      "app/src/lib/svgPassthrough*",
      "src/layer.rs",
    ],
    specs: ["paste-*.spec.ts", "svg-passthrough.spec.ts", "pasted-export-name.spec.ts"],
  },
  {
    area: "Import",
    paths: ["app/src/features/upload/**", "app/src/lib/addPhotosResult*", "app/src/lib/uploadBudget*"],
    specs: ["import-skeleton.spec.ts", "ora-import-status.spec.ts", "resume-image-loading.spec.ts"],
  },
  {
    area: "Compare & review",
    paths: [
      "app/src/features/canvas/Compare*",
      "app/src/features/canvas/comparePick*",
      "app/src/features/canvas/useCompareFocus*",
      "app/src/features/canvas/ReviewPanel*",
      "app/src/features/canvas/HistogramView*",
      "app/src/features/tools/HistogramFooter*",
      "app/src/lib/compare*",
      "app/src/lib/screenshotDiff*",
      "app/src/stores/useScreenshotCompareStore*",
      "src/image_diff.rs",
    ],
    specs: ["compare-photo-rect.spec.ts", "screenshot-compare.spec.ts", "review-combine.spec.ts"],
  },
  { area: "Pair & transfer", paths: ["app/src/features/pair/**", "app/src/features/transfer/**"], specs: ["pair-*.spec.ts"] },
  {
    area: "Plugins",
    paths: ["app/src/lib/plugins/**", "app/src/components/PluginsPane*", "app/src/hooks/usePlugins*"],
    specs: ["plugins.spec.ts"],
  },
  {
    area: "Copy & paste look",
    paths: ["app/src/lib/look*", "app/src/features/look/**", "app/src/stores/useLookStore*", "src/look.rs"],
    specs: ["copy-paste-look.spec.ts"],
  },
  {
    area: "Stamps",
    paths: [
      "app/src/lib/stamps*",
      "app/src/features/tools/settings/Stamp*",
      "app/src/hooks/useStampTeardown*",
      "src/stamp.rs",
    ],
    specs: ["stamps.spec.ts", "stamp-pre-v974.spec.ts"],
  },
  {
    area: "Perspective",
    paths: [
      "app/src/features/tools/settings/PerspectiveSettings*",
      "app/src/features/canvas/Perspective*",
      "app/src/lib/perspective*",
      "app/src/hooks/usePerspectiveTool*",
      "app/src/stores/usePerspectiveStore*",
      "src/perspective.rs",
    ],
    specs: ["perspective-vector.spec.ts"],
  },
  {
    area: "Adjustments & presets",
    paths: [
      "app/src/features/tools/settings/LevelsSettings*",
      "app/src/features/tools/settings/PresetsSettings*",
      "app/src/features/tools/settings/EffectsSettings*",
      "app/src/hooks/useTransforms*",
      "app/src/lib/liveRetune*",
      "src/adjust.rs",
      "src/levels.rs",
      "src/presets.rs",
      "src/auto_tone.rs",
      "src/tonal_preview.rs",
      "src/effects.rs",
      "src/filters.rs",
    ],
    specs: [
      "auto-tone.spec.ts",
      "preset-hover-preview.spec.ts",
      "color-overlay.spec.ts",
      "oplog-adjustments-undo.spec.ts",
      "oplog-preset-undo.spec.ts",
    ],
  },
  {
    area: "Resize & crop",
    paths: [
      "app/src/features/tools/settings/ResizeSettings*",
      "app/src/features/tools/settings/TransformCropSettings*",
      "app/src/components/CanvasResize*",
      "app/src/components/DimensionFields*",
      "app/src/lib/resizeTarget*",
      "app/src/lib/aspectLock*",
      "app/src/lib/cropRatioFallback*",
      "app/src/hooks/useAutoCompress*",
      "app/src/hooks/useUploadDimensions*",
      "src/transform.rs",
    ],
    specs: ["resize-*.spec.ts", "batch-crop-frame.spec.ts"],
  },
  {
    area: "Photo switching",
    paths: [
      "app/src/features/canvas/SwitchLoadingVeil*",
      "app/src/features/tools/PhotoFooter*",
      "app/src/hooks/usePhotoSwitching*",
      "app/src/lib/photoName*",
    ],
    specs: ["photo-switch-*.spec.ts", "photo-fields-243.spec.ts"],
  },
  {
    area: "Color",
    paths: [
      "app/src/components/ColorPickerDialog*",
      "app/src/components/ColorSwatchGrid*",
      "app/src/lib/color*",
      "app/src/lib/swatchInk*",
      "app/src/lib/useSwatchBackdrops*",
      "app/src/hooks/useEditablePalette*",
      "app/src/hooks/useUserColors*",
      "app/src/hooks/useAltOverRow*",
    ],
    specs: ["color-alpha-survives-reload.spec.ts", "color-overlay.spec.ts", "lit-tile-contrast.spec.ts"],
  },
  {
    area: "Guides & grids",
    paths: [
      "app/src/features/canvas/CanvasGuidesOverlay*",
      "app/src/features/canvas/ImageGuidesOverlay*",
      "app/src/stores/useGuidesStore*",
      "app/src/components/RulersGridsPane*",
      "app/src/lib/rulerTicks*",
      "app/src/lib/gridGeometry*",
    ],
    specs: ["guides-grid.spec.ts"],
  },
  {
    area: "Settings",
    paths: [
      "app/src/components/*Pane.tsx",
      "app/src/components/FeatureFlagsPanel*",
      "app/src/lib/beta*",
      "app/src/lib/featureFlags*",
      "app/src/lib/preferences*",
    ],
    specs: ["beta-switches.spec.ts", "settings-restore-confirm.spec.ts"],
  },
  {
    area: "Theme & accessibility",
    paths: [
      "app/src/styles.css",
      "app/src/fonts.css",
      "app/src/components/ui/**",
      "app/src/lib/styles*",
      "app/src/lib/useTheme*",
      "app/src/lib/animations*",
    ],
    specs: ["ui-night14-accessibility.spec.ts", "lit-tile-contrast.spec.ts"],
  },
  {
    area: "Mobile & unsupported engine",
    paths: [
      "app/src/features/mobile/**",
      "app/src/components/MobileVersionNotice*",
      "app/src/components/CompactVersionNotice*",
      "app/src/lib/useBreakpoint*",
      "app/src/lib/platform*",
    ],
    specs: ["phone-no-engine.spec.ts", "phone-grid-thumbs.spec.ts"],
  },
  { area: "Find duplicates", paths: ["app/src/lib/duplicates*", "src/dhash.rs"], specs: ["find-duplicates.spec.ts"] },
  {
    area: "Camera info & EXIF",
    paths: ["app/src/components/CameraInfoPicker*", "app/src/components/ImageMetaPanel*", "app/src/lib/exif*", "src/exif.rs"],
    specs: ["camera-info.spec.ts"],
  },
  {
    area: "OCR & online gate",
    paths: ["app/src/features/tools/ocrSession*", "app/src/features/tools/onlineGate*"],
    specs: ["ocr-opens-offline.spec.ts"],
  },
  // Any changed word can stop fitting. The sweep takes ~80 s on one worker.
  { area: "Translations", paths: ["shared/i18n/editor/es/**", "shared/i18n/editor/fr/**"], specs: ["i18n-fit.spec.ts", "language.spec.ts"] },
  { area: "Emoji", paths: ["app/src/hooks/useEmojiTool*"], specs: ["emoji-picker-lazy.spec.ts"] },
  { area: "Number fields", paths: ["app/src/lib/numberField*"], specs: ["number-field-scrub.spec.ts"] },
  {
    area: "Tiers & billing",
    paths: ["app/src/lib/tiers*", "app/src/lib/billing*", "app/src/lib/entitlement*", "app/src/components/SubscriptionButton*", "app/src/hooks/useEntitlement*"],
    specs: ["tier-pending-logged-out.spec.ts"],
  },
  // L3 areas: these specs also run in every L3 gate (full suite), listed so a
  // forced `--lane L2` on them still picks the right specs.
  {
    // Photoshop .psd, built in (docs/22-Native-PSD-Plan.md). lib/layered is
    // the bridge it shares with format plugins, so plugins.spec runs too.
    area: "PSD",
    paths: ["app/src/lib/psd/**", "app/src/lib/layered/**", "app/src/lib/projectFiles*"],
    specs: ["psd.spec.ts", "plugins.spec.ts"],
  },
  {
    area: "Undo & history",
    paths: [
      "app/src/hooks/useHistory*",
      "app/src/features/canvas/HistoryBranches*",
      "app/src/lib/historyForks*",
      "app/src/lib/undo*",
      "app/src/lib/commitSteps*",
      "src/history.rs",
      "src/ops.rs",
    ],
    specs: ["oplog-*.spec.ts", "redo-ctrl-y.spec.ts", "history-*.spec.ts", "text-placement-undo.spec.ts"],
  },
  {
    area: "Persistence",
    paths: ["app/src/lib/dexie/**", "app/src/lib/oplog*", "app/src/lib/editArchive*", "app/src/lib/editPersistence*", "src/capture.rs"],
    specs: [
      "*survives*.spec.ts",
      "history-save-state.spec.ts",
      "resume-image-loading.spec.ts",
      "oplog-canvas-restore.spec.ts",
      "state-v4-audit.spec.ts",
    ],
  },
];

/** L2 changes with no narrower mapping still prove pixels end to end. */
export const ENGINE_BASELINE_SPECS = [
  "brush-color-exact.spec.ts",
  "export-matches-canvas.spec.ts",
  "oplog-canvas-restore.spec.ts",
];

/** Run by every L1+ gate. */
export const SMOKE_SPEC = "smoke.spec.ts";

/** Specs that measure time or memory: the `serial` Playwright project. */
// One worker, their own pass (playwright.config.ts reads this list). A spec
// belongs here when it MEASURES wall-clock time or memory that other workers'
// load would skew, or when it uses a machine-wide resource that two workers
// would share.
export const SERIAL_SPECS = [
  "annotation-performance.spec.ts", // records frame timings
  "find-duplicates.spec.ts", // 200 decodes inside a 1 s budget
  "batch-crop-full-res.spec.ts", // peak memory deltas
  "topbar-sides.spec.ts", // samples the first frames of a panel close
  "gallery-skeleton-region.spec.ts", // a 150 ms decode must beat the 300 ms skeleton grace
  // Real WebRTC between two contexts on host candidates: two handshakes on one
  // machine at once interfere (12-04: 4 of 30 "unreachable" on 3 workers,
  // 30 of 30 connected on 1).
  "pair-connection.spec.ts",
  "pair-send.spec.ts",
  "phone-no-engine.spec.ts",
];

// Tiny glob → RegExp: `**` any depth, `*` within a segment, `{a,b}` alternation.
const cache = new Map();
export function globRe(glob) {
  let re = cache.get(glob);
  if (re) return re;
  let src = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      const slash = glob[i + 2] === "/";
      src += slash ? "(?:.*/)?" : ".*";
      i += slash ? 2 : 1;
    } else if (c === "*") src += "[^/]*";
    else if (c === "?") src += "[^/]";
    else if (c === "{") {
      const end = glob.indexOf("}", i);
      src += `(?:${glob.slice(i + 1, end).split(",").map((s) => s.replace(/[.+^$()|[\]\\]/g, "\\$&")).join("|")})`;
      i = end;
    } else src += c.replace(/[.+^$()|[\]\\]/g, "\\$&");
  }
  re = new RegExp(`^${src}$`);
  cache.set(glob, re);
  return re;
}
export const matches = (path, globs) => globs.some((g) => globRe(g).test(path));
