# Feature flags: the inventory (12-05-2026, v9.90)

Every runtime flag in `app/src/lib/featureFlags.ts` (`FEATURE_FLAGS`, 15 rows on that
day, 17 since: see [Added since](#added-since)),
what turning it away from its default costs, which tests drive that path, and
who can flip it. Then a proposal for the three core kill switches. **Nothing
is retired here**; this is the evidence for deciding.

Two shapes (the registry's own header):

- **kill**: default ON, `"0"` turns it off. Shipped, load-bearing.
- **optin**: default OFF, `"1"` turns it on. Not trusted yet.

## How it was counted

- **Default since**: `git log -S'<key>'` and the predicate's history; a flip is
  the predicate going from `=== "1"` to `!== "0"`.
- **Off-path lines**: code lines (no blanks or comment-only lines, no tests)
  that run only on the NON-default path: a kill switch's fallback, an opt-in's
  feature. Rust counted where the flag gates a Rust path.
- **Test time**: the last full gate run on `b8f6072` (`.cache/gate/e2e-full.json`
  and `e2e-full-serial.json`, marked [serial]). Unit and cargo tests are not
  timed per test (the gate keeps lane totals only: vitest 54.8 s, cargo 30.3 s).
- "Forces it" means the test sets the NON-default value. Setting a kill switch
  to `"1"` or removing it forces nothing.

## Who can flip a flag

| Route | Reaches |
|---|---|
| **Settings › Feature Flags** (every user, no gate) | every row: **Disable** on a kill switch, **Enable** on an opt-in (`FeatureFlagsPanel.tsx`, since `98d06a44`, 10-14) |
| **Settings › Beta**, or an invite link `?beta=<id>` | the 9 opt-ins, all of which carry a `beta` block (`lib/beta.ts`) |
| DevTools → localStorage | everything |

Every change needs a reload. (The registry header said kill switches have no
Settings UI on purpose. That stopped being true when the panel moved from
Diagnostics to Settings on 10-14; the header is corrected alongside this doc.)

## The 15

| Key | Kind | Default since | Off-path lines | Tests forcing it | Their e2e time | Flipped by |
|---|---|---|---|---|---|---|
| `ih_oplog_undo` | kill | 07-17 `035db9e7` (v7.36, flip; opt-in from 07-11). ⚠️ Only really on in ordinary sessions since 10-13 `d4c59446` (v9.29), see below | **0 unique**: off skips `try_oplog_*` in `src/lib.rs` `undo()`/`redo()` and takes snapshot undo, which is the permanent fallback anyway (ADR-013) | unit `tilesFlush.oplogUndo.test.ts` (2). **No e2e** | 0 | nobody in normal use; Feature Flags / DevTools |
| `ih_oplog_persist` | kill | 07-17 `035db9e7` (v7.36; opt-in from 07-11) | **0 unique**, 3 early returns (`useEngineCore.ts:647`, `oplogPersistence.ts:456, :772`). Off = the working-copy archive, which serves every failed restore anyway | **none**. Six unit files set `"1"` (an opt-in-era leftover); the e2e sets the default only | 0 | nobody in normal use; Feature Flags / DevTools |
| `ih_engine_worker` | kill | 08-13 `8c09159b` (v8.32, flip; opt-in from 08-08) | **~42 TS** in `lib/engine/port.ts` (local branches of `createLiveEngine`, `blitLiveEngine`, clear/size/preview), plus the `canvasSurfaceKey` remount that exists so the flag can flip | unit `createLiveEngine.test.ts` (4), `canvasSurfaceKey.contract.test.ts` (5). The one e2e that sets `"0"` (`annotation-performance`) is skipped unless `ANNOTATION_BROWSER_BENCH=1` | 0 (skipped) | nobody in normal use; Feature Flags / DevTools |
| `ih_patchmatch` | kill | 07-24 `30d0dcc0` (v7.46, flip) | ~10 TS ("Coming Soon" / "Not available" branches) | e2e `canvas-context-menu-create.spec.ts:201` "Magic Eraser: with PatchMatch switched off…" | 3.6 s | nobody in normal use; Feature Flags / DevTools |
| `ih_selection_bool` | kill | 07-23 `4b475bbe` (v7.44, flip) | 1 TS (`selectionBool.ts:46`) | unit `selectionBool.test.ts` (3) | unit | nobody in normal use; Feature Flags / DevTools |
| `ih_upload_retry` | kill | 08-05 `532c5eb1` (born a kill switch, v7.68) | 0 (drops one conjunct, `useEditPersistence.ts:275`) | incidental: `useEditPersistence.abort.test.ts` mocks it off for abort tests | unit | nobody in normal use; Feature Flags / DevTools |
| `ih_mcp_connector` | optin | 10-29 `c22dc2cf` | ~117 TS (`ConnectionsPane.tsx` + tab entry) | unit `ConnectionsPane.test.tsx` (9 of 10 run on) | 0 | Beta `?beta=mcp-connector` |
| `ih_share_trash` | optin | 11-04 `f43debb5` | ~58 TS (`ShareTrash.tsx`, `SharedPane.tsx` branches) | unit `SharedPane.test.ts` (2) | 0 | Beta `?beta=trash` |
| `ih_transfer` | optin | 11-05 `bb656596` | ~667 TS (`features/transfer/`) | unit `TransferUi.test.tsx` (10); e2e `phone-no-engine.spec.ts:170` | 1.7 s [serial] | Beta `?beta=transfer` |
| `ih_pair` | optin | 11-18 `55a47d64` | ~163 TS directly gated (`PairDialog`, `PairButton`); ~2,115 in `features/pair/` reachable only through it on a computer (the phone side runs without the key) | e2e `pair-connection` (2), `pair-send` (4), `phone-no-engine.spec.ts:191` | 46.1 s [serial] | Beta `?beta=pair` |
| `ih_smart_edge` | optin | 07-13 `94002786` (Beta since 09-22) | ~110 (TS 26 in `PaintSettings.tsx`; Rust ~84 in `src/paint.rs`) | e2e `brush-color-exact.spec.ts` C1 × 4; unit `beta.test.ts`, `BetaPane.test.ts`; Rust smart-brush tests | 56.1 s | Beta `?beta=smart-brush` |
| `ih_exif_rust` | optin | 10-05 `7e0c323f` | ~693 (Rust `src/exif.rs` 639; TS 54) | e2e `beta-switches.spec.ts` (2), `camera-info.spec.ts:113`; unit `exif/rust.test.ts` | 14.2 s | Beta `?beta=exif-rust` |
| `ih_web_budget` | optin | 10-05 `7e0c323f` | ~1 live line (`webPerf.ts:52`). ⚠️ its other reader, `getWebPerfMetrics`, has no production caller (grep only) | e2e `beta-switches.spec.ts` (2); unit `webPerf.beta.test.ts` | 8.0 s | Beta `?beta=pagespeed-budget` |
| `ih_history_forks` | optin | 10-06 `d5a5783c` | ~291 (Rust `src/history.rs` ~189; TS ~102) | e2e `history-forks.spec.ts` (3); unit `historyForks.test.ts`; Rust branch tests | 16.7 s | Beta `?beta=history-forks` |
| `ih_webgpu` | optin | 08-04 `9356efcf` (Beta since 09-22) | ~595 TS (GPU blur, self-test, reference). ⚠️ `main.tsx:56` also gates `installContentAudit()`, an IndexedDB audit unrelated to the GPU | unit `beta.test.ts`, `BetaPane.test.ts`; no e2e | 0 | Beta `?beta=gpu-blur` |

### Added since

Not in the counts below.

| Key | Kind | Added | Tests forcing it | Flipped by |
|---|---|---|---|---|
| `ih_heic_import` | optin | after this count | not counted | Beta `?beta=heic-import` |
| `ih_service_worker` | optin | 2027-01-02 ([ADR-130](adr/130-the-service-worker-ships-behind-a-switch-and-a-new-build-takes-over-when-nothing-is-open.md)) | `e2e/sw/` (its own harness, three builds) | Beta `?beta=service-worker`; a `VITE_ENABLE_SW=kill` build overrules it for everyone |

**e2e that forces a non-default path: ~143 s of the run.** Opt-ins ~140 s
(smart_edge 56, pair 46, history_forks 17, exif_rust 14, web_budget 8,
transfer 2). Kill switches **3.6 s, all of it PatchMatch. The core three: 0.**

### What the table turned up

1. **No browser test runs the off path of any of the core three.**
   `e2e/oplog-canvas-restore.spec.ts` still treats the op-log keys as opt-ins:
   its "flags OFF" arm removes the keys, which since 07-17 means ON, so its A/B
   compares the default with itself. It also still sets `ih_tiles_flush`, a key
   retired on 10-14.
2. **`ih_oplog_undo` was effectively off for about five weeks.** From
   `42385845` (09-09) until `d4c59446` (10-13, v9.29) the switch was pushed to the
   engine only while the Diagnostics window was open; the engine's own default
   is off (`src/lib.rs`, `oplog_use_for_undo: false`). So ordinary sessions ran
   snapshot undo, the kill-switch path, and nobody noticed for five weeks.
3. Stale references to the retired `ih_tiles_flush`: `port.ts`,
   `oplogPersistence.ts`, `smartEdge.ts`, `canvasSurfaceKey.contract.test.ts`,
   `docs/02-Architecture.md`, `e2e/oplog-canvas-restore.spec.ts`.

## Proposal: the core three

None of the three has ever been turned off to get someone out of trouble: every
`=0` after each flip in the history and docs is a QA comparison arm or test-data
isolation. Precedent: `ih_tiles_flush`, flipped in the same v7.36 commit under
the same ADR-017 pre-mortem, was retired on 10-14 (`98d06a44`) without trouble.

| Flag | On for | Retiring removes | Recommendation |
|---|---|---|---|
| `ih_oplog_undo` | 141 days nominally, **53 days really** (since v9.29) | the predicate, its push and one conjunct (`tilesFlush.ts`, `useUndoDepth.ts:95`). **No undo code**: snapshot undo is ADR-013's permanent fallback. The engine default would flip to on in Rust | **Retire from 01-11-2027**, 90 real days after v9.29, if no incident. Before that, give the op-log restore spec a real off arm |
| `ih_oplog_persist` | 141 days | 3 early returns, the predicate and the `USE_OPLOG_PERSISTENCE` build constant. The working-copy fallback stays (every failed restore uses it) | **Retire with oplog_undo, from 01-11-2027**. ADR-017 asks for "real mileage" without defining it: propose **90 days on, no persistence incident, and ADR-112's saved steps shipped**, and write that into ADR-017 when retiring |
| `ih_engine_worker` | 114 days | ~42 TS lines, the `canvasSurfaceKey` remount and two contract tests' worth of policing; ADR-024-F1/F2 become moot | **Keep for now.** It is the only route to the main-thread engine, and there is no capability check: a browser where the worker fails to start gets an error, not a fallback (`createLiveEngine` rethrows). Retire only after deciding what a worker failure does (fall back, or say so), and after ADR-024's open item (the cloud path behind the worker) has been driven once |

Whoever flips: **Chris**, by a PR that removes the flag's row here, its
predicate and its tests together, with the gate's L3 run.
