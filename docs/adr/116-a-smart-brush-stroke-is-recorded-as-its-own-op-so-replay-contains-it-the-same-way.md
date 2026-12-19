# ADR-116: A Smart Brush stroke is recorded as its own op, so replay contains it the same way
Date: 2026-12-12   Status: **Accepted** 2026-12-17, Chris (`feat/smart-stroke-replay`; #610 merged 12-13 and reverted the same night; to be re-applied in its own release)   Relates to: ADR-006 (op-log persistence), ADR-016 (the Canvas is metadata), ADR-070 (one op-log bump per release, append-only), ADR-103 (the coverage check), ADR-114 (v18)

## Context

The Smart Brush (a Beta behind `ih_smart_edge`) stops paint at strong edges.
Live, `paint_begin` builds an edge cost map once per stroke from the engine's
**composite** (`composite_cache`: the Canvas fill under the photo, the photo,
its annotations), and every dab runs a region-grow that rolls back coverage the
paint could not reach from the dab center without crossing a wall.

The op log recorded that stroke as a plain `Op::Stroke` (color, radius,
hardness, opacity, erase). Nothing said the Smart Brush was on. Replay calls the
plain `dab_coverage`, so it drew a Regular Brush stroke: one that **spills past
the edges the live stroke stopped at** (PARKING_LOT 12-03-2026; pinned by the
`#[ignore]`d `i8_a_replayed_smart_stroke_is_the_painted_stroke`).

What that cost a user, measured tonight on master `4f1ae868` (v9.98):

| After one Smart stroke | Master |
|---|---|
| The log's composite vs the engine's | Differ (the log's stroke spills) |
| The next save (ADR-103 coverage check) | Coverage 0: the log is **retired**; the photo saves to the working copy only |
| Reload | Opens from the working copy, flattened: no op-log undo across the reload |
| Op-log undo in the session | The sync check fails, the log breaks, snapshot undo takes over |

So the spill was mostly caught before a user could see it, and the price was
the op log itself: one Smart stroke and the photo's cross-reload history is
gone. `e2e/smart-stroke-survives-reload.spec.ts` is red on master for exactly
that ("the op log is saved, fresh, at the stroke": never).

## Decision

**A Smart Brush stroke records as its own, appended op, `Op::SmartStroke`, and
replay recomputes its edges from the document as it stood before the stroke.**

| | |
|---|---|
| The new variant | `Op::SmartStroke { points, brush, strength: u8, canvas: Option<CanvasParams> }`, **index 30**, appended after `ShapeStrokeAlpha`. `Op::Stroke` is unchanged and still records every Regular Brush stroke |
| What it carries | Everything `Stroke` has; the **strength** the Smart Brush ran at; the **Canvas** fill it was painted over |
| What it does not carry | The edge map. Replay is in order, so the document before this op IS the document the live brush read; the map is recomputed from its composite (`Document::composite_flat`, which ADR-103's check already holds byte-identical to `composite_cache`) |
| One kernel, two callers | `paint::smart_edge_cost` (Sobel + cost map) and `paint::smart_dab_coverage` (snapshot, stamp, roll back) are the live brush's code, moved into functions that `accumulate_dab`, `paint_begin` and `ops::apply_stroke` all call. Live painting is byte-for-byte what it was (the I1–I7 invariants and `brush-color-exact` pass unchanged) |
| Erase | The Smart Brush contains the Eraser too (same `accumulate_dab`), so a Smart erase also records `SmartStroke` (`brush.erase`) |
| Op log | **v18 → v19**, one bump. `decode_op` accepts `2..=19`; the annotation tuple gains no element |

### Why the Canvas rides in the op

The edges are read from the **composite**, not the layer's pixels. The plan
for tonight said "the layer's pixels"; the code says composite, and it matters:
at the photo's border the edge is photo against **Canvas fill**. The log keeps
the Canvas as unversioned metadata (ADR-016: a recolor is not an op, and the
log's base, keyframes and live document all take today's fill). Replaying a
Smart stroke over today's fill would read a different edge there than the one
it was painted against. So the op carries the `CanvasParams` (12 bytes) and
replay swaps them in for the one composite it reads.
`a_canvas_recolor_after_a_smart_stroke_does_not_move_its_edges` is the proof,
and it has teeth: replaying over today's Canvas leaves **5,298** pixels wrong.

### Why recompute, not store

An edge map is 2 bytes a pixel: 6.4 MB for a 2048×1536 photo, per stroke. A
log of fifty Smart strokes would outweigh the photo many times over. Recomputing
is deterministic because its input is: the composite is pinned byte-identical
by the sync check, and `edges.rs` is integer-only (no float, no SIMD path), so
the same pixels give the same map in every build.

### Determinism, measured

| Check | Result |
|---|---|
| Live vs replayed, Brush and Eraser, Canvas + Photo document, across and along a hard edge | **Byte-identical** (`tests/oplog_v19_smart_stroke.rs`, `i8_…`) |
| Same, 2068×1556, ten 60 px Smart strokes (release) | **Byte-identical** |
| Two replays of the same log | Identical |
| In Chromium (production build): Smart stroke → reload → engine readback | **0** pixels differ; undo/redo after the reload stay on the op log |

### Cost

| 2068×1556, ten 60 px strokes, native release | Regular | Smart |
|---|---|---|
| Live (unchanged by this ADR) | 1.43 s | 2.75 s |
| Restore (replay from op 0) | 1.50 s | **3.84 s** |

About **+230 ms per Smart stroke** on a restore, the price of one composite and
one edge map. Keyframes every 50 ops bound it for undo. Smart is a Beta, and
Regular strokes pay nothing. Engine: **1,038,087 → 1,040,303 B (+2,216)**.

## Rollback (ADR-070)

| Check | Result |
|---|---|
| Append-only | `Op::Stroke` re-encodes to v18's payload byte for byte (`v18-strokes`, real bytes master `4f1ae868` wrote, replays to its writer's composite hash `0x24481bd2a1978422`; the v18 color-alpha fixture likewise). Every older variant keeps its index (`op_variant_indices_are_append_only`) |
| One bump | v19 only; it takes the next number, ADR-070's rule |
| v9.98 meets a v19 log | `UnsupportedVersion(19)` → `oplog_restore` false → `restoreOplog` "failed" → the working copy |
| The drill (`e2e/archive/rollback-drill-v19.spec.ts`, both builds on ONE origin) | **Green.** This build: a Smart stroke and a Regular one, a fresh v19 log. v9.98, same IndexedDB: opens **with the edit, byte for byte**, its undo steps flattened, no page error; reopened, the same. **Cloud copy only** (the archive, no log): opens with the edit |
| ⚠️ Found by the drill | v9.98 writes **no byte** of the v19 log, but it marks it **retired** (`stale`), its standing answer to a log it could not restore. So a **roll forward** opens from the working copy too (green in the drill: the edit is there, flattened), and cross-reload undo history for that photo restarts from there. A new edit in v9.98 is saved in the working copy and reopens; the retired v19 bytes stay on disk, never restored |

No data is lost in any leg. What a rollback (and the roll forward after it)
costs a user who painted with the Smart Brush is the op-log history of the
photos they opened in between: the same price v18 → v17 had.

## What does not change

- Live painting: the Smart dab is the same code, moved into a function.
- `ih_smart_edge` stays a Beta; who can see the Smart Brush is unchanged.
- Regular Brush and Eraser strokes record `Op::Stroke`, exactly as v18 did.
- No Dexie migration, no archive change, no JS change.

## Consequences

- One Smart stroke no longer costs a photo its op log; reload and op-log undo
  replay it contained.
- v19 is its own release (ADR-070): merge it alone, not with another bump.
- A rollback past v19 retires the op logs of photos opened in between (above).
- A mid-stroke Smart Brush toggle would record the stroke by its state at
  `paint_up`; nothing in the UI can do that, and if anything ever did, the
  sync check would retire the log rather than replay a wrong stroke.

## Rejected

| Option | Why not |
|---|---|
| A flag on `Op::Stroke` | Changes an existing variant's wire layout: every v2–v18 `Stroke` on disk would mis-decode. ADR-070 forbids it |
| Store the edge map | 6.4 MB a stroke at 2048×1536 (above) |
| Read today's Canvas on replay | Wrong at the photo's border after a recolor (5,298 px in the test) |
| Record Smart strokes as pixel snapshots | Breaks the op-log model (no replay, no cheap undo) for the one brush that needs it |

## Pre-mortem warning sign

A replay that builds a Smart edge map from anything but
`paint::smart_edge_cost(doc.composite_flat())`, or a live path that stops
calling `paint::smart_dab_coverage`.

## Decision record, 2026-12-17

Chris accepted this on 2026-12-16 (Decisions page): re-apply #610 in its own
release, so op log v19 ships alone. His note: *"Accept but I might need to
revisit later — haven't been a fan of this tool."* A later rethink of the Smart
Brush itself does not undo this record: `Op::SmartStroke` stays decodable
(ADR-070, append-only) even if the Beta is removed.
