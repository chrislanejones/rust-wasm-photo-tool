# ADR-114: Text and stroke colors get real opacity, composited once, and the op log goes to v18
Date: 2026-12-01   Status: **Accepted** 2026-12-17, Chris (shipped v9.87; drafted on `feat/engine-color-alpha`)   Relates to: ADR-109, ADR-110, ADR-111, ADR-060

## Context

Chris wants real opacity on every color picker (Opacity · Alt on each row,
ADR-111). The app rows got it on `feat/color-row-everywhere`, but five colors
the engine stored as **RGB only** dropped the alpha on commit: a text's color
(Text tool, Stamps, Batch text) and a shape's stroke (Pen, Line/Arrow, Shape
Stroke, Pins). `TextAnnotation` and `ShapeAnnotation` had `r, g, b` and no
`a`; `render_shape_flat` and `render_pin` hard-coded 255; `stamps.ts` passed
the border 255.

A stroke is not one shape. `draw_line_thick` stamps a disc every half pixel,
a polyline is a run of segments, an arrow is a shaft plus a head, and each
piece is blended on its own. Opaque, that is invisible. At 50% every overlap
blends again: the joins, the caps, the arrowhead and a pen line crossing
itself all come out darker than the line (proved by a mutation: the naive
per-piece blend fails `tests/color_alpha.rs` on every stroke kind and on pins).

## Decision

1. **A translucent stroke is composited ONCE.** `render_shape_flat` splits
   into the fill (unchanged, its own alpha) and the stroke. Alpha 255 takes
   the old direct path, byte for byte. Below 255, `render_stroke_once` draws
   the stroke OPAQUE into a transparent tile cropped to its ink
   (`stroke_tile_rect`: geometry, rotation, stroke, arrowhead and wobble
   padding, clipped to the canvas), scales the tile's alpha by `a` once, and
   pastes it. Every covered pixel gets the opaque stroke's coverage × `a`, so
   the inside is uniform and the anti-aliased rim keeps its shape. A pin's
   disc and label go through the same tile. The sketch wobble is seeded from
   ABSOLUTE coordinates, so `drawing::draw_shape_seeded` takes the real
   seed: a translated tile would otherwise draw a different wobble.
2. **Text alpha is applied once to the finished glyphs.**
   `build_annotation_tile` takes `text_a`. The glyph coverage is scaled once
   (never per glyph). The SHADOW is still cast from the opaque glyphs (as CSS
   `text-shadow` is, so the preview matches). With an outline, the outline is
   knocked out under the letters (`outline_glyphs_translucent`) so the fill is
   see-through, not tinted by the outline it covers. 255 = every byte as before.
3. **Storage, op log v17 → 18.** `a: u8` on `TextAnnotation`; on
   `ShapeAnnotation` a `StrokeAlpha` newtype whose `Default` is 255 (fifteen
   constructors use `..Default::default()`; the `NormQuad` precedent).
   `TextParams::a` / `ShapeParams::a` are `#[serde(skip)]` (wire layouts
   pinned by `params_wire_layouts_are_unchanged_by_the_alpha_fields`), and,
   unlike v15–v17, default through `ops::opaque` to **255**, because a skipped
   `u8` reads 0 and 0 is invisible. Appended `Op::TextColorAlpha` (28) and
   `Op::ShapeStrokeAlpha` (29); `carry_skipped_from` keeps both across a
   `TextEdit`/`ShapeEdit`. `encode_annotations` gains ONE 16th element, the
   pair (text alphas, shape alphas): sixteen is serde's tuple limit, so the
   next axis must nest. Empty tail = v17-or-older = opaque. Fixture
   `v18-color-alpha.*`; the v3–v17 fixtures still open and replay.
4. **API.** Shapes read alpha from the `#rrggbbaa` they already took
   (`parse_hex_color`). Text gets `set_text_color_alpha(id, a)`, a joined
   setter in the commit's one step (`lib/commitSteps`), "Text Color" label.
   `commit_text` (Batch) and every `restore_*` take a trailing `Option<u8>`:
   omitted or `undefined` = opaque.
5. **Archive.** JSON `"a"` on texts and shapes; `PersistedAnnotation.a?` and
   `PersistedShape.a?`, passed through as `undefined` when absent (NOT `?? 0`).
   No Dexie `.version()` bump: annotations are unindexed JSON.
6. **UI.** `opacity` (alpha in the color) on Text Color, Pen stroke,
   Line/Arrow/Pin stroke, Shape Stroke, Stamp Color and Batch text color. NOT
   on the redaction pickers: a see-through redaction leaks what it hides.
   Previews composite once too: `drawPreview.strokeOnce` (scratch canvas,
   then one `drawImage` at the alpha), the reselect arrow as one `<g opacity>`,
   no contrast halo under a translucent pen line.

## Consequences

+ Opacity is real on every row Chris asked for, live, exported and after a
  reload, with no darker joins, caps or arrowheads.
+ Opaque output is byte-identical (`opaque_*_draw_the_bytes_they_drew_before_alpha`,
  hashes captured from the pre-v18 engine).
- A translucent stroke costs a tile allocation per composite (its ink box,
  not the canvas). Opaque strokes pay nothing.
- wasm 1,010,851 → 1,022,511 B (+11,660): ~4.5 K op-log ser/de (the two
  variants, the 16th element), ~3 K the stroke split + tile path, ~2.7 K the
  text alpha and outline knockout, the rest the setter and optional args.
- A v17 build meets a v18 log as `UnsupportedVersion(18)` and falls back to
  the working copy (the v13 reasoning). The annotation tuple is now full.
- The textarea previews an outlined translucent text slightly differently:
  CSS shows the outline's inner half through the letters; the engine knocks it out.

## Alternatives rejected

- Blend each piece at the alpha: darker joins, caps and heads (the mutation).
- A full-canvas coverage mask per stroke: 24 MP × 1 B per shape per frame.
- New positional `a` params on `add_text_annotation`/`update_text_annotation`:
  every caller changes, and an omitted trailing arg is `undefined` → 0.

## Pre-mortem

It is six months later and this was a mistake. Most likely reason: the tile
path and the direct path drift apart, because every new stroke kind or route
must be added to `render_shape_stroke` AND sized by `stroke_tile_rect`; a kind
whose ink strays past that box would be clipped only when translucent, and no
one tests every kind at 50%.
Early warning sign: a report of a translucent stroke "cut off" at one edge,
or a new shape kind landing without a row in `tests/color_alpha.rs`.
