// ESLint flat config. Named `.mjs` because the workspace root package.json has
// no `"type": "module"` — as `eslint.config.js` this file would be read as CJS
// and die on the imports below.
//
// Scope: correctness only. No formatting or style rules — those are noise here
// and nothing in this repo formats via ESLint.
//
// Deliberately NOT enabled yet (each is its own decision, not a side effect of
// getting a linter running):
//   - Entropy/drift rules beyond `max-lines` (which is now ON — see the
//     ratchet block at the bottom; the baseline it was waiting for is
//     docs/Entropy-Refactor-Plan.md).
//   - The React Compiler rule set that ships in eslint-plugin-react-hooks v7's
//     `recommended` (17 rules, 14 of them `error` — purity, immutability,
//     set-state-in-effect, preserve-manual-memoization, …). Real correctness
//     rules, but a large new surface on code that has never been linted. The
//     two classic hook rules below are the historical "recommended" and are
//     what this gate starts from.
//   - Type-aware linting (`recommendedTypeChecked`). Needs a TS program per
//     lint run; slower, and a much bigger initial wave.

import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import globals from "globals";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "pkg/**", // wasm-pack output
      "target/**", // cargo output
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "**/*.d.ts", // declaration files, incl. the hand-synced stamp_tool.d.ts
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ["app/src/**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      // The codebase already marks deliberately-unused bindings with a leading
      // underscore (`_settings`, `_onChange`, a `_dropped` rest-omit). Honour
      // that existing convention rather than making it rewrite itself.
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],

      // The two classic hook rules. `rules-of-hooks` is a hard error because a
      // conditional hook is always a bug; `exhaustive-deps` is a warning
      // because its autofix can change behavior and each case wants a human.
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",

      // Two rules ADOPTED from the React Compiler set — see ADR-020. Both are
      // at zero violations as of this commit, so they gate against regression
      // rather than describing a backlog.
      //   static-components: a component defined during render remounts on
      //     every parent render, silently resetting its own state.
      //   purity: randomness/clock reads during render make output depend on
      //     WHEN React chose to render, which is not something a caller controls.
      // The rest of the set stays off: `refs` (31 open, held pending a
      // useLatestRef/useEffectEvent migration) and `set-state-in-effect`
      // (18 open, 15 of which are correct code that would need suppressions).
      "react-hooks/static-components": "error",
      "react-hooks/purity": "error",

      // Vite HMR: a module mixing component and non-component exports silently
      // breaks fast refresh for that file.
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
    },
  },

  {
    // Vitest specs are excluded from app/tsconfig.json's `include`, so tsc
    // never sees them — no `noUnusedLocals`/`noUnusedParameters` there. ESLint
    // is the only checker that covers these files at all.
    files: ["app/src/**/*.test.{ts,tsx}"],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },

  {
    // ── Export paths: exhaustive-deps is an ERROR here, not a warning ───────
    //
    // Repo-wide, `react-hooks/exhaustive-deps` is a warning and there is a
    // backlog of ~59. That is deliberate (see CLAUDE.md) and this override is
    // NOT a step toward `--max-warnings 0`. It is scoped to the handful of
    // files where a stale closure does not merely re-render late — it writes
    // the wrong bytes to a file the user keeps.
    //
    // `useCanvasActions.handleExport` omitted `exportCanvasBackground` from
    // its dependency array while reading it in the body, so flipping Settings
    // → Layers and Canvas → "Photo only" and pressing Download immediately
    // gave you the PREVIOUS setting's output. Nothing failed, nothing warned
    // loudly, and the file looked plausible. The warning naming the exact
    // identifier had been sitting in the backlog the whole time.
    //
    // A warning among 59 warnings is not a check. In these files it fails.
    //
    // Scoped to two files on purpose. The rest of `app/src/app/session/` was
    // tried and reverted: it raises ~15 more, and nearly all of them are
    // zustand setters (`setPhotos`, `setHasBeenModified`) pulled out with
    // `useGalleryStore(s => s.setX)`. Those references are stable, so the
    // warnings are false here — but ESLint cannot know that, and "just add
    // them to the deps" changes memoization on the photo-switch path, which
    // is not a change to make without measuring. Widen this glob file by
    // file, each with its own reasoning, not in one sweep.
    files: ["app/src/app/session/useCanvasActions.ts", "app/src/hooks/useExport.ts"],
    rules: {
      "react-hooks/exhaustive-deps": "error",
    },
  },

  {
    // ⚠️ THREE CAPS MOVED UP ON 09-26-2026 BY A MERGE, NOT BY NEW SLOP.
  // Read this before concluding a baseline was raised to go green.
  //
  // This branch lowered these caps against the lib.rs/AppShell entropy work.
  // Master meanwhile landed v8.98's Refine, Night 3 and Night 4, which add
  // real lines to the same files. Merging the two stacks both, so the number
  // rises while the file is still smaller than what master permits — the same
  // shape scripts/guardrails.sh documents for librs-lines (4798 -> 4808).
  //
  // The test that matters is against the branch being merged INTO:
  //   AppShell.tsx        3716 merged  <  3718 master cap   ✅
  //   CanvasArea.tsx      2823 merged  <  2909 master cap   ✅
  //   contract test       1027 merged  —  master has no per-file ERROR cap
  //                                        for it at all, only the 900 warn
  // Every one is stricter than master. Lower them again when the extractions
  // in docs/14-AppShell-Refactor.md land.

  // ── THE max-lines RATCHET ──
    //
    // 900 lines is not a style opinion; it is the point past which every file
    // in this repo that crossed it kept going. AppShell went 3,314 -> 3,806
    // WHILE it was being dismantled, so accretion outpaced extraction for a
    // month without anything saying so out loud. This is the thing that says
    // so out loud.
    //
    // `warn`, not `error`, on purpose: the lint gate is errors-only, so a new
    // 901-line file must not block a push on the day it appears. It shows up
    // in the warning count instead, which is where this repo keeps its
    // backlog.
    //
    // The five overrides below are TODAY'S line counts, measured 2026-08-27,
    // not round numbers. That is what makes this a ratchet:
    //
    //   THE RULE — when an extraction lands, lower that file's number to its
    //   new size IN THE SAME COMMIT. These numbers only ever go down. Raising
    //   one is not a fix, it is the ratchet being unbolted.
    //
    // Any file NOT on this list that trips 900 is a new AppShell being born,
    // which is the entire point of the rule. Do not answer that by adding it
    // here.
    files: ["app/**/*.{ts,tsx}"],
    rules: {
      "max-lines": ["warn", { max: 900, skipBlankLines: false, skipComments: false }],
    },
  },

  // ── THE PINNED FILES ARE `error`, NOT `warn` (2026-09-26) ──
  //
  // The general 900 rule above stays a warning: a new 901-line file should
  // show up in the count, not block the push that created it. The pinned
  // giants are different. Their numbers are the ratchet, and `warn` let the
  // ratchet slip without anyone noticing: between 2026-08-27 and 2026-09-26
  // three of the five went OVER their caps (CanvasArea +116, useDrawingTools
  // +187, the contract test +121) and AppShell's cap sat 69 lines above the
  // file for a month — the exact "early warning sign" ADR-042's pre-mortem
  // named. A warning among 57 warnings is not a check (same lesson as the
  // exhaustive-deps block above). Here it fails.
  //
  // What that means in practice: a change that grows one of these files past
  // its cap fails `pnpm lint`, and the fix is to move something OUT of the
  // file in the same PR — never to raise the number. The caps below are the
  // measured sizes on 2026-09-26; docs/14-AppShell-Refactor.md is the plan
  // for driving them down.
  {
    // 3716 -> 3564: three extractions, measured. The effect brush (blur /
    // pixelate / redact) and the Download dialog's format logic each became a
    // session hook, and the brush-cursor radius became a pure function with a
    // test. The ratchet only ever goes DOWN; raise it and the file has won.
    // 3564 -> 3540 (ADR-075): the selection overlay's tool gate went, and the
    // ratchet follows the file down in the same commit.
    // 3540 -> 3539 (plugins, ADR-076): the plugin half of Download is a session
    // hook, and the SVG refusal toast moved into svgDownload.ts beside ORA's.
    // 3539 -> 3528 (shapes v9): the local shape-label table became the shared
    // `shapeKindLabel` (perspectiveTarget.ts), which also names the triangle.
    // 3528 -> 3396 (Plan C §3): Download All / ZIP moved to
    // app/session/useZipExport.ts on the async grammar.
    // 3396 -> 3392: the Reselect d-pad left with useDuplicatePad; the shape
    // action bar mounts as one line (app/session/useShapeActions.ts).
    // 3392 -> 3254 (#366): the Reselect pick handler moved to
    // app/session/useReselectPick.ts, which also retargets Perspective.
    // 3254 -> 3225 (Night 10-22): Reselect's text delete moved to the Text
    // tool (`deleteAnnotation`, which also takes a callout's pin and leader).
    // 3225 -> 3151 (Night 10-27, tier pending): the Clerk mode watcher and the
    // "who you are" block moved to app/session/useUserMode.ts, and the two
    // copies of the gallery cap message became one in tierPending.ts.
    // 3151 -> 3128 (text stroke): the two copies of the canvas's text-settings
    // object became one `textOverlaySettings(toolSettings)` (lib/textOverlaySettings.ts).
    // 3128 -> 3112 (Batch Masonry, 11-07-2026): the Batch grid's container
    // and hero styles moved to features/canvas/batchLayout.ts.
    // 3112 -> 3093 (fill-first shapes, 11-19-2026): the two copies of the
    // edit overlay's nine `drawSettings` fields became one call each to
    // features/canvas/shapeDrawSettings.ts, which now picks them by kind.
    // 3093 -> 3008 (canvas menus, Night 1): the canvas context menu moved to
    // features/canvas/canvasMenu, behind one CanvasContextMenu wrapper.
    // 3008 -> 3005 (dock Undo/Zoom, 12-09-2026): the top bar's seven Undo /
    // Redo / Zoom props became one `appWide` object, shared with the dock.
    // 3005 -> 3003 (.ihorse Night 2, 12-15-2026): the ORA-only download
    // branch became one layered-file helper, session/layeredDownload.ts.
    // 3003 -> 2970 (Export the ticked photos, 12-18-2026): opening Export and
    // its two ZIP downloads moved to session/useExportActions.ts.
    files: ["app/src/app/AppShell.tsx"],
    rules: { "max-lines": ["error", { max: 2970 }] },
  },
  {
    // 2950 -> 2909: the Perspective tool's canvas wiring moved out to
    // features/canvas/PerspectiveLayer.tsx (the hook, the quad overlay and the
    // new action bar).
    // 2909 -> 2802 (2026-09-26): the file had crept to 3025. The two cursor
    // glyphs + getCursorForSubTool moved to canvasCursor.ts, arrowGeometry +
    // sloppyShapePath to shapeOverlayPath.ts — pure functions, no React.
    // 2823 -> 2665 (#279): the paste-placement bounding box (drag + SVG, now with
    // a rotate knob) moved out to features/canvas/PastePlacementOverlay.tsx.
    // 2665 -> 2166 (shapes v9): the Shapes edit overlay (preview, bbox,
    // move/resize/rotate handles, and its drag state) moved out to
    // features/canvas/ShapeEditOverlay.tsx when rotation landed. It imports the
    // shared helpers above rather than keeping a second copy.
    // 2166 -> 2141 (text stroke): the inline `textSettings` prop type moved to
    // lib/textOverlaySettings.ts, beside the stroke's CSS preview.
    // 2141 -> 2106 (stamps, ADR-109): the bubble tail's geometry moved to
    // lib/bubbleTail.ts and the box border's preview is its own component,
    // features/canvas/TextBorderPreview.tsx.
    files: ["app/src/features/canvas/CanvasArea.tsx"],
    rules: { "max-lines": ["error", { max: 2106 }] },
  },
  {
    // 1428 -> 1276 (ticket 237, 11-15-2026): Batch › Rename moved out to
    // RenameBatchPanel.tsx when it gained the shared name tokens.
    // 1276 -> 714 (UI Refinement Day 5, 12-09-2026): Batch › Text moved out to
    // TextBatchPanel.tsx and the stamp placement math to batchStampMath.ts.
    files: ["app/src/features/tools/settings/BatchSettings.tsx"],
    rules: { "max-lines": ["error", { max: 714 }] },
  },
  {
    // 1173 -> 991 (2026-09-26): the file had crept to 1360. The shared types
    // and pure helpers (CropSelection, DrawEditState, ShapeMeta,
    // pendingShapeType, panelStylePatch) moved to lib/drawEditState.ts and
    // the Canvas2D rubber-band previews to lib/drawPreview.ts; the hook
    // re-exports the types so no importer changed.
    // 991 -> 976 (shapes v9): rotation and star points added ~25 lines, and the
    // reselect mapping (saved shape -> pending edit) moved to
    // drawEditState.editStateFromShape to pay for them and then some.
    // 976 -> 970 (fill for five shapes): the fillMode <-> fill_kind ladder that
    // commitEdit carried became drawEditState.FILL_MODE_KIND / FILL_KIND_MODE,
    // beside the shape-name tables it belongs with — and the inverse ladder in
    // editStateFromShape collapsed onto it too.
    // 970 -> 954 (the dropped-drag fix): presses now buffer their moves and
    // release while the engine answers them, in order (lib/pressQueue.ts).
    // The crop ratio fallback moved to lib/cropRatioFallback.ts and the crop
    // rubber band to drawPreview.drawCropPreview, which also folded the
    // free-rect math the move and up handlers each carried into one
    // `freeCropRect`.
    files: ["app/src/hooks/useDrawingTools.ts"],
    rules: { "max-lines": ["error", { max: 954 }] },
  },
  {
    // A test file, not a god object — it is long because it enumerates 166
    // engine call sites. Pinned so it cannot drift upward unnoticed either.
    // Held at 1015 on 2026-09-26 after creeping to 1136: the file walker the
    // three source-scanning contract tests each carried went to
    // contractScan.ts, the audit loader to engineCallGate.ts, and the two
    // port-seam properties to enginePortSeam.contract.test.ts.
    files: ["app/src/lib/engine/engineAsyncMigration.contract.test.ts"],
    rules: { "max-lines": ["error", { max: 1027 }] },
  },

  {
    // This config file itself: ESM running under Node.
    files: ["eslint.config.mjs"],
    languageOptions: {
      sourceType: "module",
      globals: { ...globals.node },
    },
  },

  {
    // The marketing site's own source. Linted from 11-25-2026; before that the
    // gate stopped at `marketing/scripts`. Same correctness floor as the app:
    // the underscore convention, the two classic hook rules. The app's React
    // Compiler rules are not adopted here; that is its own decision.
    files: ["marketing/src/**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser },
    },
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },

  {
    // The marketing generator scripts (trail data, sitemap dates, prerender,
    // OG images) and their node:test specs. Plain ESM under Node, run by hand
    // or by `pnpm -C marketing build`. Before this block nothing linted them:
    // the gate was `eslint app/src`, and run directly every file drowned in
    // `no-undef` for console/process/Buffer/URL because no block gave them
    // Node's globals.
    files: ["marketing/scripts/**/*.mjs"],
    languageOptions: {
      sourceType: "module",
      globals: { ...globals.node },
    },
  },

  {
    // gen-og-images.mjs drives headless Chromium, and the arrow functions it
    // hands to `page.evaluate` run IN THE PAGE, not in Node: they wait on
    // `document.fonts.load` and two `requestAnimationFrame` ticks. Those two
    // names are declared here and nothing else from the browser is, so a stray
    // `window` in the Node half of the script still fails `no-undef`.
    // Not `globals.browser`: that would hide every browser global the script
    // has no business touching outside an evaluate body.
    files: ["marketing/scripts/gen-og-images.mjs"],
    languageOptions: {
      globals: { document: "readonly", requestAnimationFrame: "readonly" },
    },
  },

  {
    // gen-mermaid-pdf.mjs, the same split: its `page.evaluate` body runs in the
    // page, where mermaid lives on `window`, the overlap checks read
    // `getComputedStyle` and compare paint order with `Node`. Those four, and
    // nothing else from the browser.
    files: ["marketing/scripts/gen-mermaid-pdf.mjs"],
    languageOptions: {
      globals: { document: "readonly", window: "readonly", getComputedStyle: "readonly", Node: "readonly" },
    },
  },
);
