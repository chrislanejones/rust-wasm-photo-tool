//! Operation log — a serializable, replayable history of edits over a
//! single-layer document.
//!
//! Feature-gated behind `tiles`, which the shipped wasm is built with
//! (`scripts/build-wasm.sh`; ADR-017). The log
//! is the source of truth for undo/redo and content-addressed persistence:
//! every edit is an [`Op`], appended in order, with periodic keyframe
//! snapshots so replay does not have to start from scratch.
//!
//! ## The document model
//! The log replays over a [`Document`]: the layer's PIXEL buffer (as a
//! [`TileBuffer`]) plus the live text/shape annotation lists — the same
//! split the engine itself keeps (`Layer.buf` + `Layer.text_annotations` /
//! `shape_annotations`). Pixel ops (stroke, blur, fill, crop, levels, move)
//! mutate the pixels; annotation ops mutate the lists. This is what makes
//! `TextEdit` / `TextRemove` replayable — a bake-on-add model could never
//! undo a remove. The user-visible canvas is [`Document::composite`], which
//! renders annotations over pixels through the SAME `render_shape_into` /
//! `build_annotation_tile` / `paste_region` code the live compositor uses.
//!
//! ## Apply fidelity
//! Every implemented op calls the engine's own kernel, not a re-derivation:
//! - `Stroke` → `paint::dab_coverage` + `paint::segment_dab_centers` +
//!   `paint::composite_stroke_bbox` (the live brush delegates to the same
//!   three functions).
//! - `Blur` → `filters::gaussian_blur_region` with the same
//!   `build_gaussian_kernel` the live blur-brush uses; `points` are the
//!   exact dab centers in stamp order (blur dabs are order-dependent).
//! - `Crop` → `transform::crop` + the same annotation-offset shift as
//!   `crop_in_place`.
//! - `LayerMove` → `transform::translate` + the same annotation shift as
//!   `translate_active_layer`.
//! - Text/shape ops are list mutations of the same parameter sets the
//!   engine stores.
//!
//! ## The Canvas is not content (ADR-016)
//! [`Document::pixels`] is the document's ONE **content** layer. The artboard
//! fill — the Canvas — is carried as [`CanvasParams`] metadata instead: ops
//! never touch it, but [`Document::composite_flat`] renders it underneath, so
//! the log's composite still matches what the user sees. That is what puts the
//! DEFAULT (Canvas + Photo) document inside the log's single-layer scope; a
//! genuinely multi-layer document (two or more content layers) remains out of
//! scope, exactly as before.
//!
//! ## Serialization
//! Each op serializes as `[format-version byte] ++ postcard(op)`. A bumped
//! version is rejected cleanly by [`decode_op`], so old logs never silently
//! mis-decode against a newer schema. Version **2** = the Canvas-metadata
//! schema (see [`OP_FORMAT_VERSION`]); version 1 was the parity schema.

use crate::tiles::TileBuffer;
use serde::{Deserialize, Serialize};

/// Leading byte on every encoded op. Bump when the schema changes
/// incompatibly.
///
/// **2** — ADR-016: the base/keyframe blob gained the Canvas metadata
/// (`encode_annotations` now serializes `(texts, shapes, canvas)`), and the
/// persisted pixel plane is now the CONTENT layer alone rather than the whole
/// document. A v1 log decoded under v2 rules would restore a Canvas document
/// with no fill and a pixel plane that means something subtly different — so v1
/// is REJECTED, not migrated. Safe: op-log persistence ships behind
/// `ih_oplog_persist` (OFF), the log is derived state, and a rejected restore
/// falls back to the snapshot/archive path with the image intact.
///
/// **3** — v8.40, text reflow: text annotations gained a `wrap_width`. Unlike
/// the v1→v2 step this is **MIGRATED, NOT REJECTED**, and the whole shape of
/// the change is chosen to make that possible:
///
///   * Every pre-existing [`Op`] variant and every existing struct keeps its
///     exact v2 byte layout. The wrap width rides in an APPENDED variant
///     ([`Op::TextWrap`]) — postcard indexes enum variants positionally, so
///     appending cannot disturb the ones already on disk. `decode_op`
///     therefore accepts v2 and v3 bytes through the same code path, with no
///     frozen mirror of the enum to transcribe (and get subtly wrong).
///   * `encode_annotations` gained a trailing tuple element, so v3 blobs are
///     a strict prefix-extension of v2 ones. `decode_annotations` tries the
///     4-tuple and falls back to the 3-tuple, defaulting the wrap widths.
///
/// ⚠️ That claim is not decoration — `v2_blobs_still_decode_under_v3` and
/// `v2_op_bytes_still_decode_under_v3` pin it. `ih_oplog_persist` now ships
/// **ON** (`USE_OPLOG_PERSISTENCE = true`), so a rejected log would have cost
/// every user their cross-reload undo history; that is why this step migrates
/// instead of rejecting.
///
/// **4** — v8.41, the text box's second axis: text annotations gained a
/// `box_height` to go with the `wrap_width`. Built to the v3 recipe, clause
/// for clause, because the recipe is what makes the step migratable:
///
///   * `box_height` is `#[serde(skip)]` on [`TextParams`], so the struct's
///     wire layout is still byte-identical to v2's.
///   * The height rides in an APPENDED variant ([`Op::TextBoxHeight`]), placed
///     after `TextWrap` so no existing variant is renumbered.
///   * `encode_annotations` gained a FIFTH tuple element, keeping v4 blobs a
///     strict prefix-extension of v3 ones (which are one of v2's).
///     `decode_annotations` tries 5, then 4, then 3 elements.
///
/// So v2, v3 and v4 all decode through one path, and a v2 or v3 document
/// simply comes back with `box_height == 0` — "size the box to the text",
/// which is exactly what it meant. Pinned by `v3_blobs_still_decode_under_v4`
/// and `v2_blobs_still_decode_under_v3` (unchanged, and still passing under
/// v4 — that it did not need editing IS the prefix-extension property).
///
/// v5 (v8.42, the Perspective tool) is the same move a third time: two more
/// APPENDED `Op` variants (`TextPerspective`, `PerspectiveWarp`) and a sixth
/// trailing element on the annotation tuple carrying the per-text corner
/// quads. A v4 document decodes with every quad at the identity — "no
/// perspective", which is exactly what a v4 document meant. Pinned by
/// `v4_blobs_still_decode_under_v5`.
///
/// **6** — v8.76, the Perspective tool reaching SHAPES: the same move a fourth
/// time, for squares, circles and everything else `ShapeAnnotation` draws.
///
///   * `perspective` is `#[serde(skip)]` on [`ShapeParams`], so that struct's
///     wire layout is still byte-identical to v2's — which matters more here
///     than it did for text, because `ShapeAdd`/`ShapeEdit` payloads have been
///     persisted since v2 and a shifted byte would mis-decode every one of
///     them.
///   * The quad rides in an APPENDED variant ([`Op::ShapePerspective`]), after
///     `PerspectiveWarp`, so no existing variant is renumbered.
///   * `encode_annotations` gained a SEVENTH tuple element carrying the
///     per-shape quads, keeping v6 blobs a strict prefix-extension of v5 ones.
///
/// A v5 document decodes with every shape quad at the identity — "no
/// perspective", which is exactly what a v5 document meant. Pinned by
/// `v5_blobs_still_decode_under_v6` and `v5_op_bytes_still_decode_under_v6`.
///
/// **7** — v8.8x, shape stroke sloppiness: the same move a fifth time, so a
/// firm-rendered shape can be re-rendered sketchy and survive replay.
///
///   * `sloppiness` is `#[serde(skip)]` on [`ShapeParams`] — the wire layout
///     stays byte-identical to v6's, and the shape-add/edit payloads persisted
///     since v2 still decode. Its semantic default (0 = firm) equals the
///     skipped default, so no normalisation step is needed.
///   * The value rides in an APPENDED variant ([`Op::ShapeSloppiness`]), after
///     `ShapePerspective`, so no existing variant is renumbered.
///   * `encode_annotations` gained an EIGHTH tuple element carrying the
///     per-shape sloppiness, keeping v7 blobs a strict prefix-extension of v6.
///
/// A v6 document decodes with every shape firm — exactly what a v6 document
/// meant.
///
/// **8** — v8.8x, the font selector: text annotations gained a `font_id`
/// naming the typeface the engine rasterises them with. The recipe a SIXTH
/// time, clause for clause:
///
///   * `font_id` is `#[serde(skip)]` on [`TextParams`], so the struct's wire
///     layout is STILL byte-identical to v2's.
///   * The face rides in an APPENDED variant ([`Op::TextFont`]), after
///     `ShapeSloppiness`, so no existing variant is renumbered.
///   * `encode_annotations` gained a NINTH trailing element, keeping v8 blobs
///     a strict prefix-extension of v7 ones.
///
/// ⚠️ This step was WRITTEN as v6, on a branch that then sat unmerged while
/// v6 and v7 shipped for shapes. `TextFont` was moved to the END of the enum
/// on merge rather than left where the branch put it: the two shape variants
/// are on users' disks and `TextFont` never was, so the only renumbering that
/// costs anything is the one that did not happen.
///
/// A v7 document decodes with every `font_id` empty — the embedded Liberation
/// Sans, which is the only face that existed when it was written and therefore
/// exactly what it meant. Pinned by `v7_blobs_still_decode_under_v8`.
///
/// ⚠️ The skipped-field default and the semantic default AGREE here, unlike
/// the quad (see `default_quad_if_unset`). `String::default()` is `""`, and
/// `""` is defined by `fonts::DEFAULT_FONT_ID`'s contract to mean the embedded
/// face. That is why this step needs no promoting function — but it is a
/// property to check, not to assume, the next time a field is added.
///
/// ## v8.81 fixed a text-settings loss and DELIBERATELY DID NOT BUMP THIS
///
/// ADR-060. `Op::TextEdit` / `Op::ShapeEdit` used to REPLACE the annotation
/// they name, which reset the four `#[serde(skip)]` axes to their decode
/// defaults — so the typeface and the box a user set were erased by the next
/// edit, and only on reload, because only replay runs `apply`. Applying those
/// two ops now MERGES (see `TextParams::carry_skipped_from`).
///
/// **No version number was taken, and that is the decision, not an oversight.**
/// A bump is for a change in what the BYTES are; this is a change in what the
/// engine does with bytes it was already reading, and the wire layout is
/// untouched — a v8 writer and this reader still agree frame for frame. Taking
/// a number here would have cost every existing log (`decode_op` accepts
/// `2..=OP_FORMAT_VERSION`, so v9 bytes are unreadable by every shipped build,
/// and PR #187 needs v9 for a change that genuinely IS new bytes).
///
/// The honest cost is that v8 bytes now replay differently than they did under
/// v8.80. That is intended and it is the repair: the old replay lost data the
/// log demonstrably contained, so every existing log comes back MORE like what
/// its user saw, never less. Pinned on real captured production bytes by
/// `tests/oplog_v8_text_settings_replay.rs` and `tests/oplog_v7_v8_fixture_resume.rs`.
///
/// **9** — shape ROTATION and the star's POINT COUNT: the same move a seventh
/// time, for two fields at once. (ADR-070: #187 was written as v8, and v8 had
/// shipped for the typeface by the time it merged.)
///
///   * `rotation_deg` and `star_points` are both `#[serde(skip)]` on
///     [`ShapeParams`], so the `ShapeAdd`/`ShapeEdit` wire layout is still
///     byte-identical to v2's. Both skipped defaults ARE their semantic
///     defaults — 0° is unrotated, and 0 points means the classic five-point
///     star (`annotations::canonical_star_points`) — so, like sloppiness, no
///     normalization step is needed on decode.
///   * The values ride in two APPENDED variants, [`Op::ShapeRotation`] and
///     [`Op::ShapeStarPoints`], after `TextFont` (indices 19 and 20), so no
///     existing variant is renumbered.
///   * `encode_annotations` gained a TENTH (per-shape rotation) and an
///     ELEVENTH (per-shape star points) tuple element after v8's fonts,
///     keeping v9 blobs a strict prefix-extension of v8.
///
/// A v7 or v8 document decodes with every shape unrotated and every star
/// five-pointed — exactly what it meant. Pinned by
/// `v7_blobs_still_decode_under_v9`, `v8_blobs_still_decode_under_v9` and
/// `tests/oplog_v7_v8_fixture_resume.rs`, which replays real captured bytes
/// and must pass unedited: a `TextFont` frame sits at index 18 in them.
///
/// **11** — shape CORNER RADII (ADR-082): the recipe an eighth time. **10 is
/// skipped on purpose** — ADR-070 reserves it by name for the tonal ops and
/// says a branch that needs a number takes 11. No build ever wrote a 10, so
/// accepting it in the decode range costs nothing.
///
///   * `corner_radii` is `#[serde(skip)]` on [`ShapeParams`]; the
///     `ShapeAdd`/`ShapeEdit` wire layout is still v2's. Its skipped default
///     (`[0; 4]`) IS its semantic default — square corners — so no
///     normalization step is needed on decode.
///   * The radii ride in an APPENDED variant, [`Op::ShapeCornerRadii`], after
///     `ShapeStarPoints` (index 21).
///   * `encode_annotations` gained a TWELFTH tuple element, read as a tail
///     after v9's, so an empty tail is a v9-or-older blob: square corners.
///
/// **12** — GESTURES (ADR-088). One undo press is one thing the user did, but
/// one gesture can record several ops: a rounded rectangle is `ShapeAdd` +
/// `ShapeCornerRadii` under one snapshot, and op-log undo used to rewind one
/// op per press, so the first Ctrl+Z changed nothing on screen.
///
///   * One APPENDED unit variant, [`Op::SameGesture`] (index 22), written
///     BEFORE the second and every later op of a gesture. A one-op gesture
///     writes no marker at all, so its bytes are v11's exactly.
///   * No existing variant changes or moves; no payload changes.
///   * A v11-or-older log has no markers, and [`OpLog::gesture_undo_target`]
///     reads that as one op per gesture — exactly how it always undid.
///
/// 10 stays ADR-070's reservation; nothing has ever written a 10.
///
/// **13** — the TONAL STACK (issue #37, ADR-090). A color preset used to snap
/// and write pixels with no op, so the next undo found a log that disagreed
/// with the engine and broke it for the session (ADR-052, ADR-055).
///
///   * One APPENDED variant, [`Op::TonalStack`] (index 23), recorded by
///     `preset_apply`. Its five f64s are the stack's own units, untouched.
///   * No existing variant changes or moves; no payload changes; the
///     annotation tuple gains no element.
///   * **Why a new number and not an append to 12.** 12 was live when this
///     was written. A frame stamped 12 must mean "only words a 12 reader
///     knows": a deployed 12 build that met index 23 under a 12 stamp would
///     fail with `OpError::Decode`, the error a torn or corrupt frame gives,
///     where a 13 stamp fails as `UnsupportedVersion(13)`. Today both reach
///     JS as the same `false` from `oplog_restore` and the same fallback to
///     the working copy, so the data outcome is identical. The number keeps
///     the version byte the one compatibility gate, and keeps "newer than
///     me" distinguishable from "damaged" for any reader that later needs to
///     tell them apart.
///
/// **14** — Adjustments sessions (ADR-091). One appended variant at index 24
/// carries the panel's seven settings and whether this starts a new session.
/// Replay keeps the untouched session pixels, so successive releases and
/// resets do not compound clipped filters. v13 TonalStack bytes are unchanged.
///
/// **15** — the text OUTLINE: the recipe once more, for text.
///
///   * `stroke` is `#[serde(skip)]` on [`TextParams`]; the `TextAdd`/`TextEdit`
///     wire layout is still v2's. Its skipped default (width 0) IS its
///     semantic default — no outline — so no normalization step is needed.
///   * The outline rides in an APPENDED variant, [`Op::TextStroke`]
///     (index 25).
///   * `encode_annotations` gained a THIRTEENTH tuple element, read as a tail
///     after v11's, so an empty tail is a v14-or-older blob: no outlines.
///
/// **16** — a text's LINE ALIGNMENT in its box (ADR-104): the recipe again.
///
///   * `align` is `#[serde(skip)]` on [`TextParams`]; the wire layout is
///     still v2's. Its skipped default (0) IS Left, what every older text
///     means, so no normalization step is needed.
///   * The alignment rides in an APPENDED variant, [`Op::TextAlign`]
///     (index 26).
///   * `encode_annotations` gained a FOURTEENTH tuple element, read as a tail
///     after v15's, so an empty tail is a v15-or-older blob: all Left.
///
/// **17** — a text's BOX BORDER (ADR-109), what a stamp is: the recipe again.
///
///   * `border` is `#[serde(skip)]` on [`TextParams`]; the wire layout is
///     still v2's. Its skipped default (width 0) IS no border, what every
///     older text means, so no normalization step is needed.
///   * The border rides in an APPENDED variant, [`Op::TextBorder`]
///     (index 27).
///   * `encode_annotations` gained a FIFTEENTH tuple element, read as a tail
///     after v16's, so an empty tail is a v16-or-older blob: no borders.
///
/// **18** — REAL OPACITY for the colors the engine stored as RGB only: a
/// text's glyph fill and a shape's stroke (ADR-114). The recipe once more,
/// with one difference.
///
///   * `a` is `#[serde(skip)]` on [`TextParams`] and on [`ShapeParams`]; the
///     `TextAdd`/`TextEdit`/`ShapeAdd`/`ShapeEdit` wire layouts are still
///     v2's. THE DIFFERENCE: the skipped default is not the semantic one. A
///     skipped `u8` is 0, invisible, and every older text and shape was
///     opaque, so both fields deserialize through [`opaque`] to
///     255 — the `default_quad_if_unset` problem, solved at the field.
///   * Two APPENDED variants: [`Op::TextColorAlpha`] (index 28) and
///     [`Op::ShapeStrokeAlpha`] (index 29).
///   * `encode_annotations` gained a SIXTEENTH tuple element, the pair
///     (text alphas, shape alphas), read as a tail after v17's, so an empty
///     tail is a v17-or-older blob: all opaque. Sixteen is serde's tuple
///     limit; a nineteenth version that needs room nests its tail.
///
/// **19** — the SMART BRUSH's containment (ADR-116). A Smart Brush stroke used
/// to record as a plain [`Op::Stroke`], so replay (op-log undo past it, or a
/// reload) redrew it as a Regular Brush stroke that spilled past the edges it
/// had stopped at.
///
///   * One APPENDED variant, [`Op::SmartStroke`] (index 30): `Stroke`'s
///     points and brush, plus the strength and the Canvas it was painted
///     over. The edge map is RECOMPUTED on replay from the document as it
///     stood before the op, through the same `paint::smart_edge_cost` and
///     `paint::smart_dab_coverage` the live brush calls.
///   * No existing variant changes or moves; `Op::Stroke` still records
///     every Regular Brush stroke, byte for byte as v18 wrote it; the
///     annotation tuple gains no element (the nesting rule above is not
///     needed yet).
///   * A new number, not an append to 18, for the reason given at 13: a
///     shipped v18 build that meets a v19 log fails as
///     `UnsupportedVersion(19)`, rejects the log and falls back to the
///     archive, which opens with the edit (the rollback drill in
///     `e2e/archive/rollback-drill-v19.spec.ts`).
///
/// A v18-or-older log has no `SmartStroke`; its Smart strokes, if any, were
/// recorded as `Stroke` and still replay as one (what those bytes say).
/// Pinned by `tests/oplog_v19_smart_stroke.rs` on real v18 bytes.
///
/// **20** (ADR-127): [`Op::Frame`] appended at index 31 — where the opened
/// file sits in the document. The base's annotation tuple is unchanged: the
/// box is said by the log's FIRST op, joined to the first step, and a restore
/// reads it back as the base's own ([`base_frame`]). A log without one (every
/// v19 log) has no frame, which exports as it did. A v19 build meeting a v20
/// log fails as `UnsupportedVersion(20)` and opens the saved archive.
pub const OP_FORMAT_VERSION: u8 = 20;

/// Number of ops between keyframe snapshots. Replay restores the nearest
/// keyframe at or before the target, then applies the remainder.
pub const KEYFRAME_INTERVAL: usize = 50;

/// Axis-aligned rectangle in canvas pixel coords.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct Rect {
    pub x: i32,
    pub y: i32,
    pub w: u32,
    pub h: u32,
}

/// Straight (non-premultiplied) RGBA color.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct Rgba {
    pub r: u8,
    pub g: u8,
    pub b: u8,
    pub a: u8,
}

/// Brush parameters for a freehand stroke — the exact inputs
/// `paint_down`/`paint_stroke_to` feed the shared stroke kernels. `radius`
/// is stored (not the UI's diameter) and geometry stays f64 because that is
/// the engine's own math domain; quantizing would break byte parity.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Brush {
    pub r: u8,
    pub g: u8,
    pub b: u8,
    /// Dab radius in px (the UI slider's size × 0.5, as `paint_down` computes).
    pub radius: f64,
    /// 0.0 (soft) .. 1.0 (hard).
    pub hardness: f32,
    /// 0.0 .. 1.0.
    pub opacity: f32,
    /// Eraser stroke: scrubs alpha instead of laying color — the same
    /// coverage machinery with `recomposite`'s erase branch.
    pub erase: bool,
}

/// Levels remap: `black`/`white` input points and output `gamma`.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct LevelsParams {
    pub black: u8,
    pub white: u8,
    pub gamma: f32,
}

/// Full-fidelity serializable mirror of the engine's `TextAnnotation`
/// (minus the derived tile cache, which [`Document::composite`] rebuilds
/// through the same `build_annotation_tile`). Every field that affects
/// rendering is here — background and shadow included — so replay parity
/// is by construction.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TextParams {
    pub id: u32,
    pub text: String,
    pub x: i32,
    pub y: i32,
    pub font_size: f32,
    pub r: u8,
    pub g: u8,
    pub b: u8,
    pub bold: bool,
    pub rotation_deg: f64,
    /// 0 = none, 1 = filled rounded rect, 2 = speech bubble.
    pub background_kind: u8,
    pub bg_r: u8,
    pub bg_g: u8,
    pub bg_b: u8,
    pub bg_a: u8,
    pub bg_padding: u32,
    pub bg_corner_radius: u32,
    pub bg_tail: u32,
    pub shadow_box: bool,
    pub shadow_text: bool,
    pub shadow_r: u8,
    pub shadow_g: u8,
    pub shadow_b: u8,
    pub shadow_a: u8,
    pub shadow_dx: i32,
    pub shadow_dy: i32,
    pub shadow_blur: u32,
    /// Reflow width in px (0 = don't wrap — size the box to the text). v8.40.
    ///
    /// ⚠️ `#[serde(skip)]` is LOAD-BEARING, not an optimization. postcard
    /// writes struct fields positionally with no names and no length prefix,
    /// so a real field here would shift every byte after it in the
    /// `Op::TextAdd` / `Op::TextEdit` payloads already persisted in users'
    /// IndexedDB — silently mis-decoding their documents. Skipped, the wire
    /// layout of `TextParams` is byte-identical to v2, and the width travels
    /// beside it instead: as the trailing element of `encode_annotations`, and
    /// as [`Op::TextWrap`] in the log. Deserialises to 0, which is exactly
    /// what every pre-v8.40 annotation meant.
    #[serde(skip)]
    pub wrap_width: u32,
    /// Box height in px (0 = size the box to the text). v8.41.
    ///
    /// ⚠️ `#[serde(skip)]` is load-bearing here for the identical reason it is
    /// on `wrap_width` above — read that comment, it applies word for word.
    /// The height travels beside the struct instead: as the fifth element of
    /// `encode_annotations`, and as [`Op::TextBoxHeight`] in the log.
    #[serde(skip)]
    pub box_height: u32,
    /// Normalized projective corner quad (TL, TR, BR, BL). v8.42.
    ///
    /// ⚠️ `#[serde(skip)]` is load-bearing here for the identical reason it is
    /// on `wrap_width` and `box_height` above — read that comment, it applies
    /// word for word. The quad travels beside the struct instead: as the sixth
    /// element of `encode_annotations`, and as [`Op::TextPerspective`] in the
    /// log. Deserialises to all-zero, which `default_quad_if_unset` promotes to
    /// the identity — exactly what every pre-v8.42 annotation meant.
    #[serde(skip)]
    pub perspective: [(f32, f32); 4],
    /// Typeface id; `""` = the embedded Liberation Sans. v8.76.
    ///
    /// ⚠️ `#[serde(skip)]` is load-bearing here for the identical reason it is
    /// on `wrap_width`, `box_height` and `perspective` above — read that
    /// comment, it applies word for word. The face travels beside the struct
    /// instead: as the seventh element of `encode_annotations`, and as
    /// [`Op::TextFont`] in the log. Deserialises to `""`, which is exactly
    /// what every pre-v8.76 annotation meant.
    #[serde(skip)]
    pub font_id: String,
    /// The text OUTLINE. v15.
    ///
    /// ⚠️ `#[serde(skip)]` is load-bearing here for the identical reason it is
    /// on `wrap_width` above — read that comment, it applies word for word.
    /// The outline travels beside the struct instead: as the thirteenth
    /// element of `encode_annotations`, and as [`Op::TextStroke`] in the log.
    /// Deserialises to width 0, "no outline", which is exactly what every
    /// annotation written before v15 meant.
    #[serde(skip)]
    pub stroke: crate::annotations::TextStroke,
    /// The line alignment in the box. v16, ADR-104.
    ///
    /// ⚠️ `#[serde(skip)]` for the identical reason as `wrap_width` above.
    /// It travels as the fourteenth element of `encode_annotations` and as
    /// [`Op::TextAlign`] in the log. Deserialises to 0, Left, which is what
    /// every annotation written before v16 meant.
    #[serde(skip)]
    pub align: u8,
    /// The BOX BORDER. v17, ADR-109.
    ///
    /// ⚠️ `#[serde(skip)]` for the identical reason as `wrap_width` above.
    /// It travels as the fifteenth element of `encode_annotations` and as
    /// [`Op::TextBorder`] in the log. Deserialises to width 0, "no border",
    /// which is what every annotation written before v17 meant.
    #[serde(skip)]
    pub border: crate::annotations::TextBorder,
    /// The glyph fill's ALPHA. v18.
    ///
    /// ⚠️ `#[serde(skip)]` for the identical reason as `wrap_width` above.
    /// It travels in the sixteenth element of `encode_annotations` and as
    /// [`Op::TextColorAlpha`] in the log. UNLIKE v15-v17, the skipped field's
    /// zero is NOT what an older text meant — 0 is invisible — so the field
    /// deserializes through [`opaque`] to 255, what every text
    /// written before v18 was. The `default_quad_if_unset` lesson, applied at
    /// the field.
    #[serde(skip, default = "opaque")]
    pub a: u8,
}

/// The serde default for a skipped ALPHA field (v18): opaque. A
/// `#[serde(skip)]` `u8` would otherwise decode to 0, and every text and
/// shape in a v17-or-older log would replay invisible. The
/// `default_quad_if_unset` problem, fixed at the field instead of after the
/// decode.
fn opaque() -> u8 {
    255
}

/// An all-zero quad is what `#[serde(skip)]` leaves behind on a v4-or-older
/// blob, and it is NOT a meaningful transform — all four corners at the origin
/// is a collapsed point. Promote it to the identity so old documents mean "no
/// perspective" rather than "warp this to nothing".
///
/// This exists because the skipped-field default and the semantic default are
/// different values; leaving them conflated is how a migration silently eats
/// every text annotation in a v4 document.
pub(crate) fn default_quad_if_unset(q: [(f32, f32); 4]) -> [(f32, f32); 4] {
    if q.iter().all(|&(x, y)| x == 0.0 && y == 0.0) {
        crate::perspective::IDENTITY_QUAD
    } else {
        q
    }
}

/// Full-fidelity serializable mirror of the engine's `ShapeAnnotation` —
/// same reasoning as [`TextParams`].
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ShapeParams {
    pub id: u32,
    /// 0=rect, 1=circle, 2=line, 3=handCircle, 4=arrow, 5=pin, 6=polyline,
    /// 7=bezier.
    pub kind: u8,
    pub x0: f64,
    pub y0: f64,
    pub x1: f64,
    pub y1: f64,
    pub r: u8,
    pub g: u8,
    pub b: u8,
    pub stroke_width: f64,
    pub arrow_style: u8,
    /// Stroke sloppiness (0–100): how hand-drawn the outline is.
    ///
    /// ⚠️ `#[serde(skip)]` is load-bearing for the identical reason it is on
    /// [`TextParams::perspective`] / our own `perspective` field — read that
    /// comment. `ShapeAdd`/`ShapeEdit` payloads have been persisted since v2
    /// and postcard encodes struct fields positionally, so a new field here
    /// would mis-decode every one already on disk. The value rides instead as
    /// [`Op::ShapeSloppiness`], appended after [`Op::ShapePerspective`] so no
    /// existing variant is renumbered. Deserialises to 0 — the "clean / firm"
    /// default, which is exactly what every pre-sloppiness shape meant.
    #[serde(skip)]
    pub sloppiness: u8,
    /// Rotation in degrees, clockwise about the bbox center, normalized to
    /// (-180, 180] — see `ShapeAnnotation::rotation_deg`.
    ///
    /// ⚠️ `#[serde(skip)]` for the identical reason as `sloppiness` above.
    /// Rides as [`Op::ShapeRotation`] in the log and as the ninth element of
    /// `encode_annotations`. Deserializes to 0.0 — unrotated, which is exactly
    /// what every pre-v8 shape meant.
    #[serde(skip)]
    pub rotation_deg: f64,
    /// Star (kind 9) point count, stored canonical: 0 = the classic five,
    /// else 3..=12 — see `annotations::canonical_star_points`.
    ///
    /// ⚠️ `#[serde(skip)]` for the identical reason as `sloppiness` above.
    /// Rides as [`Op::ShapeStarPoints`] in the log and as the tenth element of
    /// `encode_annotations`. Deserializes to 0 — the five-point star, which is
    /// exactly what every pre-v8 star meant.
    #[serde(skip)]
    pub star_points: u8,
    /// Corner radii in px, canonical — see
    /// `annotations::canonical_corner_radii`.
    ///
    /// ⚠️ `#[serde(skip)]` for the identical reason as `sloppiness` above.
    /// Rides as [`Op::ShapeCornerRadii`] in the log and as the twelfth element
    /// of `encode_annotations`. Deserializes to `[0; 4]` — square corners,
    /// which is exactly what every pre-v11 shape meant.
    #[serde(skip)]
    pub corner_radii: [u16; 4],
    pub number: u32,
    pub label_kind: u8,
    pub points: Vec<(f64, f64)>,
    pub fill_kind: u8,
    pub fill_r: u8,
    pub fill_g: u8,
    pub fill_b: u8,
    pub fill_a: u8,
    pub fill2_r: u8,
    pub fill2_g: u8,
    pub fill2_b: u8,
    pub fill2_a: u8,
    pub fill_angle: u16,
    pub fill_block: u32,
    /// Normalized projective corner quad (TL, TR, BR, BL) over the shape's own
    /// bbox. v8.76 — the vector Perspective tool reaching squares and circles.
    ///
    /// ⚠️ `#[serde(skip)]` is load-bearing here for the identical reason it is
    /// on [`TextParams::perspective`] — read that comment, it applies word for
    /// word. The quad travels beside the struct instead, as
    /// [`Op::ShapePerspective`] in the log. Deserialises to all-zero, which
    /// `default_quad_if_unset` promotes to the identity — exactly what every
    /// pre-v8.76 shape meant.
    #[serde(skip)]
    pub perspective: [(f32, f32); 4],
    /// The stroke's ALPHA. v18.
    ///
    /// ⚠️ `#[serde(skip)]` for the identical reason as `sloppiness` above,
    /// and defaulted through [`opaque`] for the reason
    /// [`TextParams::a`] is: a skipped `u8` reads 0, which would replay every
    /// older shape invisible. Rides as [`Op::ShapeStrokeAlpha`] in the log
    /// and in the sixteenth element of `encode_annotations`.
    #[serde(skip, default = "opaque")]
    pub a: u8,
}

impl TextParams {
    /// Capture the full render-relevant state of a live engine annotation —
    /// what the Stage-4 recorder stores for TextAdd/TextEdit.
    pub(crate) fn from_annotation(a: &crate::annotations::TextAnnotation) -> Self {
        TextParams {
            id: a.id,
            wrap_width: a.wrap_width,
            box_height: a.box_height,
            perspective: a.perspective,
            text: a.text.clone(),
            x: a.x,
            y: a.y,
            font_size: a.font_size,
            r: a.r,
            g: a.g,
            b: a.b,
            bold: a.bold,
            rotation_deg: a.rotation_deg,
            background_kind: a.background_kind,
            bg_r: a.bg_r,
            bg_g: a.bg_g,
            bg_b: a.bg_b,
            bg_a: a.bg_a,
            bg_padding: a.bg_padding,
            bg_corner_radius: a.bg_corner_radius,
            bg_tail: a.bg_tail,
            shadow_box: a.shadow_box,
            shadow_text: a.shadow_text,
            shadow_r: a.shadow_r,
            shadow_g: a.shadow_g,
            shadow_b: a.shadow_b,
            shadow_a: a.shadow_a,
            shadow_dx: a.shadow_dx,
            shadow_dy: a.shadow_dy,
            shadow_blur: a.shadow_blur,
            font_id: a.font_id.clone(),
            stroke: a.stroke,
            align: a.align,
            border: a.border,
            a: a.a,
        }
    }

    /// Carry the four `#[serde(skip)]` fields over from the annotation this
    /// payload is about to replace — ADR-060.
    ///
    /// ⚠️ THIS IS WHAT MAKES `Op::TextEdit` NON-DESTRUCTIVE, and it is not a
    /// nicety. `wrap_width`, `box_height`, `perspective` and `font_id` are
    /// `#[serde(skip)]` (see the fields' comments — they have to be, or every
    /// `TextAdd`/`TextEdit` payload already on a user's disk mis-decodes), so
    /// an encoded `TextEdit` **physically cannot carry them**. What comes back
    /// out of `postcard` is therefore not "the user chose the default" — it is
    /// *no information at all*, and a replace that honored it silently reset
    /// the typeface and the box on every text edit.
    ///
    /// Measured on a captured production log (`tests/fixtures/oplog/`): a
    /// `TextFont` then a `TextWrap` established `liberation-serif` / 299 px,
    /// and the next `TextEdit` put them back to `""` / 0. That is the reload
    /// bug this method fixes, and the same bytes replay correctly with it.
    ///
    /// Resetting a setting to its default is still representable — that is the
    /// property that makes the absent value safe to ignore here.
    /// `annotation_sync_ops` emits `TextFont { font_id: "" }` /
    /// `TextWrap { wrap_width: 0 }` whenever the live value differs from the
    /// log's, *including* when the new value is the default. So every genuine
    /// reset rides its own op and nothing depends on `TextEdit` clearing
    /// anything.
    /// `prev` is `&mut` and `font_id` is MOVED out of it rather than cloned:
    /// the only caller overwrites `prev` with `self` on the next line, so the
    /// emptied string is never observable, and replaying a long log stops
    /// allocating one `String` per `TextEdit`.
    fn carry_skipped_from(&mut self, prev: &mut TextParams) {
        self.wrap_width = prev.wrap_width;
        self.box_height = prev.box_height;
        self.perspective = prev.perspective;
        self.font_id = std::mem::take(&mut prev.font_id);
        // v15: the fifth, owned by `TextStroke`.
        self.stroke = prev.stroke;
        // v16: the sixth, the line alignment.
        self.align = prev.align;
        // v17: the seventh, the box border.
        self.border = prev.border;
        // v18: the eighth, the fill's alpha.
        self.a = prev.a;
    }
}

impl ShapeParams {
    /// Capture a live engine shape annotation (recorder side).
    pub(crate) fn from_annotation(s: &crate::annotations::ShapeAnnotation) -> Self {
        ShapeParams {
            id: s.id,
            kind: s.kind,
            x0: s.x0,
            y0: s.y0,
            x1: s.x1,
            y1: s.y1,
            r: s.r,
            g: s.g,
            b: s.b,
            stroke_width: s.stroke_width,
            arrow_style: s.arrow_style,
            sloppiness: s.sloppiness,
            rotation_deg: s.rotation_deg,
            star_points: s.star_points,
            corner_radii: s.corner_radii,
            number: s.number,
            label_kind: s.label_kind,
            points: s.points.clone(),
            fill_kind: s.fill_kind,
            fill_r: s.fill_r,
            fill_g: s.fill_g,
            fill_b: s.fill_b,
            fill_a: s.fill_a,
            fill2_r: s.fill2_r,
            fill2_g: s.fill2_g,
            fill2_b: s.fill2_b,
            fill2_a: s.fill2_a,
            fill_angle: s.fill_angle,
            fill_block: s.fill_block,
            perspective: s.perspective.0,
            a: s.a.0,
        }
    }

    /// Rebuild the engine's annotation struct for rendering. (Kept here so
    /// the field-for-field mapping lives next to the params it mirrors.)
    pub(crate) fn to_annotation(&self) -> crate::annotations::ShapeAnnotation {
        crate::annotations::ShapeAnnotation {
            id: self.id,
            kind: self.kind,
            x0: self.x0,
            y0: self.y0,
            x1: self.x1,
            y1: self.y1,
            r: self.r,
            g: self.g,
            b: self.b,
            stroke_width: self.stroke_width,
            arrow_style: self.arrow_style,
            sloppiness: self.sloppiness,
            rotation_deg: self.rotation_deg,
            star_points: self.star_points,
            corner_radii: self.corner_radii,
            number: self.number,
            label_kind: self.label_kind,
            points: self.points.clone(),
            fill_kind: self.fill_kind,
            fill_r: self.fill_r,
            fill_g: self.fill_g,
            fill_b: self.fill_b,
            fill_a: self.fill_a,
            fill2_r: self.fill2_r,
            fill2_g: self.fill2_g,
            fill2_b: self.fill2_b,
            fill2_a: self.fill2_a,
            fill_angle: self.fill_angle,
            fill_block: self.fill_block,
            perspective: crate::perspective::NormQuad(self.perspective),
            a: crate::annotations::StrokeAlpha(self.a),
        }
    }

    /// The shape twin of [`TextParams::carry_skipped_from`] — ADR-060. Read
    /// that doc comment; it applies word for word, with `sloppiness`,
    /// `perspective`, `rotation_deg` and `star_points` as the four
    /// `#[serde(skip)]` fields an encoded `Op::ShapeEdit` physically cannot
    /// carry.
    ///
    /// It is fixed here at the same time as the text one deliberately. The
    /// comment on `annotation_sync_ops` says the four skipped axes are
    /// "handled identically below; keep them that way, because one of them
    /// being forgotten is the failure this comment exists to prevent" — and a
    /// merge rule that held for text and not for shapes would be exactly that
    /// failure, waiting for the first log that edits a sketchy shape after
    /// drawing it. No such log has shipped yet only because `ShapeSloppiness`
    /// is new; the defect is the same age as `ShapeEdit`.
    fn carry_skipped_from(&mut self, prev: &ShapeParams) {
        self.sloppiness = prev.sloppiness;
        self.perspective = prev.perspective;
        // v9 (ADR-070): rotation and star points are the other two
        // `#[serde(skip)]` axes, owned by `ShapeRotation` / `ShapeStarPoints`.
        self.rotation_deg = prev.rotation_deg;
        self.star_points = prev.star_points;
        // v11 (ADR-082): the fifth, owned by `ShapeCornerRadii`.
        self.corner_radii = prev.corner_radii;
        // v18: the sixth, owned by `ShapeStrokeAlpha`.
        self.a = prev.a;
    }
}

/// Diff live annotation lists against the log's document and return the ops
/// that close the gap — nothing here touches engine state, which is why it
/// lives beside the `Op` definitions rather than in the engine.
///
/// ⚠️ THE SKIPPED FIELDS ARE THE WHOLE DIFFICULTY. `TextParams::wrap_width`,
/// `box_height` and `perspective`, and `ShapeParams::perspective`,
/// `sloppiness`, `rotation_deg` and `star_points`, are all `#[serde(skip)]`
/// (they have to be — see the fields' comments), so
/// `TextAdd`/`TextEdit`/`ShapeAdd`/`ShapeEdit` physically CANNOT carry them.
/// Every such change therefore needs its own `TextWrap` / `TextBoxHeight` /
/// `TextPerspective` / `ShapePerspective` / `ShapeSloppiness` /
/// `ShapeRotation` / `ShapeStarPoints` op, or replay rebuilds the item
/// unboxed, unwarped, firm, unrotated and five-pointed, the composite hash
/// diverges, and the log marks itself broken — silently falling the user back
/// to snapshot undo. All seven are handled identically below; keep them that
/// way, because one of them being forgotten is the failure this comment
/// exists to prevent.
///
/// Returns an empty vec when both sides are empty, which is the fast path that
/// makes a pure-paint session free.
pub(crate) fn annotation_sync_ops(
    texts: &[crate::annotations::TextAnnotation],
    shapes: &[crate::annotations::ShapeAnnotation],
    log_doc: &Document,
) -> Vec<Op> {
    let mut pending: Vec<Op> = Vec::new();
    if texts.is_empty()
        && shapes.is_empty()
        && log_doc.texts.is_empty()
        && log_doc.shapes.is_empty()
    {
        return pending;
    }
    for lt in &log_doc.texts {
        if !texts.iter().any(|a| a.id == lt.id) {
            pending.push(Op::TextRemove { id: lt.id });
        }
    }
    for a in texts {
        let params = TextParams::from_annotation(a);
        // ⚠️ `TextParams::wrap_width`, `box_height`, `perspective` AND
        // `font_id` are all `#[serde(skip)]` (they have to be — see the
        // fields' comments), so `TextAdd`/`TextEdit` physically CANNOT
        // carry any of them. Every such change therefore needs its own
        // `TextWrap` / `TextBoxHeight` / `TextPerspective` / `TextFont`
        // op, or replay rebuilds the text unboxed, unwarped and in the
        // wrong typeface, the composite hash diverges, and the log marks
        // itself broken — silently falling the user back to snapshot
        // undo. The four are handled identically; keep them that way,
        // because one of them being forgotten is the failure this comment
        // exists to prevent, and it has already happened twice (v8.42
        // added the third, v8.8x the fourth).
        match log_doc.texts.iter().find(|t| t.id == a.id) {
            None => {
                let wrap = params.wrap_width;
                let box_h = params.box_height;
                let quad = params.perspective;
                let font = params.font_id.clone();
                let stroke = params.stroke;
                let align = params.align;
                let border = params.border;
                let alpha = params.a;
                pending.push(Op::TextAdd(params));
                if wrap != 0 {
                    pending.push(Op::TextWrap {
                        id: a.id,
                        wrap_width: wrap,
                    });
                }
                if box_h != 0 {
                    pending.push(Op::TextBoxHeight {
                        id: a.id,
                        box_height: box_h,
                    });
                }
                // The "unset" sentinel for the quad is the IDENTITY,
                // not zero — the other two axes get to use 0 because 0
                // means "auto" for them, whereas an all-zero quad is a
                // collapsed point. Emitting nothing here leaves replay
                // at the identity, which is the same thing.
                if !crate::perspective::is_identity(&quad) {
                    pending.push(Op::TextPerspective { id: a.id, quad });
                }
                // "" is the embedded face — same "unset means the
                // default" shape as `wrap == 0`.
                if !font.is_empty() {
                    pending.push(Op::TextFont {
                        id: a.id,
                        font_id: font,
                    });
                }
                // No outline is what a skipped-field decode already holds.
                if stroke.is_on() {
                    pending.push(Op::text_stroke(a.id, stroke));
                }
                // Left is what a skipped-field decode already holds.
                if align != crate::annotations::TEXT_ALIGN_LEFT {
                    pending.push(Op::TextAlign { id: a.id, align });
                }
                // No border is what a skipped-field decode already holds.
                if border.is_on() {
                    pending.push(Op::text_border(a.id, border));
                }
                // Opaque is what a skipped-field decode already holds (v18).
                if alpha != 255 {
                    pending.push(Op::TextColorAlpha { id: a.id, a: alpha });
                }
            }
            Some(t) => {
                if t.wrap_width != params.wrap_width {
                    pending.push(Op::TextWrap {
                        id: a.id,
                        wrap_width: params.wrap_width,
                    });
                }
                if t.box_height != params.box_height {
                    pending.push(Op::TextBoxHeight {
                        id: a.id,
                        box_height: params.box_height,
                    });
                }
                if t.perspective != params.perspective {
                    pending.push(Op::TextPerspective {
                        id: a.id,
                        quad: params.perspective,
                    });
                }
                if t.font_id != params.font_id {
                    pending.push(Op::TextFont {
                        id: a.id,
                        font_id: params.font_id.clone(),
                    });
                }
                if t.stroke != params.stroke {
                    pending.push(Op::text_stroke(a.id, params.stroke));
                }
                if t.align != params.align {
                    pending.push(Op::TextAlign {
                        id: a.id,
                        align: params.align,
                    });
                }
                if t.border != params.border {
                    pending.push(Op::text_border(a.id, params.border));
                }
                if t.a != params.a {
                    pending.push(Op::TextColorAlpha {
                        id: a.id,
                        a: params.a,
                    });
                }
                // Compare everything EXCEPT the four skipped fields,
                // which the branches above already accounted for —
                // otherwise a box-only drag would also emit a redundant
                // TextEdit (and `TextParams` derives PartialEq over the
                // real fields, `#[serde(skip)]` or not, so they DO
                // count here).
                let mut without_box = t.clone();
                without_box.wrap_width = params.wrap_width;
                without_box.box_height = params.box_height;
                without_box.perspective = params.perspective;
                without_box.font_id = params.font_id.clone();
                without_box.stroke = params.stroke;
                without_box.align = params.align;
                without_box.border = params.border;
                without_box.a = params.a;
                if without_box != params {
                    pending.push(Op::TextEdit(params));
                }
            }
        }
    }
    for ls in &log_doc.shapes {
        if !shapes.iter().any(|s| s.id == ls.id) {
            pending.push(Op::ShapeRemove { id: ls.id });
        }
    }
    for s in shapes {
        let params = ShapeParams::from_annotation(s);
        // ⚠️ `ShapeParams::perspective` is `#[serde(skip)]` (it has to
        // be — see the field's comment), so `ShapeAdd`/`ShapeEdit`
        // physically CANNOT carry it. It needs its own
        // `ShapePerspective` op, exactly as the text quad needs
        // `TextPerspective` above; without it replay rebuilds the shape
        // unwarped, the composite hash diverges, and the log marks
        // itself broken — silently falling the user back to snapshot
        // undo. This is the fourth axis in that family; keep all four
        // handled the same way.
        match log_doc.shapes.iter().find(|p| p.id == s.id) {
            None => {
                let quad = params.perspective;
                let sloppiness = params.sloppiness;
                let rotation_deg = params.rotation_deg;
                let star_points = params.star_points;
                let corner_radii = params.corner_radii;
                let alpha = params.a;
                pending.push(Op::ShapeAdd(params));
                // The "unset" sentinel is the IDENTITY, not zero —
                // emitting nothing leaves replay at the identity, which
                // is the same thing.
                if !crate::perspective::is_identity(&quad) {
                    pending.push(Op::ShapePerspective { id: s.id, quad });
                }
                // Sloppiness is `#[serde(skip)]`; emit its own appended op the
                // same way the quad does. 0 (firm) needs no op — a shape
                // decoded from a v6 keyframe is already firm.
                if sloppiness != 0 {
                    pending.push(Op::ShapeSloppiness {
                        id: s.id,
                        sloppiness,
                    });
                }
                // Rotation and star points: same rule, same reason. Both
                // defaults (0°, 0 = five points) are what a skipped-field
                // decode already holds, so a plain shape emits neither.
                if rotation_deg != 0.0 {
                    pending.push(Op::ShapeRotation {
                        id: s.id,
                        rotation_deg,
                    });
                }
                if star_points != 0 {
                    pending.push(Op::ShapeStarPoints {
                        id: s.id,
                        star_points,
                    });
                }
                if corner_radii != [0; 4] {
                    pending.push(Op::ShapeCornerRadii {
                        id: s.id,
                        radii: corner_radii,
                    });
                }
                // Opaque is what a skipped-field decode already holds (v18).
                if alpha != 255 {
                    pending.push(Op::ShapeStrokeAlpha { id: s.id, a: alpha });
                }
            }
            Some(p) => {
                if p.perspective != params.perspective {
                    pending.push(Op::ShapePerspective {
                        id: s.id,
                        quad: params.perspective,
                    });
                }
                if p.sloppiness != params.sloppiness {
                    pending.push(Op::ShapeSloppiness {
                        id: s.id,
                        sloppiness: params.sloppiness,
                    });
                }
                if p.rotation_deg != params.rotation_deg {
                    pending.push(Op::ShapeRotation {
                        id: s.id,
                        rotation_deg: params.rotation_deg,
                    });
                }
                if p.star_points != params.star_points {
                    pending.push(Op::ShapeStarPoints {
                        id: s.id,
                        star_points: params.star_points,
                    });
                }
                if p.corner_radii != params.corner_radii {
                    pending.push(Op::ShapeCornerRadii {
                        id: s.id,
                        radii: params.corner_radii,
                    });
                }
                if p.a != params.a {
                    pending.push(Op::ShapeStrokeAlpha {
                        id: s.id,
                        a: params.a,
                    });
                }
                // Compare everything EXCEPT the four skipped fields, which the
                // branches above already accounted for — otherwise a
                // rotate-only drag would also emit a redundant ShapeEdit
                // (`ShapeParams` derives PartialEq over the real fields,
                // `#[serde(skip)]` or not, so they DO count here). Until v8
                // this neutralized the quad alone, so every sloppiness-only
                // change recorded a ShapeSloppiness AND a ShapeEdit.
                let mut without_side = p.clone();
                without_side.perspective = params.perspective;
                without_side.sloppiness = params.sloppiness;
                without_side.rotation_deg = params.rotation_deg;
                without_side.star_points = params.star_points;
                without_side.corner_radii = params.corner_radii;
                without_side.a = params.a;
                if without_side != params {
                    pending.push(Op::ShapeEdit(params));
                }
            }
        }
    }
    pending
}

/// A single recorded edit. Every variant is applied for real (no no-ops).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum Op {
    /// Freehand brush stroke (paint or erase — see [`Brush::erase`]).
    /// `points` is the post-stabilizer painted polyline: the down point,
    /// then each painted segment endpoint. Dab placement along segments is
    /// re-derived through the SAME `segment_dab_centers` the live brush
    /// uses.
    Stroke {
        points: Vec<(f64, f64)>,
        brush: Brush,
    },
    /// Fill a rectangle with a flat color.
    FillRegion { rect: Rect, color: Rgba },
    /// Gaussian-blur brush stroke: `points` are the EXACT dab centers in
    /// stamp order (blur dabs read already-blurred pixels, so order
    /// matters), `radius` the brush radius, `intensity` the kernel radius.
    Blur {
        points: Vec<(f64, f64)>,
        radius: f64,
        intensity: u32,
    },
    /// Black/white/gamma remap over the whole canvas.
    Levels(LevelsParams),
    /// Crop to a rectangle, changing logical bounds. Annotations shift with
    /// the crop origin exactly as `crop_in_place` shifts them.
    Crop { rect: Rect },
    /// Add a text annotation.
    TextAdd(TextParams),
    /// Replace an existing text annotation's full state (the recorder
    /// captures post-edit state, shadow preservation included).
    TextEdit(TextParams),
    /// Remove a text annotation by id.
    TextRemove { id: u32 },
    /// Add a shape annotation.
    ShapeAdd(ShapeParams),
    /// Remove a shape annotation by id.
    ShapeRemove { id: u32 },
    /// Content translation of the (single) layer — pixels and annotations
    /// move together, exactly as `translate_active_layer` commits a Move.
    LayerMove { layer: u32, dx: i32, dy: i32 },
    /// Replace an existing shape annotation's full state (re-selected and
    /// edited live shapes/arrows/pen paths).
    ShapeEdit(ShapeParams),
    /// Set a text annotation's wrap width in px (0 = don't wrap, size the box
    /// to the text). v8.40.
    ///
    /// ⚠️ INDEX IS PERSISTED — never insert above this. postcard encodes an
    /// enum as `varint(variant index) ++ payload`, so this variant's index is
    /// what makes v2 op bytes decode unchanged under v3 — inserting anything
    /// above it would renumber the variants already written to users' disks
    /// and silently mis-decode them. Append new variants; never insert.
    ///
    /// (#69) This used to say "MUST STAY LAST", which was true when written
    /// and then quietly stopped being true: `TextBoxHeight`, `TextPerspective`
    /// and `PerspectiveWarp` were each APPENDED after it — correctly — and the
    /// comment was not updated. The rule was never "last"; it is "append
    /// only", and it applies to every variant in this enum equally, because
    /// each one's index is on disk the moment a log containing it is saved.
    ///
    /// Carried as its own op rather than a field on [`TextParams`] for the
    /// same reason: a new field would move every byte after it in `TextAdd`
    /// and `TextEdit` payloads that are already persisted.
    TextWrap { id: u32, wrap_width: u32 },
    /// v8.41 — the text box's HEIGHT, the second axis of the same box.
    ///
    /// Appended after [`Op::TextWrap`] for exactly the reason stated there:
    /// postcard indexes variants positionally, so appending is invisible to
    /// every op already on a user's disk while inserting would renumber them
    /// all. Same argument for carrying it here instead of as a `TextParams`
    /// field.
    TextBoxHeight { id: u32, box_height: u32 },
    /// v8.42 — a text annotation's projective corner quad, normalized 0..1
    /// across its tile in TL/TR/BR/BL order.
    ///
    /// Appended, for the third time, for the reason spelled out on
    /// [`Op::TextWrap`]: postcard indexes enum variants positionally, so
    /// appending is invisible to every op already on a user's disk and
    /// inserting would renumber all of them.
    ///
    /// Carried as `[(f32, f32); 4]` rather than a `TextParams` field for the
    /// same reason — a new struct field shifts every byte after it in the
    /// `TextAdd`/`TextEdit` payloads already persisted.
    TextPerspective { id: u32, quad: [(f32, f32); 4] },
    /// v8.42 — the DESTRUCTIVE half of the Perspective tool: lift the pixels
    /// in `rect` and resample them into `quad` (absolute canvas coords, not
    /// normalized — a pixel warp has no tile to be a fraction of).
    ///
    /// Appended after [`Op::TextPerspective`]; same rule, same reason.
    PerspectiveWarp { rect: Rect, quad: [(f32, f32); 4] },
    /// v8.76 — a SHAPE's projective corner quad, normalized 0..1 across its
    /// own bbox in TL/TR/BR/BL order. The square/circle twin of
    /// [`Op::TextPerspective`], and what makes Distort / Perspective / Skew
    /// non-destructive on everything the app draws rather than on text alone.
    ///
    /// Appended, for the fourth time, for the reason spelled out on
    /// [`Op::TextWrap`]: postcard indexes enum variants positionally, so
    /// appending is invisible to every op already on a user's disk and
    /// inserting would renumber all of them.
    ShapePerspective { id: u32, quad: [(f32, f32); 4] },
    /// v8.8x — a shape's stroke sloppiness (0–100): how hand-drawn its
    /// outline is. The fifth of the appended family: `#[serde(skip)]` on
    /// [`ShapeParams::sloppiness`] means `ShapeAdd`/`ShapeEdit` CANNOT carry
    /// it, and without this op replay rebuilds the shape firm regardless of
    /// what the user drew — a composite-hash divergence the log then marks
    /// itself broken over. Reuse the rationale on [`Op::TextWrap`]: appended,
    /// never inserted, so the variants already on disk keep their indices.
    ShapeSloppiness { id: u32, sloppiness: u8 },
    /// v8.8x — a text annotation's TYPEFACE. `""` is the embedded Liberation
    /// Sans; anything else names a face registered via `register_font`.
    ///
    /// Appended after [`Op::ShapeSloppiness`], for the sixth time, for the
    /// reason spelled out on [`Op::TextWrap`]: postcard indexes enum variants
    /// positionally, so appending is invisible to every op already on a user's
    /// disk and inserting would renumber all of them. It sits LAST rather than
    /// beside `PerspectiveWarp` where its branch first put it — see the ⚠️ on
    /// [`OP_FORMAT_VERSION`]'s **8**.
    ///
    /// A `String`, not an index — replaying a log on a machine with a
    /// different set of faces registered must mean "this face is missing", not
    /// "this is a different face". `fonts::with_face` turns a missing one into
    /// a visible fallback rather than a failed replay.
    TextFont { id: u32, font_id: String },
    /// v9 — a shape's rotation in degrees, clockwise about its bbox center,
    /// normalized to (-180, 180]. The seventh of the appended family, for the
    /// reason on [`Op::ShapeSloppiness`]: `#[serde(skip)]` on
    /// [`ShapeParams::rotation_deg`] means `ShapeAdd`/`ShapeEdit` cannot carry
    /// it. Appended, never inserted.
    ShapeRotation { id: u32, rotation_deg: f64 },
    /// v9 — a star's point count, canonical (0 = the classic five, else
    /// 3..=12). Appended after [`Op::ShapeRotation`] (which follows `TextFont`); same rule, same reason.
    ShapeStarPoints { id: u32, star_points: u8 },
    /// v11 (ADR-082) — a shape's corner radii in px, canonical (see
    /// `annotations::canonical_corner_radii`). Appended after
    /// [`Op::ShapeStarPoints`]; same rule, same reason.
    ShapeCornerRadii { id: u32, radii: [u16; 4] },
    /// v12 (ADR-088) — the op AFTER this one belongs to the same gesture (the
    /// same undo step) as the op BEFORE it. Changes nothing in the document.
    ///
    /// A continuation, not a begin or end marker, for three reasons:
    ///   * a one-op gesture needs no marker, so the common case (a stroke, a
    ///     Levels apply) is byte-identical to v11;
    ///   * the marker and the op it joins are appended together, so a log
    ///     persisted between any two appends is already correctly grouped
    ///     (an end marker would be missing until the next gesture began);
    ///   * an old log continued in a new build is unambiguous: unmarked ops
    ///     are one step each, wherever they sit.
    ///
    /// Appended after [`Op::ShapeCornerRadii`]; same rule as every variant
    /// since v2.
    SameGesture,
    /// v13 (issue #37) — the first TONAL op: a color preset, recorded as the
    /// five values `presets::apply_stack` takes, in the units ADR-055 pins and
    /// passed through untouched. brightness is a −1..1 fraction; contrast and
    /// saturation are factors (1 = identity); highlights and shadows are
    /// ABSOLUTE 8-bit (−255..=255), so `12.0` means twelve levels, not 12%.
    /// Nothing is normalized on the way in or out: apply calls the same
    /// `apply_stack` the live `preset_apply` called, on the same bytes.
    ///
    /// Fields are in the stack's APPLY order (tone first, color last), which
    /// is also their wire order. Adjustments has a different filter order and
    /// session semantics, so it uses its own variant rather than changing
    /// these already-persisted semantics.
    ///
    /// Appended after [`Op::SameGesture`] (index 23); same rule as every
    /// variant since v2.
    TonalStack {
        brightness: f64,
        contrast: f64,
        highlights: f64,
        shadows: f64,
        saturation: f64,
    },
    /// v14 (ADR-091): absolute panel values, recomputed from the untouched
    /// session base. `new_session` captures the current pixels before applying
    /// the first release; later releases reuse that base, including resets.
    /// Appended at index 24. A release is one op and one "Adjustments" undo.
    Adjustments {
        new_session: bool,
        brightness: f64,
        contrast: f64,
        saturation: f64,
        shadows: f64,
        highlights: f64,
        sharpen: f64,
        blur: f64,
    },
    /// v15 — a text annotation's OUTLINE: width in px (0 = none) and its
    /// RGBA. The text twin of the appended shape family: `#[serde(skip)]` on
    /// [`TextParams::stroke`] means `TextAdd`/`TextEdit` cannot carry it.
    /// Appended after [`Op::Adjustments`] (index 25); same rule as every
    /// variant since v2.
    TextStroke { id: u32, width: u32, rgba: [u8; 4] },
    /// v16 — where a text sits in its box, a 3×3 cell `row * 3 + column`
    /// (0 top-left … 8 bottom-right)
    /// (ADR-104). `#[serde(skip)]` on [`TextParams::align`] means
    /// `TextAdd`/`TextEdit` cannot carry it. Appended after
    /// [`Op::TextStroke`] (index 26); same rule as every variant since v2.
    TextAlign { id: u32, align: u8 },
    /// v17 — the border around a text's BOX (ADR-109): width in px (0 =
    /// none) and its RGBA, the [`Op::TextStroke`] shape. `#[serde(skip)]` on
    /// [`TextParams::border`] means `TextAdd`/`TextEdit` cannot carry it.
    /// Appended after [`Op::TextAlign`] (index 27); same rule as every
    /// variant since v2.
    TextBorder { id: u32, width: u32, rgba: [u8; 4] },
    /// v18 — a text's glyph fill ALPHA (0-255; 255 opaque). `#[serde(skip)]`
    /// on [`TextParams::a`] means `TextAdd`/`TextEdit` cannot carry it.
    /// Appended after [`Op::TextBorder`] (index 28); same rule as every
    /// variant since v2.
    TextColorAlpha { id: u32, a: u8 },
    /// v18 — a shape's STROKE alpha (0-255; 255 opaque): the outline, the
    /// arrow, the pen line, a pin's disc. `#[serde(skip)]` on
    /// [`ShapeParams::a`] means `ShapeAdd`/`ShapeEdit` cannot carry it.
    /// Appended after [`Op::TextColorAlpha`] (index 29).
    ShapeStrokeAlpha { id: u32, a: u8 },
    /// v19 (ADR-116) — a SMART BRUSH stroke (paint or erase): everything
    /// [`Op::Stroke`] carries, plus what contained it. `strength` is the edge
    /// threshold the Smart Brush ran at; the edge map itself is NOT stored but
    /// recomputed on replay from the document's composite as it stood before
    /// this op (the same input the live brush read, `paint_begin`), through
    /// the same `paint::smart_edge_cost`. `canvas` is the Canvas fill it was
    /// painted over: the log keeps the Canvas as unversioned metadata
    /// (ADR-016), so without it a later recolor would move the edges replay
    /// reads at the photo's border. Appended after [`Op::ShapeStrokeAlpha`]
    /// (index 30); `Op::Stroke` is unchanged and still records every Regular
    /// Brush stroke.
    SmartStroke {
        points: Vec<(f64, f64)>,
        brush: Brush,
        strength: u8,
        canvas: Option<CanvasParams>,
    },
    /// v20 (ADR-127) — the document's frame: where the opened file sits, and
    /// what the box is (`kind` 1 = file, 2 = New Canvas page, 0 = none; see
    /// `frame::FrameKind`). Changes no pixel. The recorder writes it once, in
    /// front of the log's first op and joined to it, because the base document
    /// has no field for it. Appended after [`Op::SmartStroke`] (index 31);
    /// same rule as every variant since v2.
    Frame {
        kind: u8,
        x: u32,
        y: u32,
        w: u32,
        h: u32,
    },
}

impl Op {
    /// Human-facing history label — matches the labels the snapshot path
    /// uses for the same actions, so the History panel reads identically
    /// whichever undo engine is live.
    pub fn label(&self) -> &'static str {
        match self {
            Op::Stroke { brush, .. } | Op::SmartStroke { brush, .. } if brush.erase => "Erase",
            Op::Stroke { .. } | Op::SmartStroke { .. } => "Paint",
            Op::FillRegion { .. } => "Fill",
            Op::Blur { .. } => "Blur",
            Op::Levels(_) => "Levels",
            Op::Crop { .. } => "Crop",
            Op::TextAdd(_) => "Add Text",
            Op::TextEdit(_) => "Edit Text",
            Op::TextRemove { .. } => "Delete Text",
            Op::ShapeAdd(_) => "Add Shape",
            Op::ShapeEdit(_) => "Edit Shape",
            Op::ShapeRemove { .. } => "Delete Shape",
            Op::LayerMove { .. } => "Move Layer",
            // Same label as an edit: to the user, dragging the box wider IS
            // editing the text, and a separate "Wrap Text" entry would make
            // one gesture read as two history steps.
            Op::TextWrap { .. } => "Edit Text",
            Op::TextBoxHeight { .. } => "Edit Text",
            // Its OWN label, unlike TextWrap/TextBoxHeight which borrow "Edit
            // Text". Those two are one gesture on the text box and reading as
            // a second history entry would be noise; a perspective warp is a
            // different operation the user chose a different tool to perform,
            // and the History panel is where they go to find and re-select it.
            Op::TextPerspective { .. } => "Perspective",
            Op::PerspectiveWarp { .. } => "Perspective",
            Op::ShapePerspective { .. } => "Perspective",
            // Same reasoning as ShapePerspective: a sloppiness change is a
            // style decision the user made in the panel, worth its own entry.
            Op::ShapeSloppiness { .. } => "Edit Shape",
            // Its OWN label, like TextPerspective and unlike TextWrap: picking
            // a typeface is a deliberate styling choice the user will want to
            // find in the History panel, not a by-product of dragging a box.
            Op::TextFont { .. } => "Text Font",
            // Its own verb, like "Perspective": rotating is a gesture on the
            // canvas handle, not a panel restyle, and the History panel is
            // where the user goes to find that step again.
            Op::ShapeRotation { .. } => "Rotate Shape",
            // A panel restyle, like sloppiness.
            Op::ShapeStarPoints { .. } => "Edit Shape",
            // Also a restyle — the panel slider or the on-canvas corner dot.
            Op::ShapeCornerRadii { .. } => "Edit Shape",
            // Never a step of its own: it only joins two ops into one.
            Op::SameGesture => "Edit",
            // The snapshot path's label for the same action (`snap("Preset")`).
            Op::TonalStack { .. } => "Preset",
            Op::Adjustments { .. } => "Adjustments",
            // `set_text_stroke`'s own snapshot label.
            Op::TextStroke { .. } => "Text Stroke",
            // `set_text_align`'s own snapshot label.
            Op::TextAlign { .. } => "Text Align",
            // `set_text_border`'s own snapshot label.
            Op::TextBorder { .. } => "Text Border",
            // `set_text_color_alpha`'s own snapshot label.
            Op::TextColorAlpha { .. } => "Text Color",
            // A panel restyle, like sloppiness: the stroke's color row.
            Op::ShapeStrokeAlpha { .. } => "Edit Shape",
            // Never a step's name: `gesture_labels` names the op it joins.
            Op::Frame { .. } => "Edit",
        }
    }
}

impl Op {
    /// The `TextStroke` op for an outline, in the wire's flat form.
    pub(crate) fn text_stroke(id: u32, s: crate::annotations::TextStroke) -> Op {
        Op::TextStroke {
            id,
            width: s.width,
            rgba: [s.r, s.g, s.b, s.a],
        }
    }

    /// The `TextBorder` op for a box border, in the wire's flat form.
    pub(crate) fn text_border(id: u32, b: crate::annotations::TextBorder) -> Op {
        Op::TextBorder {
            id,
            width: b.width,
            rgba: [b.r, b.g, b.b, b.a],
        }
    }
}

/// Errors from decoding an encoded op.
#[derive(Debug, PartialEq, Eq)]
pub enum OpError {
    /// Byte stream was empty (no version byte).
    Empty,
    /// Version byte did not match [`OP_FORMAT_VERSION`].
    UnsupportedVersion(u8),
    /// Payload failed to deserialize.
    Decode,
}

impl std::fmt::Display for OpError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            OpError::Empty => write!(f, "empty op byte stream"),
            OpError::UnsupportedVersion(v) => {
                write!(
                    f,
                    "unsupported op format version {v} (expected {OP_FORMAT_VERSION})"
                )
            }
            OpError::Decode => write!(f, "op payload failed to decode"),
        }
    }
}

impl std::error::Error for OpError {}

/// Encode an op as `[version byte] ++ postcard(op)`.
pub fn encode_op(op: &Op) -> Vec<u8> {
    let mut out = Vec::with_capacity(32);
    out.push(OP_FORMAT_VERSION);
    // postcard serialization of a plain data enum is infallible in practice;
    // if it ever fails we surface an empty-payload stream rather than panic.
    if let Ok(body) = postcard::to_allocvec(op) {
        out.extend_from_slice(&body);
    }
    out
}

/// Decode an op, validating the leading version byte first.
///
/// Accepts **everything from 2 up to [`OP_FORMAT_VERSION`]**: every step since
/// v2 has only APPENDED enum variants, so a byte sequence any of those writers
/// could produce means exactly the same thing here. v1 is still rejected (its
/// structs differ).
///
/// ⚠️ Written as a RANGE on purpose. It used to read
/// `ver != OP_FORMAT_VERSION && ver != 2`, which described "2 and the current
/// version" — correct on the day it was written and quietly wrong the moment
/// v4 landed, because v3 stopped being the current version and every v3 op
/// frame in a user's IndexedDB started coming back `UnsupportedVersion(3)`.
/// (`v3_op_bytes_still_decode_under_v4` is what caught it.) Enumerating the
/// accepted versions one by one is a list somebody has to remember to extend;
/// the range extends itself, and the append-only rule stated on
/// [`OP_FORMAT_VERSION`] is what makes it sound. A future step that is NOT
/// append-only must narrow this deliberately, not inherit it.
pub fn decode_op(bytes: &[u8]) -> Result<Op, OpError> {
    let (&ver, body) = bytes.split_first().ok_or(OpError::Empty)?;
    if !(2..=OP_FORMAT_VERSION).contains(&ver) {
        return Err(OpError::UnsupportedVersion(ver));
    }
    let op: Op = postcard::from_bytes(body).map_err(|_| OpError::Decode)?;
    // ⚠️ NORMALISE THE SKIPPED QUAD, and this is not cosmetic.
    //
    // `TextParams::perspective` is `#[serde(skip)]`, so it decodes as all-zero
    // — a collapsed point, not the identity the field actually means when
    // unset. `wrap_width` and `box_height` get away without this step because
    // their skipped default (0) IS their semantic default; the quad's is not.
    //
    // What breaks without it: `oplog_sync_annotations` diffs the log
    // document's `TextParams` against the live annotation's. The live one
    // holds the identity, the decoded one held all-zero, so they compared
    // unequal on EVERY sync and the recorder appended a fresh
    // `Op::TextPerspective` each time — an op log that grows without the user
    // doing anything. Caught by `postcard_round_trip_every_variant`.
    Ok(match op {
        Op::TextAdd(mut p) => {
            p.perspective = default_quad_if_unset(p.perspective);
            Op::TextAdd(p)
        }
        Op::TextEdit(mut p) => {
            p.perspective = default_quad_if_unset(p.perspective);
            Op::TextEdit(p)
        }
        // Shapes carry the same skipped quad since v8.76, so they need the
        // same promotion — and for the same reason, not merely by analogy:
        // `oplog_sync_annotations` diffs `ShapeParams` the way it diffs
        // `TextParams`, so an all-zero decode would differ from the live
        // identity on every sync and append a `ShapePerspective` op forever.
        Op::ShapeAdd(mut p) => {
            p.perspective = default_quad_if_unset(p.perspective);
            Op::ShapeAdd(p)
        }
        Op::ShapeEdit(mut p) => {
            p.perspective = default_quad_if_unset(p.perspective);
            Op::ShapeEdit(p)
        }
        other => other,
    })
}

/// Frame a slice of ops for persistence: `[u32 LE frame-length][frame]*`,
/// where each frame is [`encode_op`]'s output. The framing lets a chunk hold
/// any number of ops while staying self-describing.
pub fn encode_op_frames(ops: &[Op]) -> Vec<u8> {
    let mut out = Vec::new();
    for op in ops {
        let frame = encode_op(op);
        out.extend_from_slice(&(frame.len() as u32).to_le_bytes());
        out.extend_from_slice(&frame);
    }
    out
}

/// Decode a persisted frame stream back into ops. Rejects truncated frames
/// and any frame whose version byte doesn't match — a torn tail can't decode
/// into silently-wrong history.
pub fn decode_op_frames(bytes: &[u8]) -> Result<Vec<Op>, OpError> {
    let mut ops = Vec::new();
    let mut at = 0usize;
    while at < bytes.len() {
        if at + 4 > bytes.len() {
            return Err(OpError::Decode);
        }
        let len =
            u32::from_le_bytes([bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]]) as usize;
        at += 4;
        if at + len > bytes.len() {
            return Err(OpError::Decode);
        }
        ops.push(decode_op(&bytes[at..at + len])?);
        at += len;
    }
    Ok(ops)
}

/// The first runtime face a log's Smart strokes would replay against without
/// its bytes, or `None`. PARKING_LOT 12-19-2026 (CodeRabbit on #659).
///
/// `Op::SmartStroke` rebuilds its edge map from the composite, text included,
/// and a text in a face that is not registered is drawn in the embedded Sans.
/// So a Smart stroke painted near it can replay with other pixels than the
/// live brush painted, and the composite check cannot see it: it compares the
/// rebuilt engine with the rebuilt log. The restore asks this after its
/// bounded font wait and refuses such a log, so the resume uses the working
/// copy, as it does for any refused log.
///
/// Conservative on purpose: any text the log ever holds (the base keyframe's,
/// then each `TextAdd` / `TextEdit` / `TextFont` in order, even a text removed
/// later) in a face `registered` says is missing counts, with or without a
/// Smart stroke near it. A log with no Smart stroke is never refused here.
pub fn smart_stroke_missing_face(
    base_texts: &[TextParams],
    ops: &[Op],
    registered: impl Fn(&str, bool) -> bool,
) -> Option<String> {
    if !ops.iter().any(|op| matches!(op, Op::SmartStroke { .. })) {
        return None;
    }
    let missing = |font: &str, bold: bool| (!registered(font, bold)).then(|| font.to_string());
    // text id → (face, bold), as replay would hold them.
    let mut faces: std::collections::HashMap<u32, (String, bool)> =
        std::collections::HashMap::new();
    for t in base_texts {
        if let Some(f) = missing(&t.font_id, t.bold) {
            return Some(f);
        }
        faces.insert(t.id, (t.font_id.clone(), t.bold));
    }
    for op in ops {
        let id = match op {
            // `font_id` is not on the wire (`#[serde(skip)]`): an edit keeps
            // the face it had, and a `TextFont` sets it.
            Op::TextAdd(p) | Op::TextEdit(p) => {
                faces
                    .entry(p.id)
                    .or_insert_with(|| (String::new(), p.bold))
                    .1 = p.bold;
                p.id
            }
            Op::TextFont { id, font_id } => {
                faces.entry(*id).or_insert_with(|| (String::new(), false)).0 = font_id.clone();
                *id
            }
            _ => continue,
        };
        if let Some((font, bold)) = faces.get(&id) {
            if let Some(f) = missing(font, *bold) {
                return Some(f);
            }
        }
    }
    None
}

/// Serialize the parts of a base/keyframe snapshot that flat pixels can't
/// carry: the annotation lists AND the Canvas metadata (postcard,
/// version-prefixed).
///
/// Keeping pre-log annotations LIVE across a persist→restore round trip is what
/// lets TextEdit/TextRemove ops on them replay exactly. The Canvas rides along
/// for the same reason: the persisted pixel plane is the CONTENT layer only
/// (ADR-016), so without these params a restore would rebuild the document with
/// a transparent artboard instead of the user's fill.
pub fn encode_annotations(
    texts: &[TextParams],
    shapes: &[ShapeParams],
    canvas: Option<CanvasParams>,
) -> Vec<u8> {
    let mut out = Vec::with_capacity(16);
    out.push(OP_FORMAT_VERSION);
    // v3 appends the per-text wrap widths as a trailing tuple element, making
    // a v3 blob a strict prefix-extension of a v2 one — which is exactly what
    // lets `decode_annotations` read both. Parallel to `texts` by index.
    // v4 appends the box heights the same way, one element further out.
    // v5 appends the corner quads one element further out again.
    // v6 appends the SHAPE quads, parallel to `shapes` by index — the seventh
    // element, and the same prefix-extension trick for the fourth time.
    // v7 appends the per-shape SLOOPINESS (0–100), parallel to `shapes` by
    // index — the eighth element, same trick. `ShapeParams::sloppiness` is
    // `#[serde(skip)]`, so this tuple is the ONLY place a keyframe carries it:
    // the op log still mirrors it with `Op::ShapeSloppiness` appended frames.
    // v8 appends the per-TEXT typeface ids — the ninth element, parallel to
    // `texts` by index, same trick again.
    // v9 appends the per-shape ROTATION (degrees) as the tenth element and the
    // per-shape STAR POINTS (canonical u8) as the eleventh — same trick, same
    // reason: both fields are `#[serde(skip)]`, so these vectors are the only
    // place a keyframe carries them.
    let wraps: Vec<u32> = texts.iter().map(|t| t.wrap_width).collect();
    let heights: Vec<u32> = texts.iter().map(|t| t.box_height).collect();
    let quads: Vec<[(f32, f32); 4]> = texts.iter().map(|t| t.perspective).collect();
    let shape_quads: Vec<[(f32, f32); 4]> = shapes.iter().map(|s| s.perspective).collect();
    let shape_sloppiness: Vec<u8> = shapes.iter().map(|s| s.sloppiness).collect();
    let fonts: Vec<&str> = texts.iter().map(|t| t.font_id.as_str()).collect();
    let shape_rotations: Vec<f64> = shapes.iter().map(|s| s.rotation_deg).collect();
    let shape_star_points: Vec<u8> = shapes.iter().map(|s| s.star_points).collect();
    // v11 appends the per-shape CORNER RADII as the twelfth element.
    let shape_corner_radii: Vec<[u16; 4]> = shapes.iter().map(|s| s.corner_radii).collect();
    // v15 appends the per-TEXT OUTLINE (width, rgba) as the thirteenth.
    let text_strokes: Vec<(u32, [u8; 4])> = texts
        .iter()
        .map(|t| {
            (
                t.stroke.width,
                [t.stroke.r, t.stroke.g, t.stroke.b, t.stroke.a],
            )
        })
        .collect();
    // v16 appends the per-TEXT line alignment as the fourteenth.
    let text_aligns: Vec<u8> = texts.iter().map(|t| t.align).collect();
    // v17 appends the per-TEXT box border (width, rgba) as the fifteenth.
    let text_borders: Vec<(u32, [u8; 4])> = texts
        .iter()
        .map(|t| {
            (
                t.border.width,
                [t.border.r, t.border.g, t.border.b, t.border.a],
            )
        })
        .collect();
    // v18 appends the per-TEXT fill alpha and the per-SHAPE stroke alpha as
    // ONE sixteenth element, a pair: serde implements tuples up to sixteen
    // elements, and this is the sixteenth. The next axis needs a nested tail.
    let alphas: (Vec<u8>, Vec<u8>) = (
        texts.iter().map(|t| t.a).collect(),
        shapes.iter().map(|s| s.a).collect(),
    );
    if let Ok(body) = postcard::to_allocvec(&(
        texts,
        shapes,
        canvas,
        &wraps,
        &heights,
        &quads,
        &shape_quads,
        &shape_sloppiness,
        &fonts,
        &shape_rotations,
        &shape_star_points,
        &shape_corner_radii,
        &text_strokes,
        &text_aligns,
        &text_borders,
        &alphas,
    )) {
        out.extend_from_slice(&body);
    }
    out
}

/// Inverse of [`encode_annotations`].
///
/// A v1 blob (annotations only, no Canvas) is rejected by the version byte, not
/// mis-decoded — the whole point of the prefix. Its log's op frames are v1 too
/// and would be rejected alongside it, so `oplog_restore` cleanly returns false
/// and the caller falls back to the snapshot/archive path. No silent
/// mis-decode, and no data loss: the op log is a derived undo/persistence
/// layer, and the image itself is persisted separately.
#[allow(clippy::type_complexity)]
pub fn decode_annotations(
    bytes: &[u8],
) -> Result<(Vec<TextParams>, Vec<ShapeParams>, Option<CanvasParams>), OpError> {
    let (&ver, body) = bytes.split_first().ok_or(OpError::Empty)?;
    // Same range, same reasoning, as `decode_op` — read the ⚠️ there before
    // changing either. Every version from 2 up is a strict prefix-extension of
    // the one before it, which is what the narrowing ladder below relies on.
    if !(2..=OP_FORMAT_VERSION).contains(&ver) {
        return Err(OpError::UnsupportedVersion(ver));
    }
    // Widest tuple first, narrowing on failure. Each older blob simply runs
    // out of bytes at the element it never wrote, so the fallback fires and
    // the missing values default to 0 — "size the box to the text" on both
    // axes, which is precisely what a v2 or v3 document meant.
    type V8 = (
        Vec<TextParams>,
        Vec<ShapeParams>,
        Option<CanvasParams>,
        Vec<u32>,
        Vec<u32>,
        Vec<[(f32, f32); 4]>,
        Vec<[(f32, f32); 4]>,
        Vec<u8>,
        Vec<String>,
    );
    // v9 is read THROUGH the v8 branch, not beside it. A postcard tuple is its
    // elements back to back, so a v9 blob is a v8 blob with two more vectors
    // after it: `take_from_bytes` decodes the v8 prefix and hands back the
    // tail, and the tail either holds (rotations, star points) or is empty.
    // A separate `V9` branch meant a second copy of everything below plus a
    // second postcard decoder for the 11-tuple — ~5 KB of wasm (measured on
    // the v8 form of this trick) for two loops.
    if let Ok((
        (
            mut texts,
            mut shapes,
            canvas,
            wraps,
            heights,
            quads,
            shape_quads,
            shape_sloppiness,
            fonts,
        ),
        v9_tail,
    )) = postcard::take_from_bytes::<V8>(body)
    {
        for (t, w) in texts.iter_mut().zip(wraps) {
            t.wrap_width = w;
        }
        for (t, h) in texts.iter_mut().zip(heights) {
            t.box_height = h;
        }
        for (t, q) in texts.iter_mut().zip(quads) {
            t.perspective = default_quad_if_unset(q);
        }
        for (sp, q) in shapes.iter_mut().zip(shape_quads) {
            sp.perspective = default_quad_if_unset(q);
        }
        for (sp, sl) in shapes.iter_mut().zip(shape_sloppiness) {
            sp.sloppiness = sl;
        }
        for (t, f) in texts.iter_mut().zip(fonts) {
            t.font_id = f;
        }
        // Empty tail = a v8 (or older-with-fonts) blob: every shape unrotated
        // and five-pointed, which is what `#[serde(skip)]` already left and
        // what v8 meant.
        if let Ok(((rotations, star_points), v11_tail)) =
            postcard::take_from_bytes::<(Vec<f64>, Vec<u8>)>(v9_tail)
        {
            // Normalized on the way in, like every other door the values come
            // through: a stored NaN would otherwise reach every outline point.
            for (sp, r) in shapes.iter_mut().zip(rotations) {
                sp.rotation_deg = crate::annotations::normalize_rotation_deg(r);
            }
            for (sp, n) in shapes.iter_mut().zip(star_points) {
                sp.star_points = crate::annotations::canonical_star_points(sp.kind, n);
            }
            // v11: the same move once more. An empty tail is a v9 blob, and
            // every shape keeps the square corners the skip left it.
            if let Ok((radii, v15_tail)) = postcard::take_from_bytes::<Vec<[u16; 4]>>(v11_tail) {
                for (sp, r) in shapes.iter_mut().zip(radii) {
                    sp.corner_radii = crate::annotations::canonical_corner_radii(sp.kind, &r);
                }
                // v15: the text outlines. An empty tail is a v14-or-older
                // blob, and every text keeps the "no outline" the skip left.
                if let Ok((strokes, v16_tail)) =
                    postcard::take_from_bytes::<Vec<(u32, [u8; 4])>>(v15_tail)
                {
                    for (t, (w, c)) in texts.iter_mut().zip(strokes) {
                        t.stroke = crate::annotations::TextStroke::new(w, c[0], c[1], c[2], c[3]);
                    }
                    // v16: the line alignments. An empty tail is a
                    // v15-or-older blob, and every text keeps Left.
                    if let Ok((aligns, v17_tail)) = postcard::take_from_bytes::<Vec<u8>>(v16_tail) {
                        for (t, al) in texts.iter_mut().zip(aligns) {
                            t.align = crate::annotations::canonical_text_align(al);
                        }
                        // v17: the box borders. An empty tail is a
                        // v16-or-older blob, and every text keeps no border.
                        if let Ok((borders, v18_tail)) =
                            postcard::take_from_bytes::<Vec<(u32, [u8; 4])>>(v17_tail)
                        {
                            for (t, (w, c)) in texts.iter_mut().zip(borders) {
                                t.border =
                                    crate::annotations::TextBorder::new(w, c[0], c[1], c[2], c[3]);
                            }
                            // v18: the alphas. An empty tail is a v17-or-older
                            // blob, and everything keeps the opaque 255 the
                            // field's serde default already gave it.
                            if let Ok((text_alphas, shape_alphas)) =
                                postcard::from_bytes::<(Vec<u8>, Vec<u8>)>(v18_tail)
                            {
                                for (t, a) in texts.iter_mut().zip(text_alphas) {
                                    t.a = a;
                                }
                                for (sp, a) in shapes.iter_mut().zip(shape_alphas) {
                                    sp.a = a;
                                }
                            }
                        }
                    }
                }
            }
        }
        return Ok((texts, shapes, canvas));
    }
    type V7 = (
        Vec<TextParams>,
        Vec<ShapeParams>,
        Option<CanvasParams>,
        Vec<u32>,
        Vec<u32>,
        Vec<[(f32, f32); 4]>,
        Vec<[(f32, f32); 4]>,
        Vec<u8>,
    );
    if let Ok((
        mut texts,
        mut shapes,
        canvas,
        wraps,
        heights,
        quads,
        shape_quads,
        shape_sloppiness,
    )) = postcard::from_bytes::<V7>(body)
    {
        for (t, w) in texts.iter_mut().zip(wraps) {
            t.wrap_width = w;
        }
        for (t, h) in texts.iter_mut().zip(heights) {
            t.box_height = h;
        }
        for (t, q) in texts.iter_mut().zip(quads) {
            t.perspective = default_quad_if_unset(q);
        }
        for (sp, q) in shapes.iter_mut().zip(shape_quads) {
            sp.perspective = default_quad_if_unset(q);
        }
        for (sp, sl) in shapes.iter_mut().zip(shape_sloppiness) {
            sp.sloppiness = sl;
        }
        return Ok((texts, shapes, canvas));
    }
    type V6 = (
        Vec<TextParams>,
        Vec<ShapeParams>,
        Option<CanvasParams>,
        Vec<u32>,
        Vec<u32>,
        Vec<[(f32, f32); 4]>,
        Vec<[(f32, f32); 4]>,
    );
    if let Ok((mut texts, mut shapes, canvas, wraps, heights, quads, shape_quads)) =
        postcard::from_bytes::<V6>(body)
    {
        for (t, w) in texts.iter_mut().zip(wraps) {
            t.wrap_width = w;
        }
        for (t, h) in texts.iter_mut().zip(heights) {
            t.box_height = h;
        }
        for (t, q) in texts.iter_mut().zip(quads) {
            t.perspective = default_quad_if_unset(q);
        }
        for (sp, q) in shapes.iter_mut().zip(shape_quads) {
            sp.perspective = default_quad_if_unset(q);
        }
        return Ok((texts, shapes, canvas));
    }
    type V5 = (
        Vec<TextParams>,
        Vec<ShapeParams>,
        Option<CanvasParams>,
        Vec<u32>,
        Vec<u32>,
        Vec<[(f32, f32); 4]>,
    );
    if let Ok((mut texts, mut shapes, canvas, wraps, heights, quads)) =
        postcard::from_bytes::<V5>(body)
    {
        for (t, w) in texts.iter_mut().zip(wraps) {
            t.wrap_width = w;
        }
        for (t, h) in texts.iter_mut().zip(heights) {
            t.box_height = h;
        }
        for (t, q) in texts.iter_mut().zip(quads) {
            t.perspective = default_quad_if_unset(q);
        }
        // No shape-quad element at all — every shape is unwarped.
        for sp in shapes.iter_mut() {
            sp.perspective = crate::perspective::IDENTITY_QUAD;
        }
        return Ok((texts, shapes, canvas));
    }
    type V4 = (
        Vec<TextParams>,
        Vec<ShapeParams>,
        Option<CanvasParams>,
        Vec<u32>,
        Vec<u32>,
    );
    if let Ok((mut texts, mut shapes, canvas, wraps, heights)) = postcard::from_bytes::<V4>(body) {
        for (t, w) in texts.iter_mut().zip(wraps) {
            t.wrap_width = w;
        }
        for (t, h) in texts.iter_mut().zip(heights) {
            t.box_height = h;
        }
        // No quad element at all — every annotation is unwarped.
        for t in texts.iter_mut() {
            t.perspective = crate::perspective::IDENTITY_QUAD;
        }
        for sp in shapes.iter_mut() {
            sp.perspective = crate::perspective::IDENTITY_QUAD;
        }
        return Ok((texts, shapes, canvas));
    }
    type V3 = (
        Vec<TextParams>,
        Vec<ShapeParams>,
        Option<CanvasParams>,
        Vec<u32>,
    );
    if let Ok((mut texts, mut shapes, canvas, wraps)) = postcard::from_bytes::<V3>(body) {
        for (t, w) in texts.iter_mut().zip(wraps) {
            t.wrap_width = w;
        }
        for t in texts.iter_mut() {
            t.perspective = crate::perspective::IDENTITY_QUAD;
        }
        for sp in shapes.iter_mut() {
            sp.perspective = crate::perspective::IDENTITY_QUAD;
        }
        return Ok((texts, shapes, canvas));
    }
    type V2 = (Vec<TextParams>, Vec<ShapeParams>, Option<CanvasParams>);
    let (mut texts, mut shapes, canvas) =
        postcard::from_bytes::<V2>(body).map_err(|_| OpError::Decode)?;
    for t in texts.iter_mut() {
        t.perspective = crate::perspective::IDENTITY_QUAD;
    }
    for sp in shapes.iter_mut() {
        sp.perspective = crate::perspective::IDENTITY_QUAD;
    }
    Ok((texts, shapes, canvas))
}

// ── The replay document ─────────────────────────────────────────────────────

/// The Canvas fill as DOCUMENT METADATA (ADR-016) — everything needed to
/// reproduce the artboard fill's contribution to the composite, and nothing
/// more.
///
/// Deliberately NOT (pad, size, RGBA): the fill spans the whole document, so
/// its size IS the document's size and `pad` is not needed to render it —
/// storing either would be a second source of truth that can silently disagree
/// with the layer geometry. `visible` and `opacity` ARE stored, because the
/// engine composites the Canvas layer through them and the log's composite must
/// match the engine's byte-for-byte or the sync check breaks the log.
///
/// Ops never touch this. It is refreshed from the engine (`canvas_params`) and
/// applied uniformly across the log's base, keyframes and live document —
/// metadata is not versioned by the op stream, so undo does not rewind the
/// canvas color.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct CanvasParams {
    pub r: u8,
    pub g: u8,
    pub b: u8,
    pub a: u8,
    pub visible: bool,
    pub opacity: f64,
}

/// The state ops replay over: the single CONTENT layer's pixels plus its live
/// annotation lists, plus the Canvas metadata needed to reconstruct the full
/// visual. See the module doc ("The document model") and ADR-016.
#[derive(Clone)]
pub struct Document {
    pub pixels: TileBuffer,
    pub texts: Vec<TextParams>,
    pub shapes: Vec<ShapeParams>,
    /// The artboard fill under `pixels`, when the document has one. `None` for
    /// a single-layer (`load_image`) document.
    pub canvas: Option<CanvasParams>,
    /// Where the opened file sits (ADR-127). In no saved base: [`base_frame`].
    pub frame: Option<crate::frame::DocFrame>,
    /// Runtime replay pixels, shared by cloned keyframes. Persistence restores from op 0, where
    /// the first Adjustments op reconstructs it; no pixel payload is encoded.
    adjustment_base: Option<std::sync::Arc<[u8]>>,
}

impl Document {
    pub fn new(width: u32, height: u32) -> Self {
        Self {
            pixels: TileBuffer::new(width, height),
            texts: Vec::new(),
            shapes: Vec::new(),
            canvas: None,
            frame: None,
            adjustment_base: None,
        }
    }

    pub fn width(&self) -> u32 {
        self.pixels.width()
    }

    pub fn height(&self) -> u32 {
        self.pixels.height()
    }

    /// The layer pixels as a flat RGBA buffer (row-major).
    fn pixels_flat(&self) -> Vec<u8> {
        let mut flat = vec![0u8; (self.width() as usize) * (self.height() as usize) * 4];
        self.pixels.blit_to_flat(&mut flat);
        flat
    }

    /// The CONTENT layer as the engine's `render_layer` would produce it:
    /// pixels, then shapes, then text tiles — the same order and the same
    /// rasterisation calls (no mask, opacity 1, nothing being edited).
    fn content_flat(&self) -> Vec<u8> {
        let w = self.width();
        let h = self.height();
        let mut flat = self.pixels_flat();
        for s in &self.shapes {
            crate::annotations::render_shape_into(&mut flat, w, h, &s.to_annotation());
        }
        for t in &self.texts {
            let (tile, tile_w, tile_h, off_x, off_y) = build_text_tile(t);
            crate::transform::paste_region(
                &mut flat,
                w as i32,
                h as i32,
                &tile,
                tile_w,
                tile_h,
                t.x + off_x,
                t.y + off_y,
            );
        }
        flat
    }

    /// Render the user-visible canvas — the Canvas fill (when present and
    /// visible) with the content layer composited over it, exactly as the
    /// engine's `composite_layers_into` does it for a Canvas + content stack:
    /// zeroed buffer, `blend_over` the fill scaled by its opacity, `blend_over`
    /// the rendered content.
    ///
    /// This calls the ENGINE's own `blend_over` rather than re-deriving the
    /// arithmetic, so the log's composite is byte-identical to the engine's by
    /// construction — which is what the op-log sync check hashes. Getting this
    /// even one rounding step wrong would break every log on a Canvas document.
    pub fn composite_flat(&self) -> Vec<u8> {
        let content = self.content_flat();
        let Some(c) = self.canvas.filter(|c| c.visible) else {
            // No Canvas: the content IS the composite. (The engine's
            // single-visible-opaque-layer fast path is a straight copy, and
            // `blend_over` onto a transparent buffer is the identity for
            // opacity 1 — the two agree, which is why today's single-layer
            // logs hash equal.)
            return content;
        };
        let n = content.len();
        let mut fill = vec![0u8; n];
        for px in fill.chunks_exact_mut(4) {
            px[0] = c.r;
            px[1] = c.g;
            px[2] = c.b;
            px[3] = c.a;
        }
        let mut out = vec![0u8; n];
        crate::layer::blend_over(&mut out, &fill, c.opacity);
        crate::layer::blend_over(&mut out, &content, 1.0);
        out
    }

    /// Content hash of the user-visible canvas (composite, not just pixels)
    /// — annotation ops change this even though they leave `pixels` alone.
    pub fn composite_hash(&self) -> u64 {
        let mut buf = TileBuffer::new(self.width(), self.height());
        buf.blit_from_flat(&self.composite_flat(), self.width(), self.height());
        buf.content_hash()
    }
}

/// Build a text annotation's pre-rendered tile through the ENGINE'S OWN text
/// builder, `build_text_annotation` — the one every live path (add, edit, the
/// box setters, restore) uses. Returns (pixels, w, h, off_x, off_y).
///
/// It used to call the inner `build_annotation_tile` directly, which skips
/// the two stages `build_text_annotation` adds around it: the WRAP (the tile
/// draws the text broken to the box's width) and the PERSPECTIVE warp. So a
/// wrapped or warped text replayed as one unwarped line, the log's composite
/// no longer matched the engine's, the save read that as an edit missing from
/// the log and retired it, and a reload came back from the archive instead of
/// the log (33a, ADR-024-F7). One builder means the two can't drift again.
fn build_text_tile(t: &TextParams) -> (Vec<u8>, u32, u32, i32, i32) {
    let a = crate::annotations::build_text_annotation(
        0,
        &t.text,
        t.wrap_width,
        t.box_height,
        t.perspective,
        t.font_size,
        t.r,
        t.g,
        t.b,
        t.bold,
        0,
        0,
        t.rotation_deg,
        t.background_kind,
        t.bg_r,
        t.bg_g,
        t.bg_b,
        t.bg_a,
        t.bg_padding,
        t.bg_corner_radius,
        t.bg_tail,
        t.shadow_box,
        t.shadow_text,
        t.shadow_r,
        t.shadow_g,
        t.shadow_b,
        t.shadow_a,
        t.shadow_dx,
        t.shadow_dy,
        t.shadow_blur,
        &t.font_id,
        t.stroke,
        t.align,
        t.border,
        t.a,
    );
    let pixels =
        std::sync::Arc::try_unwrap(a.tile_pixels).unwrap_or_else(|shared| (*shared).clone());
    (pixels, a.tile_w, a.tile_h, a.tile_offset_x, a.tile_offset_y)
}

// ── Applying ops ─────────────────────────────────────────────────────────────

/// A brush stroke, Regular (`smart: None`, [`Op::Stroke`]) or Smart
/// (`Some((strength, canvas))`, [`Op::SmartStroke`]), through the live brush's
/// own kernels: `segment_dab_centers` for placement, `dab_coverage` or
/// `smart_dab_coverage` per dab, `composite_stroke_bbox` once at the end.
fn apply_stroke(
    doc: &mut Document,
    points: &[(f64, f64)],
    brush: &Brush,
    smart: Option<(u8, Option<CanvasParams>)>,
) {
    let w = doc.width();
    let h = doc.height();
    if w == 0 || h == 0 || points.is_empty() {
        return;
    }
    let wi = w as i32;
    let hi = h as i32;
    let n = (w as usize) * (h as usize);
    // Smart: the edges the live brush read in `paint_begin` — the composite
    // as it stood before this stroke — through the same cost-map function.
    // The document here IS that state (replay is in order); only the Canvas
    // is taken from the op, because the log keeps the Canvas as unversioned
    // metadata (ADR-016) and today's fill need not be the one painted over.
    let mut smart = smart.map(|(strength, canvas)| {
        let today = std::mem::replace(&mut doc.canvas, canvas);
        let before = doc.composite_flat();
        doc.canvas = today;
        let cost = crate::paint::smart_edge_cost(&before, w as usize, h as usize);
        (strength, cost, Vec::new(), vec![false; n], Vec::new())
    });
    // Whole-stroke coverage, then ONE composite over the union bbox —
    // provably identical to the live brush's incremental recomposites: the
    // composite is a pure function of (base, final coverage) at every pixel.
    // Plain coverage also max-combines (order/duplicate insensitive); Smart
    // coverage does not (each dab rolls back to the coverage before it), so
    // dabs go in the live stroke's own order either way.
    let mut cov = vec![0u8; n];
    let mut bbox: Option<(i32, i32, i32, i32)> = None;
    let mut dab = |cx: f64, cy: f64, cov: &mut [u8]| match smart.as_mut() {
        None => crate::paint::dab_coverage(cov, wi, hi, cx, cy, brush.radius, brush.hardness),
        Some((strength, cost, prev, reach, stack)) => crate::paint::smart_dab_coverage(
            cov,
            wi,
            hi,
            cx,
            cy,
            brush.radius,
            brush.hardness,
            cost,
            *strength,
            crate::paint::SmartScratch { prev, reach, stack },
        ),
    };
    let merge = |bb: (i32, i32, i32, i32), bbox: &mut Option<(i32, i32, i32, i32)>| {
        *bbox = Some(match *bbox {
            None => bb,
            Some(a) => (a.0.min(bb.0), a.1.min(bb.1), a.2.max(bb.2), a.3.max(bb.3)),
        });
    };
    // The down-point dab, then each painted segment — the same call sequence
    // as paint_down + paint_move (stabilizer already resolved: `points` is the
    // painted polyline).
    if let Some(bb) = dab(points[0].0, points[0].1, &mut cov) {
        merge(bb, &mut bbox);
    }
    for k in 1..points.len() {
        let (x0, y0) = points[k - 1];
        let (x1, y1) = points[k];
        for (cx, cy) in crate::paint::segment_dab_centers(x0, y0, x1, y1, brush.radius) {
            if let Some(bb) = dab(cx, cy, &mut cov) {
                merge(bb, &mut bbox);
            }
        }
    }
    if let Some((min_x, min_y, max_x, max_y)) = bbox {
        let mut flat = doc.pixels_flat();
        let base = flat.clone();
        crate::paint::composite_stroke_bbox(
            &mut flat,
            &base,
            &cov,
            wi,
            min_x,
            min_y,
            max_x,
            max_y,
            (brush.r, brush.g, brush.b),
            brush.opacity,
            brush.erase,
        );
        doc.pixels.blit_from_flat(&flat, w, h);
    }
}

/// Apply a single op to a document. Pixel ops route through the engine's own
/// kernels (see the module doc, "Apply fidelity").
pub fn apply(op: &Op, doc: &mut Document) {
    if !matches!(op, Op::Adjustments { .. } | Op::SameGesture) {
        doc.adjustment_base = None;
    }
    match op {
        Op::Frame { kind, x, y, w, h } => {
            doc.frame = crate::frame::DocFrame::from_parts(*kind, *x, *y, *w, *h);
        }
        Op::FillRegion { rect, color } => {
            let c = [color.r, color.g, color.b, color.a];
            let x0 = rect.x.max(0);
            let y0 = rect.y.max(0);
            let x1 = (rect.x + rect.w as i32)
                .min(doc.pixels.width() as i32)
                .max(x0);
            let y1 = (rect.y + rect.h as i32)
                .min(doc.pixels.height() as i32)
                .max(y0);
            for y in y0..y1 {
                for x in x0..x1 {
                    doc.pixels.set_pixel(x, y, c);
                }
            }
        }
        Op::Crop { rect } => {
            let (ow, oh) = (doc.width(), doc.height());
            if ow == 0 || oh == 0 {
                return;
            }
            // Pixels through the engine's own crop...
            let cx = (rect.x.max(0) as u32).min(ow - 1);
            let cy = (rect.y.max(0) as u32).min(oh - 1);
            let flat = doc.pixels_flat();
            let (out, nw, nh) = crate::transform::crop(&flat, ow, oh, cx, cy, rect.w, rect.h);
            doc.pixels.blit_from_flat(&out, nw, nh);
            if (nw, nh) != (ow, oh) {
                doc.frame = None; // as `crop_in_place` drops it
            }
            // ...and annotations shifted by the crop origin, exactly as
            // `crop_in_place` shifts them.
            let dx = -(cx as i32);
            let dy = -(cy as i32);
            shift_annotations(doc, dx, dy);
        }
        Op::Levels(p) => {
            let lut = build_levels_lut(p);
            doc.pixels.map_pixels_mut(|px| {
                // Leave fully-transparent pixels untouched so transparent space
                // (incl. edge-tile padding) stays pristine and hashes stably.
                if px[3] == 0 {
                    px
                } else {
                    [
                        lut[px[0] as usize],
                        lut[px[1] as usize],
                        lut[px[2] as usize],
                        px[3],
                    ]
                }
            });
        }
        Op::Stroke { points, brush } => apply_stroke(doc, points, brush, None),
        Op::SmartStroke {
            points,
            brush,
            strength,
            canvas,
        } => apply_stroke(doc, points, brush, Some((*strength, *canvas))),
        Op::Blur {
            points,
            radius,
            intensity,
        } => {
            let w = doc.width();
            let h = doc.height();
            if w == 0 || h == 0 || points.is_empty() {
                return;
            }
            // Same kernel construction as the live blur brush's per-intensity
            // cache; dabs are stamped in recorded order because each one
            // reads the previous dabs' output.
            let kernel = crate::filters::build_gaussian_kernel((*intensity).clamp(1, 30));
            let mut flat = doc.pixels_flat();
            let mut scratch_a = Vec::new();
            let mut scratch_b = Vec::new();
            for &(cx, cy) in points {
                crate::filters::gaussian_blur_region(
                    &mut flat,
                    w,
                    h,
                    cx,
                    cy,
                    *radius,
                    *intensity,
                    &mut scratch_a,
                    &mut scratch_b,
                    &kernel,
                );
            }
            doc.pixels.blit_from_flat(&flat, w, h);
        }
        Op::TextAdd(p) => {
            doc.texts.push(p.clone());
        }
        Op::TextEdit(p) => {
            if let Some(t) = doc.texts.iter_mut().find(|t| t.id == p.id) {
                // MERGE, not replace — ADR-060. The payload cannot carry the
                // four `#[serde(skip)]` axes, so the annotation keeps its own;
                // `TextParams::carry_skipped_from` is where the whole argument
                // lives.
                let mut next = p.clone();
                next.carry_skipped_from(t);
                *t = next;
            }
        }
        Op::TextRemove { id } => {
            doc.texts.retain(|t| t.id != *id);
        }
        Op::TextWrap { id, wrap_width } => {
            if let Some(t) = doc.texts.iter_mut().find(|t| t.id == *id) {
                t.wrap_width = *wrap_width;
            }
        }
        Op::TextBoxHeight { id, box_height } => {
            if let Some(t) = doc.texts.iter_mut().find(|t| t.id == *id) {
                t.box_height = *box_height;
            }
        }
        Op::TextPerspective { id, quad } => {
            if let Some(t) = doc.texts.iter_mut().find(|t| t.id == *id) {
                t.perspective = *quad;
            }
        }
        Op::ShapePerspective { id, quad } => {
            if let Some(sp) = doc.shapes.iter_mut().find(|s| s.id == *id) {
                sp.perspective = *quad;
            }
        }
        Op::ShapeSloppiness { id, sloppiness } => {
            if let Some(sp) = doc.shapes.iter_mut().find(|s| s.id == *id) {
                sp.sloppiness = *sloppiness;
            }
        }
        Op::TextFont { id, font_id } => {
            if let Some(t) = doc.texts.iter_mut().find(|t| t.id == *id) {
                t.font_id = font_id.clone();
            }
        }
        Op::TextStroke { id, width, rgba } => {
            if let Some(t) = doc.texts.iter_mut().find(|t| t.id == *id) {
                t.stroke =
                    crate::annotations::TextStroke::new(*width, rgba[0], rgba[1], rgba[2], rgba[3]);
            }
        }
        Op::TextAlign { id, align } => {
            if let Some(t) = doc.texts.iter_mut().find(|t| t.id == *id) {
                t.align = crate::annotations::canonical_text_align(*align);
            }
        }
        Op::TextBorder { id, width, rgba } => {
            if let Some(t) = doc.texts.iter_mut().find(|t| t.id == *id) {
                t.border =
                    crate::annotations::TextBorder::new(*width, rgba[0], rgba[1], rgba[2], rgba[3]);
            }
        }
        Op::TextColorAlpha { id, a } => {
            if let Some(t) = doc.texts.iter_mut().find(|t| t.id == *id) {
                t.a = *a;
            }
        }
        Op::ShapeStrokeAlpha { id, a } => {
            if let Some(sp) = doc.shapes.iter_mut().find(|s| s.id == *id) {
                sp.a = *a;
            }
        }
        Op::ShapeRotation { id, rotation_deg } => {
            if let Some(sp) = doc.shapes.iter_mut().find(|s| s.id == *id) {
                sp.rotation_deg = crate::annotations::normalize_rotation_deg(*rotation_deg);
            }
        }
        Op::ShapeStarPoints { id, star_points } => {
            if let Some(sp) = doc.shapes.iter_mut().find(|s| s.id == *id) {
                // Stored VERBATIM — not re-canonicalized against `sp.kind`. The
                // diff emits side ops BEFORE the ShapeEdit that may change the
                // kind, so a rect turned into a 7-point star arrives here while
                // the document still says rect; folding by kind would zero the
                // count and desync the log. The value was canonical when the
                // engine produced it, and the renderer clamps on read.
                sp.star_points = *star_points;
            }
        }
        Op::ShapeCornerRadii { id, radii } => {
            if let Some(sp) = doc.shapes.iter_mut().find(|s| s.id == *id) {
                // Verbatim, for the reason on ShapeStarPoints above.
                sp.corner_radii = *radii;
            }
        }
        // A grouping marker for undo; the document does not see it.
        Op::SameGesture => {}
        Op::Adjustments {
            new_session,
            brightness,
            contrast,
            saturation,
            shadows,
            highlights,
            sharpen,
            blur,
        } => {
            if *new_session || doc.adjustment_base.is_none() {
                doc.adjustment_base = Some(doc.pixels_flat().into());
            }
            let Some(base) = &doc.adjustment_base else {
                return;
            };
            let (w, h) = (doc.width(), doc.height());
            let mut flat = base.to_vec();
            let settings = crate::adjust::Adjust::new(
                *brightness,
                *contrast,
                *saturation,
                *shadows,
                *highlights,
                *sharpen,
                *blur,
            );
            crate::adjust::adjust_in_place(&mut flat, w, h, &settings);
            doc.pixels.blit_from_flat(&flat, w, h);
        }
        Op::TonalStack {
            brightness,
            contrast,
            highlights,
            shadows,
            saturation,
        } => {
            let stack = crate::presets::PresetStack {
                brightness: *brightness,
                contrast: *contrast,
                saturation: *saturation,
                shadows: *shadows,
                highlights: *highlights,
            };
            if stack.is_identity() {
                return;
            }
            // Flat, through the SAME `apply_stack` the live `preset_apply`
            // runs over `layer.buf.data`, so replay walks exactly the bytes
            // the live path walked (the content layer is W×H, with no tile
            // padding). One W×H copy per replayed op: replay only, never the
            // flush path. Not `map_pixels_mut`: the filters are SIMD slices,
            // and a per-pixel closure would be a second implementation.
            let (w, h) = (doc.width(), doc.height());
            let mut flat = doc.pixels_flat();
            crate::presets::apply_stack(&mut flat, &stack);
            doc.pixels.blit_from_flat(&flat, w, h);
        }
        Op::PerspectiveWarp { rect, quad } => {
            let (w, h) = (doc.width(), doc.height());
            if w == 0 || h == 0 {
                return;
            }
            // Straight through the SHARED helper the engine calls — see the ⚠️
            // on `perspective::warp_region_in_place`. Replay and engine are the
            // same code path, not two implementations that agree.
            let mut flat = doc.pixels_flat();
            if crate::perspective::warp_region_in_place(
                &mut flat,
                w,
                h,
                (rect.x, rect.y, rect.w, rect.h),
                &crate::perspective::quad_from_pairs(quad),
            ) {
                doc.pixels.blit_from_flat(&flat, w, h);
            }
        }
        Op::ShapeAdd(p) => {
            doc.shapes.push(p.clone());
        }
        Op::ShapeEdit(p) => {
            if let Some(s) = doc.shapes.iter_mut().find(|s| s.id == p.id) {
                // MERGE, not replace — ADR-060, same rule as `TextEdit` above
                // and for the same reason. See `ShapeParams::carry_skipped_from`.
                let mut next = p.clone();
                next.carry_skipped_from(s);
                *s = next;
            }
        }
        Op::ShapeRemove { id } => {
            doc.shapes.retain(|s| s.id != *id);
        }
        Op::LayerMove { layer: _, dx, dy } => {
            if *dx == 0 && *dy == 0 {
                return;
            }
            let w = doc.width();
            let h = doc.height();
            if w == 0 || h == 0 {
                return;
            }
            // Exactly `translate_active_layer`: pixels through
            // `transform::translate`, annotations shifted by the same delta.
            let flat = doc.pixels_flat();
            let moved = crate::transform::translate(&flat, w as i32, h as i32, *dx, *dy);
            doc.pixels.blit_from_flat(&moved, w, h);
            shift_annotations(doc, *dx, *dy);
        }
    }
}

/// Shift every annotation by (dx, dy) — the shared tail of Crop and
/// LayerMove, mirroring `crop_in_place` / `translate_active_layer`.
fn shift_annotations(doc: &mut Document, dx: i32, dy: i32) {
    for a in &mut doc.texts {
        a.x += dx;
        a.y += dy;
    }
    for s in &mut doc.shapes {
        s.x0 += dx as f64;
        s.y0 += dy as f64;
        s.x1 += dx as f64;
        s.y1 += dy as f64;
        for p in &mut s.points {
            p.0 += dx as f64;
            p.1 += dy as f64;
        }
    }
}

/// Precompute the 256-entry levels remap for a channel value. Delegates to the
/// live Levels tool, so replay and the live apply are one function and cannot
/// drift (`levels.rs`). The math moved there unchanged.
fn build_levels_lut(p: &LevelsParams) -> [u8; 256] {
    crate::levels::levels_lut(p.black, p.white, p.gamma)
}

// ── The log ──────────────────────────────────────────────────────────────────

/// How many trailing keyframes stay resident in memory (besides the
/// index-0 base). Older ones are pruned — a seek behind the pruned range
/// replays from the base keyframe: slower, still exact. Persistence
/// (the night project's Task B) will keep evicted keyframes on disk.
pub const KEYFRAMES_IN_MEMORY: usize = 3;

/// An append-only, keyframed, replayable operation log over a [`Document`].
///
/// The log owns a `live` document kept in sync with the ops, plus keyframe
/// snapshots taken every [`KEYFRAME_INTERVAL`] ops (and one at index 0).
///
/// Undo/redo move the [`cursor`](Self::cursor) with [`seek`](Self::seek)
/// WITHOUT dropping ops (redo stays possible); an [`append`](Self::append)
/// while the cursor is rewound drops the tail first (truncate-on-branch —
/// linear history for now). [`truncate`](Self::truncate) is the hard drop.
pub struct OpLog {
    /// Names THIS log for caches outside it (ADR-112: the saved undo steps
    /// `capture_state` rebuilds from a log are kept by log id, generation and
    /// op position). Minted per log, never persisted, never reused.
    id: u64,
    ops: Vec<Op>,
    /// `(op_count_at_snapshot, document_state_after_that_many_ops)`.
    keyframes: Vec<(usize, Document)>,
    live: Document,
    /// The op count `live` reflects. == `ops.len()` unless rewound by
    /// [`seek`](Self::seek).
    cursor: usize,
    /// Bumped every time an append DROPS a redo tail (history branched).
    /// Persistence compares this against its manifest: unchanged ⇒ the
    /// already-persisted prefix is still valid and only the delta needs
    /// appending; changed ⇒ rewrite.
    generation: u64,
}

/// Source of [`OpLog`] ids.
static NEXT_LOG_ID: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(1);

/// The frame of the document a saved log starts from: what its first op says,
/// or none (every log before v20).
pub fn base_frame(ops: &[Op]) -> Option<crate::frame::DocFrame> {
    match ops.first() {
        Some(&Op::Frame { kind, x, y, w, h }) => {
            crate::frame::DocFrame::from_parts(kind, x, y, w, h)
        }
        _ => None,
    }
}

impl OpLog {
    /// The op that says the base's frame, when the next op is the log's first
    /// and the base has one to say.
    pub fn unsaid_base_frame(&self) -> Option<Op> {
        let frame = self.live.frame.filter(|_| self.cursor == 0)?;
        let [kind, x, y, w, h] = frame.parts();
        Some(Op::Frame {
            kind: kind as u8,
            x,
            y,
            w,
            h,
        })
    }

    /// This log's id (see the field).
    pub fn id(&self) -> u64 {
        self.id
    }

    /// Hand `f` the document after exactly `n` ops for each `n` in
    /// `positions` (ascending, each `<= len()`), in ONE forward pass from the
    /// nearest keyframe at or before the first. ADR-112: how the idle build
    /// rebuilds the undo steps an op-log resume left only in the log. A
    /// position out of order or out of range is skipped.
    pub fn for_each_document_at(&self, positions: &[usize], f: impl FnMut(usize, &Document)) {
        self.replay_documents(None, positions, f);
    }

    /// [`for_each_document_at`](Self::for_each_document_at), resumable: start
    /// from `from` = (op count, the document after that many ops) when given
    /// and not past the first position, else from the nearest keyframe.
    /// Returns where the replay stopped, for the next call to carry on from,
    /// so a build split over several short calls replays each op once
    /// (feat/243-cost: replaying from the keyframe on every call made the
    /// last of 20 steps cost 1.25 s at 2078²).
    pub fn replay_documents(
        &self,
        from: Option<(usize, Document)>,
        positions: &[usize],
        mut f: impl FnMut(usize, &Document),
    ) -> Option<(usize, Document)> {
        let &first = positions.first()?;
        if first > self.ops.len() {
            return None;
        }
        let (mut at, mut doc) = match from {
            Some((at, doc)) if at <= first => (at, doc),
            _ => {
                // The index-0 keyframe always exists; a log without one has
                // nothing to give, so it gives nothing rather than panic.
                let (kf_idx, base) = self
                    .keyframes
                    .iter()
                    .filter(|(idx, _)| *idx <= first)
                    .max_by_key(|(idx, _)| *idx)?;
                (*kf_idx, base.clone())
            }
        };
        for &n in positions {
            if n < at || n > self.ops.len() {
                continue;
            }
            for op in &self.ops[at..n] {
                apply(op, &mut doc);
            }
            at = n;
            f(n, &doc);
        }
        Some((at, doc))
    }

    /// A new log over an empty `width`×`height` canvas. Index-0 keyframe is the
    /// initial empty state.
    pub fn new(width: u32, height: u32) -> Self {
        Self::with_base(Document::new(width, height))
    }

    /// A new log whose index-0 state is `base` — how the live recorder
    /// starts a log for an already-loaded image (the base corresponds to
    /// the content-addressed original + any pre-log edits; ops describe
    /// everything after).
    pub fn with_base(base: Document) -> Self {
        Self {
            id: NEXT_LOG_ID.fetch_add(1, std::sync::atomic::Ordering::Relaxed),
            ops: Vec::new(),
            keyframes: vec![(0, base.clone())],
            live: base,
            cursor: 0,
            generation: 0,
        }
    }

    /// Number of ops currently in the log.
    pub fn len(&self) -> usize {
        self.ops.len()
    }

    /// Whether the log has no ops.
    pub fn is_empty(&self) -> bool {
        self.ops.is_empty()
    }

    /// Read-only view of the recorded ops.
    pub fn ops(&self) -> &[Op] {
        &self.ops
    }

    /// The live document's pixel buffer (state after all ops).
    pub fn buffer(&self) -> &TileBuffer {
        &self.live.pixels
    }

    /// The live document (pixels + annotations) after all ops.
    pub fn document(&self) -> &Document {
        &self.live
    }

    /// Number of keyframes currently held (incl. the index-0 snapshot).
    pub fn keyframe_count(&self) -> usize {
        self.keyframes.len()
    }

    /// The op count the live document currently reflects (== [`len`](Self::len)
    /// unless rewound by [`seek`](Self::seek)).
    pub fn cursor(&self) -> usize {
        self.cursor
    }

    /// The live document as the log last computed it.
    pub fn live_document(&self) -> &Document {
        &self.live
    }

    /// The Canvas metadata currently carried by the log.
    pub fn canvas(&self) -> Option<CanvasParams> {
        self.live.canvas
    }

    /// Update the Canvas metadata (ADR-016) — on the live document, the base,
    /// AND every keyframe.
    ///
    /// Uniform on purpose: the Canvas is metadata, not content, so it is not
    /// versioned by the op stream. Storing it only on `live` would mean a seek
    /// back to a keyframe resurrects an old canvas color (undo silently
    /// repainting the artboard); storing it only on the base would mean replay
    /// from a keyframe loses it. Writing all three keeps replay from ANY
    /// position byte-identical to the engine, which is what the sync check
    /// demands. Cheap: keyframes hold at most `KEYFRAMES_IN_MEMORY` entries and
    /// this writes one `Option<CanvasParams>` each.
    pub fn set_canvas(&mut self, canvas: Option<CanvasParams>) {
        self.live.canvas = canvas;
        for (_, doc) in self.keyframes.iter_mut() {
            doc.canvas = canvas;
        }
    }

    /// Append and apply an op at the cursor. If the cursor was rewound
    /// (undo), the tail past it is dropped first — truncate-on-branch.
    /// Takes a keyframe snapshot when the op count hits a multiple of
    /// [`KEYFRAME_INTERVAL`], and prunes old keyframes past
    /// [`KEYFRAMES_IN_MEMORY`].
    pub fn append(&mut self, op: Op) {
        if self.cursor < self.ops.len() {
            self.ops.truncate(self.cursor);
            let c = self.cursor;
            self.keyframes.retain(|(idx, _)| *idx <= c);
            self.generation += 1;
        }
        apply(&op, &mut self.live);
        self.ops.push(op);
        self.cursor = self.ops.len();
        if self.ops.len().is_multiple_of(KEYFRAME_INTERVAL) {
            self.keyframes.push((self.ops.len(), self.live.clone()));
            self.prune_keyframes();
        }
    }

    // ── Gestures (ADR-088) ────────────────────────────────────────────────
    //
    // A gesture is one op, plus every op joined to it by a `SameGesture`
    // written in front. Cursor positions the engine seeks to are always
    // gesture boundaries, so these only ever walk whole gestures.

    /// Where one undo press lands: the start of the gesture that ends at the
    /// cursor. `None` at the start of the log.
    pub fn gesture_undo_target(&self) -> Option<usize> {
        let c = self.cursor;
        if c == 0 {
            return None;
        }
        let mut t = c - 1;
        while t >= 2 && matches!(self.ops[t - 1], Op::SameGesture) {
            t -= 2;
        }
        Some(t)
    }

    /// Where one redo press lands: the end of the gesture that starts at the
    /// cursor. `None` at the end of the log.
    pub fn gesture_redo_target(&self) -> Option<usize> {
        let n = self.ops.len();
        if self.cursor >= n {
            return None;
        }
        let mut t = self.cursor + 1;
        while t + 1 < n && matches!(self.ops[t], Op::SameGesture) {
            t += 2;
        }
        Some(t)
    }

    /// Gestures in `ops[from..to]`: every op that is not a marker, less one
    /// per marker (each one joins two ops into one gesture).
    fn gestures_in(&self, from: usize, to: usize) -> usize {
        let markers = self.ops[from..to]
            .iter()
            .filter(|op| matches!(op, Op::SameGesture))
            .count();
        (to - from) - 2 * markers
    }

    /// Undo presses available from the cursor.
    pub fn gestures_before_cursor(&self) -> usize {
        self.gestures_in(0, self.cursor)
    }

    /// Redo presses available from the cursor.
    pub fn gestures_after_cursor(&self) -> usize {
        self.gestures_in(self.cursor, self.ops.len())
    }

    /// One label per gesture, in order, with the index each one ENDS at —
    /// the History panel's rows when the snapshot stack is empty (after a
    /// reload). A gesture is named by its first op, which is the action the
    /// user took; the ops joined after it are its details.
    pub fn gesture_labels(&self) -> Vec<(usize, &'static str)> {
        let mut out: Vec<(usize, &'static str)> = Vec::new();
        let mut i = 0;
        while i < self.ops.len() {
            // The base's frame rides in front of the first step (ADR-127).
            let named = match self.ops[i] {
                Op::Frame { .. } => self.ops.get(i + 2).unwrap_or(&self.ops[i]),
                _ => &self.ops[i],
            };
            let label = named.label();
            let mut end = i + 1;
            while end + 1 < self.ops.len() && matches!(self.ops[end], Op::SameGesture) {
                end += 2;
            }
            out.push((end, label));
            i = end;
        }
        out
    }

    /// Persistence generation — see the field doc.
    pub fn generation(&self) -> u64 {
        self.generation
    }

    /// The op-counts of the keyframes currently resident in memory
    /// (ascending; always starts with 0, the base).
    pub fn keyframe_ops(&self) -> Vec<usize> {
        self.keyframes.iter().map(|(idx, _)| *idx).collect()
    }

    /// The resident keyframe document at exactly `at` applied ops, if held.
    pub fn keyframe_document(&self, at: usize) -> Option<&Document> {
        self.keyframes
            .iter()
            .find(|(idx, _)| *idx == at)
            .map(|(_, doc)| doc)
    }

    /// Move the cursor to exactly `n` applied ops WITHOUT dropping any op —
    /// undo (`n = cursor - 1`) and redo (`n = cursor + 1`) both land here.
    /// Rebuilds the live document from the nearest surviving keyframe at or
    /// before `n`. Returns false if `n` is out of range.
    pub fn seek(&mut self, n: usize) -> bool {
        if n > self.ops.len() {
            return false;
        }
        self.live = self.rebuilt_to(n);
        self.cursor = n;
        true
    }

    /// Undo to exactly `n` ops (hard truncate-on-branch). Drops ops and
    /// keyframes past `n` and rebuilds the live document to the state at `n`.
    pub fn truncate(&mut self, n: usize) {
        if n >= self.ops.len() {
            return;
        }
        self.ops.truncate(n);
        self.keyframes.retain(|(idx, _)| *idx <= n);
        // Rebuild live from the nearest surviving keyframe.
        self.live = self.rebuilt_to(n);
        self.cursor = n;
    }

    /// Keep the index-0 base plus the last [`KEYFRAMES_IN_MEMORY`] keyframes;
    /// drop the middle. Seeks behind the kept range replay from the base —
    /// exact, just slower — so memory stays bounded on long sessions (the
    /// whole point of op-log undo vs snapshot stacks).
    fn prune_keyframes(&mut self) {
        while self.keyframes.len() > 1 + KEYFRAMES_IN_MEMORY {
            self.keyframes.remove(1);
        }
    }

    /// Replay the log's PIXELS into `out` up to the CURSOR, starting from
    /// the nearest keyframe (the fast path). Annotation state is on
    /// [`replay_document`](Self::replay_document).
    pub fn replay(&self, out: &mut TileBuffer) {
        *out = self.rebuilt_to(self.cursor).pixels;
    }

    /// Replay the log up to the cursor and return the full document state.
    pub fn replay_document(&self) -> Document {
        self.rebuilt_to(self.cursor)
    }

    /// Replay into `out` from the index-0 keyframe up to the cursor,
    /// ignoring later keyframes (the reference/slow path — used to prove
    /// keyframe replay matches full replay).
    pub fn replay_full(&self, out: &mut TileBuffer) {
        let (_, base) = &self.keyframes[0];
        let mut doc = base.clone();
        for op in &self.ops[..self.cursor] {
            apply(op, &mut doc);
        }
        *out = doc.pixels;
    }

    /// Build the document state after the first `n` ops using the nearest
    /// keyframe at or before `n`.
    fn rebuilt_to(&self, n: usize) -> Document {
        let (kf_idx, base) = self
            .keyframes
            .iter()
            .filter(|(idx, _)| *idx <= n)
            .max_by_key(|(idx, _)| *idx)
            .expect("index-0 keyframe always exists");
        let mut doc = base.clone();
        for op in &self.ops[*kf_idx..n] {
            apply(op, &mut doc);
        }
        doc
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_brush() -> Brush {
        Brush {
            r: 10,
            g: 20,
            b: 30,
            radius: 6.0,
            hardness: 0.8,
            opacity: 0.5,
            erase: false,
        }
    }

    fn test_text(id: u32) -> TextParams {
        TextParams {
            id,
            wrap_width: 0,
            box_height: 0,
            perspective: crate::perspective::IDENTITY_QUAD,
            font_id: String::new(),
            stroke: Default::default(),
            align: 0,
            border: Default::default(),
            text: "hi".into(),
            x: 3,
            y: 4,
            font_size: 18.0,
            r: 0,
            g: 0,
            b: 0,
            bold: true,
            rotation_deg: 12.5,
            background_kind: 0,
            bg_r: 0,
            bg_g: 0,
            bg_b: 0,
            bg_a: 0,
            bg_padding: 0,
            bg_corner_radius: 0,
            bg_tail: 0,
            shadow_box: false,
            shadow_text: false,
            shadow_r: 0,
            shadow_g: 0,
            shadow_b: 0,
            shadow_a: 0,
            shadow_dx: 0,
            shadow_dy: 0,
            shadow_blur: 0,
            a: 255,
        }
    }

    fn test_shape(id: u32) -> ShapeParams {
        ShapeParams {
            id,
            kind: 1,
            x0: 10.0,
            y0: 10.0,
            x1: 40.0,
            y1: 40.0,
            r: 255,
            g: 0,
            b: 0,
            stroke_width: 2.0,
            arrow_style: 0,
            sloppiness: 0,
            rotation_deg: 0.0,
            star_points: 0,
            corner_radii: [0; 4],
            number: 0,
            label_kind: 0,
            points: Vec::new(),
            fill_kind: 1,
            fill_r: 0,
            fill_g: 128,
            fill_b: 255,
            fill_a: 200,
            fill2_r: 0,
            fill2_g: 0,
            fill2_b: 0,
            fill2_a: 0,
            fill_angle: 0,
            fill_block: 0,
            perspective: crate::perspective::IDENTITY_QUAD,
            a: 255,
        }
    }

    fn sample_ops() -> Vec<Op> {
        vec![
            Op::Stroke {
                points: vec![(1.0, 2.0), (3.5, 4.5)],
                brush: test_brush(),
            },
            Op::SmartStroke {
                points: vec![(1.0, 2.0), (3.5, 4.5)],
                brush: test_brush(),
                strength: 128,
                canvas: Some(CanvasParams {
                    r: 1,
                    g: 2,
                    b: 3,
                    a: 255,
                    visible: true,
                    opacity: 0.5,
                }),
            },
            Op::SmartStroke {
                points: vec![(0.0, 0.0)],
                brush: test_brush(),
                strength: 0,
                canvas: None,
            },
            Op::FillRegion {
                rect: Rect {
                    x: 0,
                    y: 0,
                    w: 10,
                    h: 10,
                },
                color: Rgba {
                    r: 1,
                    g: 2,
                    b: 3,
                    a: 255,
                },
            },
            Op::Blur {
                points: vec![(15.0, 15.0), (18.0, 16.5)],
                radius: 10.0,
                intensity: 7,
            },
            Op::Levels(LevelsParams {
                black: 16,
                white: 235,
                gamma: 1.2,
            }),
            Op::Crop {
                rect: Rect {
                    x: 2,
                    y: 2,
                    w: 100,
                    h: 100,
                },
            },
            Op::TextAdd(test_text(1)),
            Op::TextEdit(TextParams {
                wrap_width: 0,
                box_height: 0,
                text: "bye".into(),
                bold: false,
                rotation_deg: 0.0,
                ..test_text(1)
            }),
            Op::TextRemove { id: 1 },
            Op::ShapeAdd(test_shape(2)),
            Op::ShapeRemove { id: 2 },
            Op::ShapeSloppiness {
                id: 2,
                sloppiness: 65,
            },
            Op::ShapeRotation {
                id: 2,
                rotation_deg: -37.5,
            },
            Op::ShapeStarPoints {
                id: 2,
                star_points: 7,
            },
            Op::ShapeCornerRadii {
                id: 2,
                radii: [4, 0, 12, 300],
            },
            Op::SameGesture,
            Op::TonalStack {
                brightness: 0.04,
                contrast: 1.35,
                highlights: 8.0,
                shadows: 12.0,
                saturation: 1.25,
            },
            Op::Adjustments {
                new_session: true,
                brightness: 65.0,
                contrast: 180.0,
                saturation: 45.0,
                shadows: 30.0,
                highlights: -20.0,
                sharpen: 15.0,
                blur: 5.0,
            },
            Op::LayerMove {
                layer: 0,
                dx: -5,
                dy: 7,
            },
        ]
    }

    #[test]
    fn postcard_round_trip_every_variant() {
        for op in sample_ops() {
            let bytes = encode_op(&op);
            assert_eq!(bytes[0], OP_FORMAT_VERSION, "version byte prefix");
            let back = decode_op(&bytes).expect("decode"); // allow: rust-panic
            assert_eq!(op, back, "round-trip mismatch for {op:?}");
        }
    }

    #[test]
    fn version_byte_rejects_bumped_version() {
        let op = Op::TextRemove { id: 9 };
        let mut bytes = encode_op(&op);
        bytes[0] = OP_FORMAT_VERSION + 1;
        assert_eq!(
            decode_op(&bytes),
            Err(OpError::UnsupportedVersion(OP_FORMAT_VERSION + 1))
        );
        assert_eq!(decode_op(&[]), Err(OpError::Empty));
    }

    #[test]
    fn fill_region_applies_and_clamps_to_bounds() {
        let mut doc = Document::new(300, 300);
        apply(
            &Op::FillRegion {
                rect: Rect {
                    x: 290,
                    y: 290,
                    w: 50,
                    h: 50,
                },
                color: Rgba {
                    r: 9,
                    g: 8,
                    b: 7,
                    a: 255,
                },
            },
            &mut doc,
        );
        assert_eq!(doc.pixels.get_pixel(299, 299), [9, 8, 7, 255]);
        // Out of bounds was clamped away — nothing materialised past the edge.
        assert_eq!(doc.pixels.get_pixel(300, 300), [0, 0, 0, 0]);
    }

    #[test]
    fn crop_changes_bounds_content_and_shifts_annotations() {
        let mut doc = Document::new(300, 300);
        doc.pixels.set_pixel(60, 60, [1, 2, 3, 255]);
        doc.texts.push(test_text(1));
        doc.texts[0].x = 60;
        doc.texts[0].y = 60;
        apply(
            &Op::Crop {
                rect: Rect {
                    x: 50,
                    y: 50,
                    w: 100,
                    h: 100,
                },
            },
            &mut doc,
        );
        assert_eq!(doc.width(), 100);
        assert_eq!(doc.height(), 100);
        // (60,60) is now (10,10) after the crop origin shift — pixels AND
        // annotations, exactly like crop_in_place.
        assert_eq!(doc.pixels.get_pixel(10, 10), [1, 2, 3, 255]);
        assert_eq!((doc.texts[0].x, doc.texts[0].y), (10, 10));
    }

    #[test]
    fn levels_is_pure_and_leaves_transparent_pixels() {
        let mut doc = Document::new(4, 4);
        doc.pixels.set_pixel(0, 0, [100, 100, 100, 255]);
        doc.pixels.set_pixel(1, 0, [100, 100, 100, 0]); // transparent — must not change
        apply(
            &Op::Levels(LevelsParams {
                black: 0,
                white: 255,
                gamma: 1.0,
            }),
            &mut doc,
        );
        // Identity levels (0..255, gamma 1) leaves opaque pixels unchanged.
        assert_eq!(doc.pixels.get_pixel(0, 0), [100, 100, 100, 255]);
        assert_eq!(doc.pixels.get_pixel(1, 0), [100, 100, 100, 0]);

        // A real remap changes opaque RGB but not the transparent pixel's RGB.
        apply(
            &Op::Levels(LevelsParams {
                black: 64,
                white: 192,
                gamma: 1.0,
            }),
            &mut doc,
        );
        assert_ne!(doc.pixels.get_pixel(0, 0)[0], 100);
        assert_eq!(doc.pixels.get_pixel(1, 0), [100, 100, 100, 0]);
    }

    #[test]
    fn stroke_paints_center_and_leaves_far_pixels() {
        let mut doc = Document::new(64, 64);
        apply(
            &Op::FillRegion {
                rect: Rect {
                    x: 0,
                    y: 0,
                    w: 64,
                    h: 64,
                },
                color: Rgba {
                    r: 200,
                    g: 200,
                    b: 200,
                    a: 255,
                },
            },
            &mut doc,
        );
        apply(
            &Op::Stroke {
                points: vec![(10.0, 32.0), (50.0, 32.0)],
                brush: Brush {
                    r: 20,
                    g: 200,
                    b: 60,
                    radius: 4.0,
                    hardness: 1.0,
                    opacity: 1.0,
                    erase: false,
                },
            },
            &mut doc,
        );
        // A hard, opaque brush lays pure color on the stroke line...
        assert_eq!(doc.pixels.get_pixel(30, 32), [20, 200, 60, 255]);
        // ...and leaves pixels beyond the radius untouched.
        assert_eq!(doc.pixels.get_pixel(30, 45), [200, 200, 200, 255]);
    }

    #[test]
    fn erase_stroke_scrubs_alpha() {
        let mut doc = Document::new(32, 32);
        apply(
            &Op::FillRegion {
                rect: Rect {
                    x: 0,
                    y: 0,
                    w: 32,
                    h: 32,
                },
                color: Rgba {
                    r: 50,
                    g: 60,
                    b: 70,
                    a: 255,
                },
            },
            &mut doc,
        );
        apply(
            &Op::Stroke {
                points: vec![(16.0, 16.0)],
                brush: Brush {
                    r: 0,
                    g: 0,
                    b: 0,
                    radius: 5.0,
                    hardness: 1.0,
                    opacity: 1.0,
                    erase: true,
                },
            },
            &mut doc,
        );
        assert_eq!(doc.pixels.get_pixel(16, 16)[3], 0, "center fully erased");
        assert_eq!(
            doc.pixels.get_pixel(2, 2),
            [50, 60, 70, 255],
            "far corner untouched"
        );
    }

    #[test]
    fn blur_softens_an_edge_deterministically() {
        let mut doc = Document::new(64, 64);
        // Sharp vertical edge: left black, right white.
        apply(
            &Op::FillRegion {
                rect: Rect {
                    x: 0,
                    y: 0,
                    w: 32,
                    h: 64,
                },
                color: Rgba {
                    r: 0,
                    g: 0,
                    b: 0,
                    a: 255,
                },
            },
            &mut doc,
        );
        apply(
            &Op::FillRegion {
                rect: Rect {
                    x: 32,
                    y: 0,
                    w: 32,
                    h: 64,
                },
                color: Rgba {
                    r: 255,
                    g: 255,
                    b: 255,
                    a: 255,
                },
            },
            &mut doc,
        );
        let op = Op::Blur {
            points: vec![(32.0, 32.0)],
            radius: 12.0,
            intensity: 6,
        };
        let mut a = doc.clone();
        let mut b = doc.clone();
        apply(&op, &mut a);
        apply(&op, &mut b);
        assert_eq!(
            a.pixels.content_hash(),
            b.pixels.content_hash(),
            "same op, same input → identical output"
        );
        let px = a.pixels.get_pixel(32, 32);
        assert!(px[0] > 10 && px[0] < 245, "edge pixel blended, got {px:?}");
    }

    #[test]
    fn text_add_then_remove_restores_baseline_composite() {
        let mut doc = Document::new(64, 64);
        apply(
            &Op::FillRegion {
                rect: Rect {
                    x: 0,
                    y: 0,
                    w: 64,
                    h: 64,
                },
                color: Rgba {
                    r: 240,
                    g: 240,
                    b: 240,
                    a: 255,
                },
            },
            &mut doc,
        );
        let baseline = doc.composite_hash();
        apply(&Op::TextAdd(test_text(1)), &mut doc);
        let with_text = doc.composite_hash();
        assert_ne!(baseline, with_text, "text visibly changed the composite");
        apply(
            &Op::TextEdit(TextParams {
                wrap_width: 0,
                box_height: 0,
                text: "edited".into(),
                ..test_text(1)
            }),
            &mut doc,
        );
        let edited = doc.composite_hash();
        assert_ne!(with_text, edited, "edit visibly changed the composite");
        apply(&Op::TextRemove { id: 1 }, &mut doc);
        assert_eq!(
            baseline,
            doc.composite_hash(),
            "text is non-destructive: remove restores the baseline exactly"
        );
    }

    #[test]
    fn shape_add_then_remove_restores_baseline_composite() {
        let mut doc = Document::new(64, 64);
        apply(
            &Op::FillRegion {
                rect: Rect {
                    x: 0,
                    y: 0,
                    w: 64,
                    h: 64,
                },
                color: Rgba {
                    r: 10,
                    g: 20,
                    b: 30,
                    a: 255,
                },
            },
            &mut doc,
        );
        let baseline = doc.composite_hash();
        apply(&Op::ShapeAdd(test_shape(7)), &mut doc);
        assert_ne!(baseline, doc.composite_hash(), "shape visible");
        apply(&Op::ShapeRemove { id: 7 }, &mut doc);
        assert_eq!(baseline, doc.composite_hash(), "remove restores baseline");
    }

    #[test]
    fn layer_move_translates_pixels_and_annotations() {
        let mut doc = Document::new(32, 32);
        doc.pixels.set_pixel(5, 5, [9, 9, 9, 255]);
        doc.texts.push(test_text(1));
        doc.texts[0].x = 5;
        doc.texts[0].y = 5;
        apply(
            &Op::LayerMove {
                layer: 0,
                dx: 3,
                dy: -2,
            },
            &mut doc,
        );
        assert_eq!(doc.pixels.get_pixel(8, 3), [9, 9, 9, 255]);
        assert_eq!((doc.texts[0].x, doc.texts[0].y), (8, 3));
    }

    /// Build a log with `n` mixed ops (deterministic).
    fn mixed_log(n: usize) -> OpLog {
        let mut log = OpLog::new(512, 512);
        for i in 0..n {
            let op = match i % 3 {
                0 => Op::FillRegion {
                    rect: Rect {
                        x: (i % 400) as i32,
                        y: (i % 400) as i32,
                        w: 20,
                        h: 20,
                    },
                    color: Rgba {
                        r: (i as u8),
                        g: 100,
                        b: 50,
                        a: 255,
                    },
                },
                1 => Op::Levels(LevelsParams {
                    black: 8,
                    white: 240,
                    gamma: 1.05,
                }),
                _ => Op::Stroke {
                    points: vec![(i as f64, i as f64), (i as f64 + 9.0, i as f64 + 4.0)],
                    brush: Brush {
                        r: 0,
                        g: 0,
                        b: 0,
                        radius: 2.0,
                        hardness: 1.0,
                        opacity: 1.0,
                        erase: false,
                    },
                },
            };
            log.append(op);
        }
        log
    }

    #[test]
    fn replay_is_deterministic() {
        let log = mixed_log(120);
        let mut a = TileBuffer::new(0, 0);
        let mut b = TileBuffer::new(0, 0);
        log.replay(&mut a);
        log.replay(&mut b);
        assert_eq!(a.content_hash(), b.content_hash());
        // And matches the live buffer the log maintained while appending.
        assert_eq!(a.content_hash(), log.buffer().content_hash());
    }

    #[test]
    fn keyframe_replay_equals_full_replay() {
        // 120 ops => keyframes at 0, 50, 100.
        let log = mixed_log(120);
        assert!(log.keyframe_count() >= 3, "expected multiple keyframes");
        let mut fast = TileBuffer::new(0, 0);
        let mut full = TileBuffer::new(0, 0);
        log.replay(&mut fast); // nearest keyframe (100) + 20 ops
        log.replay_full(&mut full); // from index 0
        assert_eq!(fast.content_hash(), full.content_hash());
    }

    #[test]
    fn undo_truncate_correctness() {
        let mut log = mixed_log(70);
        let hash_full = log.buffer().content_hash();

        // Snapshot the state at 60 ops via an independent rebuild.
        let log60 = mixed_log(60);
        let hash60 = log60.buffer().content_hash();

        // Truncate the 70-op log back to 60 — must match the freshly-built 60.
        log.truncate(60);
        assert_eq!(log.len(), 60);
        assert_eq!(log.buffer().content_hash(), hash60);
        assert_ne!(log.buffer().content_hash(), hash_full);

        // Branch: append a new op after the undo. Tail is gone; history linear.
        log.append(Op::FillRegion {
            rect: Rect {
                x: 0,
                y: 0,
                w: 5,
                h: 5,
            },
            color: Rgba {
                r: 200,
                g: 0,
                b: 0,
                a: 255,
            },
        });
        assert_eq!(log.len(), 61);
        let mut replayed = TileBuffer::new(0, 0);
        log.replay(&mut replayed);
        assert_eq!(replayed.content_hash(), log.buffer().content_hash());
    }

    #[test]
    fn seek_undo_redo_round_trip_and_branch() {
        let mut log = mixed_log(10);
        let h10 = log.buffer().content_hash();
        let h5 = mixed_log(5).buffer().content_hash();

        // Undo to 5 without losing ops — redo must still be possible.
        assert!(log.seek(5));
        assert_eq!(log.cursor(), 5);
        assert_eq!(log.len(), 10, "ops retained across seek");
        assert_eq!(log.buffer().content_hash(), h5);

        // Redo back to 10 — exact state.
        assert!(log.seek(10));
        assert_eq!(log.buffer().content_hash(), h10);

        // Undo again, then BRANCH: append drops the tail.
        assert!(log.seek(5));
        log.append(Op::FillRegion {
            rect: Rect {
                x: 1,
                y: 1,
                w: 3,
                h: 3,
            },
            color: Rgba {
                r: 9,
                g: 9,
                b: 9,
                a: 255,
            },
        });
        assert_eq!(log.len(), 6, "tail dropped on branch");
        assert_eq!(log.cursor(), 6);
        assert!(!log.seek(10), "past-end seek rejected");
    }

    #[test]
    fn keyframe_pruning_keeps_seeks_exact() {
        // 250 ops → keyframes at 0,50,...,250; pruning keeps 0 + last 3.
        let log = mixed_log(250);
        assert_eq!(
            log.keyframe_count(),
            1 + KEYFRAMES_IN_MEMORY,
            "old keyframes pruned"
        );
        // A seek far behind the kept keyframes replays from the base — must
        // still be byte-exact.
        let mut rewound = mixed_log(250);
        assert!(rewound.seek(20));
        assert_eq!(
            rewound.buffer().content_hash(),
            mixed_log(20).buffer().content_hash(),
            "seek behind pruned keyframes is exact via base replay"
        );
    }

    #[test]
    fn annotation_state_survives_keyframe_replay() {
        // Text added before a keyframe boundary must still exist (and
        // composite identically) after a keyframed rebuild.
        let mut log = OpLog::new(128, 128);
        log.append(Op::TextAdd(test_text(1)));
        for i in 0..60 {
            log.append(Op::FillRegion {
                rect: Rect {
                    x: i,
                    y: i,
                    w: 10,
                    h: 10,
                },
                color: Rgba {
                    r: 100,
                    g: 0,
                    b: 0,
                    a: 255,
                },
            });
        }
        let rebuilt = log.replay_document();
        assert_eq!(rebuilt.texts.len(), 1, "annotation survived the keyframe");
        assert_eq!(
            rebuilt.composite_hash(),
            log.document().composite_hash(),
            "keyframed rebuild composites identically to the live document"
        );
    }
}

#[cfg(test)]
mod v2_migration_tests {
    //! The v2 → v3 promise, pinned: **old data must still decode**.
    //!
    //! `USE_OPLOG_PERSISTENCE` ships ON, so a rejected log costs every user
    //! their cross-reload undo history. v3 was shaped to make migration
    //! possible (append-only variant, `#[serde(skip)]` on the new field,
    //! trailing tuple element) — these tests are what stop that shape from
    //! being "simplified" back into a breaking change.
    use super::*;

    fn a_text(id: u32) -> TextParams {
        TextParams {
            id,
            wrap_width: 0,
            box_height: 0,
            perspective: crate::perspective::IDENTITY_QUAD,
            font_id: String::new(),
            stroke: Default::default(),
            align: 0,
            border: Default::default(),
            text: "hello".into(),
            x: 1,
            y: 2,
            font_size: 16.0,
            r: 1,
            g: 2,
            b: 3,
            bold: true,
            rotation_deg: 0.0,
            background_kind: 0,
            bg_r: 0,
            bg_g: 0,
            bg_b: 0,
            bg_a: 0,
            bg_padding: 0,
            bg_corner_radius: 0,
            bg_tail: 0,
            shadow_box: false,
            shadow_text: false,
            shadow_r: 0,
            shadow_g: 0,
            shadow_b: 0,
            shadow_a: 0,
            shadow_dx: 0,
            shadow_dy: 0,
            shadow_blur: 0,
            a: 255,
        }
    }

    /// A v2 writer emitted `[2] ++ postcard((texts, shapes, canvas))` — the
    /// 3-tuple, with no wrap widths. Reconstructed here byte-for-byte.
    fn v2_annotation_blob(texts: &[TextParams]) -> Vec<u8> {
        let mut out = vec![2u8];
        let shapes: Vec<ShapeParams> = Vec::new();
        let canvas: Option<CanvasParams> = None;
        out.extend_from_slice(&postcard::to_allocvec(&(texts, &shapes, &canvas)).unwrap()); // allow: rust-panic
        out
    }

    #[test]
    fn v2_blobs_still_decode_under_v3() {
        let texts = vec![a_text(7)];
        let (got, shapes, canvas) = decode_annotations(&v2_annotation_blob(&texts))
            .expect("a v2 annotation blob must still decode — users' logs depend on it"); // allow: rust-panic
        assert_eq!(got.len(), 1);
        assert_eq!(got[0].text, "hello");
        assert_eq!(got[0].id, 7);
        assert_eq!(got[0].wrap_width, 0, "a v2 document meant 'do not wrap'");
        assert!(shapes.is_empty());
        assert!(canvas.is_none());
    }

    #[test]
    fn v3_blobs_round_trip_the_wrap_width() {
        let mut t = a_text(9);
        t.wrap_width = 240;
        let blob = encode_annotations(&[t], &[], None);
        assert_eq!(blob[0], OP_FORMAT_VERSION, "writes the current version");
        let (got, _, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(got[0].wrap_width, 240, "v3 carries the width");
    }

    #[test]
    fn v2_op_bytes_still_decode_under_v3() {
        // Appending `TextWrap` must not renumber the variants already on disk.
        // A v2 writer produced these exact bytes for each op below.
        for op in [
            Op::TextAdd(a_text(1)),
            Op::TextEdit(a_text(2)),
            Op::TextRemove { id: 3 },
            Op::LayerMove {
                layer: 1,
                dx: 4,
                dy: 5,
            },
            Op::Crop {
                rect: Rect {
                    x: 0,
                    y: 0,
                    w: 8,
                    h: 8,
                },
            },
        ] {
            let mut v2_bytes = vec![2u8];
            v2_bytes.extend_from_slice(&postcard::to_allocvec(&op).unwrap()); // allow: rust-panic
            let decoded = decode_op(&v2_bytes)
                .unwrap_or_else(|e| panic!("v2 bytes for {:?} rejected: {e:?}", op.label())); // allow: rust-panic
            assert_eq!(decoded, op, "v2 op must mean the same thing under v3");
        }
    }

    #[test]
    fn text_params_wire_layout_is_unchanged_by_the_new_field() {
        // The `#[serde(skip)]` guarantee, measured: two TextParams differing
        // ONLY in wrap_width must serialize to identical bytes. If this fails,
        // every persisted TextAdd/TextEdit payload has shifted.
        let a = a_text(4);
        let mut b = a_text(4);
        b.wrap_width = 512;
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "wrap_width must not appear on the wire"
        );
    }

    #[test]
    fn v1_is_still_rejected_not_silently_migrated() {
        let mut v1 = vec![1u8];
        v1.extend_from_slice(&postcard::to_allocvec(&(vec![a_text(1)],)).unwrap()); // allow: rust-panic
        assert!(matches!(
            decode_annotations(&v1),
            Err(OpError::UnsupportedVersion(1))
        ));
    }

    #[test]
    fn text_wrap_op_applies_to_the_right_annotation() {
        let mut doc = Document::new(32, 32);
        doc.texts.push(a_text(1));
        doc.texts.push(a_text(2));
        apply(
            &Op::TextWrap {
                id: 2,
                wrap_width: 180,
            },
            &mut doc,
        );
        assert_eq!(doc.texts[0].wrap_width, 0, "untouched");
        assert_eq!(doc.texts[1].wrap_width, 180);
    }

    // ── v4: the box's second axis ──────────────────────────────────────────
    // Same four guarantees v3 had to prove, restated for `box_height`. They are
    // separate tests rather than extra asserts on the v3 ones deliberately: if
    // a later change breaks only the height, the failure should say so.

    /// A v3 writer emitted `[3] ++ postcard((texts, shapes, canvas, wraps))` —
    /// the 4-tuple, with no box heights. Reconstructed here byte-for-byte.
    fn v3_annotation_blob(texts: &[TextParams]) -> Vec<u8> {
        let mut out = vec![3u8];
        let shapes: Vec<ShapeParams> = Vec::new();
        let canvas: Option<CanvasParams> = None;
        let wraps: Vec<u32> = texts.iter().map(|t| t.wrap_width).collect();
        out.extend_from_slice(&postcard::to_allocvec(&(texts, &shapes, &canvas, &wraps)).unwrap()); // allow: rust-panic
        out
    }

    #[test]
    fn v3_blobs_still_decode_under_v4() {
        // The load-bearing one. `ih_oplog_persist` ships ON, so every user who
        // has opened the app since v8.40 has v3 blobs in IndexedDB; rejecting
        // them would drop their cross-reload undo history.
        let mut t = a_text(7);
        t.wrap_width = 240;
        let (got, shapes, canvas) = decode_annotations(&v3_annotation_blob(&[t]))
            .expect("a v3 annotation blob must still decode — users' logs depend on it"); // allow: rust-panic
        assert_eq!(got.len(), 1);
        assert_eq!(got[0].id, 7);
        assert_eq!(got[0].wrap_width, 240, "the v3 width survives the step");
        assert_eq!(
            got[0].box_height, 0,
            "a v3 document meant 'size the box to the text'"
        );
        assert!(shapes.is_empty());
        assert!(canvas.is_none());
    }

    #[test]
    fn v4_blobs_round_trip_both_box_axes() {
        let mut t = a_text(9);
        t.wrap_width = 240;
        t.box_height = 310;
        let blob = encode_annotations(&[t], &[], None);
        assert_eq!(blob[0], OP_FORMAT_VERSION, "writes the current version");
        let (got, _, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(got[0].wrap_width, 240);
        assert_eq!(got[0].box_height, 310, "v4 carries the height");
    }

    #[test]
    fn v3_op_bytes_still_decode_under_v4() {
        // Appending `TextBoxHeight` must not renumber the variants already on
        // disk — `TextWrap` is the one appended last before it, so it is the
        // one that would break first.
        for op in [
            Op::TextAdd(a_text(1)),
            Op::TextRemove { id: 3 },
            Op::TextWrap {
                id: 5,
                wrap_width: 200,
            },
        ] {
            let mut v3_bytes = vec![3u8];
            v3_bytes.extend_from_slice(&postcard::to_allocvec(&op).unwrap()); // allow: rust-panic
            let decoded = decode_op(&v3_bytes)
                .unwrap_or_else(|e| panic!("v3 bytes for {:?} rejected: {e:?}", op.label())); // allow: rust-panic
            assert_eq!(decoded, op, "v3 op must mean the same thing under v4");
        }
    }

    #[test]
    fn text_params_wire_layout_is_unchanged_by_the_box_height_field() {
        // Same measurement as `..._by_the_new_field` above, for the second
        // skipped field. A regression here shifts every persisted
        // TextAdd/TextEdit payload.
        let a = a_text(4);
        let mut b = a_text(4);
        b.box_height = 512;
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "box_height must not appear on the wire"
        );
    }

    #[test]
    fn text_box_height_op_applies_to_the_right_annotation() {
        let mut doc = Document::new(32, 32);
        doc.texts.push(a_text(1));
        doc.texts.push(a_text(2));
        apply(
            &Op::TextBoxHeight {
                id: 2,
                box_height: 310,
            },
            &mut doc,
        );
        assert_eq!(doc.texts[0].box_height, 0, "untouched");
        assert_eq!(doc.texts[1].box_height, 310);
    }

    // ── v5: the corner quad ────────────────────────────────────────────────
    // The same four guarantees a third time, restated for `perspective`. Kept
    // as their own tests for the reason given above the v4 block: a failure
    // should name the axis that broke.

    /// A skewed but valid quad — the top edge pulled in, i.e. the keystone the
    /// tool exists to produce.
    fn a_quad() -> [(f32, f32); 4] {
        [(0.15, 0.0), (0.85, 0.0), (1.0, 1.0), (0.0, 1.0)]
    }

    /// A plain filled square, as `ShapeParams`. Local to this module for the
    /// same reason `a_text` is: the migration tests must build their fixtures
    /// from the fields they are asserting about, not inherit them.
    fn a_shape(id: u32) -> ShapeParams {
        ShapeParams {
            id,
            kind: 0,
            x0: 4.0,
            y0: 4.0,
            x1: 24.0,
            y1: 24.0,
            r: 9,
            g: 8,
            b: 7,
            stroke_width: 2.0,
            arrow_style: 0,
            sloppiness: 0,
            rotation_deg: 0.0,
            star_points: 0,
            corner_radii: [0; 4],
            number: 0,
            label_kind: 0,
            points: Vec::new(),
            fill_kind: 0,
            fill_r: 0,
            fill_g: 0,
            fill_b: 0,
            fill_a: 0,
            fill2_r: 0,
            fill2_g: 0,
            fill2_b: 0,
            fill2_a: 0,
            fill_angle: 0,
            fill_block: 0,
            perspective: crate::perspective::IDENTITY_QUAD,
            a: 255,
        }
    }

    /// A v4 writer emitted `[4] ++ postcard((texts, shapes, canvas, wraps,
    /// heights))` — the 5-tuple, with no quads. Reconstructed byte-for-byte.
    fn v4_annotation_blob(texts: &[TextParams]) -> Vec<u8> {
        let mut out = vec![4u8];
        let shapes: Vec<ShapeParams> = Vec::new();
        let canvas: Option<CanvasParams> = None;
        let wraps: Vec<u32> = texts.iter().map(|t| t.wrap_width).collect();
        let heights: Vec<u32> = texts.iter().map(|t| t.box_height).collect();
        out.extend_from_slice(
            &postcard::to_allocvec(&(texts, &shapes, &canvas, &wraps, &heights)).unwrap(), // allow: rust-panic
        );
        out
    }

    #[test]
    fn v4_blobs_still_decode_under_v5() {
        // The load-bearing one, for the third time. Anyone who has opened the
        // app since v8.41 has v4 blobs in IndexedDB.
        let mut t = a_text(7);
        t.wrap_width = 240;
        t.box_height = 310;
        let (got, shapes, canvas) = decode_annotations(&v4_annotation_blob(&[t]))
            .expect("a v4 annotation blob must still decode — users' logs depend on it"); // allow: rust-panic
        assert_eq!(got.len(), 1);
        assert_eq!(got[0].wrap_width, 240, "the v4 width survives the step");
        assert_eq!(got[0].box_height, 310, "the v4 height survives the step");
        assert_eq!(
            got[0].perspective,
            crate::perspective::IDENTITY_QUAD,
            "a v4 document meant 'no perspective' — NOT a collapsed all-zero quad"
        );
        assert!(shapes.is_empty());
        assert!(canvas.is_none());
    }

    #[test]
    fn v5_blobs_round_trip_the_corner_quad() {
        let mut t = a_text(9);
        t.wrap_width = 240;
        t.box_height = 310;
        t.perspective = a_quad();
        let blob = encode_annotations(&[t], &[], None);
        assert_eq!(blob[0], OP_FORMAT_VERSION, "writes the current version");
        let (got, _, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(got[0].wrap_width, 240);
        assert_eq!(got[0].box_height, 310);
        assert_eq!(got[0].perspective, a_quad(), "v5 carries the quad");
    }

    #[test]
    fn v4_op_bytes_still_decode_under_v5() {
        // Appending `TextPerspective` and `PerspectiveWarp` must not renumber
        // the variants already on disk — `TextBoxHeight` was appended last
        // before them, so it is the one that would break first.
        for op in [
            Op::TextAdd(a_text(1)),
            Op::TextRemove { id: 3 },
            Op::TextWrap {
                id: 5,
                wrap_width: 200,
            },
            Op::TextBoxHeight {
                id: 5,
                box_height: 310,
            },
        ] {
            let mut v4_bytes = vec![4u8];
            v4_bytes.extend_from_slice(&postcard::to_allocvec(&op).unwrap()); // allow: rust-panic
            let decoded = decode_op(&v4_bytes)
                .unwrap_or_else(|e| panic!("v4 bytes for {:?} rejected: {e:?}", op.label())); // allow: rust-panic
            assert_eq!(decoded, op, "v4 op must mean the same thing under v5");
        }
    }

    /// A v7 writer emitted `[7] ++ postcard((texts, shapes, canvas, wraps,
    /// heights, quads, shape_quads, shape_sloppiness))` — the 8-tuple, with no
    /// font ids. Reconstructed byte-for-byte rather than by calling the current
    /// encoder, because an encoder that drifted would produce a test that
    /// agrees with itself.
    fn v7_annotation_blob(texts: &[TextParams]) -> Vec<u8> {
        let mut out = vec![7u8];
        let shapes: Vec<ShapeParams> = Vec::new();
        let canvas: Option<CanvasParams> = None;
        let wraps: Vec<u32> = texts.iter().map(|t| t.wrap_width).collect();
        let heights: Vec<u32> = texts.iter().map(|t| t.box_height).collect();
        let quads: Vec<[(f32, f32); 4]> = texts.iter().map(|t| t.perspective).collect();
        let shape_quads: Vec<[(f32, f32); 4]> = shapes.iter().map(|s| s.perspective).collect();
        let shape_sloppiness: Vec<u8> = shapes.iter().map(|s| s.sloppiness).collect();
        out.extend_from_slice(
            &postcard::to_allocvec(&(
                texts,
                &shapes,
                &canvas,
                &wraps,
                &heights,
                &quads,
                &shape_quads,
                &shape_sloppiness,
            ))
            .unwrap(), // allow: rust-panic
        );
        out
    }

    #[test]
    fn v7_blobs_still_decode_under_v8() {
        // The load-bearing one, for the sixth time. Anyone who has opened the
        // app since v8.76 has v7 blobs in IndexedDB, and `ih_oplog_persist`
        // ships ON — a rejected log costs them their cross-reload undo.
        let mut t = a_text(11);
        t.wrap_width = 240;
        t.box_height = 310;
        t.perspective = a_quad();
        let (got, shapes, canvas) = decode_annotations(&v7_annotation_blob(&[t]))
            .expect("a v7 annotation blob must still decode — users' logs depend on it"); // allow: rust-panic
        assert_eq!(got.len(), 1);
        assert_eq!(got[0].wrap_width, 240, "the v7 width survives the step");
        assert_eq!(got[0].box_height, 310, "the v7 height survives the step");
        assert_eq!(
            got[0].perspective,
            a_quad(),
            "the v7 quad survives the step"
        );
        assert_eq!(
            got[0].font_id, "",
            "a v7 document meant the embedded Liberation Sans, because it was \
             the only face that existed — the skipped-field default and the \
             semantic default agree here, unlike the quad"
        );
        assert!(shapes.is_empty());
        assert!(canvas.is_none());
    }

    #[test]
    fn v8_blobs_round_trip_the_font_id() {
        let mut t = a_text(12);
        t.wrap_width = 240;
        t.perspective = a_quad();
        t.font_id = "liberation-serif".into();
        let blob = encode_annotations(&[t], &[], None);
        assert_eq!(blob[0], OP_FORMAT_VERSION, "writes the current version");
        let (got, _, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(got[0].wrap_width, 240);
        assert_eq!(got[0].perspective, a_quad());
        assert_eq!(got[0].font_id, "liberation-serif", "v8 carries the face");
    }

    #[test]
    fn v7_op_bytes_still_decode_under_v8() {
        // Appending `TextFont` must not renumber the variants already on disk
        // — `ShapeSloppiness` was appended last before it, so it is the one
        // that would break first. `PerspectiveWarp` held that seat when this
        // test was written against v6; the two shape variants landed in front
        // of it while the branch waited, which is exactly the renumbering this
        // test exists to catch.
        for op in [
            Op::TextAdd(a_text(1)),
            Op::TextBoxHeight {
                id: 5,
                box_height: 310,
            },
            Op::TextPerspective {
                id: 5,
                quad: a_quad(),
            },
            Op::PerspectiveWarp {
                rect: Rect {
                    x: 1,
                    y: 2,
                    w: 30,
                    h: 40,
                },
                quad: a_quad(),
            },
            Op::ShapePerspective {
                id: 5,
                quad: a_quad(),
            },
            Op::ShapeSloppiness {
                id: 5,
                sloppiness: 80,
            },
        ] {
            let mut v7_bytes = vec![7u8];
            v7_bytes.extend_from_slice(&postcard::to_allocvec(&op).unwrap()); // allow: rust-panic
            let decoded = decode_op(&v7_bytes)
                .unwrap_or_else(|e| panic!("v7 bytes for {:?} rejected: {e:?}", op.label())); // allow: rust-panic
            assert_eq!(decoded, op, "v7 op must mean the same thing under v8");
        }
    }

    #[test]
    fn text_params_wire_layout_is_unchanged_by_the_font_id_field() {
        // FOURTH instance of the measurement, and the one that matters most:
        // `font_id` is a String, so if it ever reached the wire it would add a
        // length prefix AND its bytes, shifting every persisted
        // TextAdd/TextEdit payload in every user's IndexedDB by a variable
        // amount. Zero is the only acceptable answer.
        let a = a_text(4);
        let mut b = a_text(4);
        b.font_id = "a-very-long-typeface-identifier".into();
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "font_id must not appear on the wire"
        );
    }

    #[test]
    fn text_params_wire_layout_is_unchanged_by_the_stroke_field() {
        // The measurement once more, for v15's outline.
        let a = a_text(4);
        let mut b = a_text(4);
        b.stroke = crate::annotations::TextStroke::new(6, 1, 2, 3, 255);
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "the outline must not appear on the wire"
        );
    }

    #[test]
    fn v15_round_trips_text_strokes_and_v14_blobs_mean_none() {
        let mut t = a_text(1);
        t.stroke = crate::annotations::TextStroke::new(4, 10, 20, 30, 200);
        let blob = encode_annotations(&[t.clone(), a_text(2)], &[a_shape(3)], None);
        let (texts, shapes, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(texts[0].stroke, t.stroke, "the outline survives");
        assert_eq!(texts[1].stroke, Default::default(), "no outline stays none");
        assert_eq!(shapes.len(), 1);

        // A v14 blob is the same tuple minus the thirteenth element.
        let texts_in = [t.clone()];
        let shapes_in = [a_shape(3)];
        let wraps: Vec<u32> = vec![0];
        let heights: Vec<u32> = vec![0];
        let quads = vec![crate::perspective::IDENTITY_QUAD];
        let shape_quads = vec![crate::perspective::IDENTITY_QUAD];
        let slop: Vec<u8> = vec![0];
        let fonts: Vec<&str> = vec![""];
        let rots: Vec<f64> = vec![0.0];
        let stars: Vec<u8> = vec![0];
        let radii: Vec<[u16; 4]> = vec![[0; 4]];
        let mut v14 = vec![14u8];
        v14.extend_from_slice(
            &postcard::to_allocvec(&(
                &texts_in[..],
                &shapes_in[..],
                None::<CanvasParams>,
                &wraps,
                &heights,
                &quads,
                &shape_quads,
                &slop,
                &fonts,
                &rots,
                &stars,
                &radii,
            ))
            .unwrap(), // allow: rust-panic
        );
        let (texts, _, _) = decode_annotations(&v14).unwrap(); // allow: rust-panic
        assert_eq!(
            texts[0].stroke,
            Default::default(),
            "a v14 text had no outline"
        );
    }

    #[test]
    fn text_params_wire_layout_is_unchanged_by_the_align_field() {
        let a = a_text(4);
        let mut b = a_text(4);
        b.align = crate::annotations::TEXT_ALIGN_CENTER;
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "the alignment must not appear on the wire"
        );
    }

    #[test]
    fn v16_round_trips_text_align_and_v15_blobs_mean_left() {
        let mut t = a_text(1);
        t.align = crate::annotations::TEXT_ALIGN_RIGHT;
        t.stroke = crate::annotations::TextStroke::new(3, 1, 2, 3, 255);
        let blob = encode_annotations(&[t.clone(), a_text(2)], &[a_shape(3)], None);
        let (texts, _, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(texts[0].align, crate::annotations::TEXT_ALIGN_RIGHT);
        assert_eq!(texts[0].stroke, t.stroke, "v15's element still reads");
        assert_eq!(texts[1].align, crate::annotations::TEXT_ALIGN_LEFT);

        // A v15 blob is the same tuple minus the fourteenth element.
        let texts_in = [t.clone()];
        let shapes_in = [a_shape(3)];
        let mut v15 = vec![15u8];
        v15.extend_from_slice(
            &postcard::to_allocvec(&(
                &texts_in[..],
                &shapes_in[..],
                None::<CanvasParams>,
                &vec![0u32],
                &vec![0u32],
                &vec![crate::perspective::IDENTITY_QUAD],
                &vec![crate::perspective::IDENTITY_QUAD],
                &vec![0u8],
                &vec![""],
                &vec![0.0f64],
                &vec![0u8],
                &vec![[0u16; 4]],
                &vec![(3u32, [1u8, 2, 3, 255])],
            ))
            .unwrap(), // allow: rust-panic
        );
        let (texts, _, _) = decode_annotations(&v15).unwrap(); // allow: rust-panic
        assert_eq!(texts[0].align, 0, "a v15 text was left-aligned");
        assert_eq!(texts[0].stroke.width, 3, "and keeps its outline");
    }

    #[test]
    fn text_params_wire_layout_is_unchanged_by_the_border_field() {
        let a = a_text(4);
        let mut b = a_text(4);
        b.border = crate::annotations::TextBorder::new(4, 1, 2, 3, 255);
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "the border must not appear on the wire"
        );
    }

    #[test]
    fn v17_round_trips_text_borders_and_v16_blobs_mean_none() {
        let mut t = a_text(1);
        t.align = crate::annotations::TEXT_ALIGN_CENTER;
        t.stroke = crate::annotations::TextStroke::new(3, 1, 2, 3, 255);
        t.border = crate::annotations::TextBorder::new(5, 220, 38, 38, 255);
        let blob = encode_annotations(&[t.clone(), a_text(2)], &[a_shape(3)], None);
        let (texts, _, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(texts[0].border, t.border, "the border survives");
        assert_eq!(texts[0].align, t.align, "v16's element still reads");
        assert_eq!(texts[0].stroke, t.stroke, "v15's element still reads");
        assert_eq!(texts[1].border, Default::default(), "no border stays none");

        // A v16 blob is the same tuple minus the fifteenth element.
        let texts_in = [t.clone()];
        let shapes_in = [a_shape(3)];
        let mut v16 = vec![16u8];
        v16.extend_from_slice(
            &postcard::to_allocvec(&(
                &texts_in[..],
                &shapes_in[..],
                None::<CanvasParams>,
                &vec![0u32],
                &vec![0u32],
                &vec![crate::perspective::IDENTITY_QUAD],
                &vec![crate::perspective::IDENTITY_QUAD],
                &vec![0u8],
                &vec![""],
                &vec![0.0f64],
                &vec![0u8],
                &vec![[0u16; 4]],
                &vec![(3u32, [1u8, 2, 3, 255])],
                &vec![1u8],
            ))
            .unwrap(), // allow: rust-panic
        );
        let (texts, _, _) = decode_annotations(&v16).unwrap(); // allow: rust-panic
        assert_eq!(
            texts[0].border,
            Default::default(),
            "a v16 text had no border"
        );
        assert_eq!(texts[0].align, 1, "and keeps its alignment");
        assert_eq!(texts[0].stroke.width, 3, "and its outline");
    }

    #[test]
    fn params_wire_layouts_are_unchanged_by_the_alpha_fields() {
        let mut t = a_text(4);
        t.a = 90;
        assert_eq!(
            postcard::to_allocvec(&a_text(4)).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&t).unwrap(),         // allow: rust-panic
            "a text's alpha must not appear on the wire"
        );
        let mut sp = a_shape(4);
        sp.a = 90;
        assert_eq!(
            postcard::to_allocvec(&a_shape(4)).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&sp).unwrap(),         // allow: rust-panic
            "a shape's alpha must not appear on the wire"
        );
    }

    #[test]
    fn a_skipped_alpha_decodes_opaque_not_invisible() {
        // The difference from v15-v17: a skipped u8 reads 0, and 0 is not what
        // an older text or shape meant. The field's serde default makes it 255.
        let mut t = a_text(1);
        t.a = 0;
        let back: TextParams = postcard::from_bytes(&postcard::to_allocvec(&t).unwrap()).unwrap(); // allow: rust-panic
        assert_eq!(back.a, 255, "a v17 TextAdd payload is an opaque text");
        let mut sp = a_shape(2);
        sp.a = 0;
        let back: ShapeParams = postcard::from_bytes(&postcard::to_allocvec(&sp).unwrap()).unwrap(); // allow: rust-panic
        assert_eq!(back.a, 255, "a v17 ShapeAdd payload is an opaque shape");
    }

    #[test]
    fn v18_round_trips_alphas_and_v17_blobs_mean_opaque() {
        let mut t = a_text(1);
        t.a = 77;
        t.border = crate::annotations::TextBorder::new(5, 220, 38, 38, 255);
        let mut sp = a_shape(3);
        sp.a = 99;
        let blob = encode_annotations(&[t.clone(), a_text(2)], &[sp.clone(), a_shape(4)], None);
        let (texts, shapes, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(texts[0].a, 77, "the text's alpha survives");
        assert_eq!(texts[1].a, 255, "an opaque text stays opaque");
        assert_eq!(texts[0].border, t.border, "v17's element still reads");
        assert_eq!(shapes[0].a, 99, "the shape's alpha survives");
        assert_eq!(shapes[1].a, 255, "an opaque shape stays opaque");

        // A v17 blob is the same tuple minus the sixteenth element.
        let texts_in = [t.clone()];
        let shapes_in = [sp.clone()];
        let mut v17 = vec![17u8];
        v17.extend_from_slice(
            &postcard::to_allocvec(&(
                &texts_in[..],
                &shapes_in[..],
                None::<CanvasParams>,
                &vec![0u32],
                &vec![0u32],
                &vec![crate::perspective::IDENTITY_QUAD],
                &vec![crate::perspective::IDENTITY_QUAD],
                &vec![0u8],
                &vec![""],
                &vec![0.0f64],
                &vec![0u8],
                &vec![[0u16; 4]],
                &vec![(0u32, [0u8; 4])],
                &vec![0u8],
                &vec![(5u32, [220u8, 38, 38, 255])],
            ))
            .unwrap(), // allow: rust-panic
        );
        let (texts, shapes, _) = decode_annotations(&v17).unwrap(); // allow: rust-panic
        assert_eq!(texts[0].a, 255, "a v17 text was opaque");
        assert_eq!(shapes[0].a, 255, "a v17 shape was opaque");
        assert_eq!(texts[0].border.width, 5, "and keeps its border");
    }

    #[test]
    fn alpha_ops_apply_to_the_right_annotation() {
        let mut doc = Document::new(32, 32);
        doc.texts.push(a_text(1));
        doc.texts.push(a_text(2));
        doc.shapes.push(a_shape(3));
        doc.shapes.push(a_shape(4));
        apply(&Op::TextColorAlpha { id: 2, a: 40 }, &mut doc);
        apply(&Op::ShapeStrokeAlpha { id: 3, a: 60 }, &mut doc);
        assert_eq!((doc.texts[0].a, doc.texts[1].a), (255, 40));
        assert_eq!((doc.shapes[0].a, doc.shapes[1].a), (60, 255));
        // An unknown id changes nothing and does not panic.
        apply(&Op::ShapeStrokeAlpha { id: 99, a: 1 }, &mut doc);
        assert_eq!(doc.shapes[1].a, 255);
    }

    #[test]
    fn a_shape_edit_keeps_the_alpha_it_cannot_carry() {
        let mut doc = Document::new(32, 32);
        doc.shapes.push(a_shape(3));
        apply(&Op::ShapeStrokeAlpha { id: 3, a: 60 }, &mut doc);
        let mut moved = a_shape(3);
        moved.x0 += 5.0;
        // What a decoded ShapeEdit holds: the skipped field at its default.
        moved.a = 255;
        apply(&Op::ShapeEdit(moved), &mut doc);
        assert_eq!(doc.shapes[0].a, 60, "a move is not a recolor");
        let mut doc = Document::new(32, 32);
        doc.texts.push(a_text(1));
        apply(&Op::TextColorAlpha { id: 1, a: 50 }, &mut doc);
        let mut edited = a_text(1);
        edited.text = "edited".into();
        apply(&Op::TextEdit(edited), &mut doc);
        assert_eq!(doc.texts[0].a, 50, "retyping is not a recolor");
    }

    #[test]
    fn sync_emits_an_alpha_op_only_for_a_translucent_item() {
        let doc = Document::new(32, 32);
        let mut shape = a_shape(3).to_annotation();
        let opaque = annotation_sync_ops(&[], std::slice::from_ref(&shape), &doc);
        assert!(
            !opaque
                .iter()
                .any(|o| matches!(o, Op::ShapeStrokeAlpha { .. })),
            "an opaque shape writes v17's ops exactly"
        );
        shape.a = crate::annotations::StrokeAlpha(128);
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&shape), &doc);
        assert!(matches!(ops[0], Op::ShapeAdd(_)));
        assert!(ops.contains(&Op::ShapeStrokeAlpha { id: 3, a: 128 }));
        // Against a log that already has it at 255: the alpha alone, no edit.
        let mut doc = Document::new(32, 32);
        doc.shapes.push(a_shape(3));
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&shape), &doc);
        assert_eq!(ops, vec![Op::ShapeStrokeAlpha { id: 3, a: 128 }]);
    }

    #[test]
    fn text_border_op_applies_to_the_right_annotation() {
        let mut doc = Document::new(32, 32);
        doc.texts.push(a_text(1));
        doc.texts.push(a_text(2));
        apply(
            &Op::TextBorder {
                id: 2,
                width: 4,
                rgba: [9, 8, 7, 255],
            },
            &mut doc,
        );
        assert_eq!(doc.texts[0].border, Default::default(), "untouched");
        assert_eq!(
            doc.texts[1].border,
            crate::annotations::TextBorder::new(4, 9, 8, 7, 255)
        );
    }

    #[test]
    fn text_align_op_applies_to_the_right_annotation_and_unknown_values_are_left() {
        let mut doc = Document::new(32, 32);
        doc.texts.push(a_text(1));
        doc.texts.push(a_text(2));
        apply(&Op::TextAlign { id: 2, align: 1 }, &mut doc);
        assert_eq!((doc.texts[0].align, doc.texts[1].align), (0, 1));
        apply(&Op::TextAlign { id: 2, align: 9 }, &mut doc);
        assert_eq!(doc.texts[1].align, 0, "an unknown value draws as left");
    }

    #[test]
    fn text_stroke_op_applies_to_the_right_annotation() {
        let mut doc = Document::new(32, 32);
        doc.texts.push(a_text(1));
        doc.texts.push(a_text(2));
        apply(
            &Op::TextStroke {
                id: 2,
                width: 5,
                rgba: [9, 8, 7, 255],
            },
            &mut doc,
        );
        assert_eq!(doc.texts[0].stroke, Default::default(), "untouched");
        assert_eq!(
            doc.texts[1].stroke,
            crate::annotations::TextStroke::new(5, 9, 8, 7, 255)
        );
    }

    #[test]
    fn text_font_op_applies_to_the_right_annotation() {
        let mut doc = Document::new(32, 32);
        doc.texts.push(a_text(1));
        doc.texts.push(a_text(2));
        apply(
            &Op::TextFont {
                id: 2,
                font_id: "liberation-mono".into(),
            },
            &mut doc,
        );
        assert_eq!(doc.texts[0].font_id, "", "untouched");
        assert_eq!(doc.texts[1].font_id, "liberation-mono");
    }

    #[test]
    fn text_params_wire_layout_is_unchanged_by_the_perspective_field() {
        // Third instance of the measurement. A regression here shifts every
        // persisted TextAdd/TextEdit payload in every user's IndexedDB.
        let a = a_text(4);
        let mut b = a_text(4);
        b.perspective = a_quad();
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "perspective must not appear on the wire"
        );
    }

    #[test]
    fn text_perspective_op_applies_to_the_right_annotation() {
        let mut doc = Document::new(32, 32);
        doc.texts.push(a_text(1));
        doc.texts.push(a_text(2));
        apply(
            &Op::TextPerspective {
                id: 2,
                quad: a_quad(),
            },
            &mut doc,
        );
        assert_eq!(
            doc.texts[0].perspective,
            crate::perspective::IDENTITY_QUAD,
            "untouched"
        );
        assert_eq!(doc.texts[1].perspective, a_quad());
    }

    #[test]
    fn decoded_text_ops_never_carry_the_all_zero_quad() {
        // The regression this guards is subtle and expensive: an all-zero quad
        // decoded back into a live document compares unequal to the identity
        // the engine holds, so `oplog_sync_annotations` emits a fresh
        // TextPerspective op on every single sync. The log grows forever while
        // the user does nothing.
        let bytes = encode_op(&Op::TextAdd(a_text(1)));
        let Op::TextAdd(p) = decode_op(&bytes).unwrap() else {
            panic!("wrong variant"); // allow: rust-panic
        };
        assert_eq!(
            p.perspective,
            crate::perspective::IDENTITY_QUAD,
            "the skipped field must decode to the identity, not to zeros"
        );
    }

    /// A v5 writer emitted `[5] ++ postcard((texts, shapes, canvas, wraps,
    /// heights, quads))` — the 6-tuple, with no SHAPE quads. Reconstructed
    /// byte-for-byte.
    fn v5_annotation_blob(texts: &[TextParams], shapes: &[ShapeParams]) -> Vec<u8> {
        let mut out = vec![5u8];
        let canvas: Option<CanvasParams> = None;
        let wraps: Vec<u32> = texts.iter().map(|t| t.wrap_width).collect();
        let heights: Vec<u32> = texts.iter().map(|t| t.box_height).collect();
        let quads: Vec<[(f32, f32); 4]> = texts.iter().map(|t| t.perspective).collect();
        out.extend_from_slice(
            &postcard::to_allocvec(&(texts, shapes, &canvas, &wraps, &heights, &quads)).unwrap(), // allow: rust-panic
        );
        out
    }

    #[test]
    fn v5_blobs_still_decode_under_v6() {
        // The load-bearing one, for the fourth time. Anyone who has opened the
        // app since v8.42 has v5 blobs in IndexedDB, and every one of them
        // holds shapes whose quad element simply does not exist.
        let mut t = a_text(7);
        t.wrap_width = 240;
        t.perspective = a_quad();
        let (got, shapes, canvas) = decode_annotations(&v5_annotation_blob(&[t], &[a_shape(3)]))
            .expect("a v5 annotation blob must still decode — users' logs depend on it"); // allow: rust-panic
        assert_eq!(got[0].wrap_width, 240, "the v5 width survives the step");
        assert_eq!(got[0].perspective, a_quad(), "the v5 text quad survives it");
        assert_eq!(shapes.len(), 1);
        assert_eq!(
            shapes[0].perspective,
            crate::perspective::IDENTITY_QUAD,
            "a v5 document meant 'no perspective' on its shapes — NOT a collapsed all-zero quad"
        );
        assert!(canvas.is_none());
    }

    #[test]
    fn v6_round_trips_the_shape_quad() {
        let mut sp = a_shape(2);
        sp.perspective = a_quad();
        let blob = encode_annotations(&[], &[sp], None);
        assert_eq!(blob[0], OP_FORMAT_VERSION, "writes the current version");
        let (_, shapes, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(shapes[0].perspective, a_quad(), "v6 carries the shape quad");
    }

    #[test]
    fn v5_op_bytes_still_decode_under_v6() {
        // Appending `ShapePerspective` must not renumber the variants already
        // on disk — `PerspectiveWarp` was appended last before it, so it is the
        // one that would break first.
        for op in [
            Op::ShapeAdd(a_shape(2)),
            Op::ShapeRemove { id: 2 },
            Op::TextPerspective {
                id: 5,
                quad: a_quad(),
            },
            Op::PerspectiveWarp {
                rect: Rect {
                    x: 1,
                    y: 2,
                    w: 3,
                    h: 4,
                },
                quad: a_quad(),
            },
        ] {
            let mut v5_bytes = vec![5u8];
            v5_bytes.extend_from_slice(&postcard::to_allocvec(&op).unwrap()); // allow: rust-panic
            let decoded = decode_op(&v5_bytes)
                .unwrap_or_else(|e| panic!("v5 bytes for {:?} rejected: {e:?}", op.label())); // allow: rust-panic
            assert_eq!(decoded, op, "v5 op must mean the same thing under v6");
        }
    }

    #[test]
    fn shape_params_wire_layout_is_unchanged_by_the_perspective_field() {
        // Fourth instance of the measurement, and the one with the most at
        // stake: ShapeAdd/ShapeEdit payloads have been persisted since v2.
        let a = a_shape(4);
        let mut b = a_shape(4);
        b.perspective = a_quad();
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "perspective must not appear on the wire"
        );
    }

    #[test]
    fn shape_perspective_op_applies_to_the_right_shape() {
        let mut doc = Document::new(32, 32);
        doc.shapes.push(a_shape(1));
        doc.shapes.push(a_shape(2));
        apply(
            &Op::ShapePerspective {
                id: 2,
                quad: a_quad(),
            },
            &mut doc,
        );
        assert_eq!(
            doc.shapes[0].perspective,
            crate::perspective::IDENTITY_QUAD,
            "untouched"
        );
        assert_eq!(doc.shapes[1].perspective, a_quad());
    }

    #[test]
    fn decoded_shape_ops_never_carry_the_all_zero_quad() {
        // Same regression as `decoded_text_ops_never_carry_the_all_zero_quad`,
        // one struct over: an all-zero decode compares unequal to the live
        // identity, so the sync emits a ShapePerspective op forever while the
        // user does nothing.
        let bytes = encode_op(&Op::ShapeAdd(a_shape(1)));
        // Matched rather than let-else'd on purpose: rustfmt moves a trailing
        // comment out of a let-else head, so the `// allow: rust-panic` a
        // scrutinee `unwrap` needs cannot stay on its own line (guardrails.sh
        // names this exact hazard). A match keeps the one panic annotatable.
        match decode_op(&bytes) {
            Ok(Op::ShapeAdd(p)) => assert_eq!(
                p.perspective,
                crate::perspective::IDENTITY_QUAD,
                "the skipped field must decode to the identity, not to zeros"
            ),
            other => panic!("expected a ShapeAdd back, got {other:?}"), // allow: rust-panic
        }
    }

    #[test]
    fn an_unwarped_shape_syncs_no_perspective_op() {
        // The other half of the same hazard, on the diff side: a plain shape
        // must produce exactly ShapeAdd and nothing else, or every recomposite
        // grows the log by one op.
        let mut doc = Document::new(32, 32);
        let mut s = crate::annotations::ShapeAnnotation {
            id: 9,
            kind: 0,
            ..Default::default()
        };
        s.x1 = 20.0;
        s.y1 = 20.0;
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&s), &doc);
        assert_eq!(ops.len(), 1, "one ShapeAdd, no quad op: {ops:?}");
        // Feed it back and the log is now in sync — a second pass must be silent.
        for op in &ops {
            apply(op, &mut doc);
        }
        assert!(
            annotation_sync_ops(&[], std::slice::from_ref(&s), &doc).is_empty(),
            "a synced shape must produce no further ops"
        );
    }

    #[test]
    fn a_warped_shape_syncs_its_quad_as_its_own_op() {
        let mut doc = Document::new(32, 32);
        let mut s = crate::annotations::ShapeAnnotation {
            id: 9,
            kind: 0,
            ..Default::default()
        };
        s.x1 = 20.0;
        s.y1 = 20.0;
        s.perspective = crate::perspective::NormQuad(a_quad());
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&s), &doc);
        assert!(
            ops.iter()
                .any(|o| matches!(o, Op::ShapePerspective { id: 9, .. })),
            "the quad cannot ride on ShapeAdd — it must have its own op: {ops:?}"
        );
        for op in &ops {
            apply(op, &mut doc);
        }
        assert_eq!(doc.shapes[0].perspective, a_quad(), "replay carries it");
        assert!(
            annotation_sync_ops(&[], std::slice::from_ref(&s), &doc).is_empty(),
            "and a second pass is silent — the log must not grow on every sync"
        );
    }

    #[test]
    fn perspective_warp_op_moves_pixels_into_the_quad() {
        let mut doc = Document::new(64, 64);
        // Fill a 20×20 block so there is something identifiable to move.
        apply(
            &Op::FillRegion {
                rect: Rect {
                    x: 10,
                    y: 10,
                    w: 20,
                    h: 20,
                },
                color: Rgba {
                    r: 255,
                    g: 0,
                    b: 0,
                    a: 255,
                },
            },
            &mut doc,
        );
        apply(
            &Op::PerspectiveWarp {
                rect: Rect {
                    x: 10,
                    y: 10,
                    w: 20,
                    h: 20,
                },
                // Same footprint, top edge pulled inward — a keystone.
                quad: [(14.0, 10.0), (26.0, 10.0), (30.0, 30.0), (10.0, 30.0)],
            },
            &mut doc,
        );
        let flat = doc.pixels_flat();
        let at = |x: usize, y: usize| -> [u8; 4] {
            let i = (y * 64 + x) * 4;
            [flat[i], flat[i + 1], flat[i + 2], flat[i + 3]]
        };
        // The near (bottom) edge still spans the full width...
        assert_eq!(
            at(12, 28)[3],
            255,
            "bottom-left corner should still be covered"
        );
        // ...while the far (top) edge has retreated inward.
        assert_eq!(
            at(11, 11)[3],
            0,
            "top-left corner must be vacated by the keystone"
        );
        // And the source rect was moved, not copied: nothing outside the quad
        // keeps the original fill.
        assert_eq!(at(28, 11)[3], 0, "top-right corner must be vacated too");
    }

    /// A v6 writer emitted `[6] ++ postcard((texts, shapes, canvas, wraps,
    /// heights, quads, shape_quads))` — the 7-tuple, with no sloppiness.
    /// Reconstructed byte-for-byte.
    fn v6_annotation_blob(shapes: &[ShapeParams]) -> Vec<u8> {
        let mut out = vec![6u8];
        let texts: Vec<TextParams> = Vec::new();
        let canvas: Option<CanvasParams> = None;
        let wraps: Vec<u32> = Vec::new();
        let heights: Vec<u32> = Vec::new();
        let quads: Vec<[(f32, f32); 4]> = Vec::new();
        let shape_quads: Vec<[(f32, f32); 4]> = shapes.iter().map(|s| s.perspective).collect();
        out.extend_from_slice(
            &postcard::to_allocvec(&(
                &texts,
                shapes,
                &canvas,
                &wraps,
                &heights,
                &quads,
                &shape_quads,
            ))
            .unwrap(), // allow: rust-panic
        );
        out
    }

    #[test]
    fn v6_blobs_still_decode_under_v7() {
        // Fifth iteration of the load-bearing read. v6 blobs hold shapes whose
        // sloppiness element simply does not exist — they meant "firm", and
        // that must survive the step.
        let mut sp = a_shape(3);
        sp.perspective = a_quad();
        let (_, shapes, _) = decode_annotations(&v6_annotation_blob(&[sp]))
            .expect("a v6 annotation blob must still decode — users' logs depend on it"); // allow: rust-panic
        assert_eq!(shapes.len(), 1);
        assert_eq!(
            shapes[0].perspective,
            a_quad(),
            "the v6 shape quad survives the step"
        );
        assert_eq!(
            shapes[0].sloppiness, 0,
            "a v6 document meant 'firm' on its shapes — no sloppiness at all"
        );
    }

    #[test]
    fn v7_round_trips_the_shape_sloppiness() {
        let mut sp = a_shape(2);
        sp.sloppiness = 80;
        let blob = encode_annotations(&[], &[sp], None);
        assert_eq!(blob[0], OP_FORMAT_VERSION, "writes the current version");
        let (_, shapes, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(shapes[0].sloppiness, 80, "v7 carries the shape sloppiness");
    }

    #[test]
    fn v6_op_bytes_still_decode_under_v7() {
        // Appending `ShapeSloppiness` must not renumber the variants already
        // on disk — `PerspectiveWarp` was appended last before it, so it is the
        // one that would break first.
        for op in [
            Op::ShapeAdd(a_shape(2)),
            Op::ShapeRemove { id: 2 },
            Op::ShapePerspective {
                id: 2,
                quad: a_quad(),
            },
            Op::PerspectiveWarp {
                rect: Rect {
                    x: 1,
                    y: 2,
                    w: 3,
                    h: 4,
                },
                quad: a_quad(),
            },
        ] {
            let mut v6_bytes = vec![6u8];
            v6_bytes.extend_from_slice(&postcard::to_allocvec(&op).unwrap()); // allow: rust-panic
            let decoded = decode_op(&v6_bytes)
                .unwrap_or_else(|e| panic!("v6 bytes for {:?} rejected: {e:?}", op.label())); // allow: rust-panic
            assert_eq!(decoded, op, "v6 op must mean the same thing under v7");
        }
    }

    #[test]
    fn shape_params_wire_layout_is_unchanged_by_sloppiness() {
        // Fifth instance of the measurement: ShapeAdd/ShapeEdit payloads have
        // been persisted since v2, so sloppiness must not appear on the wire
        // either — it rides in `encode_annotations` and `Op::ShapeSloppiness`.
        let a = a_shape(4);
        let mut b = a_shape(4);
        b.sloppiness = 100;
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "sloppiness must not appear on the wire"
        );
    }

    #[test]
    fn shape_sloppiness_op_applies_to_the_right_shape() {
        let mut doc = Document::new(32, 32);
        doc.shapes.push(a_shape(1));
        doc.shapes.push(a_shape(2));
        apply(
            &Op::ShapeSloppiness {
                id: 2,
                sloppiness: 40,
            },
            &mut doc,
        );
        assert_eq!(doc.shapes[0].sloppiness, 0, "untouched");
        assert_eq!(doc.shapes[1].sloppiness, 40);
    }

    #[test]
    fn a_firm_shape_syncs_no_sloppiness_op() {
        // `an_unwarped_shape_syncs_no_perspective_op` guards the quad's twin
        // hazard; this one guards the sloppiness twin. A plain shape must
        // produce exactly ShapeAdd and nothing else, or every recomposite
        // grows the log by one op.
        let mut doc = Document::new(32, 32);
        let mut s = crate::annotations::ShapeAnnotation {
            id: 9,
            kind: 0,
            ..Default::default()
        };
        s.x1 = 20.0;
        s.y1 = 20.0;
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&s), &doc);
        assert_eq!(ops.len(), 1, "one ShapeAdd, no sloppiness op: {ops:?}");
        // Feed it back and the log is now in sync — a second pass must be silent.
        for op in &ops {
            apply(op, &mut doc);
        }
        assert!(
            annotation_sync_ops(&[], std::slice::from_ref(&s), &doc).is_empty(),
            "a synced shape must produce no further ops"
        );
    }

    #[test]
    fn a_sloppy_shape_syncs_its_sloppiness_as_its_own_op() {
        let mut doc = Document::new(32, 32);
        let mut s = crate::annotations::ShapeAnnotation {
            id: 9,
            kind: 0,
            ..Default::default()
        };
        s.x1 = 20.0;
        s.y1 = 20.0;
        s.sloppiness = 55;
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&s), &doc);
        assert!(
            ops.iter()
                .any(|o| matches!(o, Op::ShapeSloppiness { id: 9, .. })),
            "the sloppiness cannot ride on ShapeAdd — it must have its own op: {ops:?}"
        );
        for op in &ops {
            apply(op, &mut doc);
        }
        assert_eq!(doc.shapes[0].sloppiness, 55, "replay carries it");
        assert!(
            annotation_sync_ops(&[], std::slice::from_ref(&s), &doc).is_empty(),
            "and a second pass is silent — the log must not grow on every sync"
        );
    }

    // ── v9: rotation and the star's point count ────────────────────────────
    // The same guarantees a seventh time, for two fields at once (ADR-070:
    // #187 was written as v8; v8 shipped for the typeface first).

    /// A v7 writer emitted `[7] ++ postcard((texts, shapes, canvas, wraps,
    /// heights, quads, shape_quads, shape_sloppiness))` — the 8-tuple, with no
    /// rotation and no star points. Reconstructed byte-for-byte.
    fn v7_shape_annotation_blob(shapes: &[ShapeParams]) -> Vec<u8> {
        let mut out = vec![7u8];
        let texts: Vec<TextParams> = Vec::new();
        let canvas: Option<CanvasParams> = None;
        let wraps: Vec<u32> = Vec::new();
        let heights: Vec<u32> = Vec::new();
        let quads: Vec<[(f32, f32); 4]> = Vec::new();
        let shape_quads: Vec<[(f32, f32); 4]> = shapes.iter().map(|s| s.perspective).collect();
        let shape_sloppiness: Vec<u8> = shapes.iter().map(|s| s.sloppiness).collect();
        out.extend_from_slice(
            &postcard::to_allocvec(&(
                &texts,
                shapes,
                &canvas,
                &wraps,
                &heights,
                &quads,
                &shape_quads,
                &shape_sloppiness,
            ))
            .unwrap(), // allow: rust-panic
        );
        out
    }

    /// A seven-point star, rotated, sketchy and warped — every skipped field
    /// set to something that is not its default.
    fn a_styled_star(id: u32) -> ShapeParams {
        ShapeParams {
            kind: 9,
            sloppiness: 45,
            rotation_deg: -37.5,
            star_points: 7,
            perspective: a_quad(),
            ..a_shape(id)
        }
    }

    #[test]
    fn v7_shape_blobs_still_decode_under_v9() {
        // Seventh iteration of the load-bearing read. v7 blobs hold shapes whose
        // rotation and point-count elements do not exist — they meant
        // "unrotated" and "five points", and that must survive the step, along
        // with everything v7 did carry.
        let mut sp = a_shape(3);
        sp.kind = 9;
        sp.perspective = a_quad();
        sp.sloppiness = 30;
        let (_, shapes, _) = decode_annotations(&v7_shape_annotation_blob(&[sp]))
            .expect("a v7 annotation blob must still decode — users' logs depend on it"); // allow: rust-panic
        assert_eq!(shapes.len(), 1);
        assert_eq!(shapes[0].perspective, a_quad(), "the v7 quad survives");
        assert_eq!(shapes[0].sloppiness, 30, "the v7 sloppiness survives");
        assert_eq!(shapes[0].rotation_deg, 0.0, "a v7 shape meant 'unrotated'");
        assert_eq!(shapes[0].star_points, 0, "a v7 star meant 'five points'");
    }

    #[test]
    fn v9_round_trips_rotation_and_star_points() {
        let blob = encode_annotations(&[], &[a_styled_star(2), a_shape(3)], None);
        assert_eq!(blob[0], OP_FORMAT_VERSION, "writes the current version");
        assert_eq!(
            OP_FORMAT_VERSION, 20,
            "20 adds Op::Frame (ADR-127); earlier op indices stay fixed"
        );
        let (_, shapes, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(
            shapes[0],
            a_styled_star(2),
            "every skipped field round-trips"
        );
        assert_eq!(shapes[1], a_shape(3), "a plain shape stays plain");
    }

    #[test]
    fn v7_shape_op_bytes_still_decode_under_v9() {
        // Appending `ShapeRotation`/`ShapeStarPoints` must not renumber the
        // variants already on disk — `ShapeSloppiness` was appended last before
        // them, so it is the one that would break first.
        for op in [
            Op::ShapeAdd(a_shape(2)),
            Op::ShapeEdit(a_shape(2)),
            Op::ShapeRemove { id: 2 },
            Op::ShapePerspective {
                id: 2,
                quad: a_quad(),
            },
            Op::PerspectiveWarp {
                rect: Rect {
                    x: 1,
                    y: 2,
                    w: 3,
                    h: 4,
                },
                quad: a_quad(),
            },
            Op::ShapeSloppiness {
                id: 2,
                sloppiness: 70,
            },
        ] {
            let mut v7_bytes = vec![7u8];
            v7_bytes.extend_from_slice(&postcard::to_allocvec(&op).unwrap()); // allow: rust-panic
            let decoded = decode_op(&v7_bytes)
                .unwrap_or_else(|e| panic!("v7 bytes for {:?} rejected: {e:?}", op.label())); // allow: rust-panic
            assert_eq!(decoded, op, "v7 op must mean the same thing under v9");
        }
    }

    /// A v8 writer emitted `[8] ++ postcard((texts, shapes, canvas, wraps,
    /// heights, quads, shape_quads, shape_sloppiness, fonts))` — the 9-tuple,
    /// with the typeface ids and no rotation or star points. Reconstructed
    /// byte-for-byte, like the v7 one above.
    fn v8_annotation_blob(texts: &[TextParams], shapes: &[ShapeParams]) -> Vec<u8> {
        let mut out = vec![8u8];
        let canvas: Option<CanvasParams> = None;
        let wraps: Vec<u32> = texts.iter().map(|t| t.wrap_width).collect();
        let heights: Vec<u32> = texts.iter().map(|t| t.box_height).collect();
        let quads: Vec<[(f32, f32); 4]> = texts.iter().map(|t| t.perspective).collect();
        let shape_quads: Vec<[(f32, f32); 4]> = shapes.iter().map(|s| s.perspective).collect();
        let shape_sloppiness: Vec<u8> = shapes.iter().map(|s| s.sloppiness).collect();
        let fonts: Vec<&str> = texts.iter().map(|t| t.font_id.as_str()).collect();
        out.extend_from_slice(
            &postcard::to_allocvec(&(
                texts,
                shapes,
                &canvas,
                &wraps,
                &heights,
                &quads,
                &shape_quads,
                &shape_sloppiness,
                &fonts,
            ))
            .unwrap(), // allow: rust-panic
        );
        out
    }

    #[test]
    fn v8_blobs_still_decode_under_v9() {
        // The one the ADR exists for. A v8 blob has the typeface ids and stops:
        // v9 reads it through the same prefix and finds an empty tail, so every
        // shape is unrotated and five-pointed, and the face must still come back.
        let mut t = a_text(21);
        t.font_id = "liberation-serif".into();
        let mut sp = a_shape(3);
        sp.kind = 9;
        sp.sloppiness = 30;
        let (texts, shapes, _) = decode_annotations(&v8_annotation_blob(&[t], &[sp]))
            .expect("a v8 annotation blob must still decode — users' logs depend on it"); // allow: rust-panic
        assert_eq!(texts[0].font_id, "liberation-serif", "the v8 face survives");
        assert_eq!(shapes[0].sloppiness, 30, "the v8 sloppiness survives");
        assert_eq!(shapes[0].rotation_deg, 0.0, "a v8 shape meant 'unrotated'");
        assert_eq!(shapes[0].star_points, 0, "a v8 star meant 'five points'");
    }

    #[test]
    fn op_variant_indices_are_append_only() {
        // postcard writes an enum as `varint(index) ++ payload`, so a variant
        // inserted or reordered shifts every later one and an old log replays
        // as the wrong op without an error (ADR-070). Pinning the indices the
        // v9 bump depends on: `TextFont` is on users' disks at 18, and the two
        // shape variants land after it.
        let idx = |op: &Op| postcard::to_allocvec(op).unwrap()[0]; // allow: rust-panic
        assert_eq!(
            idx(&Op::ShapeSloppiness {
                id: 1,
                sloppiness: 1
            }),
            17,
            "ShapeSloppiness"
        );
        assert_eq!(
            idx(&Op::TextFont {
                id: 1,
                font_id: String::new()
            }),
            18,
            "TextFont — captured in tests/fixtures/oplog, must never move"
        );
        assert_eq!(
            idx(&Op::ShapeRotation {
                id: 1,
                rotation_deg: 0.0
            }),
            19,
            "ShapeRotation"
        );
        assert_eq!(
            idx(&Op::ShapeStarPoints {
                id: 1,
                star_points: 0
            }),
            20,
            "ShapeStarPoints"
        );
        assert_eq!(
            idx(&Op::ShapeCornerRadii {
                id: 1,
                radii: [0; 4]
            }),
            21,
            "ShapeCornerRadii (v11, ADR-082)"
        );
        assert_eq!(idx(&Op::SameGesture), 22, "SameGesture (v12, ADR-088)");
        assert_eq!(
            idx(&Op::TonalStack {
                brightness: 0.0,
                contrast: 1.0,
                highlights: 0.0,
                shadows: 0.0,
                saturation: 1.0,
            }),
            23,
            "TonalStack (v13, issue #37)"
        );
        assert_eq!(
            idx(&Op::TextStroke {
                id: 1,
                width: 0,
                rgba: [0; 4],
            }),
            25,
            "TextStroke (v15)"
        );
        assert_eq!(
            idx(&Op::TextAlign { id: 1, align: 0 }),
            26,
            "TextAlign (v16)"
        );
        assert_eq!(
            idx(&Op::TextBorder {
                id: 1,
                width: 0,
                rgba: [0; 4]
            }),
            27,
            "TextBorder (v17)"
        );
        assert_eq!(
            idx(&Op::TextColorAlpha { id: 1, a: 0 }),
            28,
            "TextColorAlpha (v18)"
        );
        assert_eq!(
            idx(&Op::ShapeStrokeAlpha { id: 1, a: 0 }),
            29,
            "ShapeStrokeAlpha (v18)"
        );
        assert_eq!(
            idx(&Op::SmartStroke {
                points: vec![],
                brush: Brush {
                    r: 0,
                    g: 0,
                    b: 0,
                    radius: 1.0,
                    hardness: 1.0,
                    opacity: 1.0,
                    erase: false,
                },
                strength: 0,
                canvas: None,
            }),
            30,
            "SmartStroke (v19)"
        );
        assert_eq!(
            idx(&Op::Frame {
                kind: 1,
                x: 0,
                y: 0,
                w: 1,
                h: 1
            }),
            31,
            "Frame (v20)"
        );
    }

    #[test]
    fn shape_params_wire_layout_is_unchanged_by_rotation_and_star_points() {
        // Sixth instance of the measurement: neither new field may appear on
        // the wire of a ShapeAdd/ShapeEdit payload.
        let a = a_shape(4);
        let mut b = a_shape(4);
        b.rotation_deg = 123.25;
        b.star_points = 11;
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "rotation and star points must not appear on the wire"
        );
    }

    #[test]
    fn rotation_and_star_point_ops_apply_to_the_right_shape() {
        let mut doc = Document::new(32, 32);
        doc.shapes.push(a_shape(1));
        doc.shapes.push(ShapeParams {
            kind: 9,
            ..a_shape(2)
        });
        apply(
            &Op::ShapeRotation {
                id: 2,
                rotation_deg: 200.0,
            },
            &mut doc,
        );
        apply(
            &Op::ShapeStarPoints {
                id: 2,
                star_points: 9,
            },
            &mut doc,
        );
        assert_eq!(doc.shapes[0].rotation_deg, 0.0, "untouched");
        assert_eq!(doc.shapes[0].star_points, 0, "untouched");
        assert_eq!(doc.shapes[1].rotation_deg, -160.0, "normalized on replay");
        assert_eq!(doc.shapes[1].star_points, 9);
        assert_eq!(
            Op::ShapeRotation {
                id: 2,
                rotation_deg: 1.0
            }
            .label(),
            "Rotate Shape"
        );
        assert_eq!(
            Op::ShapeStarPoints {
                id: 2,
                star_points: 7
            }
            .label(),
            "Edit Shape"
        );
    }

    fn live_star(id: u32) -> crate::annotations::ShapeAnnotation {
        crate::annotations::ShapeAnnotation {
            id,
            kind: 9,
            x1: 20.0,
            y1: 20.0,
            ..Default::default()
        }
    }

    #[test]
    fn a_plain_star_syncs_no_rotation_or_points_op() {
        // The twin of `a_firm_shape_syncs_no_sloppiness_op`: 0° and the
        // five-point star are the skipped defaults, so a plain star is one
        // ShapeAdd and nothing else, or every recomposite grows the log.
        let mut doc = Document::new(32, 32);
        let s = live_star(9);
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&s), &doc);
        assert_eq!(ops.len(), 1, "one ShapeAdd: {ops:?}");
        for op in &ops {
            apply(op, &mut doc);
        }
        assert!(annotation_sync_ops(&[], std::slice::from_ref(&s), &doc).is_empty());
    }

    #[test]
    fn a_rotated_seven_point_star_syncs_both_as_their_own_ops() {
        let mut doc = Document::new(32, 32);
        let mut s = live_star(9);
        s.rotation_deg = 30.0;
        s.star_points = 7;
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&s), &doc);
        assert!(
            ops.iter()
                .any(|o| matches!(o, Op::ShapeRotation { id: 9, .. }))
                && ops.iter().any(|o| matches!(
                    o,
                    Op::ShapeStarPoints {
                        id: 9,
                        star_points: 7
                    }
                )),
            "neither can ride on ShapeAdd — each needs its own op: {ops:?}"
        );
        for op in &ops {
            apply(op, &mut doc);
        }
        assert_eq!(doc.shapes[0].rotation_deg, 30.0);
        assert_eq!(doc.shapes[0].star_points, 7);
        assert!(
            annotation_sync_ops(&[], std::slice::from_ref(&s), &doc).is_empty(),
            "a second pass is silent"
        );
    }

    #[test]
    fn a_side_field_only_change_is_exactly_one_op() {
        // The comparison clone used to neutralize the quad alone, so a
        // sloppiness-only change recorded ShapeSloppiness AND a redundant
        // ShapeEdit — two ops for one gesture's one snapshot. All four skipped
        // fields are neutralized now; each change is its own single op.
        let mut doc = Document::new(32, 32);
        let mut s = live_star(9);
        for op in annotation_sync_ops(&[], std::slice::from_ref(&s), &doc) {
            apply(&op, &mut doc);
        }
        s.rotation_deg = 45.0;
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&s), &doc);
        assert_eq!(ops.len(), 1, "rotate only: {ops:?}");
        assert!(matches!(ops[0], Op::ShapeRotation { id: 9, .. }));
        apply(&ops[0], &mut doc);

        s.sloppiness = 50;
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&s), &doc);
        assert_eq!(ops.len(), 1, "sloppiness only: {ops:?}");
        assert!(matches!(ops[0], Op::ShapeSloppiness { id: 9, .. }));
        apply(&ops[0], &mut doc);

        s.star_points = 6;
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&s), &doc);
        assert_eq!(ops.len(), 1, "points only: {ops:?}");
        assert!(matches!(ops[0], Op::ShapeStarPoints { id: 9, .. }));
        apply(&ops[0], &mut doc);

        s.perspective = crate::perspective::NormQuad(a_quad());
        let ops = annotation_sync_ops(&[], std::slice::from_ref(&s), &doc);
        assert_eq!(ops.len(), 1, "quad only: {ops:?}");
        assert!(matches!(ops[0], Op::ShapePerspective { id: 9, .. }));
    }

    /// Replay a log exactly the way a reload does: every op through the codec
    /// (encode → frames → decode), then applied to a fresh document.
    fn replay_through_the_codec(ops: &[Op]) -> Document {
        let decoded = decode_op_frames(&encode_op_frames(ops)).unwrap(); // allow: rust-panic
        let mut doc = Document::new(96, 80);
        for op in &decoded {
            apply(op, &mut doc);
        }
        doc
    }

    #[test]
    fn a_decoded_shape_edit_keeps_the_side_op_fields() {
        // THE replay bug the v8 change fixes. Add a sketchy, warped, rotated
        // seven-point star; MOVE it (a plain ShapeEdit); persist; reload;
        // replay. `apply` used to do `*s = p.clone()`, and a ShapeEdit read
        // back from disk carries the skipped fields at their DEFAULTS, so the
        // move wiped the warp and the sketch (and would have wiped the
        // rotation and the points) — while the engine still showed them.
        let mut live_doc = Document::new(96, 80);
        let mut ops = Vec::new();
        let mut s = crate::annotations::ShapeAnnotation {
            id: 5,
            kind: 9,
            x0: 10.0,
            y0: 10.0,
            x1: 60.0,
            y1: 50.0,
            r: 200,
            stroke_width: 3.0,
            sloppiness: 45,
            rotation_deg: 30.0,
            star_points: 7,
            perspective: crate::perspective::NormQuad(a_quad()),
            ..Default::default()
        };
        for op in annotation_sync_ops(&[], std::slice::from_ref(&s), &live_doc) {
            apply(&op, &mut live_doc);
            ops.push(op);
        }
        // The move: geometry only.
        s.x0 += 12.0;
        s.x1 += 12.0;
        s.y0 += 5.0;
        s.y1 += 5.0;
        let moved = annotation_sync_ops(&[], std::slice::from_ref(&s), &live_doc);
        assert!(
            matches!(moved.as_slice(), [Op::ShapeEdit(_)]),
            "a move is exactly one ShapeEdit: {moved:?}"
        );
        for op in moved {
            apply(&op, &mut live_doc);
            ops.push(op);
        }

        let reloaded = replay_through_the_codec(&ops);
        let got = &reloaded.shapes[0];
        assert_eq!(got.x0, 22.0, "the move itself replays");
        assert_eq!(
            got.perspective,
            a_quad(),
            "the warp survives the replayed edit"
        );
        assert_eq!(got.sloppiness, 45, "the sketch survives the replayed edit");
        assert_eq!(
            got.rotation_deg, 30.0,
            "the rotation survives the replayed edit"
        );
        assert_eq!(
            got.star_points, 7,
            "the point count survives the replayed edit"
        );
        // And the picture: what a reload replays is what the user was looking
        // at, byte for byte — the property the op-log sync check hashes.
        assert_eq!(reloaded.composite_hash(), live_doc.composite_hash());
    }

    #[test]
    fn turning_a_rect_into_a_seven_point_star_replays_in_sync() {
        // The diff emits side ops BEFORE the ShapeEdit that changes the kind,
        // so ShapeStarPoints{7} is applied while the document still says
        // "rect". Replay must store it verbatim, not re-fold it by kind.
        let mut live_doc = Document::new(96, 80);
        let mut ops = Vec::new();
        let mut s = crate::annotations::ShapeAnnotation {
            id: 3,
            kind: 0,
            x0: 10.0,
            y0: 10.0,
            x1: 60.0,
            y1: 50.0,
            stroke_width: 3.0,
            ..Default::default()
        };
        for op in annotation_sync_ops(&[], std::slice::from_ref(&s), &live_doc) {
            apply(&op, &mut live_doc);
            ops.push(op);
        }
        s.kind = 9;
        s.star_points = 7;
        for op in annotation_sync_ops(&[], std::slice::from_ref(&s), &live_doc) {
            apply(&op, &mut live_doc);
            ops.push(op);
        }
        assert_eq!(live_doc.shapes[0].kind, 9);
        assert_eq!(live_doc.shapes[0].star_points, 7, "in memory");
        assert_eq!(
            replay_through_the_codec(&ops).shapes[0].star_points,
            7,
            "after a reload"
        );
        assert!(
            annotation_sync_ops(&[], std::slice::from_ref(&s), &live_doc).is_empty(),
            "and the log agrees with the engine — no op on the next sync"
        );
    }

    // ── v11 (ADR-082): corner radii ─────────────────────────────────────

    /// A v9 writer emitted the v8 9-tuple plus (rotations, star points) — the
    /// 11-tuple, with no radii. Reconstructed byte-for-byte.
    fn v9_annotation_blob(shapes: &[ShapeParams]) -> Vec<u8> {
        let mut out = vec![9u8];
        let canvas: Option<CanvasParams> = None;
        let none_u32: Vec<u32> = Vec::new();
        let none_quad: Vec<[(f32, f32); 4]> = Vec::new();
        let none_str: Vec<&str> = Vec::new();
        let texts: Vec<TextParams> = Vec::new();
        let shape_quads: Vec<[(f32, f32); 4]> = shapes.iter().map(|s| s.perspective).collect();
        let shape_sloppiness: Vec<u8> = shapes.iter().map(|s| s.sloppiness).collect();
        let rotations: Vec<f64> = shapes.iter().map(|s| s.rotation_deg).collect();
        let star_points: Vec<u8> = shapes.iter().map(|s| s.star_points).collect();
        out.extend_from_slice(
            &postcard::to_allocvec(&(
                &texts,
                shapes,
                &canvas,
                &none_u32,
                &none_u32,
                &none_quad,
                &shape_quads,
                &shape_sloppiness,
                &none_str,
                &rotations,
                &star_points,
            ))
            .unwrap(), // allow: rust-panic
        );
        out
    }

    #[test]
    fn v9_blobs_still_decode_under_v11_with_square_corners() {
        let star = a_styled_star(2);
        let (_, shapes, _) = decode_annotations(&v9_annotation_blob(std::slice::from_ref(&star)))
            .expect("a v9 annotation blob must still decode"); // allow: rust-panic
        assert_eq!(shapes[0], star, "every v9 field survives");
        assert_eq!(
            shapes[0].corner_radii, [0; 4],
            "a v9 shape meant square corners"
        );
    }

    #[test]
    fn v11_round_trips_corner_radii() {
        let rounded = ShapeParams {
            corner_radii: [3, 9, 0, 27],
            ..a_shape(5)
        };
        let star = ShapeParams {
            corner_radii: [4; 4],
            ..a_styled_star(6)
        };
        let blob = encode_annotations(&[], &[rounded.clone(), star.clone(), a_shape(7)], None);
        let (_, shapes, _) = decode_annotations(&blob).unwrap(); // allow: rust-panic
        assert_eq!(shapes, vec![rounded, star, a_shape(7)]);
    }

    #[test]
    fn shape_params_wire_layout_is_unchanged_by_corner_radii() {
        let a = a_shape(4);
        let b = ShapeParams {
            corner_radii: [1, 2, 3, 4],
            ..a_shape(4)
        };
        assert_eq!(
            postcard::to_allocvec(&a).unwrap(), // allow: rust-panic
            postcard::to_allocvec(&b).unwrap(), // allow: rust-panic
            "corner radii must not appear on the wire"
        );
    }

    #[test]
    fn a_radius_change_records_one_side_op_and_survives_a_replayed_edit() {
        let mut live_doc = Document::new(96, 80);
        let mut ops = Vec::new();
        let mut s = crate::annotations::ShapeAnnotation {
            id: 4,
            kind: 0,
            x0: 10.0,
            y0: 10.0,
            x1: 60.0,
            y1: 50.0,
            stroke_width: 3.0,
            corner_radii: [8, 8, 8, 8],
            ..Default::default()
        };
        let added = annotation_sync_ops(&[], std::slice::from_ref(&s), &live_doc);
        assert!(matches!(
            added.as_slice(),
            [
                Op::ShapeAdd(_),
                Op::ShapeCornerRadii {
                    id: 4,
                    radii: [8, 8, 8, 8]
                }
            ]
        ));
        for op in added {
            apply(&op, &mut live_doc);
            ops.push(op);
        }
        // One corner only (shift on the canvas dot): a side op, no ShapeEdit.
        s.corner_radii = [8, 20, 8, 8];
        let one = annotation_sync_ops(&[], std::slice::from_ref(&s), &live_doc);
        assert!(
            matches!(one.as_slice(), [Op::ShapeCornerRadii { .. }]),
            "{one:?}"
        );
        for op in one {
            apply(&op, &mut live_doc);
            ops.push(op);
        }
        // Then a move: the replayed ShapeEdit must keep the radii.
        s.x0 += 5.0;
        s.x1 += 5.0;
        for op in annotation_sync_ops(&[], std::slice::from_ref(&s), &live_doc) {
            apply(&op, &mut live_doc);
            ops.push(op);
        }
        let reloaded = replay_through_the_codec(&ops);
        assert_eq!(reloaded.shapes[0].corner_radii, [8, 20, 8, 8]);
        assert_eq!(reloaded.composite_hash(), live_doc.composite_hash());
        assert!(annotation_sync_ops(&[], std::slice::from_ref(&s), &live_doc).is_empty());
    }
}
