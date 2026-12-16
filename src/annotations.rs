//! Live (non-destructive) text and shape/arrow annotations: the data types,
//! JSON (de)serialization, rasterisation helpers, and the annotation CRUD impl
//! blocks. Split out of `lib.rs`; behavior is unchanged.

use crate::layer::build_annotation_tile;
use crate::utils::{
    flat_to_points, ink_bounds, json_escape, pin_label, point_segment_distance, points_bbox,
};
use crate::ImageHorseTool;
use crate::{drawing, transform};
use wasm_bindgen::prelude::*;

/// A live (non-destructive) text annotation that sits in an overlay
/// composited over the main pixel buffer on render. Annotations are
/// re-editable until `flatten_text_annotations` burns them into pixels
/// (used at export time and on explicit flatten).
///
/// `Clone` is derived so each history snapshot can carry an independent
/// copy of the annotation list (so undo/redo restores the overlay too).
#[derive(Clone)]
pub struct TextAnnotation {
    pub id: u32,
    /// Reflow width in px; 0 = don't wrap (size the box to the text). The
    /// stored `text` is always the AUTHOR's text — wrapping is applied when
    /// the tile is built, so widening the box re-flows instead of being stuck
    /// with baked-in breaks. v8.40.
    pub wrap_width: u32,
    /// Box height in px; 0 = size the box to the text. The other axis of the
    /// same box: `wrap_width` decides where the lines break, this decides how
    /// tall the box those lines sit in is, and the text is centered in it
    /// (`text::box_top_inset`). Height cannot drive reflow — the line count is
    /// an OUTPUT of wrapping — so it drives layout instead: a taller box means
    /// a taller background/bubble with the type in the middle of it. v8.41.
    pub box_height: u32,
    /// Projective corner quad, NORMALIZED to 0..1 across the finished tile, in
    /// the winding `perspective::Quad` documents (TL, TR, BR, BL).
    /// [`perspective::IDENTITY_QUAD`] means "no perspective" and is what every
    /// annotation written before v8.42 means.
    ///
    /// Normalized, not pixels — that is the whole reason the transform stays
    /// VECTOR across an edit. Read the essay on `perspective::warp_normalised`
    /// before changing the units here; storing pixels would make the warp drift
    /// off the tile the first time somebody fixes a typo.
    pub perspective: [(f32, f32); 4],
    /// Where the text sits in its box, `row * 3 + column` (0 = top-left, what
    /// every text written before v16 means). The column places each line
    /// against the box's content width when it has one (`wrap_width`), else
    /// against the widest line; the row places the block in a box taller than
    /// the text (`box_height`). v16, ADR-104.
    pub align: u8,
    pub text: String,
    pub x: i32, // unrotated top-left in canvas coords
    pub y: i32,
    pub font_size: f32,
    pub r: u8,
    pub g: u8,
    pub b: u8,
    /// The glyph fill's alpha (v18): 255 is opaque, what every text written
    /// before v18 means. Applied ONCE to the finished glyph coverage
    /// (`layer::build_annotation_tile`), so overlapping glyphs never darken;
    /// the outline and the shadow keep their own alphas.
    pub a: u8,
    pub bold: bool,
    /// Which typeface the engine rasterises this annotation with. `""` is the
    /// embedded Liberation Sans and is what EVERY annotation written before
    /// v8.76 means — see [`crate::fonts`], which owns the bytes and the
    /// fallback rule for an id this binary does not have.
    ///
    /// A `String`, not an index into a table: a font id has to survive a saved
    /// document being reopened on a machine where a different set of faces is
    /// available, and an index would silently mean a different typeface rather
    /// than an absent one.
    pub font_id: String,
    pub rotation_deg: f64,
    // cached pre-rendered tile (rotated): updated whenever the annotation changes.
    // Arc so history snapshots can clone the annotation list cheaply (the tile
    // bytes are shared, not deep-copied per snapshot).
    pub tile_pixels: std::sync::Arc<Vec<u8>>,
    pub tile_w: u32,
    pub tile_h: u32,
    pub tile_offset_x: i32, // offset of tile origin from (x,y) due to rotation expanding bounds
    pub tile_offset_y: i32,
    // Text background (optional fill behind the text)
    pub background_kind: u8, // 0 = None, 1 = Rect, 2 = SpeechBubble
    pub bg_r: u8,
    pub bg_g: u8,
    pub bg_b: u8,
    pub bg_a: u8,
    pub bg_padding: u32,
    pub bg_corner_radius: u32,
    pub bg_tail: u32, // speech-bubble tail angle in degrees (0-359, CW from +x / east); only used when background_kind == 2
    // Soft drop shadow — shared color/offset/blur with independent box/text
    // toggles. Cast from the selected silhouette(s), offset, blurred, and painted
    // behind everything when the tile is built. All-zero / both-false = no shadow.
    pub shadow_box: bool,
    pub shadow_text: bool,
    pub shadow_r: u8,
    pub shadow_g: u8,
    pub shadow_b: u8,
    pub shadow_a: u8,
    pub shadow_dx: i32,
    pub shadow_dy: i32,
    pub shadow_blur: u32,
    /// Outline around the glyphs. Width 0 (the default, and what every
    /// annotation written before the text stroke existed means) = none.
    pub stroke: TextStroke,
    /// A border drawn around the text's BOX — the rect or the bubble, tail
    /// included — inside its edge. Width 0 (the default, and what every
    /// annotation written before v17 means) = none. Only drawn when the text
    /// has a box (`background_kind != 0`). v17, ADR-109: what a stamp is.
    pub border: TextBorder,
}

/// Where a text sits in its box (v16, ADR-104): one byte, `row * 3 + column`
/// on a 3×3 grid. Column 0/1/2 = left/center/right, row 0/1/2 = top/middle/
/// bottom. 0 is top-left, so a field the wire skips, an archive without it,
/// or a v15 log all mean what every older text was: left, at the top.
pub const TEXT_ALIGN_LEFT: u8 = 0;
#[allow(dead_code)] // named for readers and tests; the engine only tests left/right
pub const TEXT_ALIGN_CENTER: u8 = 1;
#[allow(dead_code)] // named for readers and tests
pub const TEXT_ALIGN_RIGHT: u8 = 2;

/// The last grid cell, bottom-right.
pub const TEXT_ALIGN_LAST: u8 = 8;

/// Any value off the grid is top-left: the byte arrives from JS and from
/// disk, and an unknown value must still draw.
pub fn canonical_text_align(v: u8) -> u8 {
    if v <= TEXT_ALIGN_LAST {
        v
    } else {
        TEXT_ALIGN_LEFT
    }
}

/// The outline drawn around a text annotation's glyphs — the text twin of a
/// shape's stroke. Drawn OUTSIDE the letters (the glyphs are painted on top),
/// so turning it on never thins the type.
///
/// `width == 0` is "off" and is the default: a document written before the
/// stroke existed decodes to it everywhere (op log, keyframes, JSON archive),
/// which is exactly what that document meant.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct TextStroke {
    /// Outline width in px, `0..=MAX_TEXT_STROKE_WIDTH`.
    pub width: u32,
    pub r: u8,
    pub g: u8,
    pub b: u8,
    pub a: u8,
}

/// Widest outline the engine draws. The panel slider stops here too; the
/// clamp exists for the other doors (op replay, archive restore).
pub const MAX_TEXT_STROKE_WIDTH: u32 = 20;

impl TextStroke {
    /// Clamped to [`MAX_TEXT_STROKE_WIDTH`]; a zero width or alpha is stored
    /// as the canonical "off" so two invisible strokes always compare equal.
    pub fn new(width: u32, r: u8, g: u8, b: u8, a: u8) -> Self {
        if width == 0 || a == 0 {
            return TextStroke::default();
        }
        TextStroke {
            width: width.min(MAX_TEXT_STROKE_WIDTH),
            r,
            g,
            b,
            a,
        }
    }

    pub fn is_on(&self) -> bool {
        self.width > 0 && self.a > 0
    }
}

/// The border around a text's box (v17, ADR-109): the same five numbers as
/// [`TextStroke`], with the same clamp and the same canonical "off", drawn
/// around the box instead of the glyphs. An alias rather than a copy so the
/// two cannot drift apart in what "invisible" means.
///
/// Drawn INSIDE the box edge (`layer::box_border_ring`), so turning it on
/// never grows the tile or moves the text: the anchor→ink mapping and the
/// overlay preview need no border term.
pub type TextBorder = TextStroke;
/// A shape stroke's alpha, 0-255 (v18). `Default` is 255: opaque is what
/// every shape written before v18 means, and what a skipped-field decode, an
/// archive without the key and every `..Default::default()` constructor must
/// all get.
///
/// The stroke (and a pin's disc and label) is drawn OPAQUE into a tile and
/// the tile composited ONCE at this alpha (`render_shape_flat`), so the
/// overlapping dabs a stroke is built from cannot darken its joins. 255 takes
/// the old direct path and draws exactly the bytes it always drew.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct StrokeAlpha(pub u8);

impl Default for StrokeAlpha {
    fn default() -> Self {
        StrokeAlpha(255)
    }
}

/// A live (non-destructive) shape/arrow annotation. Mirrors `TextAnnotation`:
/// shapes sit in an overlay and are re-selectable / movable until
/// `flatten_text_annotations` (which also flattens shapes) burns them into the
/// pixel buffer at export. Geometry is stored as the two drag endpoints in
/// canvas coords — exactly what `draw_shape` / `draw_arrow` consume — so the
/// committed pixels match the live preview without a tile cache (shape
/// rasterisation is cheap, unlike text).
///
/// `Clone` is derived so each history snapshot carries an independent copy
/// (undo/redo restores the overlay too).
#[derive(Clone, Default)]
pub struct ShapeAnnotation {
    pub id: u32,
    /// 0=rect, 1=circle, 2=line, 3=handCircle, 4=arrow, 5=pin, 6=polyline,
    /// 7=bezier (cubic pen path; `points` holds the flat control sequence),
    /// 8=diamond, 9=star, 10=triangle, 11..=40 = the diagram shapes
    /// (flowchart, basic and block arrows — see `diagram.rs`), 41=oval (a
    /// circle stretched to fill its bbox; kind 1 keeps its inscribed
    /// `min(w, h)` circle).
    pub kind: u8,
    pub x0: f64,
    pub y0: f64, // start point / bbox corner (canvas coords)
    pub x1: f64,
    pub y1: f64, // end point / opposite bbox corner
    pub r: u8,
    pub g: u8,
    pub b: u8,
    /// The stroke's alpha (v18). A newtype whose `Default` is OPAQUE, for the
    /// reason `perspective` is a [`perspective::NormQuad`]: fifteen
    /// constructors build with `..Default::default()`, and a bare `u8` would
    /// have handed each of them an invisible stroke. See [`StrokeAlpha`].
    pub a: StrokeAlpha,
    pub stroke_width: f64,
    /// Arrows only: 0=single-headed, 1=double-headed. Ignored for shapes.
    pub arrow_style: u8,
    /// Sketchiness of the stroke: 0 = clean geometric, up to 100 = increasingly
    /// hand-drawn (bowed edges, wobble, gaps). Applies to rect, circle, line,
    /// diamond (8) and star (9). Ignored for arrow/pin/polyline/bezier.
    pub sloppiness: u8,
    /// Rotation in degrees, positive = CLOCKWISE on screen (the canvas is
    /// y-down), about the bbox center `((x0+x1)/2, (y0+y1)/2)` — SVG's
    /// `rotate(θ cx cy)`. Stored normalized to (-180, 180] by
    /// [`normalize_rotation_deg`]; 0 = unrotated, which is what every shape
    /// written before rotation means.
    ///
    /// The bbox `x0..y1` stays the UNROTATED local box, so resize handles, the
    /// perspective basis ([`shape_basis_rect`]) and the sketch-wobble seed all
    /// keep working in the shape's own frame; the angle is applied last, at
    /// render and hit-test time. Honored by rect (0), circle (1, only where it
    /// shows — see `render_shape_into`), line (2), diamond (8), star (9) and
    /// triangle (10); the other kinds ignore it.
    pub rotation_deg: f64,
    /// Star (kind 9) point count. Stored CANONICAL by [`canonical_star_points`]:
    /// 0 = the classic five-point star (so `Default`, pre-rotation documents
    /// and a skipped-serde decode all mean the star they always meant), else
    /// 3..=12 and never 5. Always 0 on every other kind. Read it through
    /// [`effective_star_points`].
    pub star_points: u8,
    /// Corner radii in px (Figma's corner radius), stored canonical by
    /// [`canonical_corner_radii`]. Corner `i` is TL, TR, BR, BL on the rect;
    /// top, right, bottom, left on the diamond; apex, bottom-right,
    /// bottom-left on the triangle (index 3 always 0); the star rounds every
    /// tip and valley alike and stores that one radius in all four. All zero
    /// — square corners — on every other kind, and in every document written
    /// before radii existed. Measured in the shape's own unrotated frame, like
    /// the box.
    pub corner_radii: [u16; 4],
    /// Numbered callout pins (kind 5): the 1-based sequence index. 0 otherwise.
    pub number: u32,
    /// Pin label style (kind 5): 0 = number (1, 2, 3…), 1 = letter (A, B, C…).
    pub label_kind: u8,
    /// Freehand/polyline pens (kind 6): the vertex list. Empty otherwise. The
    /// bbox (x0,y0,x1,y1) is derived from these for hit-test / Reselect.
    pub points: Vec<(f64, f64)>,
    /// Interior fill: 0 = none, 1 = solid, 2 = linear gradient. Honoured only
    /// for rect (0) and circle (1); ignored for line/arrow/pin/polyline. The
    /// fill is painted BEFORE the stroke so the outline sits on top.
    pub fill_kind: u8,
    /// Solid fill color, or gradient stop 0 (RGBA, straight alpha).
    pub fill_r: u8,
    pub fill_g: u8,
    pub fill_b: u8,
    pub fill_a: u8,
    /// Gradient stop 1 (RGBA). Used only when `fill_kind == 2`.
    pub fill2_r: u8,
    pub fill2_g: u8,
    pub fill2_b: u8,
    pub fill2_a: u8,
    /// Linear-gradient direction in degrees (0 = →, 90 = ↓, …). `fill_kind == 2`.
    pub fill_angle: u16,
    /// Mosaic block size in px for `fill_kind == 3` (pixelate). 0 → default 16.
    pub fill_block: u32,
    /// Normalized projective corner quad (TL, TR, BR, BL) over the shape's own
    /// bbox — `(0,0)` is `(min x0/x1, min y0/y1)` and `(1,1)` the opposite
    /// corner. [`perspective::IDENTITY_QUAD`] means "no perspective" and is
    /// what every constructor starts from. v8.76.
    ///
    /// NORMALIZED FOR THE SAME REASON TEXT IS (see [`TextAnnotation::perspective`]
    /// and `perspective::warp_normalised`): the quad has to survive the shape
    /// being moved, resized or restyled. A rect dragged twice as wide keeps the
    /// perspective it was given rather than having it drift off the geometry,
    /// because the corners describe the SHAPE of the transform, not pixels.
    ///
    /// This is what makes Distort / Perspective / Skew vector operations on a
    /// square or a circle: the shape is still a shape afterwards — recolored,
    /// re-filled, re-selected, undone — and the warp is applied at render time.
    ///
    /// Wrapped in [`perspective::NormQuad`] so the struct's derived `Default`
    /// yields the identity; six constructors below build with
    /// `..Default::default()`, and a bare array would have given each of them
    /// a collapsed-to-a-point quad.
    pub perspective: crate::perspective::NormQuad,
}
/// Apply the reflow width to `text`, ready for a tile build. Every path that
/// rasterises text goes through this so wrapping cannot be applied in one
/// place and silently skipped in another (`update_text_annotation` builds its
/// tile directly rather than via `build_text_annotation`, and that asymmetry
/// is exactly how a "widening the box does nothing on edit" bug would ship).
///
/// `wrap_width` is the BOX width; the breaker gets the content width.
pub(crate) fn wrap_for_tile(
    text: &str,
    wrap_width: u32,
    font_size: f32,
    bold: bool,
    font_id: &str,
) -> String {
    if wrap_width == 0 {
        return text.to_string();
    }
    let content_w = wrap_width as f32 - 2.0 * crate::text::side_padding(font_size);
    crate::text::wrap(text, font_size, bold, content_w, font_id)
}

/// Build a complete TextAnnotation (config + pre-rendered tile) ready to
/// either push onto the live overlay list or onto a history snapshot's
/// annotation vector. Centralizes the tile-rebuild logic so add/update
/// and snapshot-restore all share the same path.
#[allow(clippy::too_many_arguments)]
pub(crate) fn build_text_annotation(
    id: u32,
    text: &str,
    // px; 0 = no wrapping. This is the BOX width the user drags, so the
    // content width handed to the breaker subtracts the layout's own side
    // padding — see `text::side_padding`.
    wrap_width: u32,
    // px; 0 = size the box to the text. The other axis of the same box — see
    // `TextAnnotation::box_height`.
    box_height: u32,
    // Normalized projective quad — see `TextAnnotation::perspective`. Applied
    // as the LAST stage of the tile pipeline (after rotation), so a dragged
    // corner lands under the cursor rather than under the cursor-rotated-back.
    perspective: [(f32, f32); 4],
    font_size: f32,
    r: u8,
    g: u8,
    b: u8,
    bold: bool,
    x: i32,
    y: i32,
    rotation_deg: f64,
    background_kind: u8,
    bg_r: u8,
    bg_g: u8,
    bg_b: u8,
    bg_a: u8,
    bg_padding: u32,
    bg_corner_radius: u32,
    bg_tail: u32,
    shadow_box: bool,
    shadow_text: bool,
    shadow_r: u8,
    shadow_g: u8,
    shadow_b: u8,
    shadow_a: u8,
    shadow_dx: i32,
    shadow_dy: i32,
    shadow_blur: u32,
    // Appended rather than slotted in beside `bold`, where it belongs
    // logically: this function takes thirty positional arguments and has ten
    // call sites, so a &str in the middle of the list could be transposed with
    // `text` and still compile. At the end, a missed call site is a compile
    // error. See `crate::fonts` for what "" means.
    font_id: &str,
    // Appended after `font_id` for the same reason.
    stroke: TextStroke,
    // …and the line alignment (v16), for the same reason again.
    align: u8,
    // …and the box border (v17, ADR-109), for the same reason again.
    border: TextBorder,
    // …and the glyph fill's alpha (v18), for the same reason again.
    a: u8,
) -> TextAnnotation {
    let align = canonical_text_align(align);
    // The tile renders WRAPPED text; the annotation stores the author's RAW
    // text. Keeping the raw text is what makes reflow reversible: drag the box
    // wider and the breaks are recomputed, rather than being stuck with
    // newlines baked in at the old width.
    let wrapped = wrap_for_tile(text, wrap_width, font_size, bold, font_id);
    let (tile_pixels, tile_w, tile_h, tile_offset_x, tile_offset_y) = build_annotation_tile(
        &wrapped,
        font_size,
        box_height,
        r,
        g,
        b,
        bold,
        rotation_deg,
        background_kind,
        bg_r,
        bg_g,
        bg_b,
        bg_a,
        bg_padding,
        bg_corner_radius,
        bg_tail,
        shadow_box,
        shadow_text,
        shadow_r,
        shadow_g,
        shadow_b,
        shadow_a,
        shadow_dx,
        shadow_dy,
        shadow_blur,
        font_id,
        stroke,
        align,
        wrap_width,
        border,
        a,
    );
    // PERSPECTIVE IS THE LAST STAGE, deliberately: it warps the finished,
    // already-rotated tile. Doing it here rather than inside
    // `build_annotation_tile` also keeps it at ONE insertion point — that
    // function has two return paths (background / no-background) and would
    // otherwise need the same warp bolted onto both.
    //
    // A rejected quad (degenerate, self-crossing, or absurdly large) returns
    // `None` and the unwarped tile is kept. That is the right failure: the
    // annotation stays visible and editable, so the user can drag the handle
    // back, instead of the text vanishing.
    let (tile_pixels, tile_w, tile_h, tile_offset_x, tile_offset_y) =
        match crate::perspective::warp_normalised(&tile_pixels, tile_w, tile_h, &perspective) {
            Some(w) => (
                w.pixels,
                w.w,
                w.h,
                tile_offset_x + w.offset_x,
                tile_offset_y + w.offset_y,
            ),
            None => (tile_pixels, tile_w, tile_h, tile_offset_x, tile_offset_y),
        };
    TextAnnotation {
        id,
        wrap_width,
        box_height,
        perspective,
        align,
        text: text.to_string(),
        x,
        y,
        font_size,
        r,
        g,
        b,
        a,
        bold,
        font_id: font_id.to_string(),
        rotation_deg,
        tile_pixels: std::sync::Arc::new(tile_pixels),
        tile_w,
        tile_h,
        tile_offset_x,
        tile_offset_y,
        background_kind,
        bg_r,
        bg_g,
        bg_b,
        bg_a,
        bg_padding,
        bg_corner_radius,
        bg_tail,
        shadow_box,
        shadow_text,
        shadow_r,
        shadow_g,
        shadow_b,
        shadow_a,
        shadow_dx,
        shadow_dy,
        shadow_blur,
        stroke,
        border,
    }
}

/// Read a flat `[x0,y0,x1,y1,x2,y2,x3,y3]` slice back into a corner quad.
/// `None` for any other length, and for non-finite values — NaN survives every
/// comparison in the solver and would come out the far end as an invisible
/// annotation rather than an error.
pub(crate) fn quad_from_flat(v: &[f32]) -> Option<[(f32, f32); 4]> {
    if v.len() != 8 || v.iter().any(|f| !f.is_finite()) {
        return None;
    }
    Some([(v[0], v[1]), (v[2], v[3]), (v[4], v[5]), (v[6], v[7])])
}

/// A normalized corner quad as a flat JSON array of 8 numbers,
/// `[x0,y0,x1,y1,x2,y2,x3,y3]` in TL,TR,BR,BL order.
///
/// Flat rather than nested pairs because every consumer on the JS side — the
/// overlay's handle hit-test, the drag rules, the engine call that sends it
/// back — already works in the flat form that `&[f32]` marshals as. One shape
/// across the boundary means no re-nesting step to get wrong.
pub(crate) fn quad_to_json(q: &[(f32, f32); 4]) -> String {
    format!(
        "[{},{},{},{},{},{},{},{}]",
        q[0].0, q[0].1, q[1].0, q[1].1, q[2].0, q[2].1, q[3].0, q[3].1
    )
}

/// Serialize a list of annotations to the JSON format consumed by JS.
/// Tile dimensions are included so the JS overlay can lay out chevrons
/// and selection rectangles without a Rust round-trip per frame.
pub(crate) fn annotations_to_json(anns: &[TextAnnotation]) -> String {
    let mut out = String::from("[");
    for (i, a) in anns.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        out.push_str(&format!(
            "{{\"id\":{},\"wrap_width\":{},\"box_height\":{},\"perspective\":{},\"text\":\"{}\",\"x\":{},\"y\":{},\"font_size\":{},\"r\":{},\"g\":{},\"b\":{},\"bold\":{},\"font_id\":\"{}\",\"rotation_deg\":{},\"tile_w\":{},\"tile_h\":{},\"tile_offset_x\":{},\"tile_offset_y\":{},\"background_kind\":{},\"bg_r\":{},\"bg_g\":{},\"bg_b\":{},\"bg_a\":{},\"bg_padding\":{},\"bg_corner_radius\":{},\"bg_tail\":{},\"shadow_box\":{},\"shadow_text\":{},\"shadow_r\":{},\"shadow_g\":{},\"shadow_b\":{},\"shadow_a\":{},\"shadow_dx\":{},\"shadow_dy\":{},\"shadow_blur\":{},\"stroke_width\":{},\"stroke_r\":{},\"stroke_g\":{},\"stroke_b\":{},\"stroke_a\":{},\"align\":{},\"border_width\":{},\"border_r\":{},\"border_g\":{},\"border_b\":{},\"border_a\":{},\"a\":{}}}",
            a.id,
            a.wrap_width,
            a.box_height,
            quad_to_json(&a.perspective),
            json_escape(&a.text),
            a.x, a.y,
            a.font_size,
            a.r, a.g, a.b,
            a.bold,
            json_escape(&a.font_id),
            a.rotation_deg,
            a.tile_w, a.tile_h,
            a.tile_offset_x, a.tile_offset_y,
            a.background_kind,
            a.bg_r, a.bg_g, a.bg_b, a.bg_a,
            a.bg_padding, a.bg_corner_radius, a.bg_tail,
            a.shadow_box, a.shadow_text,
            a.shadow_r, a.shadow_g, a.shadow_b, a.shadow_a,
            a.shadow_dx, a.shadow_dy, a.shadow_blur,
            a.stroke.width, a.stroke.r, a.stroke.g, a.stroke.b, a.stroke.a, a.align,
            a.border.width, a.border.r, a.border.g, a.border.b, a.border.a,
            a.a,
        ));
    }
    out.push(']');
    out
}

/// A shape rotation in degrees, normalized to (-180, 180] — the one form
/// stored, emitted and compared. Non-finite input is 0 (a NaN angle would
/// otherwise reach every outline point), and -0 becomes 0 so the JSON never
/// says `-0`.
///
/// Reduced with `floor`, NOT `%`, on purpose: f64 `%` is `fmod`, which wasm
/// has no instruction for, and linking it pulled ~2.3 KB of soft-float
/// reduction (plus a u128 divider) into the binary for this one line. `floor`
/// is a native wasm op. For an angle already in range — which is everything
/// the frontend sends, since it normalizes first — the reduction is exactly
/// the identity, so the two sides cannot disagree about a stored value.
pub(crate) fn normalize_rotation_deg(deg: f64) -> f64 {
    if !deg.is_finite() {
        return 0.0;
    }
    // Into [-180, 180) by whole turns, then fold the -180 end over to +180.
    let mut r = deg - 360.0 * ((deg + 180.0) / 360.0).floor();
    if r <= -180.0 {
        r += 360.0;
    }
    // An angle so large that whole turns are no longer exact in f64 (past
    // ~1e15°) cannot mean anything a user drew; keep it finite and in range.
    if !(r > -180.0 && r <= 180.0) || r == 0.0 {
        return 0.0;
    }
    r
}

/// The ONE stored form of a star's point count: 0 for "the classic star" and
/// for every non-star kind, otherwise clamped to 3..=12 — with 5 folded to 0.
///
/// Folding 5 is what keeps the op log quiet. The frontend passes the
/// effective count (5 for a default star), and a stored 5 would differ from
/// the 0 a pre-rotation document decodes to, so every default star would sync
/// an extra `Op::ShapeStarPoints` that changes nothing on screen. One value per
/// meaning means the diff only sees real changes.
pub(crate) fn canonical_star_points(kind: u8, n: u8) -> u8 {
    if kind != 9 || n == 0 {
        return 0;
    }
    match n.clamp(3, 12) {
        5 => 0,
        c => c,
    }
}

/// A star's point count as the geometry uses it: stored 0 → 5, anything else
/// clamped to 3..=12 (defensive — decoded data is not trusted to be canonical).
pub(crate) fn effective_star_points(stored: u8) -> u32 {
    if stored == 0 {
        5
    } else {
        stored.clamp(3, 12) as u32
    }
}

/// The kinds that have corners to round: rect (0), diamond (8), star (9),
/// triangle (10). The circle has none, and the line, arrow, pin and pen paths
/// are not closed shapes.
pub(crate) fn has_corners(kind: u8) -> bool {
    matches!(kind, 0 | 8 | 9 | 10)
}

/// The ONE stored form of a shape's corner radii — the `canonical_star_points`
/// rule, for the same reason (one value per meaning, so the op-log diff only
/// sees real changes): all zero on a kind with no corners, the triangle's
/// missing fourth corner 0, and the star's single radius copied into all four
/// slots (its first entry wins). A short slice reads as zeros past its end.
pub(crate) fn canonical_corner_radii(kind: u8, radii: &[u16]) -> [u16; 4] {
    if !has_corners(kind) {
        return [0; 4];
    }
    let at = |i: usize| radii.get(i).copied().unwrap_or(0);
    match kind {
        9 => [at(0); 4],
        10 => [at(0), at(1), at(2), 0],
        _ => [at(0), at(1), at(2), at(3)],
    }
}

/// The radii as the geometry takes them.
pub(crate) fn radii_f64(r: [u16; 4]) -> [f64; 4] {
    [r[0] as f64, r[1] as f64, r[2] as f64, r[3] as f64]
}

/// The kinds whose geometry turns with `rotation_deg`. Arrow, pin, polyline,
/// bézier and the legacy hand-circle keep their stored geometry as-is.
pub(crate) fn rotation_applies(kind: u8) -> bool {
    matches!(kind, 0 | 1 | 2 | 8 | 9 | 10 | 41) || crate::diagram::is_diagram_kind(kind)
}

/// The kinds that accept an interior fill (`fill_kind` 1/2/3 through
/// `drawing::fill_shape`): every bbox shape that encloses an area. The line (2)
/// encloses nothing, and the pen path (7) is filled by `fill_polygon` against
/// its own points rather than a bbox, so neither is here. Every diagram shape
/// (11..=40) has a closed outline and fills inside it, and so does the oval
/// (41), a circle stretched to fill its whole bbox.
pub(crate) fn is_fillable_kind(kind: u8) -> bool {
    matches!(kind, 0 | 1 | 8 | 9 | 10 | 41) || crate::diagram::is_diagram_kind(kind)
}

/// Serialize a list of shape annotations to JSON for the JS overlay /
/// Reselect list. Geometry is the raw endpoint pair; the JS side derives
/// bounding boxes the same way Rust's `draw_shape` does.
pub(crate) fn shapes_to_json(shapes: &[ShapeAnnotation]) -> String {
    let mut out = String::from("[");
    for (i, s) in shapes.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        let mut pts = String::from("[");
        for (j, (x, y)) in s.points.iter().enumerate() {
            if j > 0 {
                pts.push(',');
            }
            pts.push_str(&format!("[{},{}]", x, y));
        }
        pts.push(']');
        out.push_str(&format!(
            "{{\"id\":{},\"kind\":{},\"x0\":{},\"y0\":{},\"x1\":{},\"y1\":{},\"r\":{},\"g\":{},\"b\":{},\"a\":{},\"stroke_width\":{},\"arrow_style\":{},\"sloppiness\":{},\"starPoints\":{},\"cornerRadii\":[{},{},{},{}],\"rotation\":{},\"number\":{},\"label_kind\":{},\"fill_kind\":{},\"fill_r\":{},\"fill_g\":{},\"fill_b\":{},\"fill_a\":{},\"fill2_r\":{},\"fill2_g\":{},\"fill2_b\":{},\"fill2_a\":{},\"fill_angle\":{},\"fill_block\":{},\"perspective\":{},\"points\":{}}}",
            s.id, s.kind,
            s.x0, s.y0, s.x1, s.y1,
            s.r, s.g, s.b, s.a.0,
            s.stroke_width,
            s.arrow_style,
            s.sloppiness,
            s.star_points,
            s.corner_radii[0], s.corner_radii[1], s.corner_radii[2], s.corner_radii[3],
            s.rotation_deg,
            s.number,
            s.label_kind,
            s.fill_kind,
            s.fill_r, s.fill_g, s.fill_b, s.fill_a,
            s.fill2_r, s.fill2_g, s.fill2_b, s.fill2_a,
            s.fill_angle,
            s.fill_block,
            quad_to_json(&s.perspective.0),
            pts,
        ));
    }
    out.push(']');
    out
}
/// The rectangle a shape's [`ShapeAnnotation::perspective`] quad is normalized
/// against: its plain bbox, `(x, y, w, h)`, with no stroke padding.
///
/// ⚠️ MIRRORED BY HAND in `app/src/lib/perspectiveTarget.ts` (`basisOfShape`),
/// and the two MUST agree
/// to the pixel. The overlay draws the handles by denormalising the quad onto
/// this rect and the engine re-normalizes against it on commit, so a basis
/// that differs by even the stroke width would make the committed warp land
/// somewhere other than where the user dragged it. That is why this is the
/// bare bbox and not the ink bounds: the bbox is the one rectangle both sides
/// can compute from `get_shape_annotations` JSON alone, with no knowledge of
/// how arrowheads or pin labels rasterise.
///
/// The ink is not clipped to it — see [`shape_ink_pad`], which widens the
/// TILE without moving the basis.
pub(crate) fn shape_basis_rect(s: &ShapeAnnotation) -> (f64, f64, f64, f64) {
    let x = s.x0.min(s.x1);
    let y = s.y0.min(s.y1);
    (x, y, (s.x0 - s.x1).abs(), (s.y0 - s.y1).abs())
}

/// How far a shape's ink can stray OUTSIDE its bbox, in px.
///
/// A stroke straddles the path (half of it outside), an arrowhead is drawn
/// past the endpoint, and both get an anti-aliased edge on top. Warping a tile
/// cropped to the bare bbox would shave all of that off, so the tile is grown
/// by this much on every side — while the quad stays normalized against the
/// un-padded bbox, so the padding never shifts the transform. It cannot: the
/// padded tile's corners are mapped through the SAME homography the bbox
/// defines (see `render_shape_warped`), and a projective map is fixed by four
/// correspondences, so extending its input rectangle extends the image of it
/// and changes nothing about the map.
fn shape_ink_pad(s: &ShapeAnnotation) -> f64 {
    let stroke = s.stroke_width.max(1.0) * 0.5 + 2.0;
    if s.kind == 4 {
        // `draw_arrow`'s own head length, plus the stroke's half-width.
        stroke + 20.0f64.max(s.stroke_width * 3.0)
    } else {
        stroke
    }
}

/// How far past its geometry a sketchy shape's wobble can reach, for a shape
/// of bbox diagonal `diag`. The wobble is bounded by a fraction of the shape's
/// size plus the stroke (`drawing::wobble_amp`); a tenth of the diagonal and
/// two widths covers it with room to spare. 0 for a firm shape.
fn wobble_pad(s: &ShapeAnnotation, diag: f64) -> f64 {
    if s.sloppiness > 0 {
        diag * 0.1 + s.stroke_width * 2.0
    } else {
        0.0
    }
}

/// [`wobble_pad`] for the shape's own bbox.
fn shape_wobble_pad(s: &ShapeAnnotation) -> f64 {
    wobble_pad(s, (s.x1 - s.x0).hypot(s.y1 - s.y0))
}

/// The same shape, moved so that `(dx, dy)` becomes its origin — how a shape
/// is expressed in the coordinates of a tile lifted out of the canvas.
fn shape_translated(s: &ShapeAnnotation, dx: f64, dy: f64) -> ShapeAnnotation {
    let mut out = s.clone();
    out.x0 -= dx;
    out.y0 -= dy;
    out.x1 -= dx;
    out.y1 -= dy;
    for p in out.points.iter_mut() {
        p.0 -= dx;
        p.1 -= dy;
    }
    out
}

/// Rasterise a shape into a fresh transparent tile of `tw × th`, with `s`
/// already translated into the tile's own coordinates.
///
/// `under` is the canvas content the tile was lifted from, needed by exactly
/// one fill: the mosaic (`fill_kind == 3`) AVERAGES the pixels already beneath
/// it, so on a blank tile it would average transparency and the shape would
/// warp to nothing. Seeding the tile with those pixels fixes the average, and
/// the silhouette pass then throws away everything the shape does not actually
/// cover — otherwise the whole padded tile would come back opaque and the warp
/// would drag a rectangle of the photo along with the shape.
///
/// `seed` is the sketch wobble's seed from the shape's ABSOLUTE endpoints: the
/// translated copy would derive a different one, and its wobble (stroke and
/// fill) would no longer be the one the preview draws.
fn shape_tile(s: &ShapeAnnotation, tw: u32, th: u32, under: &[u8], seed: f64) -> Vec<u8> {
    let n = tw as usize * th as usize * 4;
    let mut tile = vec![0u8; n];
    if s.fill_kind != 3 {
        render_shape_flat(&mut tile, tw, th, s, seed);
        return tile;
    }
    if under.len() == n {
        tile.copy_from_slice(under);
    }
    render_shape_flat(&mut tile, tw, th, s, seed);
    // Coverage = the same shape drawn opaque. Its alpha is the shape's own
    // anti-aliased coverage, so multiplying through keeps soft edges soft.
    let mut cover = vec![0u8; n];
    let mut solid = s.clone();
    solid.fill_kind = 1;
    solid.fill_a = 255;
    // The stroke's coverage, not its alpha: a translucent stroke was already
    // blended over `under` in the tile, and scaling it again here would fade
    // it twice. An INVISIBLE stroke (alpha 0) has no coverage at all: left
    // opaque here, its band would keep the copied `under` pixels and warp a
    // ring of the photo out past the fill.
    if s.a.0 != 0 {
        solid.a = StrokeAlpha::default();
    }
    render_shape_flat(&mut cover, tw, th, &solid, seed);
    for i in (3..n).step_by(4) {
        tile[i] = ((tile[i] as u16 * cover[i] as u16 + 127) / 255) as u8;
    }
    tile
}

/// Composite a shape through its perspective quad — and through its rotation,
/// for the rotated shapes whose FILL has to turn with them (see
/// `render_shape_into`). Returns false when the warp cannot be done — a
/// degenerate quad, or one so extreme that the padded tile crosses the
/// horizon — and the caller then draws the shape flat rather than dropping it
/// off the canvas.
///
/// Rotation is COMPOSED onto the quad, not a second pass: the destination
/// corners are computed from the quad exactly as before and then each is
/// turned about the bbox center. So a rotated, warped shape is "warp, then
/// rotate" — the same order the frontend's SVG `rotate()` wraps its warped
/// preview in — and it costs one resample, not two. An identity quad with a
/// rotation reduces to a pure rotation, which is how a filled rect gets every
/// fill kind rotated with no fill code of its own.
fn render_shape_warped(data: &mut [u8], w: u32, h: u32, s: &ShapeAnnotation) -> bool {
    let (bx, by, bw, bh) = shape_basis_rect(s);
    if bw < 1.0 || bh < 1.0 {
        return false;
    }
    let q = s.perspective.0;
    // The quad in ABSOLUTE canvas coords, then the forward map that takes the
    // basis rect's own space (0..bw, 0..bh) to it.
    let mut dst: crate::perspective::Quad = [
        (bx + q[0].0 as f64 * bw, by + q[0].1 as f64 * bh),
        (bx + q[1].0 as f64 * bw, by + q[1].1 as f64 * bh),
        (bx + q[2].0 as f64 * bw, by + q[2].1 as f64 * bh),
        (bx + q[3].0 as f64 * bw, by + q[3].1 as f64 * bh),
    ];
    if rotation_applies(s.kind) {
        if let Some(r) =
            drawing::Rotation::about_bbox_center(s.rotation_deg, s.x0, s.y0, s.x1, s.y1)
        {
            for c in dst.iter_mut() {
                *c = r.apply(*c);
            }
        }
    }
    let src_rect: crate::perspective::Quad = [(0.0, 0.0), (bw, 0.0), (bw, bh), (0.0, bh)];
    let Some(fwd) = crate::perspective::Homography::from_correspondences(&src_rect, &dst) else {
        return false;
    };
    // Try the padded tile first and fall back to the bare bbox. The pad is
    // what keeps strokes and arrowheads intact; an extreme keystone can push
    // the padded corners across the horizon while the bbox itself is still
    // finite, and a clipped stroke beats a vanished shape.
    let seed = drawing::shape_wobble_seed(s.x0, s.y0, s.x1, s.y1);
    // The sketch wobble roams past the bbox too — the stroke and, since the
    // fill follows it, the fill — so the padded tile makes room for it.
    for pad in [shape_ink_pad(s) + shape_wobble_pad(s), 0.0] {
        let tx = (bx - pad).floor() as i32;
        let ty = (by - pad).floor() as i32;
        let tw = ((bx + bw + pad).ceil() - tx as f64).max(1.0) as u32;
        let th = ((by + bh + pad).ceil() - ty as f64).max(1.0) as u32;
        // The tile's corners, mapped through the basis's own homography and
        // rebased onto the tile origin — which is exactly the destination quad
        // `warp_rgba` wants, expressed in the source buffer's space.
        let corners = [
            (tx as f64, ty as f64),
            (tx as f64 + tw as f64, ty as f64),
            (tx as f64 + tw as f64, ty as f64 + th as f64),
            (tx as f64, ty as f64 + th as f64),
        ];
        let mut local: crate::perspective::Quad = [(0.0, 0.0); 4];
        let mut ok = true;
        for (i, (cx, cy)) in corners.iter().enumerate() {
            match fwd.apply(cx - bx, cy - by) {
                Some((mx, my)) => local[i] = (mx - tx as f64, my - ty as f64),
                None => {
                    ok = false;
                    break;
                }
            }
        }
        if !ok {
            continue;
        }
        // Lifted ONLY for the mosaic fill, which is the one fill that reads
        // what is beneath it — see `shape_tile`. Copying the region for every
        // warped shape on every composite would be a tile-sized allocation per
        // shape per frame, bought for nothing.
        let under = if s.fill_kind == 3 {
            crate::transform::copy_region(data, w as i32, h as i32, tx, ty, tw, th)
        } else {
            Vec::new()
        };
        // The tile holds the shape in its OWN frame: the rotation is already in
        // `dst`, so drawing it into the tile as well would turn it twice.
        let mut in_tile = shape_translated(s, tx as f64, ty as f64);
        in_tile.rotation_deg = 0.0;
        let tile = shape_tile(&in_tile, tw, th, &under, seed);
        let Some(warped) = crate::perspective::warp_rgba(&tile, tw, th, &local) else {
            continue;
        };
        crate::transform::paste_region(
            data,
            w as i32,
            h as i32,
            &warped.pixels,
            warped.w,
            warped.h,
            tx + warped.offset_x,
            ty + warped.offset_y,
        );
        return true;
    }
    false
}

/// Composite one shape annotation directly into `data` (RGBA, w×h) using the
/// same drawing primitives as the instant-commit path, so the live overlay and
/// the flattened pixels are identical.
///
/// A shape carrying a non-identity [`ShapeAnnotation::perspective`] is drawn
/// into its own tile and resampled through the quad instead — the vector half
/// of the Perspective tool, and the shape twin of what a text annotation's
/// tile has done since v8.42. The shape itself is untouched by it: the quad is
/// a property applied at render time, so a warped square is still a square
/// that can be recolored, re-filled, moved and re-warped.
///
/// ## Rotation (`rotation_deg`), by route
///
/// | shape | route |
/// |---|---|
/// | warped (any rotatable kind) | warp path, rotation composed onto the quad |
/// | rect (0), diamond (8), star (9), triangle (10), diagram (11..=40), oval (41) with a fill | warp path through an identity quad + rotation — every fill kind rotates with no fill code of its own |
/// | circle (1) with a gradient | warp path, same reason (the gradient has a direction) |
/// | rect (0), diamond (8), star (9), triangle (10), diagram (11..=40), oval (41) unfilled, line (2) | flat: the outline POINTS are rotated (`drawing::draw_shape`), so edges stay crisp and the sketch wobble matches the preview |
/// | circle (1) otherwise | flat, θ ignored — a circle is rotation-invariant |
/// | 3, 4, 5, 6, 7 | θ ignored |
///
/// θ = 0 takes exactly the routes, and makes exactly the calls, it took
/// before rotation existed.
pub(crate) fn render_shape_into(data: &mut [u8], w: u32, h: u32, s: &ShapeAnnotation) {
    let warped = !crate::perspective::is_identity(&s.perspective.0);
    let rotated_fill = s.rotation_deg != 0.0
        && ((s.kind != 1 && is_fillable_kind(s.kind) && s.fill_kind != 0)
            || (s.kind == 1 && s.fill_kind == 2));
    if (warped || rotated_fill) && render_shape_warped(data, w, h, s) {
        return;
    }
    let seed = drawing::shape_wobble_seed(s.x0, s.y0, s.x1, s.y1);
    render_shape_flat(data, w, h, s, seed);
}

/// The unwarped rasteriser — every shape goes through here in the end, either
/// straight onto the canvas or into the tile a warp resamples.
///
/// `seed` is the sketch wobble's seed (`drawing::shape_wobble_seed` of the
/// shape's absolute endpoints — see `shape_tile`), shared by fill and stroke.
fn render_shape_flat(data: &mut [u8], w: u32, h: u32, s: &ShapeAnnotation, seed: f64) {
    // Interior fill, painted BEFORE the stroke so the outline sits on top.
    // fill_kind: 1 = solid, 2 = linear gradient, 3 = pixelate. Every bbox shape
    // with an interior takes one — rect (0), circle (1), diamond (8), star (9),
    // triangle (10); the line (2) has no interior and the pen path (7) fills
    // itself through `fill_polygon` below.
    if is_fillable_kind(s.kind) && s.fill_kind != 0 {
        crate::drawing::fill_shape(
            data,
            w,
            h,
            s.kind,
            s.x0,
            s.y0,
            s.x1,
            s.y1,
            s.fill_kind,
            [s.fill_r, s.fill_g, s.fill_b, s.fill_a],
            [s.fill2_r, s.fill2_g, s.fill2_b, s.fill2_a],
            s.fill_angle,
            s.fill_block,
            effective_star_points(s.star_points),
            radii_f64(s.corner_radii),
            // The hand-drawn outline the stroke below wobbles along: same
            // sloppiness, width and seed, so the fill roams with it.
            Some(crate::drawing::Sketch {
                sloppiness: s.sloppiness as f64,
                stroke_width: s.stroke_width,
                seed,
            }),
        );
    }
    let path = (s.kind == 7).then(|| crate::drawing::flatten_cubic_path(&s.points));
    if let Some(pts) = &path {
        if s.fill_kind != 0 {
            crate::drawing::fill_polygon(data, w, h, pts, [s.fill_r, s.fill_g, s.fill_b, s.fill_a]);
        }
    }
    match s.a.0 {
        0 => {}
        255 => render_shape_stroke(data, w, h, s, path.as_deref(), seed, (0.0, 0.0)),
        a => render_stroke_once(data, w, h, s, path.as_deref(), seed, a),
    }
}

/// The STROKE half of [`render_shape_flat`], drawn opaque: the outline, the
/// arrow, the pen line, or the pin (disc and label). `path` is the flattened
/// pen path for kind 7; `seed` the sketch wobble's seed (see
/// `drawing::draw_shape_seeded`).
fn render_shape_stroke(
    data: &mut [u8],
    w: u32,
    h: u32,
    s: &ShapeAnnotation,
    path: Option<&[(f64, f64)]>,
    seed: f64,
    origin: (f64, f64),
) {
    let color = [s.r, s.g, s.b, 255];
    match s.kind {
        4 => crate::drawing::draw_arrow(
            data,
            w,
            h,
            s.x0,
            s.y0,
            s.x1,
            s.y1,
            color,
            s.stroke_width,
            s.arrow_style as u32,
        ),
        5 => render_pin(data, w, h, s),
        6 => crate::drawing::draw_polyline(data, w, h, &s.points, color, s.stroke_width),
        7 => {
            if let Some(pts) = path {
                crate::drawing::draw_polyline(data, w, h, pts, color, s.stroke_width);
            }
        }
        _ => crate::drawing::draw_shape_seeded(
            data,
            w,
            h,
            s.x0,
            s.y0,
            s.x1,
            s.y1,
            s.kind as u32,
            color,
            s.stroke_width,
            s.sloppiness as f64,
            effective_star_points(s.star_points),
            radii_f64(s.corner_radii),
            // The circle is in `rotation_applies` for hit-testing and for its
            // gradient's warp route, but its outline is rotation-invariant, so
            // it is not handed one here.
            if rotation_applies(s.kind) && s.kind != 1 {
                drawing::Rotation::about_bbox_center(s.rotation_deg, s.x0, s.y0, s.x1, s.y1)
            } else {
                None
            },
            seed,
            origin,
        ),
    }
}

/// A translucent stroke (v18), composited ONCE.
///
/// A stroke is not one shape: `draw_line_thick` stamps a disc every half
/// pixel, a polyline is a run of such segments, an arrow is a shaft plus a
/// head, and each piece is blended on its own. Opaque, that is invisible
/// (opaque over opaque is the same color). At 50% every overlap would blend
/// again and the joins, the caps and the arrowhead would come out darker
/// than the line. So the stroke is drawn OPAQUE into a transparent tile
/// cropped to its ink, and the tile is composited onto `data` once with its
/// alpha scaled by `a`: every pixel the stroke covers gets the same alpha,
/// and its anti-aliased rim keeps the opaque stroke's exact shape.
fn render_stroke_once(
    data: &mut [u8],
    w: u32,
    h: u32,
    s: &ShapeAnnotation,
    path: Option<&[(f64, f64)]>,
    seed: f64,
    a: u8,
) {
    let Some((tx, ty, tw, th)) = stroke_tile_rect(s, path, w, h) else {
        return;
    };
    let (dx, dy) = (tx as f64, ty as f64);
    let local = shape_translated(s, dx, dy);
    let local_path: Option<Vec<(f64, f64)>> =
        path.map(|p| p.iter().map(|&(x, y)| (x - dx, y - dy)).collect());
    let mut tile = vec![0u8; tw as usize * th as usize * 4];
    render_shape_stroke(
        &mut tile,
        tw,
        th,
        &local,
        local_path.as_deref(),
        seed,
        (dx, dy),
    );
    for px in tile.chunks_exact_mut(4) {
        px[3] = ((px[3] as u32 * a as u32 + 127) / 255) as u8;
    }
    crate::transform::paste_region(data, w as i32, h as i32, &tile, tw, th, tx, ty);
}

/// The canvas-clipped rectangle `(x, y, w, h)` a shape's stroke can ink:
/// its geometry (the bbox, the pen points), turned through its rotation by
/// taking the circle around the bbox, and grown by the stroke, the arrowhead
/// and the sketch wobble. Generous on purpose: an over-wide tile costs
/// transparent pixels, a clipped one would cut the stroke. `None` when it
/// misses the canvas.
fn stroke_tile_rect(
    s: &ShapeAnnotation,
    path: Option<&[(f64, f64)]>,
    w: u32,
    h: u32,
) -> Option<(i32, i32, u32, u32)> {
    let (mut x0, mut y0) = (s.x0.min(s.x1), s.y0.min(s.y1));
    let (mut x1, mut y1) = (s.x0.max(s.x1), s.y0.max(s.y1));
    for &(px, py) in s.points.iter().chain(path.unwrap_or(&[]).iter()) {
        x0 = x0.min(px);
        y0 = y0.min(py);
        x1 = x1.max(px);
        y1 = y1.max(py);
    }
    if s.rotation_deg != 0.0 && rotation_applies(s.kind) {
        let (cx, cy) = ((x0 + x1) * 0.5, (y0 + y1) * 0.5);
        let r = ((x1 - x0).powi(2) + (y1 - y0).powi(2)).sqrt() * 0.5;
        (x0, y0, x1, y1) = (cx - r, cy - r, cx + r, cy + r);
    }
    let diag = ((x1 - x0).powi(2) + (y1 - y0).powi(2)).sqrt();
    let wobble = wobble_pad(s, diag);
    // The hand-drawn circle (kind 3) wobbles at every sloppiness:
    // `draw_hand_circle` adds up to 6.5 px of noise, a 3% squeeze of the
    // radius and a small tilt. 7 px plus a twentieth of the diagonal covers
    // all three.
    let wobble = if s.kind == 3 {
        wobble.max(7.0 + diag * 0.05)
    } else {
        wobble
    };
    let pad = shape_ink_pad(s) + wobble + 2.0;
    if !(x0.is_finite() && y0.is_finite() && x1.is_finite() && y1.is_finite()) {
        return None;
    }
    let left = ((x0 - pad).floor() as i64).max(0);
    let top = ((y0 - pad).floor() as i64).max(0);
    let right = ((x1 + pad).ceil() as i64).min(w as i64);
    let bottom = ((y1 + pad).ceil() as i64).min(h as i64);
    if right <= left || bottom <= top {
        return None;
    }
    Some((
        left as i32,
        top as i32,
        (right - left) as u32,
        (bottom - top) as u32,
    ))
}
/// Render a callout pin: a filled disc (from the bbox) with its label —
/// a number (1, 2, 3…) or a letter (A, B, C…) — centered on it in a
/// contrasting color.
pub(crate) fn render_pin(data: &mut [u8], w: u32, h: u32, s: &ShapeAnnotation) {
    let cx = (s.x0 + s.x1) * 0.5;
    let cy = (s.y0 + s.y1) * 0.5;
    let radius = (s.x1 - s.x0).abs().min((s.y1 - s.y0).abs()) * 0.5;
    if radius < 1.0 {
        return;
    }
    crate::drawing::fill_circle(data, w, h, cx, cy, radius, [s.r, s.g, s.b, 255]);

    // Black or white label depending on fill luminance.
    let lum = 0.299 * s.r as f64 + 0.587 * s.g as f64 + 0.114 * s.b as f64;
    let (nr, ng, nb) = if lum > 140.0 {
        (20u8, 20u8, 20u8)
    } else {
        (255u8, 255u8, 255u8)
    };
    let label = pin_label(s.number, s.label_kind);
    // Shrink multi-character labels ("10", "AA") so they stay inside the disc.
    let chars = label.chars().count().max(1) as f64;
    let font_size = (radius * if chars <= 1.0 { 1.2 } else { 1.9 / chars }).max(9.0) as f32;
    // The embedded face, not the text tool's: a numbered pin is a fixed
    // graphic whose disc is sized from the glyph's ink box. Following a user
    // font would mean the pin resizes when the Text tool's dropdown changes.
    let render = |size: f32| {
        crate::text::render_text(
            &label,
            size,
            nr,
            ng,
            nb,
            true,
            crate::fonts::DEFAULT_FONT_ID,
        )
    };
    let mut rendered = render(font_size);
    // The character count is only a guess at the width, and the 9 px floor
    // can beat it: a long label ("LXXXVIII", or "1000" on a small pin) used to
    // run past the disc. While the ink box's corners fall outside the circle,
    // shrink by the real width — re-measured, as glyphs don't scale exactly
    // linearly (review of #555). A label that already fits is drawn exactly
    // as before; one that needs it may get small, but stays on the pin.
    let mut size = font_size as f64;
    for _ in 0..4 {
        let Some((min_x, min_y, max_x, max_y)) =
            ink_bounds(&rendered.pixels, rendered.width, rendered.height)
        else {
            break;
        };
        let half_w = (max_x - min_x + 1) as f64 * 0.5;
        let half_h = (max_y - min_y + 1) as f64 * 0.5;
        let reach = (half_w * half_w + half_h * half_h).sqrt();
        let room = radius * 0.92;
        if reach <= room {
            break;
        }
        size = (size * room / reach * 0.97).max(1.0);
        rendered = render(size as f32);
    }
    let (dx, dy) = match ink_bounds(&rendered.pixels, rendered.width, rendered.height) {
        Some((min_x, min_y, max_x, max_y)) => {
            let box_cx = (min_x + max_x + 1) as f64 * 0.5;
            let box_cy = (min_y + max_y + 1) as f64 * 0.5;
            ((cx - box_cx).round() as i32, (cy - box_cy).round() as i32)
        }
        None => (
            (cx - rendered.width as f64 * 0.5).round() as i32,
            (cy - rendered.height as f64 * 0.5).round() as i32,
        ),
    };
    crate::transform::paste_region(
        data,
        w as i32,
        h as i32,
        &rendered.pixels,
        rendered.width,
        rendered.height,
        dx,
        dy,
    );
}
#[wasm_bindgen]
impl ImageHorseTool {
    // ── Drawing: Arrows ─────────────────────────────────────────

    /// Draw an arrow onto the image buffer.
    /// style: 0 = single-headed, 1 = double-headed
    /// color_hex: CSS hex like "#ef4444"
    pub fn draw_arrow(
        &mut self,
        from_x: f64,
        from_y: f64,
        to_x: f64,
        to_y: f64,
        color_hex: &str,
        stroke_width: f64,
        style: u32,
    ) {
        let color = drawing::parse_hex_color(color_hex);
        drawing::draw_arrow(
            &mut self.layers[self.active].buf.data,
            self.width,
            self.height,
            from_x,
            from_y,
            to_x,
            to_y,
            color,
            stroke_width,
            style,
        );
    }

    // ── Drawing: Shapes ─────────────────────────────────────────
    /// Draw a shape onto the image buffer.
    /// shape: 0=rect, 1=circle, 2=line, 8=diamond, 9=star (five points),
    /// 10=triangle. Unrotated, firm.
    /// color_hex: CSS hex like "#ef4444"
    pub fn draw_shape(
        &mut self,
        from_x: f64,
        from_y: f64,
        to_x: f64,
        to_y: f64,
        shape: u32,
        color_hex: &str,
        stroke_width: f64,
    ) {
        let color = drawing::parse_hex_color(color_hex);
        drawing::draw_shape(
            &mut self.layers[self.active].buf.data,
            self.width,
            self.height,
            from_x,
            from_y,
            to_x,
            to_y,
            shape,
            color,
            stroke_width,
            0.0,
            5,
            [0.0; 4],
            None,
        );
    }

    // ── Live shape/arrow annotations (non-destructive, re-selectable) ────
    // These replace the instant-bake draw_shape/draw_arrow path. Shapes live
    // as an overlay (like text) so they can be reselected, moved, restyled,
    // and deleted via the Reselect list until flattened at export.

    pub fn shape_annotation_count(&self) -> usize {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return 0;
        };
        layer.shape_annotations.len()
    }

    /// Add a new shape/arrow annotation. `kind`: 0=rect,1=circle,2=line,
    /// 3=handCircle,4=arrow,8=diamond,9=star,10=triangle,11..=40=diagram, 41=oval. Pushes an "Add
    /// Shape"/"Add Arrow" snapshot so undo removes it. Returns the new id.
    ///
    /// JS calls this as **`add_shape_annotation`** (`js_name`): the wasm export
    /// keeps its name and gains two trailing arguments. It is `_full` on the
    /// Rust side only because the pre-rotation Rust signature is kept as a
    /// thin wrapper (see the plain `impl` block below), so the dozens of Rust
    /// test call sites — eight of them in `lib.rs`, whose line ratchet a
    /// rustfmt reflow would break — did not have to change.
    ///
    /// `star_points`: star (9) only — 0 = the classic five, else 3..=12
    /// (stored canonical, see [`canonical_star_points`]). `rotation_deg`:
    /// clockwise about the bbox center, normalized to (-180, 180] on the way
    /// in; x0..y1 stay the UNROTATED box. `corner_radii`: up to four corner
    /// radii in px (a `Uint16Array` from JS; missing entries are 0), stored
    /// canonical by [`canonical_corner_radii`] — rect, diamond, star and
    /// triangle only.
    #[wasm_bindgen(js_name = add_shape_annotation)]
    pub fn add_shape_annotation_full(
        &mut self,
        kind: u8,
        x0: f64,
        y0: f64,
        x1: f64,
        y1: f64,
        color_hex: &str,
        stroke_width: f64,
        arrow_style: u8,
        fill_kind: u8,
        fill_hex: &str,
        fill2_hex: &str,
        fill_angle: u16,
        fill_block: u32,
        sloppiness: u8,
        star_points: u8,
        rotation_deg: f64,
        corner_radii: &[u16],
    ) -> u32 {
        self.snap(if kind == 4 { "Add Arrow" } else { "Add Shape" });
        let c = drawing::parse_hex_color(color_hex);
        let f = drawing::parse_hex_color(fill_hex);
        let f2 = drawing::parse_hex_color(fill2_hex);
        let id = self.next_shape_id;
        self.next_shape_id = self.next_shape_id.wrapping_add(1).max(1);
        self.layers[self.active]
            .shape_annotations
            .push(ShapeAnnotation {
                id,
                kind,
                x0,
                y0,
                x1,
                y1,
                r: c[0],
                g: c[1],
                b: c[2],
                a: StrokeAlpha(c[3]),
                stroke_width,
                arrow_style,
                sloppiness,
                rotation_deg: normalize_rotation_deg(rotation_deg),
                star_points: canonical_star_points(kind, star_points),
                corner_radii: canonical_corner_radii(kind, corner_radii),
                number: 0,
                label_kind: 0,
                points: Vec::new(),
                fill_kind,
                fill_r: f[0],
                fill_g: f[1],
                fill_b: f[2],
                fill_a: f[3],
                fill2_r: f2[0],
                fill2_g: f2[1],
                fill2_b: f2[2],
                fill2_a: f2[3],
                fill_angle,
                fill_block,
                perspective: crate::perspective::NormQuad::default(),
            });
        id
    }

    /// Restore a persisted shape annotation WITHOUT pushing history (used by
    /// the load path — the undo/redo stacks are injected separately). Color is
    /// passed as raw r,g,b (the persisted JSON stores bytes, not hex). Returns
    /// the new id.
    ///
    /// JS calls this as **`restore_shape_annotation`** (`js_name`); the three
    /// trailing arguments are the same as [`add_shape_annotation_full`](Self::add_shape_annotation_full)'s.
    #[wasm_bindgen(js_name = restore_shape_annotation)]
    pub fn restore_shape_annotation_full(
        &mut self,
        kind: u8,
        x0: f64,
        y0: f64,
        x1: f64,
        y1: f64,
        r: u8,
        g: u8,
        b: u8,
        stroke_width: f64,
        arrow_style: u8,
        fill_kind: u8,
        fill_r: u8,
        fill_g: u8,
        fill_b: u8,
        fill_a: u8,
        fill2_r: u8,
        fill2_g: u8,
        fill2_b: u8,
        fill2_a: u8,
        fill_angle: u16,
        fill_block: u32,
        sloppiness: u8,
        star_points: u8,
        rotation_deg: f64,
        corner_radii: &[u16],
        // v18: the stroke's alpha. Optional and LAST so a caller that predates
        // it (or an archive without the key, `undefined`) restores opaque.
        a: Option<u8>,
    ) -> u32 {
        let id = self.next_shape_id;
        self.next_shape_id = self.next_shape_id.wrapping_add(1).max(1);
        self.layers[self.active]
            .shape_annotations
            .push(ShapeAnnotation {
                id,
                kind,
                x0,
                y0,
                x1,
                y1,
                r,
                g,
                b,
                a: StrokeAlpha(a.unwrap_or(255)),
                stroke_width,
                arrow_style,
                sloppiness,
                rotation_deg: normalize_rotation_deg(rotation_deg),
                star_points: canonical_star_points(kind, star_points),
                corner_radii: canonical_corner_radii(kind, corner_radii),
                number: 0,
                label_kind: 0,
                points: Vec::new(),
                fill_kind,
                fill_r,
                fill_g,
                fill_b,
                fill_a,
                fill2_r,
                fill2_g,
                fill2_b,
                fill2_a,
                fill_angle,
                fill_block,
                perspective: crate::perspective::NormQuad::default(),
            });
        id
    }

    /// Add a numbered callout pin (kind 5): a filled circle + centered number,
    /// stored as a circle-style bbox plus its label. Pushes "Add Pin".
    pub fn add_pin_annotation(
        &mut self,
        x0: f64,
        y0: f64,
        x1: f64,
        y1: f64,
        number: u32,
        color_hex: &str,
        label_kind: u8,
    ) -> u32 {
        self.snap("Add Pin");
        let c = drawing::parse_hex_color(color_hex);
        let id = self.next_shape_id;
        self.next_shape_id = self.next_shape_id.wrapping_add(1).max(1);
        self.layers[self.active]
            .shape_annotations
            .push(ShapeAnnotation {
                id,
                kind: 5,
                x0,
                y0,
                x1,
                y1,
                r: c[0],
                g: c[1],
                b: c[2],
                a: StrokeAlpha(c[3]),
                stroke_width: 0.0,
                arrow_style: 0,
                number,
                label_kind,
                points: Vec::new(),
                ..Default::default()
            });
        id
    }

    /// Restore a persisted pin WITHOUT pushing history. Color is raw r,g,b.
    pub fn restore_pin_annotation(
        &mut self,
        x0: f64,
        y0: f64,
        x1: f64,
        y1: f64,
        number: u32,
        r: u8,
        g: u8,
        b: u8,
        label_kind: u8,
        // v18, as on `restore_shape_annotation`: absent = opaque.
        a: Option<u8>,
    ) -> u32 {
        let id = self.next_shape_id;
        self.next_shape_id = self.next_shape_id.wrapping_add(1).max(1);
        self.layers[self.active]
            .shape_annotations
            .push(ShapeAnnotation {
                id,
                kind: 5,
                x0,
                y0,
                x1,
                y1,
                r,
                g,
                b,
                a: StrokeAlpha(a.unwrap_or(255)),
                stroke_width: 0.0,
                arrow_style: 0,
                number,
                label_kind,
                points: Vec::new(),
                ..Default::default()
            });
        id
    }

    /// Restore a persisted polyline WITHOUT pushing history. Color is raw r,g,b.
    pub fn restore_polyline_annotation(
        &mut self,
        points: &[f64],
        r: u8,
        g: u8,
        b: u8,
        stroke_width: f64,
        // v18, as on `restore_shape_annotation`: absent = opaque.
        a: Option<u8>,
    ) -> u32 {
        let pts = flat_to_points(points);
        let (x0, y0, x1, y1) = points_bbox(&pts);
        let id = self.next_shape_id;
        self.next_shape_id = self.next_shape_id.wrapping_add(1).max(1);
        self.layers[self.active]
            .shape_annotations
            .push(ShapeAnnotation {
                id,
                kind: 6,
                x0,
                y0,
                x1,
                y1,
                r,
                g,
                b,
                a: StrokeAlpha(a.unwrap_or(255)),
                stroke_width,
                arrow_style: 0,
                number: 0,
                points: pts,
                ..Default::default()
            });
        id
    }

    /// Add a Bézier pen path (kind 7). `points` is a flat cubic control
    /// sequence `[a0x,a0y, out0x,out0y, in1x,in1y, a1x,a1y, …]`. Pushes "Add Pen Path".
    pub fn add_bezier_annotation(
        &mut self,
        points: &[f64],
        color_hex: &str,
        stroke_width: f64,
        fill_kind: u8,
        fill_color_hex: &str,
    ) -> u32 {
        self.snap("Add Pen Path");
        let c = drawing::parse_hex_color(color_hex);
        let fc = drawing::parse_hex_color(fill_color_hex);
        let pts = flat_to_points(points);
        let (x0, y0, x1, y1) = points_bbox(&pts);
        let id = self.next_shape_id;
        self.next_shape_id = self.next_shape_id.wrapping_add(1).max(1);
        self.layers[self.active]
            .shape_annotations
            .push(ShapeAnnotation {
                id,
                kind: 7,
                x0,
                y0,
                x1,
                y1,
                r: c[0],
                g: c[1],
                b: c[2],
                a: StrokeAlpha(c[3]),
                stroke_width,
                arrow_style: 0,
                number: 0,
                points: pts,
                fill_kind,
                fill_r: fc[0],
                fill_g: fc[1],
                fill_b: fc[2],
                fill_a: fc[3],
                ..Default::default()
            });
        id
    }

    /// Restore a persisted Bézier path WITHOUT pushing history. Raw r,g,b.
    pub fn restore_bezier_annotation(
        &mut self,
        points: &[f64],
        r: u8,
        g: u8,
        b: u8,
        stroke_width: f64,
        fill_kind: u8,
        fill_r: u8,
        fill_g: u8,
        fill_b: u8,
        fill_a: u8,
        // v18, as on `restore_shape_annotation`: absent = opaque.
        a: Option<u8>,
    ) -> u32 {
        let pts = flat_to_points(points);
        let (x0, y0, x1, y1) = points_bbox(&pts);
        let id = self.next_shape_id;
        self.next_shape_id = self.next_shape_id.wrapping_add(1).max(1);
        self.layers[self.active]
            .shape_annotations
            .push(ShapeAnnotation {
                id,
                kind: 7,
                x0,
                y0,
                x1,
                y1,
                r,
                g,
                b,
                a: StrokeAlpha(a.unwrap_or(255)),
                stroke_width,
                arrow_style: 0,
                number: 0,
                points: pts,
                fill_kind,
                fill_r,
                fill_g,
                fill_b,
                fill_a,
                ..Default::default()
            });
        id
    }

    /// Commit a reshape of an existing Bézier path: pushes one "Edit Pen Path"
    /// snapshot (so undo restores the prior shape), then replaces its control
    /// points. Style (color / width / fill) is left untouched.
    /// Update a Bézier pen path's geometry AND style (stroke color/width +
    /// solid Background fill), so reselecting a committed path and changing the
    /// Paint→Pen panel re-styles it — including filling a path that was drawn
    /// without a Background. `fill_kind`: 0 = no fill, 1 = solid `fill_color_hex`.
    /// Mirrors `update_shape_annotation` for shapes. Pushes "Edit Pen Path".
    pub fn update_bezier_annotation(
        &mut self,
        id: u32,
        points: &[f64],
        color_hex: &str,
        stroke_width: f64,
        fill_kind: u8,
        fill_color_hex: &str,
    ) {
        self.snap("Edit Pen Path");
        let pts = flat_to_points(points);
        let (x0, y0, x1, y1) = points_bbox(&pts);
        let c = drawing::parse_hex_color(color_hex);
        let fc = drawing::parse_hex_color(fill_color_hex);
        if let Some(s) = self.layers[self.active]
            .shape_annotations
            .iter_mut()
            .find(|s| s.id == id)
        {
            s.points = pts;
            s.x0 = x0;
            s.y0 = y0;
            s.x1 = x1;
            s.y1 = y1;
            s.r = c[0];
            s.g = c[1];
            s.b = c[2];
            s.a = StrokeAlpha(c[3]);
            s.stroke_width = stroke_width;
            s.fill_kind = fill_kind;
            s.fill_r = fc[0];
            s.fill_g = fc[1];
            s.fill_b = fc[2];
            s.fill_a = fc[3];
        }
    }

    /// Update an existing shape annotation in full (geometry + style). Pushes
    /// an "Edit Shape" snapshot so undo restores the prior values. Used when a
    /// drag/resize or panel restyle of a selected shape is committed.
    ///
    /// JS calls this as **`update_shape_annotation`** (`js_name`); the three
    /// trailing arguments are the same as [`add_shape_annotation_full`](Self::add_shape_annotation_full)'s.
    /// The perspective quad is deliberately NOT a parameter and is left as it
    /// was — it has its own setter and its own op.
    #[wasm_bindgen(js_name = update_shape_annotation)]
    pub fn update_shape_annotation_full(
        &mut self,
        id: u32,
        kind: u8,
        x0: f64,
        y0: f64,
        x1: f64,
        y1: f64,
        color_hex: &str,
        stroke_width: f64,
        arrow_style: u8,
        fill_kind: u8,
        fill_hex: &str,
        fill2_hex: &str,
        fill_angle: u16,
        fill_block: u32,
        sloppiness: u8,
        star_points: u8,
        rotation_deg: f64,
        corner_radii: &[u16],
    ) -> bool {
        if !self.layers[self.active]
            .shape_annotations
            .iter()
            .any(|s| s.id == id)
        {
            return false;
        }
        self.snap("Edit Shape");
        let c = drawing::parse_hex_color(color_hex);
        let f = drawing::parse_hex_color(fill_hex);
        let f2 = drawing::parse_hex_color(fill2_hex);
        if let Some(s) = self.layers[self.active]
            .shape_annotations
            .iter_mut()
            .find(|s| s.id == id)
        {
            s.kind = kind;
            s.x0 = x0;
            s.y0 = y0;
            s.x1 = x1;
            s.y1 = y1;
            s.r = c[0];
            s.g = c[1];
            s.b = c[2];
            s.a = StrokeAlpha(c[3]);
            s.stroke_width = stroke_width;
            s.arrow_style = arrow_style;
            s.sloppiness = sloppiness;
            s.rotation_deg = normalize_rotation_deg(rotation_deg);
            s.star_points = canonical_star_points(kind, star_points);
            s.corner_radii = canonical_corner_radii(kind, corner_radii);
            s.fill_kind = fill_kind;
            s.fill_r = f[0];
            s.fill_g = f[1];
            s.fill_b = f[2];
            s.fill_a = f[3];
            s.fill2_r = f2[0];
            s.fill2_g = f2[1];
            s.fill2_b = f2[2];
            s.fill2_a = f2[3];
            s.fill_angle = fill_angle;
            s.fill_block = fill_block;
        }
        true
    }

    /// Align a committed annotation's bounding box to an edge / center of the
    /// canvas. `mode` ∈ {left, centerH, right, top, middleV, bottom}. `is_text`
    /// picks the text vs shape list (active layer). Snaps history once; the
    /// caller flushes to re-render. Returns true if the annotation was moved.
    pub fn align_annotation(
        &mut self,
        id: u32,
        is_text: bool,
        mode: &str,
        canvas_w: f64,
        canvas_h: f64,
    ) -> bool {
        // Current bbox (minx, miny, maxx, maxy) — computed without holding a
        // mutable borrow across snap().
        let bbox: Option<(f64, f64, f64, f64)> = if is_text {
            self.layers[self.active]
                .text_annotations
                .iter()
                .find(|t| t.id == id)
                .map(|t| {
                    let minx = (t.x + t.tile_offset_x) as f64;
                    let miny = (t.y + t.tile_offset_y) as f64;
                    (minx, miny, minx + t.tile_w as f64, miny + t.tile_h as f64)
                })
        } else {
            self.layers[self.active]
                .shape_annotations
                .iter()
                .find(|s| s.id == id)
                .map(|s| {
                    (
                        s.x0.min(s.x1),
                        s.y0.min(s.y1),
                        s.x0.max(s.x1),
                        s.y0.max(s.y1),
                    )
                })
        };
        let Some((minx, miny, maxx, maxy)) = bbox else {
            return false;
        };
        let (bw, bh) = (maxx - minx, maxy - miny);
        // Cell centers of a 3×3 grid over the canvas: columns at w/6, w/2, 5w/6
        // and rows at h/6, h/2, 5h/6. A "nine-grid" mode centers the bbox in the
        // chosen cell; the legacy single-axis modes flush it to an edge/center.
        let cx = |col: f64| col * canvas_w / 6.0 - minx - bw / 2.0;
        let cy = |row: f64| row * canvas_h / 6.0 - miny - bh / 2.0;
        let (dx, dy) = match mode {
            // Legacy single-axis edge aligns (kept for compatibility).
            "left" => (-minx, 0.0),
            "centerH" => ((canvas_w - bw) / 2.0 - minx, 0.0),
            "right" => (canvas_w - maxx, 0.0),
            "top" => (0.0, -miny),
            "middleV" => (0.0, (canvas_h - bh) / 2.0 - miny),
            "bottom" => (0.0, canvas_h - maxy),
            // Nine-grid cell placement: center the object in cell (col, row).
            "top-left" => (cx(1.0), cy(1.0)),
            "top-center" => (cx(3.0), cy(1.0)),
            "top-right" => (cx(5.0), cy(1.0)),
            "middle-left" => (cx(1.0), cy(3.0)),
            "center" => (cx(3.0), cy(3.0)),
            "middle-right" => (cx(5.0), cy(3.0)),
            "bottom-left" => (cx(1.0), cy(5.0)),
            "bottom-center" => (cx(3.0), cy(5.0)),
            "bottom-right" => (cx(5.0), cy(5.0)),
            _ => return false,
        };
        if dx.abs() < 0.5 && dy.abs() < 0.5 {
            return true; // already placed — no history churn
        }
        self.snap("Place");
        if is_text {
            if let Some(t) = self.layers[self.active]
                .text_annotations
                .iter_mut()
                .find(|t| t.id == id)
            {
                t.x += dx.round() as i32;
                t.y += dy.round() as i32;
            }
        } else if let Some(s) = self.layers[self.active]
            .shape_annotations
            .iter_mut()
            .find(|s| s.id == id)
        {
            s.x0 += dx;
            s.y0 += dy;
            s.x1 += dx;
            s.y1 += dy;
            for p in s.points.iter_mut() {
                p.0 += dx;
                p.1 += dy;
            }
        }
        true
    }

    /// Duplicate a text annotation, offset by `(dx, dy)`. Returns the new
    /// id, or -1 when no annotation carries `id` (sentinel, not Option —
    /// wasm-bindgen's Option support is uneven, the same reason
    /// `text_annotation_at` uses one).
    ///
    /// CLONES THE STRUCT rather than re-adding from its fields, and that is
    /// the whole point of doing this in the engine. `TextAnnotation` carries
    /// 34 fields — perspective quad, three background colors, six shadow
    /// parameters, the built tile and its offsets. Rebuilding one through
    /// `add_text_annotation` means restating every one of them across the
    /// JS boundary, and the day a 35th field is added, every such call site
    /// silently drops it and the copy quietly loses a property. A `clone()`
    /// cannot: it is complete by construction, now and after the next field
    /// lands.
    ///
    /// The tile travels with the clone, so no text is re-rasterized — the
    /// glyphs are identical, only the position differs.
    pub fn duplicate_text_annotation(&mut self, id: u32, dx: i32, dy: i32) -> i32 {
        let Some(src) = self.layers[self.active]
            .text_annotations
            .iter()
            .find(|a| a.id == id)
        else {
            return -1;
        };
        let mut copy = src.clone();
        self.snap("Duplicate Text");
        let new_id = self.next_text_id;
        self.next_text_id = self.next_text_id.wrapping_add(1).max(1);
        copy.id = new_id;
        copy.x += dx;
        copy.y += dy;
        self.layers[self.active].text_annotations.push(copy);
        self.recomposite();
        new_id as i32
    }

    /// Duplicate a shape annotation, offset by `(dx, dy)`. Returns the new
    /// id, or -1 when `id` matches nothing. Same clone-not-rebuild reasoning
    /// as `duplicate_text_annotation` above.
    ///
    /// `points` is offset alongside the endpoint pair because a polyline /
    /// hand-drawn shape stores its path there and `move_shape_annotation`
    /// already treats the two as one geometry — a copy that moved only the
    /// endpoints would tear the path away from its own bounding box.
    ///
    /// Appends, so the copy lands on TOP of the draw order (shapes render
    /// bottom-to-top), which is where a just-made duplicate belongs.
    pub fn duplicate_shape_annotation(&mut self, id: u32, dx: f64, dy: f64) -> i32 {
        let Some(src) = self.layers[self.active]
            .shape_annotations
            .iter()
            .find(|s| s.id == id)
        else {
            return -1;
        };
        let mut copy = src.clone();
        self.snap("Duplicate Shape");
        let new_id = self.next_shape_id;
        self.next_shape_id = self.next_shape_id.wrapping_add(1).max(1);
        copy.id = new_id;
        copy.x0 += dx;
        copy.y0 += dy;
        copy.x1 += dx;
        copy.y1 += dy;
        for p in copy.points.iter_mut() {
            p.0 += dx;
            p.1 += dy;
        }
        self.layers[self.active].shape_annotations.push(copy);
        self.recomposite();
        new_id as i32
    }

    /// Re-route a connector (an arrow, kind 4) to new endpoints WITHOUT a
    /// history step of its own. Returns false — changing nothing — when `id`
    /// is not an arrow on the active layer.
    ///
    /// A connector is drawn from a port of one box shape to a port of
    /// another, and has to stay attached when either box moves. The JS side
    /// commits the box (`update_shape_annotation` or `align_annotation`, ONE
    /// snapshot), then calls this for every arrow end that sat on one of the
    /// box's ports. Riding that snapshot is the point: one Ctrl+Z puts the
    /// box AND its connectors back, instead of first un-moving a line and
    /// leaving the box where it was.
    ///
    /// ## The op log
    ///
    /// The reconciler (`oplog_sync_annotations`) records the box edit and
    /// every re-routed arrow as separate `ShapeEdit`s under that one
    /// snapshot. Before op-log v12 that broke the "one recorded op ↔ one
    /// snapshot" lockstep, so this marked the log broken and undo fell back
    /// to snapshots (and a reload lost the move). Since v12 (ADR-088) nothing
    /// snaps between the box and its arrows, so the gesture marker groups
    /// them and one op-log undo takes all of them back, reload or not
    /// (tests/annotation_group.rs, the connector cases).
    pub fn reroute_connector(&mut self, id: u32, x0: f64, y0: f64, x1: f64, y1: f64) -> bool {
        let Some(s) = self.layers[self.active]
            .shape_annotations
            .iter_mut()
            .find(|s| s.id == id && s.kind == 4)
        else {
            return false;
        };
        s.x0 = x0;
        s.y0 = y0;
        s.x1 = x1;
        s.y1 = y1;
        true
    }

    /// Remove a shape annotation. Pushes a "Delete Shape" snapshot so undo
    /// restores it. Returns true if found.
    pub fn remove_shape_annotation(&mut self, id: u32) -> bool {
        if !self.layers[self.active]
            .shape_annotations
            .iter()
            .any(|s| s.id == id)
        {
            return false;
        }
        self.snap("Delete Shape");
        self.layers[self.active]
            .shape_annotations
            .retain(|s| s.id != id);
        if self.editing_shape_id == Some(id) {
            self.editing_shape_id = None;
        }
        true
    }

    // ── Numbered steps (pins, kind 5) ───────────────────────────────────
    //
    // A photo's pins are ONE sequence per layer: numbers and letters alike
    // (`label_kind` only picks how a number is drawn), and a pin on another
    // layer is not part of it. Each call below is one `snap`, so however many
    // pins it renumbers is one undo step; the op log records each as a plain
    // `ShapeEdit` (a number is an ordinary `ShapeParams` field) and ADR-088's
    // gesture marker groups them. No format change.

    /// The next call that would push an undo step joins the step in progress
    /// instead — so a pin, its leader and its label (a Smart Callout) added
    /// or deleted by three calls are one Ctrl+Z, and on the op log one
    /// gesture (ADR-088). Call it right before that call; the next
    /// recomposite clears it if nothing consumed it.
    pub fn continue_step(&mut self) {
        self.join_next_step = true;
    }

    /// Delete pin `id` and close the gap it leaves: every pin on the active
    /// layer numbered above it moves down one. One "Delete Pin" step. Returns
    /// false, pushing nothing, when `id` is not a pin on the active layer.
    pub fn remove_pin_annotation(&mut self, id: u32) -> bool {
        let Some(number) = self.layers[self.active]
            .shape_annotations
            .iter()
            .find(|s| s.id == id && s.kind == 5)
            .map(|s| s.number)
        else {
            return false;
        };
        self.snap("Delete Pin");
        let shapes = &mut self.layers[self.active].shape_annotations;
        shapes.retain(|s| s.id != id);
        for s in shapes
            .iter_mut()
            .filter(|s| s.kind == 5 && s.number > number)
        {
            s.number -= 1;
        }
        if self.editing_shape_id == Some(id) {
            self.editing_shape_id = None;
        }
        true
    }

    /// Drop a pin numbered `number` (1 or more) on the active layer, moving
    /// every pin already at or above that number up one — inserting a step.
    /// A number past the last pin is a plain drop. One "Add Pin" step.
    pub fn insert_pin_annotation(
        &mut self,
        x0: f64,
        y0: f64,
        x1: f64,
        y1: f64,
        number: u32,
        color_hex: &str,
        label_kind: u8,
    ) -> u32 {
        let number = number.max(1);
        let id = self.add_pin_annotation(x0, y0, x1, y1, number, color_hex, label_kind);
        for s in self.layers[self.active]
            .shape_annotations
            .iter_mut()
            .filter(|s| s.kind == 5 && s.id != id && s.number >= number)
        {
            s.number += 1;
        }
        id
    }

    /// Renumber the active layer's pins 1, 2, 3… in the order they are
    /// numbered now, closing every gap; equal numbers keep their draw order.
    /// Returns how many pins changed. One "Renumber Pins" step, or none when
    /// nothing would change.
    pub fn renumber_pins(&mut self) -> u32 {
        let shapes = &self.layers[self.active].shape_annotations;
        // A pin's new number is its rank by (number, draw index), so a tie
        // keeps draw order. Quadratic, and pins per layer are a handful —
        // cheaper in the binary than a sort.
        let key = |i: usize| (shapes[i].number, i);
        let pins: Vec<usize> = (0..shapes.len()).filter(|&i| shapes[i].kind == 5).collect();
        let changes: Vec<(usize, u32)> = pins
            .iter()
            .map(|&i| {
                (
                    i,
                    1 + pins.iter().filter(|&&j| key(j) < key(i)).count() as u32,
                )
            })
            .filter(|&(i, n)| shapes[i].number != n)
            .collect();
        if changes.is_empty() {
            return 0;
        }
        self.snap("Renumber Pins");
        let shapes = &mut self.layers[self.active].shape_annotations;
        for &(i, n) in &changes {
            shapes[i].number = n;
        }
        changes.len() as u32
    }

    /// Move the shape `id` to index `to` within the ACTIVE layer's shape list,
    /// sliding everything between it and the destination along. Returns false
    /// (changing nothing) when the id is not on the active layer or the move
    /// would be a no-op. `to` saturates at the last index, so "bring to front"
    /// can pass `u32::MAX` without the caller reading the count first.
    ///
    /// **Z-order IS Vec order.** `render_layer` draws
    /// `for s in &layer.shape_annotations` (layer.rs:217), so a later index is
    /// drawn later and therefore sits on top. There is nothing else to update.
    ///
    /// ## Why this records NO op-log entry (ADR-044)
    ///
    /// Following the `remove_object` precedent (`selection.rs`) and the two
    /// shape calls either side of it — neither `add_shape_annotation` nor
    /// `remove_shape_annotation` records an op either. Shape annotations are
    /// not written to the log at their call sites at all: the log RECONCILES,
    /// diffing engine shapes against `log_doc.shapes` (lib.rs:1511) and
    /// emitting Add/Edit/Remove for the differences.
    ///
    /// That reconciliation is keyed by `id` and is **order-insensitive**, and
    /// `ShapeParams` carries no z field — so a pure reorder emits exactly zero
    /// ops no matter what we do here. A format bump (the `#68` proposal) would
    /// be needed to make it replayable, and is deliberately not taken.
    ///
    /// **What stops that from being silent data loss:** `oplog_engine_in_sync`
    /// compares the COMPOSITE PIXEL HASH, not the annotation structure
    /// (lib.rs:1572). A reorder that changes what the user sees changes that
    /// hash, so the next op-log undo declines and snapshot undo takes over —
    /// the documented safe fallback, same as `rotate_90_cw` and `resize_canvas`.
    /// A reorder that does NOT change the composite is one where the z-order
    /// was visually irrelevant. The check catches exactly the cases that matter.
    pub fn move_shape_annotation(&mut self, id: u32, to: u32) -> bool {
        let shapes = &self.layers[self.active].shape_annotations;
        let Some(from) = shapes.iter().position(|s| s.id == id) else {
            return false;
        };
        // Saturate rather than reject: "to front" is a UI concept, and making
        // every caller fetch the count first is how off-by-ones get written.
        let to = (to as usize).min(shapes.len().saturating_sub(1));
        if to == from {
            return false; // no-op — must not push a history entry
        }
        self.snap("Reorder Shape");
        // EXPLICITLY UNLOGGABLE (ADR-044), and the log must be told so.
        //
        // The reconciler matches shapes by id and `ShapeParams` carries no
        // order field, so a reorder emits ZERO ops — while the `snap()` above
        // pushes a snapshot. That breaks the "one recorded op ↔ one snapshot"
        // lockstep `try_oplog_undo` documents and relies on: it pops one
        // snapshot AND seeks the log back one op, so the next undo would rewind
        // the previous REAL op and DESTROY the most recently added shape while
        // leaving the reorder applied.
        //
        // ADR-044 argued the pixel-hash guard (`oplog_engine_in_sync`) made
        // this safe. It does not: reordering shapes that share a stroke/fill
        // color leaves the composite byte-identical, the guard sees nothing,
        // and the op-log path proceeds on a broken lockstep. That is the exact
        // case the ADR dismissed as "did not matter".
        //
        // Breaking the log routes undo down the snapshot path, which restores
        // shape order correctly. Cost is the cheaper undo path for the rest of
        // the session — the same cost the ADR already accepted for a reorder
        // the guard DOES catch. Pinned by
        // `op_log_undo_of_a_reorder_keeps_every_shape`.
        #[cfg(feature = "tiles")]
        {
            self.oplog_broken = true;
        }
        let shapes = &mut self.layers[self.active].shape_annotations;
        let s = shapes.remove(from);
        shapes.insert(to, s);
        true
    }

    /// Mark a shape as being edited (suppressed from render so the JS overlay
    /// preview is the only thing drawn). Pass -1 to clear. No history.
    pub fn set_editing_shape(&mut self, id: i32) {
        self.editing_shape_id = if id < 0 { None } else { Some(id as u32) };
    }

    /// Mark a text annotation as being edited in the JS textarea overlay: its
    /// baked tile is suppressed from the composite so the user sees only the
    /// live overlay (no doubled copy underneath). Pass -1 to clear. No history.
    pub fn set_editing_text(&mut self, id: i32) {
        self.editing_text_id = if id < 0 { None } else { Some(id as u32) };
    }

    /// JSON dump of all shape annotations (metadata only). Used by the JS
    /// overlay for hit-testing and by the Reselect list.
    pub fn get_shape_annotations(&self) -> String {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return "[]".to_string();
        };
        shapes_to_json(&layer.shape_annotations)
    }

    /// Hit-test shape annotations against a canvas-space point. Iterates
    /// newest-first (last-added wins). Returns the id, or -1.
    ///
    /// Three rules, by what the user can actually see:
    /// - lines / arrows / polylines → distance to the stroke;
    /// - an UNFILLED rect / circle / hand-circle / diamond / star / triangle →
    ///   the ink RING only (rect: box ring, diamond/star/triangle: outline
    ///   edges). Its empty interior is not ink, so a click there is a click on
    ///   whatever is behind it — which is what lets a shape be drawn inside
    ///   another shape instead of every such drag re-selecting the outer one;
    /// - everything else (filled shapes, pins, bézier) → padded bounding box.
    ///   A fill IS ink, so its interior selects, as in Photoshop.
    ///
    /// A ROTATED rect / circle / line / diamond / star / triangle is tested in
    /// its own frame: the query point is turned back by −θ about the bbox
    /// center, and the three rules above run against the unrotated geometry.
    ///
    /// ⚠️ Mirrored by hand in `app/src/lib/annotationHitTest.ts` — #60's drift
    /// guard hashes this body, so a change here must be ported there first.
    pub fn shape_annotation_at(&self, x: f64, y: f64) -> i32 {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return -1;
        };
        for s in layer.shape_annotations.iter().rev() {
            // Into the shape's own (unrotated) frame: rotate the query point by
            // −θ about the bbox center. Same formula as `drawing::Rotation`,
            // written out so this body carries everything the TS mirror copies.
            // Shadows `x`/`y` for this shape only; the next one starts again
            // from the caller's point.
            let (x, y) =
                if s.rotation_deg != 0.0 && matches!(s.kind, 0 | 1 | 2 | 8 | 9 | 10 | 11..=41) {
                    let t = -s.rotation_deg * std::f64::consts::PI / 180.0;
                    let (sin, cos) = (t.sin(), t.cos());
                    let cx = (s.x0 + s.x1) / 2.0;
                    let cy = (s.y0 + s.y1) / 2.0;
                    let dx = x - cx;
                    let dy = y - cy;
                    (cx + dx * cos - dy * sin, cy + dx * sin + dy * cos)
                } else {
                    (x, y)
                };
            let pad = (s.stroke_width * 0.5).max(6.0);
            let hit = if s.kind == 2
                || s.kind == 4
                || (s.fill_kind == 0 && matches!(s.kind, 6 | 8..=40))
            {
                // line / arrow → distance to the segment; an unfilled pen
                // polyline (6) → distance to its segments (its arm below was
                // dead from #172 until Night 10-07: the 6 never got in, so a
                // click anywhere in an L-stroke's bbox hit it); diamond (8) / star (9)
                // / triangle (10) stroke is the outline edges only when unfilled
                // (a click inside an empty diamond selects whatever is behind
                // it).
                if s.kind == 8 {
                    let (minx, miny, maxx, maxy) = (
                        s.x0.min(s.x1),
                        s.y0.min(s.y1),
                        s.x0.max(s.x1),
                        s.y0.max(s.y1),
                    );
                    let cx = (minx + maxx) * 0.5;
                    let cy = (miny + maxy) * 0.5;
                    let tet = [
                        (cx, miny, maxx, cy),
                        (maxx, cy, cx, maxy),
                        (cx, maxy, minx, cy),
                        (minx, cy, cx, miny),
                    ];
                    tet.iter().any(|&(ax, ay, bx, by)| {
                        point_segment_distance(x, y, ax, ay, bx, by) <= pad + 4.0
                    })
                } else if s.kind >= 9 {
                    // Close the loop so the last→first edge is hit-testable too.
                    // A diagram shape (11..=40) is its closed outline; its
                    // detail strokes are not.
                    let mut verts = if s.kind == 9 {
                        crate::drawing::star_vertices_n(
                            s.x0,
                            s.y0,
                            s.x1,
                            s.y1,
                            effective_star_points(s.star_points),
                        )
                    } else if s.kind == 10 {
                        crate::drawing::triangle_vertices(s.x0, s.y0, s.x1, s.y1)
                    } else {
                        crate::diagram::geometry(s.kind, s.x0, s.y0, s.x1, s.y1)
                            .map(|g| g.outline)
                            .unwrap_or_default()
                    };
                    if let Some(&first) = verts.first() {
                        verts.push(first);
                    }
                    verts.windows(2).any(|p| {
                        point_segment_distance(x, y, p[0].0, p[0].1, p[1].0, p[1].1) <= pad + 4.0
                    })
                } else if s.kind == 6 {
                    s.points.windows(2).any(|p| {
                        point_segment_distance(x, y, p[0].0, p[0].1, p[1].0, p[1].1) <= pad + 4.0
                    })
                } else {
                    point_segment_distance(x, y, s.x0, s.y0, s.x1, s.y1) <= pad + 4.0
                }
            } else {
                let minx = s.x0.min(s.x1);
                let maxx = s.x0.max(s.x1);
                let miny = s.y0.min(s.y1);
                let maxy = s.y0.max(s.y1);
                let in_outer =
                    x >= minx - pad && x <= maxx + pad && y >= miny - pad && y <= maxy + pad;
                let hollow =
                    s.fill_kind == 0 && (s.kind == 0 || s.kind == 1 || s.kind == 3 || s.kind == 41);
                if !hollow {
                    // filled rect / circle, pin, bézier → padded bounding box
                    in_outer
                } else if s.kind == 0 {
                    // unfilled rect → the ring between the padded outer box and
                    // the box shrunk by the same pad. A rect thinner than 2·pad
                    // has no hole and is all ring.
                    let in_inner =
                        x > minx + pad && x < maxx - pad && y > miny + pad && y < maxy - pad;
                    in_outer && !in_inner
                } else {
                    // unfilled circle / hand-circle / oval → the ring between two
                    // concentric ellipses, radii ± pad. Same no-hole rule.
                    let cx = (minx + maxx) * 0.5;
                    let cy = (miny + maxy) * 0.5;
                    let rx = (maxx - minx) * 0.5;
                    let ry = (maxy - miny) * 0.5;
                    let norm = |ax: f64, ay: f64| {
                        if ax <= 0.0 || ay <= 0.0 {
                            return f64::INFINITY;
                        }
                        let dx = (x - cx) / ax;
                        let dy = (y - cy) / ay;
                        dx * dx + dy * dy
                    };
                    let in_outer_ellipse = norm(rx + pad, ry + pad) <= 1.0;
                    let in_inner_ellipse = norm(rx - pad, ry - pad) < 1.0;
                    in_outer_ellipse && !in_inner_ellipse
                }
            };
            if hit {
                return s.id as i32;
            }
        }
        -1
    }
}
/// The PRE-ROTATION Rust signatures of the three shape entry points, kept as
/// thin wrappers over the `_full` methods with `star_points = 0` (the classic
/// star) and `rotation_deg = 0.0`. Deliberately a plain `impl`, NOT
/// `#[wasm_bindgen]`: JS reaches the `_full` methods under these same names
/// (`js_name`), and exporting both would be two wasm exports with one name.
///
/// Why they exist at all: `lib.rs` has eight test call sites of
/// `add_shape_annotation` sitting on one line each, and widening them would
/// make rustfmt reflow each one vertically — a few dozen lines against a
/// `lib.rs` line ratchet that may not rise (`scripts/guardrails.sh`). Every
/// other Rust caller (tests, benches) is spared the churn too. Anything new
/// that wants rotation or a point count calls the `_full` form.
impl ImageHorseTool {
    /// Rebuild the annotation at `idx` on the active layer with `stroke`. No
    /// history, no recomposite — shared by the setter above and op replay.
    pub(crate) fn apply_text_stroke_at(&mut self, idx: usize, stroke: TextStroke) {
        let a = &self.layers[self.active].text_annotations[idx];
        let rebuilt = build_text_annotation(
            a.id,
            &a.text,
            a.wrap_width,
            a.box_height,
            a.perspective,
            a.font_size,
            a.r,
            a.g,
            a.b,
            a.bold,
            a.x,
            a.y,
            a.rotation_deg,
            a.background_kind,
            a.bg_r,
            a.bg_g,
            a.bg_b,
            a.bg_a,
            a.bg_padding,
            a.bg_corner_radius,
            a.bg_tail,
            a.shadow_box,
            a.shadow_text,
            a.shadow_r,
            a.shadow_g,
            a.shadow_b,
            a.shadow_a,
            a.shadow_dx,
            a.shadow_dy,
            a.shadow_blur,
            &a.font_id.clone(),
            stroke,
            a.align,
            a.border,
            a.a,
        );
        self.layers[self.active].text_annotations[idx] = rebuilt;
    }

    /// `add_shape_annotation_full(.., sloppiness, 0, 0.0)`.
    pub fn add_shape_annotation(
        &mut self,
        kind: u8,
        x0: f64,
        y0: f64,
        x1: f64,
        y1: f64,
        color_hex: &str,
        stroke_width: f64,
        arrow_style: u8,
        fill_kind: u8,
        fill_hex: &str,
        fill2_hex: &str,
        fill_angle: u16,
        fill_block: u32,
        sloppiness: u8,
    ) -> u32 {
        self.add_shape_annotation_full(
            kind,
            x0,
            y0,
            x1,
            y1,
            color_hex,
            stroke_width,
            arrow_style,
            fill_kind,
            fill_hex,
            fill2_hex,
            fill_angle,
            fill_block,
            sloppiness,
            0,
            0.0,
            &[],
        )
    }

    /// `restore_shape_annotation_full(.., sloppiness, 0, 0.0)`.
    pub fn restore_shape_annotation(
        &mut self,
        kind: u8,
        x0: f64,
        y0: f64,
        x1: f64,
        y1: f64,
        r: u8,
        g: u8,
        b: u8,
        stroke_width: f64,
        arrow_style: u8,
        fill_kind: u8,
        fill_r: u8,
        fill_g: u8,
        fill_b: u8,
        fill_a: u8,
        fill2_r: u8,
        fill2_g: u8,
        fill2_b: u8,
        fill2_a: u8,
        fill_angle: u16,
        fill_block: u32,
        sloppiness: u8,
    ) -> u32 {
        self.restore_shape_annotation_full(
            kind,
            x0,
            y0,
            x1,
            y1,
            r,
            g,
            b,
            stroke_width,
            arrow_style,
            fill_kind,
            fill_r,
            fill_g,
            fill_b,
            fill_a,
            fill2_r,
            fill2_g,
            fill2_b,
            fill2_a,
            fill_angle,
            fill_block,
            sloppiness,
            0,
            0.0,
            &[],
            None,
        )
    }

    /// `update_shape_annotation_full(.., sloppiness, 0, 0.0)`. ⚠️ Unlike the
    /// two above this is not neutral on an existing shape: it RESETS a
    /// rotation and a star count to their defaults, exactly as it resets every
    /// other style field to what it is passed. Only callers that know the
    /// shape has neither should use it.
    pub fn update_shape_annotation(
        &mut self,
        id: u32,
        kind: u8,
        x0: f64,
        y0: f64,
        x1: f64,
        y1: f64,
        color_hex: &str,
        stroke_width: f64,
        arrow_style: u8,
        fill_kind: u8,
        fill_hex: &str,
        fill2_hex: &str,
        fill_angle: u16,
        fill_block: u32,
        sloppiness: u8,
    ) -> bool {
        self.update_shape_annotation_full(
            id,
            kind,
            x0,
            y0,
            x1,
            y1,
            color_hex,
            stroke_width,
            arrow_style,
            fill_kind,
            fill_hex,
            fill2_hex,
            fill_angle,
            fill_block,
            sloppiness,
            0,
            0.0,
            &[],
        )
    }
}

#[wasm_bindgen]
impl ImageHorseTool {
    // ── Live text annotations (non-destructive overlay) ─────────────────
    // Annotations live as Rust state, get composited onto the buffer for
    // display via `render_with_annotations`, and are burnt into pixels
    // (one history snapshot) by `flatten_text_annotations` before export.

    /// Number of live (uncommitted) text annotations. Cheap getter so JS
    /// can decide whether to do the overlay-aware flush.
    pub fn text_annotation_count(&self) -> usize {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return 0;
        };
        layer.text_annotations.len()
    }

    /// Where the visible ink of `text`'s FIRST line begins inside the
    /// annotation tile, as `[dx, dy]` from the tile origin — i.e. from the
    /// annotation's stored (x, y) when `background_kind == 0` (whose tile is
    /// exactly the `render_text` output at offset 0,0).
    ///
    /// The typing overlay uses this to map between "where the user sees the
    /// glyphs" and the engine anchor, so a committed annotation lands
    /// pixel-where-typed instead of `0.25·font_size + ascent-inset` below-
    /// right (the mismatch grows with font size). First line only: it owns
    /// the visual anchor the overlay shows.
    pub fn text_ink_offset(
        &self,
        text: &str,
        font_size: f32,
        bold: bool,
        font_id: &str,
    ) -> Vec<i32> {
        self.text_ink_offset_bg(text, font_size, bold, 0, 0, font_id)
    }

    /// `text_ink_offset` extended to every `background_kind`: where the
    /// first line's ink begins inside the FULL annotation tile — bubble
    /// tail margin + background padding included (no-shadow geometry).
    /// The typing overlay stores `(x, y) = overlay ink − this` on commit
    /// for ALL kinds, and re-edit applies the exact inverse, so plain
    /// text, rect and bubble all land pixel-where-typed. Geometry lives
    /// beside `build_annotation_tile` (`layer::annotation_ink_offset`) so
    /// the mapping can't drift from the tile builder.
    pub fn text_ink_offset_bg(
        &self,
        text: &str,
        font_size: f32,
        bold: bool,
        background_kind: u8,
        bg_padding: u32,
        font_id: &str,
    ) -> Vec<i32> {
        // No `box_height` parameter, on purpose: v8.41's box grows BELOW
        // top-aligned text, so the height moves no glyph and this answer is
        // independent of it. See the ⚠️ in `layer::annotation_ink_offset`.
        //
        // `font_id` IS a parameter, and has to be: the ink inset is a glyph
        // bearing, which is a property of the outlines. Answering in the wrong
        // face puts committed text a pixel or two off its own preview, which
        // is precisely the class of bug ADR-050 spent two releases on.
        let (dx, dy) = crate::layer::annotation_ink_offset(
            text,
            font_size,
            bold,
            background_kind,
            bg_padding,
            font_id,
        );
        vec![dx, dy]
    }

    /// Add a new text annotation. Pre-renders the rotated tile, stores it,
    /// returns the new annotation's id. Pushes an "Add Text" history snapshot
    /// so undo restores the state with this annotation absent.
    pub fn add_text_annotation(
        &mut self,
        text: &str,
        font_size: f32,
        r: u8,
        g: u8,
        b: u8,
        bold: bool,
        x: i32,
        y: i32,
        rotation_deg: f64,
        background_kind: u8,
        bg_r: u8,
        bg_g: u8,
        bg_b: u8,
        bg_a: u8,
        bg_padding: u32,
        bg_corner_radius: u32,
        bg_tail: u32,
        font_id: &str,
    ) -> u32 {
        self.snap("Add Text");
        let id = self.next_text_id;
        self.next_text_id = self.next_text_id.wrapping_add(1).max(1);
        let ann = build_text_annotation(
            id,
            text,
            0,                                 // new text starts unwrapped; the box is sized to it
            0,                                 // …and unboxed vertically, for the same reason
            crate::perspective::IDENTITY_QUAD, // …and unwarped
            font_size,
            r,
            g,
            b,
            bold,
            x,
            y,
            rotation_deg,
            background_kind,
            bg_r,
            bg_g,
            bg_b,
            bg_a,
            bg_padding,
            bg_corner_radius,
            bg_tail,
            false,
            false,
            0,
            0,
            0,
            0,
            0,
            0,
            0, // shadow off; set via set_text_shadow
            font_id,
            TextStroke::default(),
            TEXT_ALIGN_LEFT,
            TextBorder::default(),
            255,
        );
        self.layers[self.active].text_annotations.push(ann);
        id
    }

    /// Update an existing annotation in place. Returns true if found.
    /// Pushes an "Edit Text" history snapshot so undo restores prior values.
    pub fn update_text_annotation(
        &mut self,
        id: u32,
        text: &str,
        font_size: f32,
        r: u8,
        g: u8,
        b: u8,
        bold: bool,
        x: i32,
        y: i32,
        rotation_deg: f64,
        background_kind: u8,
        bg_r: u8,
        bg_g: u8,
        bg_b: u8,
        bg_a: u8,
        bg_padding: u32,
        bg_corner_radius: u32,
        bg_tail: u32,
    ) -> bool {
        let Some(idx) = self.layers[self.active]
            .text_annotations
            .iter()
            .position(|a| a.id == id)
        else {
            return false;
        };
        // A commit that changes nothing is not a step. Leaving the Text tool
        // commits whatever is open in the editor, so a text opened and left
        // alone used to push a snapshot that recorded no op: undo_count +1,
        // and the next Ctrl+Z appeared to do nothing (Night 10-24).
        {
            let a = &self.layers[self.active].text_annotations[idx];
            if a.text == text
                && a.font_size == font_size
                && (a.r, a.g, a.b) == (r, g, b)
                && a.bold == bold
                && (a.x, a.y) == (x, y)
                && a.rotation_deg == rotation_deg
                && a.background_kind == background_kind
                && (a.bg_r, a.bg_g, a.bg_b, a.bg_a) == (bg_r, bg_g, bg_b, bg_a)
                && (a.bg_padding, a.bg_corner_radius, a.bg_tail)
                    == (bg_padding, bg_corner_radius, bg_tail)
            {
                return true;
            }
        }
        self.snap("Edit Text");
        // Preserve the existing reflow width across a text/background edit —
        // same reasoning as the shadow below. Without this, typing in a box
        // the user had dragged narrower would silently un-wrap it.
        let wrap_width = self.layers[self.active].text_annotations[idx].wrap_width;
        let align = self.layers[self.active].text_annotations[idx].align;
        // Same for the box height — retyping inside a box the user had dragged
        // taller must not collapse it back onto the text.
        let box_height = self.layers[self.active].text_annotations[idx].box_height;
        // …and the same for the typeface. Fixing a typo must not silently
        // reset the annotation to Liberation Sans. Set via `set_text_font`,
        // exactly like the wrap width and box height above.
        let font_id = self.layers[self.active].text_annotations[idx]
            .font_id
            .clone();
        // Preserve the existing drop shadow across a text/background edit.
        let sh = {
            let a = &self.layers[self.active].text_annotations[idx];
            (
                a.shadow_box,
                a.shadow_text,
                a.shadow_r,
                a.shadow_g,
                a.shadow_b,
                a.shadow_a,
                a.shadow_dx,
                a.shadow_dy,
                a.shadow_blur,
            )
        };
        let wrapped = wrap_for_tile(text, wrap_width, font_size, bold, &font_id);
        let (tile_pixels, tile_w, tile_h, tile_offset_x, tile_offset_y) = build_annotation_tile(
            &wrapped,
            font_size,
            box_height,
            r,
            g,
            b,
            bold,
            rotation_deg,
            background_kind,
            bg_r,
            bg_g,
            bg_b,
            bg_a,
            bg_padding,
            bg_corner_radius,
            bg_tail,
            sh.0,
            sh.1,
            sh.2,
            sh.3,
            sh.4,
            sh.5,
            sh.6,
            sh.7,
            sh.8,
            &font_id,
            // …and the outline, set via `set_text_stroke`.
            self.layers[self.active].text_annotations[idx].stroke,
            align,
            wrap_width,
            self.layers[self.active].text_annotations[idx].border,
            self.layers[self.active].text_annotations[idx].a,
        );
        let a = &mut self.layers[self.active].text_annotations[idx];
        a.text = text.to_string();
        a.font_size = font_size;
        a.r = r;
        a.g = g;
        a.b = b;
        a.bold = bold;
        a.x = x;
        a.y = y;
        a.rotation_deg = rotation_deg;
        a.tile_pixels = std::sync::Arc::new(tile_pixels);
        a.tile_w = tile_w;
        a.tile_h = tile_h;
        a.tile_offset_x = tile_offset_x;
        a.tile_offset_y = tile_offset_y;
        a.background_kind = background_kind;
        a.bg_r = bg_r;
        a.bg_g = bg_g;
        a.bg_b = bg_b;
        a.bg_a = bg_a;
        a.bg_padding = bg_padding;
        a.bg_corner_radius = bg_corner_radius;
        a.bg_tail = bg_tail;
        true
    }

    /// Set (or clear) the soft drop shadow on a text annotation and rebuild its
    /// tile. `on_box` / `on_text` choose which silhouette casts the shadow;
    /// color / offset / blur are shared. Both toggles false (or `alpha` 0)
    /// clears it. Pushes a "Text Shadow" snapshot. Returns true if found.
    #[allow(clippy::too_many_arguments)]
    /// Set a text annotation's reflow width in px (0 = don't wrap) and rebuild
    /// its tile. Returns false if `id` isn't on the active layer.
    ///
    /// A dedicated setter rather than another parameter on
    /// `update_text_annotation`: the box drag changes ONE thing, the existing
    /// entry point already takes 19 arguments, and this maps 1:1 onto the
    /// `Op::TextWrap` the recorder emits. Snaps history so a drag is undoable
    /// on its own, matching how `set_text_shadow` treats a styling change.
    pub fn set_text_wrap_width(&mut self, id: u32, wrap_width: u32) -> bool {
        let Some(idx) = self.layers[self.active]
            .text_annotations
            .iter()
            .position(|a| a.id == id)
        else {
            return false;
        };
        if self.layers[self.active].text_annotations[idx].wrap_width == wrap_width {
            return true; // no-op: don't snap history for a drag that landed where it started
        }
        self.snap("Edit Text");
        let (text, fs, bold, box_height) = {
            let a = &self.layers[self.active].text_annotations[idx];
            (a.text.clone(), a.font_size, a.bold, a.box_height)
        };
        let a = &mut self.layers[self.active].text_annotations[idx];
        // Rebuild through the same builder every other path uses, so the tile,
        // its offsets and the background geometry all stay consistent.
        let rebuilt = build_text_annotation(
            a.id,
            &text,
            wrap_width,
            box_height,
            // Carry the quad through. Resizing the box must not silently drop a
            // perspective the user applied — "edit it and it re-warps" is the
            // whole reason the quad is stored normalized.
            a.perspective,
            fs,
            a.r,
            a.g,
            a.b,
            bold,
            a.x,
            a.y,
            a.rotation_deg,
            a.background_kind,
            a.bg_r,
            a.bg_g,
            a.bg_b,
            a.bg_a,
            a.bg_padding,
            a.bg_corner_radius,
            a.bg_tail,
            a.shadow_box,
            a.shadow_text,
            a.shadow_r,
            a.shadow_g,
            a.shadow_b,
            a.shadow_a,
            a.shadow_dx,
            a.shadow_dy,
            a.shadow_blur,
            // Carry the typeface through, same reason as the quad above: a box
            // drag must not silently reset the annotation to Liberation Sans.
            &a.font_id.clone(),
            a.stroke,
            a.align,
            a.border,
            a.a,
        );
        self.layers[self.active].text_annotations[idx] = rebuilt;
        self.recomposite();
        true
    }

    /// Set a text annotation's BOX HEIGHT in px (0 = size the box to the text)
    /// and rebuild its tile. Returns false if `id` isn't on the active layer.
    ///
    /// The vertical twin of `set_text_wrap_width`, deliberately a separate
    /// entry point for the same three reasons: the drag changes one thing, the
    /// full update path already takes 19 arguments, and this maps 1:1 onto the
    /// `Op::TextBoxHeight` the recorder emits.
    ///
    /// Height is NOT symmetric with width in what it does. Width re-breaks the
    /// lines; height cannot, because the line count is an OUTPUT of wrapping.
    /// So height lays out instead: the text is centered in the taller box
    /// (`text::box_top_inset`) and the background/bubble grows with it.
    pub fn set_text_box_height(&mut self, id: u32, box_height: u32) -> bool {
        let Some(idx) = self.layers[self.active]
            .text_annotations
            .iter()
            .position(|a| a.id == id)
        else {
            return false;
        };
        if self.layers[self.active].text_annotations[idx].box_height == box_height {
            return true; // no-op: don't snap history for a drag that landed where it started
        }
        self.snap("Edit Text");
        let (text, fs, bold, wrap_width) = {
            let a = &self.layers[self.active].text_annotations[idx];
            (a.text.clone(), a.font_size, a.bold, a.wrap_width)
        };
        let a = &mut self.layers[self.active].text_annotations[idx];
        let rebuilt = build_text_annotation(
            a.id,
            &text,
            wrap_width,
            box_height,
            // Carry the quad through. Resizing the box must not silently drop a
            // perspective the user applied — "edit it and it re-warps" is the
            // whole reason the quad is stored normalized.
            a.perspective,
            fs,
            a.r,
            a.g,
            a.b,
            bold,
            a.x,
            a.y,
            a.rotation_deg,
            a.background_kind,
            a.bg_r,
            a.bg_g,
            a.bg_b,
            a.bg_a,
            a.bg_padding,
            a.bg_corner_radius,
            a.bg_tail,
            a.shadow_box,
            a.shadow_text,
            a.shadow_r,
            a.shadow_g,
            a.shadow_b,
            a.shadow_a,
            a.shadow_dx,
            a.shadow_dy,
            a.shadow_blur,
            // Carry the typeface through, same reason as the quad above: a box
            // drag must not silently reset the annotation to Liberation Sans.
            &a.font_id.clone(),
            a.stroke,
            a.align,
            a.border,
            a.a,
        );
        self.layers[self.active].text_annotations[idx] = rebuilt;
        self.recomposite();
        true
    }

    /// Set a text annotation's projective corner quad (normalized, TL/TR/BR/BL)
    /// and rebuild its tile through it. Returns false if `id` isn't on the
    /// active layer.
    ///
    /// The third dedicated setter in this family, for the same three reasons as
    /// wrap width and box height: the gesture changes one thing, the full
    /// update path already takes 19 arguments, and this maps 1:1 onto the
    /// `Op::TextPerspective` the recorder emits.
    ///
    /// The annotation keeps its author text, font size, wrap width and box
    /// height untouched — this is why the tool is non-destructive on text.
    /// The quad is a property of the annotation, applied at render time, so
    /// editing the words afterwards re-wraps AND re-warps in one rebuild rather
    /// than fighting a baked-in raster.
    ///
    /// `quad` crosses the wasm boundary FLAT — 8 floats, `[x0,y0,…,x3,y3]` —
    /// because `[(f32, f32); 4]` has no `FromWasmAbi`. A wrong-length slice is
    /// rejected rather than padded: a truncated quad is a caller bug, and
    /// silently completing it with zeros would collapse the annotation to a
    /// point.
    /// Set a text annotation's TYPEFACE and rebuild its tile. `""` restores the
    /// embedded Liberation Sans. Returns false if `id` isn't on the active
    /// layer.
    ///
    /// A dedicated setter, matching `set_text_wrap_width` and
    /// `set_text_box_height` exactly, for the same three reasons: it changes
    /// one thing, `update_text_annotation` already takes nineteen arguments,
    /// and it maps 1:1 onto the `Op::TextFont` the recorder emits.
    ///
    /// ⚠️ THE FACE IS NOT VALIDATED HERE, on purpose. An unregistered id is
    /// stored and rendered through `fonts::with_face`'s fallback, so the
    /// annotation keeps the name of the face its author chose even on a
    /// machine that does not have it — which is what lets the SAME document
    /// come back correct once the face is registered. Refusing the id instead
    /// would quietly rewrite the user's document to Liberation Sans and there
    /// would be no way back. The caller checks `has_font` before OFFERING a
    /// face; that is the right place for the check.
    pub fn set_text_font(&mut self, id: u32, font_id: &str) -> bool {
        let Some(idx) = self.layers[self.active]
            .text_annotations
            .iter()
            .position(|a| a.id == id)
        else {
            return false;
        };
        if self.layers[self.active].text_annotations[idx].font_id == font_id {
            return true; // no-op: re-picking the current face is not an edit
        }
        self.snap("Text Font");
        let (text, fs, bold, wrap_width, box_height) = {
            let a = &self.layers[self.active].text_annotations[idx];
            (
                a.text.clone(),
                a.font_size,
                a.bold,
                a.wrap_width,
                a.box_height,
            )
        };
        let a = &mut self.layers[self.active].text_annotations[idx];
        // Rebuild through the same builder every other path uses. Note this
        // RE-WRAPS: a different face has different advance widths, so a box
        // the user dragged to a width must re-break its lines at that width
        // rather than keep the old face's breaks.
        let rebuilt = build_text_annotation(
            a.id,
            &text,
            wrap_width,
            box_height,
            a.perspective,
            fs,
            a.r,
            a.g,
            a.b,
            bold,
            a.x,
            a.y,
            a.rotation_deg,
            a.background_kind,
            a.bg_r,
            a.bg_g,
            a.bg_b,
            a.bg_a,
            a.bg_padding,
            a.bg_corner_radius,
            a.bg_tail,
            a.shadow_box,
            a.shadow_text,
            a.shadow_r,
            a.shadow_g,
            a.shadow_b,
            a.shadow_a,
            a.shadow_dx,
            a.shadow_dy,
            a.shadow_blur,
            font_id,
            a.stroke,
            a.align,
            a.border,
            a.a,
        );
        self.layers[self.active].text_annotations[idx] = rebuilt;
        self.recomposite();
        true
    }

    pub fn set_text_perspective(&mut self, id: u32, quad: &[f32]) -> bool {
        let Some(quad) = quad_from_flat(quad) else {
            return false;
        };
        let Some(idx) = self.layers[self.active]
            .text_annotations
            .iter()
            .position(|a| a.id == id)
        else {
            return false;
        };
        if self.layers[self.active].text_annotations[idx].perspective == quad {
            return true; // no-op: don't snap history for a drag that landed where it started
        }
        self.snap("Perspective");
        let (text, fs, bold, wrap_width, box_height) = {
            let a = &self.layers[self.active].text_annotations[idx];
            (
                a.text.clone(),
                a.font_size,
                a.bold,
                a.wrap_width,
                a.box_height,
            )
        };
        let a = &mut self.layers[self.active].text_annotations[idx];
        let rebuilt = build_text_annotation(
            a.id,
            &text,
            wrap_width,
            box_height,
            quad,
            fs,
            a.r,
            a.g,
            a.b,
            bold,
            a.x,
            a.y,
            a.rotation_deg,
            a.background_kind,
            a.bg_r,
            a.bg_g,
            a.bg_b,
            a.bg_a,
            a.bg_padding,
            a.bg_corner_radius,
            a.bg_tail,
            a.shadow_box,
            a.shadow_text,
            a.shadow_r,
            a.shadow_g,
            a.shadow_b,
            a.shadow_a,
            a.shadow_dx,
            a.shadow_dy,
            a.shadow_blur,
            // Carry the typeface through, same reason as the quad above: a box
            // drag must not silently reset the annotation to Liberation Sans.
            &a.font_id.clone(),
            a.stroke,
            a.align,
            a.border,
            a.a,
        );
        self.layers[self.active].text_annotations[idx] = rebuilt;
        self.recomposite();
        true
    }

    /// A text annotation's current quad, flat (8 floats), for the Perspective
    /// tool's RESELECT path — click an existing warped item and the tool picks
    /// its quad back up instead of restarting from the rectangle.
    ///
    /// Empty vec when the id isn't on the active layer. An empty result and an
    /// identity quad are different answers ("no such annotation" vs "that one
    /// is unwarped") and the caller distinguishes them by length.
    pub fn text_perspective_of(&self, id: u32) -> Vec<f32> {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return Vec::new();
        };
        layer
            .text_annotations
            .iter()
            .find(|a| a.id == id)
            .map(|a| {
                let q = a.perspective;
                vec![
                    q[0].0, q[0].1, q[1].0, q[1].1, q[2].0, q[2].1, q[3].0, q[3].1,
                ]
            })
            .unwrap_or_default()
    }

    /// Set a SHAPE's projective corner quad (normalized over its own bbox,
    /// TL/TR/BR/BL). Returns false if `id` isn't on the active layer, or if
    /// the quad isn't 8 finite floats.
    ///
    /// The square/circle twin of [`set_text_perspective`](Self::set_text_perspective),
    /// and non-destructive in the same way: nothing is rasterised here. The
    /// quad is stored on the annotation and applied by `render_shape_into` on
    /// every composite, so the shape stays a shape — restyle it, move it,
    /// re-fill it, undo it, and the perspective comes along.
    ///
    /// THE BASIS IS THE BBOX, not the ink bounds — see [`shape_basis_rect`],
    /// which the overlay mirrors. Storing fractions of it rather than pixels
    /// is what lets the same warp survive the shape being dragged to a new
    /// size afterwards.
    ///
    /// `quad` crosses the wasm boundary FLAT (8 floats) for the same reason
    /// the text setter's does: `[(f32, f32); 4]` has no `FromWasmAbi`.
    pub fn set_shape_perspective(&mut self, id: u32, quad: &[f32]) -> bool {
        let Some(quad) = quad_from_flat(quad) else {
            return false;
        };
        let Some(idx) = self.layers[self.active]
            .shape_annotations
            .iter()
            .position(|s| s.id == id)
        else {
            return false;
        };
        if self.layers[self.active].shape_annotations[idx]
            .perspective
            .0
            == quad
        {
            return true; // no-op: don't snap history for a drag that landed where it started
        }
        self.snap("Perspective");
        self.layers[self.active].shape_annotations[idx].perspective =
            crate::perspective::NormQuad(quad);
        self.recomposite();
        true
    }

    /// A shape's current quad, flat (8 floats), for the Perspective tool's
    /// RESELECT path — click a warped square and the tool picks its corners
    /// back up instead of restarting from the rectangle.
    ///
    /// Empty vec when the id isn't on the active layer. An empty result and an
    /// identity quad are different answers ("no such shape" vs "that one is
    /// unwarped") and the caller distinguishes them by length — the same
    /// contract [`text_perspective_of`](Self::text_perspective_of) keeps.
    pub fn shape_perspective_of(&self, id: u32) -> Vec<f32> {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return Vec::new();
        };
        layer
            .shape_annotations
            .iter()
            .find(|s| s.id == id)
            .map(|s| {
                let q = s.perspective.0;
                vec![
                    q[0].0, q[0].1, q[1].0, q[1].1, q[2].0, q[2].1, q[3].0, q[3].1,
                ]
            })
            .unwrap_or_default()
    }

    pub fn set_text_shadow(
        &mut self,
        id: u32,
        on_box: bool,
        on_text: bool,
        color_hex: &str,
        alpha: u8,
        dx: i32,
        dy: i32,
        blur: u32,
    ) -> bool {
        let Some(idx) = self.layers[self.active]
            .text_annotations
            .iter()
            .position(|a| a.id == id)
        else {
            return false;
        };
        let c = drawing::parse_hex_color(color_hex);
        // No-op (and no history snapshot) when unchanged — lets commitText call
        // this on every text commit cheaply.
        //
        // "Unchanged" means VISIBLY unchanged. A shadow that is off before and
        // off after is the same picture whatever its dormant color, alpha,
        // offset and blur say — and those always differ on a fresh commit: a
        // new annotation is built with every shadow field zeroed, while the
        // panel's defaults sit at 60% alpha, a 2 px offset and some blur even
        // with both toggles off. Comparing them made every text commit TWO
        // history entries ("Add Text" + a phantom "Text Shadow"), which the
        // double-bound Ctrl+Z of the same era happened to hide (2026-08-28).
        // The dormant values are not stored either: every caller passes the
        // full set on the next call, so there is nothing to lose.
        {
            let a = &self.layers[self.active].text_annotations[idx];
            if !a.shadow_box && !a.shadow_text && !on_box && !on_text {
                return true;
            }
            if a.shadow_box == on_box
                && a.shadow_text == on_text
                && a.shadow_r == c[0]
                && a.shadow_g == c[1]
                && a.shadow_b == c[2]
                && a.shadow_a == alpha
                && a.shadow_dx == dx
                && a.shadow_dy == dy
                && a.shadow_blur == blur
            {
                return true;
            }
        }
        self.snap("Text Shadow");
        // Rebuild the tile with the new shadow, reusing the annotation's current
        // text / background config.
        let wrap_w = self.layers[self.active].text_annotations[idx].wrap_width;
        let align = self.layers[self.active].text_annotations[idx].align;
        let box_h = self.layers[self.active].text_annotations[idx].box_height;
        let font_id = self.layers[self.active].text_annotations[idx]
            .font_id
            .clone();
        let (text, fs, r, g, b, bold, rot, bk, br, bgc, bb, ba, bpad, brad, btail) = {
            let a = &self.layers[self.active].text_annotations[idx];
            (
                a.text.clone(),
                a.font_size,
                a.r,
                a.g,
                a.b,
                a.bold,
                a.rotation_deg,
                a.background_kind,
                a.bg_r,
                a.bg_g,
                a.bg_b,
                a.bg_a,
                a.bg_padding,
                a.bg_corner_radius,
                a.bg_tail,
            )
        };
        // Wrapped for the same reason as every other tile build — a shadow
        // edit must not silently re-lay-out the text unwrapped.
        let wrapped = wrap_for_tile(&text, wrap_w, fs, bold, &font_id);
        let (tile_pixels, tile_w, tile_h, tile_offset_x, tile_offset_y) = build_annotation_tile(
            &wrapped,
            fs,
            box_h,
            r,
            g,
            b,
            bold,
            rot,
            bk,
            br,
            bgc,
            bb,
            ba,
            bpad,
            brad,
            btail,
            on_box,
            on_text,
            c[0],
            c[1],
            c[2],
            alpha,
            dx,
            dy,
            blur,
            &font_id,
            self.layers[self.active].text_annotations[idx].stroke,
            align,
            wrap_w,
            self.layers[self.active].text_annotations[idx].border,
            self.layers[self.active].text_annotations[idx].a,
        );
        let a = &mut self.layers[self.active].text_annotations[idx];
        a.shadow_box = on_box;
        a.shadow_text = on_text;
        a.shadow_r = c[0];
        a.shadow_g = c[1];
        a.shadow_b = c[2];
        a.shadow_a = alpha;
        a.shadow_dx = dx;
        a.shadow_dy = dy;
        a.shadow_blur = blur;
        a.tile_pixels = std::sync::Arc::new(tile_pixels);
        a.tile_w = tile_w;
        a.tile_h = tile_h;
        a.tile_offset_x = tile_offset_x;
        a.tile_offset_y = tile_offset_y;
        true
    }

    /// Set a text annotation's OUTLINE and rebuild its tile. `width` 0 (or
    /// `alpha` 0) removes it; widths above `MAX_TEXT_STROKE_WIDTH` are
    /// clamped. Returns false if `id` isn't on the active layer.
    ///
    /// The `set_text_shadow` contract exactly: a dedicated setter called on
    /// every commit, a no-op (and no history snapshot) when nothing VISIBLE
    /// changes — an outline that is off before and after is the same picture
    /// whatever its dormant color says — and it maps 1:1 onto the
    /// `Op::TextStroke` the recorder emits.
    pub fn set_text_stroke(&mut self, id: u32, width: u32, color_hex: &str, alpha: u8) -> bool {
        let Some(idx) = self.layers[self.active]
            .text_annotations
            .iter()
            .position(|a| a.id == id)
        else {
            return false;
        };
        let c = drawing::parse_hex_color(color_hex);
        let stroke = TextStroke::new(width, c[0], c[1], c[2], alpha);
        if self.layers[self.active].text_annotations[idx].stroke == stroke {
            return true;
        }
        self.snap("Text Stroke");
        self.apply_text_stroke_at(idx, stroke);
        self.recomposite();
        true
    }

    /// Set where a text sits in its box, a 3×3 cell `row * 3 + column`
    /// (column 0/1/2 left/center/right, row 0/1/2 top/middle/bottom; anything
    /// over 8 is top-left), and rebuild its tile. v16, ADR-104.
    /// Returns false if `id` isn't on the active layer.
    ///
    /// The `set_text_stroke` contract: called on every commit, a no-op with
    /// no history snapshot when the alignment is unchanged, a "Text Align"
    /// step otherwise, mapped 1:1 onto the `Op::TextAlign` the recorder emits.
    pub fn set_text_align(&mut self, id: u32, align: u8) -> bool {
        let Some(idx) = self.layers[self.active]
            .text_annotations
            .iter()
            .position(|a| a.id == id)
        else {
            return false;
        };
        let align = canonical_text_align(align);
        if self.layers[self.active].text_annotations[idx].align == align {
            return true;
        }
        self.snap("Text Align");
        self.layers[self.active].text_annotations[idx].align = align;
        let stroke = self.layers[self.active].text_annotations[idx].stroke;
        // Rebuilds through `build_text_annotation` with every field as it is
        // now, the new alignment included.
        self.apply_text_stroke_at(idx, stroke);
        self.recomposite();
        true
    }

    /// Set a text's glyph fill ALPHA (v18): 0-255, 255 opaque. The color's
    /// r,g,b ride on `add_text_annotation` / `update_text_annotation`, whose
    /// positional signatures predate alpha; this is the alpha half of the
    /// same color, sent by the commit as a joined setter (`lib/commitSteps`).
    /// Returns false if `id` isn't on the active layer.
    ///
    /// The `set_text_border` contract: a no-op with no history snapshot when
    /// nothing changes, a "Text Color" step otherwise, mapped 1:1 onto the
    /// `Op::TextColorAlpha` the recorder emits.
    pub fn set_text_color_alpha(&mut self, id: u32, alpha: u8) -> bool {
        let Some(idx) = self.layers[self.active]
            .text_annotations
            .iter()
            .position(|a| a.id == id)
        else {
            return false;
        };
        if self.layers[self.active].text_annotations[idx].a == alpha {
            return true;
        }
        self.snap("Text Color");
        self.layers[self.active].text_annotations[idx].a = alpha;
        let stroke = self.layers[self.active].text_annotations[idx].stroke;
        // Rebuilds through `build_text_annotation` with every field as it is
        // now, the new alpha included.
        self.apply_text_stroke_at(idx, stroke);
        self.recomposite();
        true
    }

    /// Set the border around a text's BOX: `width` px (0 = none, clamped to
    /// 20) in `color_hex` at `alpha` (0-255), drawn inside the box edge, so the
    /// text and its tile do not move. Only visible when the text has a box
    /// (`background_kind != 0`); it is stored either way, so turning the box
    /// back on brings the border back. v17, ADR-109.
    /// Returns false if `id` isn't on the active layer.
    ///
    /// The `set_text_stroke` contract: called on every commit, a no-op with
    /// no history snapshot when nothing visible changes, a "Text Border" step
    /// otherwise, mapped 1:1 onto the `Op::TextBorder` the recorder emits.
    pub fn set_text_border(&mut self, id: u32, width: u32, color_hex: &str, alpha: u8) -> bool {
        let Some(idx) = self.layers[self.active]
            .text_annotations
            .iter()
            .position(|a| a.id == id)
        else {
            return false;
        };
        let c = drawing::parse_hex_color(color_hex);
        let border = TextBorder::new(width, c[0], c[1], c[2], alpha);
        if self.layers[self.active].text_annotations[idx].border == border {
            return true;
        }
        self.snap("Text Border");
        self.layers[self.active].text_annotations[idx].border = border;
        let stroke = self.layers[self.active].text_annotations[idx].stroke;
        // Rebuilds through `build_text_annotation` with every field as it is
        // now, the new border included.
        self.apply_text_stroke_at(idx, stroke);
        self.recomposite();
        true
    }

    /// Remove an annotation. Returns true if found. Pushes a "Delete Text"
    /// history snapshot so undo restores the removed annotation.
    pub fn remove_text_annotation(&mut self, id: u32) -> bool {
        if !self.layers[self.active]
            .text_annotations
            .iter()
            .any(|a| a.id == id)
        {
            return false;
        }
        self.snap("Delete Text");
        self.layers[self.active]
            .text_annotations
            .retain(|a| a.id != id);
        true
    }

    /// JSON dump of all annotations (metadata only — tile pixels stay in
    /// Rust). Used by the JS overlay for hit-testing bounds and by
    /// editPersistence for round-tripping across photo switches.
    pub fn get_text_annotations(&self) -> String {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return "[]".to_string();
        };
        annotations_to_json(&layer.text_annotations)
    }

    /// Hit-test annotations against a canvas-space point. Iterates
    /// newest-first (last-added wins on overlap). Returns the id, or -1.
    /// (Sentinel -1 is used because wasm-bindgen Option support is uneven.)
    pub fn text_annotation_at(&self, x: i32, y: i32) -> i32 {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return -1;
        };
        for a in layer.text_annotations.iter().rev() {
            let tx = a.x + a.tile_offset_x;
            let ty = a.y + a.tile_offset_y;
            if x >= tx && y >= ty && x < tx + a.tile_w as i32 && y < ty + a.tile_h as i32 {
                return a.id as i32;
            }
        }
        -1
    }

    /// Returns the main buffer with all annotation overlays composited on top:
    /// shapes/arrows first, then text tiles. The shape currently being edited
    /// (if any) is skipped so the JS overlay preview is the only thing drawn
    /// for it. Used by the display canvas blit so on-screen matches export.
    pub fn render_with_annotations(&self) -> Vec<u8> {
        self.get_image_data()
    }

    /// Burn the active layer's overlays (shapes + text) into its pixel buffer
    /// with a single history snapshot, then clear that layer's overlay lists.
    /// Returns whether anything was actually flattened.
    ///
    /// ADR-024 Stage 2. Callers used to ask first —
    /// `if (tool.text_annotation_count() > 0) tool.flatten_text_annotations()`
    /// — which is a read-modify-write across the JS/engine boundary: harmless
    /// while the call is synchronous, a stale decision once the read resolves
    /// on a later task. The emptiness check already lived here, so the guard
    /// was duplicating engine logic in JS. Returning the verdict lets callers
    /// that need to know (OpenRaster export tracks whether any layer changed)
    /// get it from the same call that did the work, and lets callers that do
    /// not simply call it.
    ///
    /// Note it reports the ACTIVE layer only, and counts shapes as well as
    /// text — which is what the emptiness check has always done, and is
    /// strictly more accurate than the `text_annotation_count() > 0` guard it
    /// replaces.
    pub fn flatten_text_annotations(&mut self) -> bool {
        let active = self.active;
        if self.layers[active].text_annotations.is_empty()
            && self.layers[active].shape_annotations.is_empty()
        {
            return false;
        }
        self.snap("Flatten");
        let w = self.width;
        let h = self.height;
        let layer = &mut self.layers[active];
        let shapes = std::mem::take(&mut layer.shape_annotations);
        let anns = std::mem::take(&mut layer.text_annotations);
        draw_annotations_into(&mut layer.buf.data, w, h, &shapes, &anns);
        self.editing_shape_id = None;
        true
    }

    /// PNG of layer `index`'s pixels with its live shapes and text drawn in,
    /// exactly as `flatten_text_annotations` would burn them, but into a COPY:
    /// the document, its history and its redo stack are untouched. Empty when
    /// the index is out of range.
    ///
    /// For exports to formats that have no live text or shapes (PSD): the file
    /// gets what the person sees, and the open photo stays editable. The
    /// `.ora` export flattens in place instead, which adds an undo step and
    /// clears redo (docs/22-Native-PSD-Plan.md, Night 2, decision 3).
    ///
    /// Not composited and without the layer's overlay or mask, like
    /// `get_layer_png`: those travel separately.
    pub fn get_layer_png_with_annotations(&self, index: usize) -> Vec<u8> {
        let Some(layer) = self.layers.get(index) else {
            return Vec::new();
        };
        if layer.shape_annotations.is_empty() && layer.text_annotations.is_empty() {
            return crate::codec::export_png(&layer.buf);
        }
        let mut buf = layer.buf.clone();
        draw_annotations_into(
            &mut buf.data,
            self.width,
            self.height,
            &layer.shape_annotations,
            &layer.text_annotations,
        );
        crate::codec::export_png(&buf)
    }
}

/// Burn shapes and text into an RGBA plane the canvas's size: shapes first
/// (underneath the text), then the text tiles on top. The one drawing order
/// for both `flatten_text_annotations` and `get_layer_png_with_annotations`,
/// so a flattened layer and an exported one cannot come out different.
fn draw_annotations_into(
    data: &mut [u8],
    w: u32,
    h: u32,
    shapes: &[ShapeAnnotation],
    texts: &[TextAnnotation],
) {
    for s in shapes {
        render_shape_into(data, w, h, s);
    }
    for a in texts {
        transform::paste_region(
            data,
            w as i32,
            h as i32,
            a.tile_pixels.as_ref(),
            a.tile_w,
            a.tile_h,
            a.x + a.tile_offset_x,
            a.y + a.tile_offset_y,
        );
    }
}

#[cfg(test)]
mod hit_test_tests {
    //! `shape_annotation_at` — the ring rule for unfilled closed shapes
    //! (2026-08-28). Every case here has a twin in
    //! `app/src/lib/annotationHitTest.test.ts`; the #60 drift guard is what
    //! ties the two files together.
    use crate::ImageHorseTool;

    fn tool_with(kind: u8, bbox: [f64; 4], fill_kind: u8) -> (ImageHorseTool, i32) {
        let mut t = ImageHorseTool::new(200, 200);
        let [x0, y0, x1, y1] = bbox;
        let id = t.add_shape_annotation(
            kind, x0, y0, x1, y1, "#ff0000", 2.0, 0, fill_kind, "#00ff00", "#0000ff", 0, 0, 0,
        );
        (t, id as i32)
    }

    /// THE user-testing finding: a drag started inside an outlined rect used
    /// to re-select the rect instead of drawing a new shape inside it.
    #[test]
    fn unfilled_rect_interior_is_a_miss_and_its_stroke_is_a_hit() {
        // stroke 2 → pad 6; box 20..100 → ring is 14..26 and 94..106 on each axis
        let (t, id) = tool_with(0, [20.0, 20.0, 100.0, 100.0], 0);
        assert_eq!(
            t.shape_annotation_at(60.0, 60.0),
            -1,
            "dead center is empty"
        );
        assert_eq!(
            t.shape_annotation_at(30.0, 30.0),
            -1,
            "just inside the ring"
        );
        assert_eq!(t.shape_annotation_at(20.0, 60.0), id, "on the left stroke");
        assert_eq!(
            t.shape_annotation_at(15.0, 60.0),
            id,
            "outer pad still counts"
        );
        assert_eq!(
            t.shape_annotation_at(25.0, 60.0),
            id,
            "inner pad still counts"
        );
        assert_eq!(t.shape_annotation_at(100.0, 100.0), id, "corner");
        assert_eq!(t.shape_annotation_at(110.0, 60.0), -1, "outside the pad");
    }

    /// A fill IS ink — its interior must keep selecting, as in Photoshop.
    #[test]
    fn filled_rect_interior_still_hits() {
        for fill in [1u8, 2, 3] {
            let (t, id) = tool_with(0, [20.0, 20.0, 100.0, 100.0], fill);
            assert_eq!(t.shape_annotation_at(60.0, 60.0), id, "fill_kind {fill}");
        }
    }

    #[test]
    fn unfilled_circle_is_a_ring() {
        // bbox 20..120 → center (70,70), radius 50; pad 6 → ring radii 44..56
        let (t, id) = tool_with(1, [20.0, 20.0, 120.0, 120.0], 0);
        assert_eq!(t.shape_annotation_at(70.0, 70.0), -1, "center is empty");
        assert_eq!(t.shape_annotation_at(70.0, 40.0), -1, "r=30, well inside");
        assert_eq!(
            t.shape_annotation_at(70.0, 20.0),
            id,
            "on the top of the stroke"
        );
        assert_eq!(
            t.shape_annotation_at(70.0, 25.0),
            id,
            "r=45, inside the ring"
        );
        assert_eq!(t.shape_annotation_at(70.0, 15.0), id, "r=55, outer pad");
        // The bbox CORNER is outside the circle — the old bbox rule hit there.
        assert_eq!(
            t.shape_annotation_at(22.0, 22.0),
            -1,
            "bbox corner is not ink"
        );
    }

    #[test]
    fn filled_circle_interior_still_hits() {
        let (t, id) = tool_with(1, [20.0, 20.0, 120.0, 120.0], 1);
        assert_eq!(t.shape_annotation_at(70.0, 70.0), id);
    }

    /// A shape thinner than the pad has no hole: it is all ring.
    #[test]
    fn a_thin_unfilled_rect_has_no_hole() {
        let (t, id) = tool_with(0, [20.0, 20.0, 100.0, 28.0], 0); // 8 px tall, pad 6
        assert_eq!(t.shape_annotation_at(60.0, 24.0), id);
    }

    /// Hand-circle (3) follows the circle rule; pin (5) keeps its bbox — a pin
    /// is a filled disc with a label and is drawn with fill_kind 0.
    #[test]
    fn hand_circle_is_a_ring_and_a_pin_stays_a_box() {
        let (t, id) = tool_with(3, [20.0, 20.0, 120.0, 120.0], 0);
        assert_eq!(t.shape_annotation_at(70.0, 70.0), -1);
        assert_eq!(t.shape_annotation_at(70.0, 20.0), id);
        let (t, id) = tool_with(5, [20.0, 20.0, 60.0, 60.0], 0);
        assert_eq!(t.shape_annotation_at(40.0, 40.0), id);
    }

    /// Newest-first still holds: a small rect drawn INSIDE a big one wins on
    /// its own stroke, and the big one's interior no longer shadows it.
    #[test]
    fn inner_shape_is_selectable_through_the_outer_ones_interior() {
        let (mut t, outer) = tool_with(0, [10.0, 10.0, 190.0, 190.0], 0);
        let inner = t.add_shape_annotation(
            0, 60.0, 60.0, 120.0, 120.0, "#ff0000", 2.0, 0, 0, "#000", "#000", 0, 0, 0,
        ) as i32;
        assert_eq!(t.shape_annotation_at(60.0, 90.0), inner, "inner stroke");
        assert_eq!(t.shape_annotation_at(10.0, 90.0), outer, "outer stroke");
        assert_eq!(t.shape_annotation_at(40.0, 40.0), -1, "between the two");
    }
}

#[cfg(test)]
mod rotation_normalization_tests {
    use super::normalize_rotation_deg;

    /// The frontend normalizes before it calls in, so the engine's pass must be
    /// EXACTLY the identity on anything already in (-180, 180] — including the
    /// values next to ±180, where `(deg + 180) / 360` rounds up to a whole
    /// turn. A one-ulp disagreement here would be a stored angle that differs
    /// from the one the preview drew.
    #[test]
    fn it_is_the_identity_on_every_in_range_angle() {
        let edge = 180.0f64;
        let mut cases = vec![
            180.0,
            -179.5,
            0.25,
            -0.25,
            45.0,
            -90.0,
            123.456789,
            f64::from_bits(edge.to_bits() - 1),  // just under +180
            -f64::from_bits(edge.to_bits() - 1), // just over -180
            f64::MIN_POSITIVE,
        ];
        for i in 0..=720 {
            cases.push(-179.75 + i as f64 * 0.4993);
        }
        for v in cases {
            if v > -180.0 && v <= 180.0 && v != 0.0 {
                assert_eq!(normalize_rotation_deg(v).to_bits(), v.to_bits(), "{v}");
            }
        }
    }

    #[test]
    fn it_folds_turns_and_junk_into_range() {
        for (asked, want) in [
            (-180.0, 180.0f64),
            (540.0, 180.0),
            (-540.0, 180.0),
            (360.0, 0.0),
            (-0.0, 0.0),
            (190.0, -170.0),
            (-190.0, 170.0),
            (1e300, 0.0),
            (f64::NAN, 0.0),
            (f64::NEG_INFINITY, 0.0),
        ] {
            // Bits, so a -0 cannot pass for 0 — the JSON would print it.
            let got = normalize_rotation_deg(asked);
            assert_eq!(
                got.to_bits(),
                want.to_bits(),
                "{asked} -> {got}, want {want}"
            );
        }
    }
}

#[cfg(test)]
mod text_shadow_history_tests {
    //! One committed text = ONE undo step (2026-08-28). `commitText` calls
    //! `set_text_shadow` after every `add_text_annotation` with the panel's
    //! values; with the shadow off that must not cost a history entry.
    use crate::ImageHorseTool;

    fn fresh_text(t: &mut ImageHorseTool) -> u32 {
        t.add_text_annotation(
            "hi", 24.0, 255, 255, 255, false, 10, 10, 0.0, 0, 0, 0, 0, 0, 0, 0, 0, "",
        )
    }

    /// THE probe finding: a fresh commit with the shadow OFF but the panel's
    /// dormant defaults (60% alpha, 2 px offset, blur) used to snap a second
    /// "Text Shadow" entry. Labels are asserted, not just the count, so a
    /// future second snap with a different label is still caught.
    #[test]
    fn off_to_off_with_different_dormant_params_is_not_a_history_step() {
        let mut t = ImageHorseTool::new(64, 64);
        let id = fresh_text(&mut t);
        assert_eq!(t.undo_count(), 1, "Add Text is one step");
        assert!(t.set_text_shadow(id, false, false, "#000000", 153, 2, 2, 4));
        assert_eq!(t.undo_count(), 1, "an invisible shadow must not add a step");
        assert!(
            !t.history_labels().contains("Text Shadow"),
            "no phantom label: {}",
            t.history_labels()
        );
    }

    /// Turning it ON is a real, visible change and stays undoable on its own;
    /// turning it back OFF likewise.
    #[test]
    fn on_and_off_transitions_still_snap() {
        let mut t = ImageHorseTool::new(64, 64);
        let id = fresh_text(&mut t);
        assert!(t.set_text_shadow(id, true, false, "#000000", 153, 2, 2, 4));
        assert_eq!(t.undo_count(), 2, "off → on snaps");
        assert!(t.set_text_shadow(id, true, false, "#000000", 153, 2, 2, 4));
        assert_eq!(t.undo_count(), 2, "on → same on is a no-op");
        assert!(t.set_text_shadow(id, true, false, "#ff0000", 153, 2, 2, 4));
        assert_eq!(
            t.undo_count(),
            3,
            "a visible color change on a live shadow snaps"
        );
        assert!(t.set_text_shadow(id, false, false, "#ff0000", 153, 2, 2, 4));
        assert_eq!(t.undo_count(), 4, "on → off snaps");
    }
}

#[cfg(test)]
mod rotation_outline_tests {
    //! A rotated outline IS the outline through its rotated corners: crisp
    //! edges, exactly the pixels a polygon through those points gets.
    //!
    //! These two lived in `tests/shape_rotation.rs` and drew the expected
    //! polygon through `add_polyline_annotation`. Master deleted that export as
    //! dead (#247), and the `drawing` module is private, so an integration
    //! test has no way left to draw a polyline. In the crate it can call
    //! `drawing::draw_polyline` itself, which is the function the annotation
    //! renderer uses for kind 6 — same pixels, nothing added to the wasm
    //! surface.
    use crate::ImageHorseTool;

    const W: u32 = 96;
    const H: u32 = 80;

    fn white_tool() -> ImageHorseTool {
        let mut t = ImageHorseTool::new(W, H);
        t.load_image(&vec![255u8; (W * H * 4) as usize]);
        t
    }

    /// The house style every rotation fixture uses: red stroke 3, no fill.
    fn add(t: &mut ImageHorseTool, kind: u8, bbox: (f64, f64, f64, f64), rot: f64) -> u32 {
        let (x0, y0, x1, y1) = bbox;
        t.add_shape_annotation_full(
            kind,
            x0,
            y0,
            x1,
            y1,
            "#e02020",
            3.0,
            0,
            0,
            "#2040e0",
            "#20e040",
            0,
            8,
            0,
            0,
            rot,
            &[],
        )
    }

    /// The engine's rotation, spelled the way the contract spells it (and the
    /// way `drawing::Rotation` computes it), so the doubles come out identical.
    fn rotate(p: (f64, f64), deg: f64, c: (f64, f64)) -> (f64, f64) {
        let t = deg * std::f64::consts::PI / 180.0;
        let (cos, sin) = (t.cos(), t.sin());
        let (dx, dy) = (p.0 - c.0, p.1 - c.1);
        (c.0 + dx * cos - dy * sin, c.1 + dx * sin + dy * cos)
    }

    /// Draw `pts` as a pen polyline in the house stroke on a white page.
    fn polyline_pixels(pts: &[(f64, f64)]) -> Vec<u8> {
        let mut buf = vec![255u8; (W * H * 4) as usize];
        crate::drawing::draw_polyline(&mut buf, W, H, pts, [0xe0, 0x20, 0x20, 255], 3.0);
        buf
    }

    #[test]
    fn a_rotated_rect_is_exactly_the_polygon_through_its_rotated_corners() {
        let (x0, y0, x1, y1) = (24.0, 20.0, 72.0, 52.0);
        let c = ((x0 + x1) / 2.0, (y0 + y1) / 2.0);
        for deg in [30.0, -65.0, 90.0, 180.0] {
            let mut t = white_tool();
            add(&mut t, 0, (x0, y0, x1, y1), deg);
            let rotated = t.get_image_data();

            let corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)];
            let pts: Vec<_> = corners.iter().map(|&p| rotate(p, deg, c)).collect();
            assert!(
                rotated == polyline_pixels(&pts),
                "{deg}°: the rotated rect's pixels differ from the polygon through its rotated corners"
            );
        }
    }

    #[test]
    fn a_rotated_line_turns_about_its_midpoint() {
        let (a, b) = ((20.0, 40.0), (76.0, 40.0));
        let c = (48.0, 40.0);
        let mut t = white_tool();
        add(&mut t, 2, (a.0, a.1, b.0, b.1), 90.0);
        let pts = [rotate(a, 90.0, c), rotate(b, 90.0, c)];
        assert!(t.get_image_data() == polyline_pixels(&pts));
    }
}

#[cfg(test)]
mod diagram_shape_tests {
    //! The diagram shapes (11..=40) ride every existing shape route: stroke,
    //! fill, rotation and the unfilled-outline hit rule.
    use crate::ImageHorseTool;

    const W: u32 = 120;
    const H: u32 = 120;

    fn tool(kind: u8, fill_kind: u8, rot: f64) -> (ImageHorseTool, i32) {
        let mut t = ImageHorseTool::new(W, H);
        t.load_image(&vec![255u8; (W * H * 4) as usize]);
        let id = t.add_shape_annotation_full(
            kind,
            20.0,
            20.0,
            100.0,
            100.0,
            "#e02020",
            3.0,
            0,
            fill_kind,
            "#2040e0",
            "#20e040",
            0,
            8,
            0,
            0,
            rot,
            &[],
        );
        (t, id as i32)
    }

    fn px(t: &ImageHorseTool, x: u32, y: u32) -> [u8; 4] {
        let d = t.get_image_data();
        let i = ((y * W + x) * 4) as usize;
        [d[i], d[i + 1], d[i + 2], d[i + 3]]
    }

    #[test]
    fn every_diagram_kind_draws_ink() {
        for kind in 11..=40u8 {
            let (t, id) = tool(kind, 0, 0.0);
            assert!(id >= 0, "kind {kind} was refused");
            let red = t
                .get_image_data()
                .chunks(4)
                .filter(|p| p[0] > 200 && p[1] < 80 && p[2] < 80)
                .count();
            assert!(red > 100, "kind {kind} drew {red} red pixels");
        }
    }

    #[test]
    fn a_filled_diagram_shape_fills_inside_its_outline_only() {
        // Merge (25): a triangle point down. Its center fills; the top corners
        // of the box are inside; the bottom corners are outside.
        let (t, _) = tool(25, 1, 0.0);
        assert_eq!(
            px(&t, 60, 45),
            [0x20, 0x40, 0xe0, 255],
            "interior is filled"
        );
        assert_eq!(px(&t, 24, 95), [255, 255, 255, 255], "outside the outline");
    }

    #[test]
    fn an_unfilled_diagram_shape_selects_on_its_outline_only() {
        // Database (19): its outline runs down x = 20; its middle is empty.
        let (t, id) = tool(19, 0, 0.0);
        assert_eq!(t.shape_annotation_at(20.0, 60.0), id, "on the outline");
        assert_eq!(t.shape_annotation_at(60.0, 60.0), -1, "empty middle");
        let (t, id) = tool(19, 1, 0.0);
        assert_eq!(t.shape_annotation_at(60.0, 60.0), id, "a fill is ink");
    }

    #[test]
    fn a_turned_diagram_shape_turns_its_hit_test_too() {
        // Block arrow (36) turned 90°: its tip moves from the right edge
        // (100, 60) to the bottom (60, 100), and the empty corner of its box
        // at (30, 20) — far from the shaft — turns to (100, 30).
        let (t, id) = tool(36, 0, 90.0);
        assert_eq!(t.shape_annotation_at(60.0, 100.0), id);
        assert_eq!(t.shape_annotation_at(100.0, 30.0), -1);
        let (t, _) = tool(36, 0, 0.0);
        assert_eq!(t.shape_annotation_at(30.0, 20.0), -1);
    }
}

#[cfg(test)]
mod text_stroke_history_tests {
    use crate::ImageHorseTool;

    #[test]
    fn an_outline_is_one_undoable_step_and_off_to_off_is_free() {
        let mut t = ImageHorseTool::new(64, 64);
        let id = t.add_text_annotation(
            "hi", 24.0, 255, 255, 255, false, 10, 10, 0.0, 0, 0, 0, 0, 0, 0, 0, 0, "",
        );
        assert_eq!(t.undo_count(), 1);
        // Off with a different dormant color: invisible, so not a step.
        assert!(t.set_text_stroke(id, 0, "#ff0000", 255));
        assert_eq!(t.undo_count(), 1);
        assert!(t.set_text_stroke(id, 3, "#ff0000", 255));
        assert_eq!(t.undo_count(), 2);
        assert!(t.history_labels().contains("Text Stroke"));
        assert!(t.get_text_annotations().contains("\"stroke_width\":3"));
        assert!(!t.set_text_stroke(999, 3, "#ff0000", 255), "unknown id");
    }
    #[test]
    fn a_box_border_is_one_undoable_step_survives_edits_and_reads_back() {
        let mut t = ImageHorseTool::new(64, 64);
        let id = t.add_text_annotation(
            "OK", 24.0, 0, 160, 0, true, 10, 10, -5.0, 1, 0, 160, 0, 0, 8, 0, 0, "",
        );
        assert_eq!(t.undo_count(), 1);
        // Off with a dormant color: invisible, so not a step.
        assert!(t.set_text_border(id, 0, "#00a000", 255));
        assert_eq!(t.undo_count(), 1);
        assert!(t.set_text_border(id, 3, "#00a000", 255));
        assert_eq!(t.undo_count(), 2);
        assert!(t.history_labels().contains("Text Border"));
        // The same border again is free.
        assert!(t.set_text_border(id, 3, "#00a000", 255));
        assert_eq!(t.undo_count(), 2);
        let json = t.get_text_annotations();
        assert!(json.contains("\"border_width\":3"), "{json}");
        assert!(json.contains("\"border_g\":160"), "{json}");
        // Retyping keeps it: an edit does not take the border away.
        assert!(t.update_text_annotation(
            id, "PAID", 24.0, 0, 160, 0, true, 10, 10, -5.0, 1, 0, 160, 0, 0, 8, 0, 0,
        ));
        assert!(t.get_text_annotations().contains("\"border_width\":3"));
        // Undo takes the border off again (back to before the edit, then the border).
        t.undo();
        t.undo();
        assert!(t.get_text_annotations().contains("\"border_width\":0"));
        assert!(!t.set_text_border(999, 3, "#ff0000", 255), "unknown id");
    }
}

#[cfg(test)]
mod annotated_layer_read_tests {
    //! `get_layer_png_with_annotations`: what PSD export reads instead of
    //! flattening in place (docs/22-Native-PSD-Plan.md, Night 2).
    use crate::codec::decode_png;
    use crate::ImageHorseTool;

    fn with_shape() -> ImageHorseTool {
        let mut t = ImageHorseTool::new(40, 30);
        t.load_image(&[90u8; 40 * 30 * 4]);
        t.add_shape_annotation(
            0, 5.0, 5.0, 30.0, 20.0, "#ff0000", 3.0, 0, 1, "#00ff00", "#0000ff", 0, 0, 0,
        );
        t
    }

    #[test]
    fn reads_exactly_what_a_flatten_would_burn_in() {
        let mut t = with_shape();
        let i = t.active;
        let read = decode_png(&t.get_layer_png_with_annotations(i)).unwrap().0; // allow: rust-panic
        let raw = decode_png(&t.get_layer_png(i)).unwrap().0; // allow: rust-panic
        assert_ne!(read, raw, "the shape is drawn into the read");
        assert!(t.flatten_text_annotations());
        let flat = decode_png(&t.get_layer_png(i)).unwrap().0; // allow: rust-panic
        assert_eq!(read, flat, "the same pixels as burning it in");
    }

    #[test]
    fn leaves_the_document_and_its_history_alone() {
        let mut t = with_shape();
        // One step to redo, so a read that snapped would visibly clear it.
        t.add_shape_annotation(
            1, 2.0, 2.0, 12.0, 12.0, "#0000ff", 2.0, 0, 0, "#000000", "#000000", 0, 0, 0,
        );
        t.undo();
        let i = t.active;
        let (undo, redo) = (t.undo_count(), t.redo_count());
        let shapes = t.get_layer_shape_annotations(i);
        let raw = t.get_layer_png(i);
        let _ = t.get_layer_png_with_annotations(i);
        assert_eq!((t.undo_count(), t.redo_count()), (undo, redo));
        assert!(redo > 0);
        assert_eq!(
            t.get_layer_shape_annotations(i),
            shapes,
            "the shape is still live"
        );
        assert_eq!(
            t.get_layer_png(i),
            raw,
            "the layer's own pixels are untouched"
        );
    }

    #[test]
    fn a_layer_with_nothing_live_reads_as_its_own_pixels() {
        let t = ImageHorseTool::new(8, 8);
        assert_eq!(t.get_layer_png_with_annotations(0), t.get_layer_png(0));
        assert!(t.get_layer_png_with_annotations(99).is_empty());
    }

    #[test]
    fn the_merged_read_draws_the_shape_being_edited_and_leaves_it_selected() {
        // A layered export writes the layers with every shape drawn in, so its
        // merged picture must show the one being edited too, which the
        // on-screen composite leaves to the live overlay.
        let mut t = with_shape();
        let id = t.layers[t.active].shape_annotations[0].id;
        let all = t.export_png_with_annotations();
        t.set_editing_shape(id as i32);
        assert_ne!(
            t.export_png(),
            all,
            "the screen composite skips the edited shape"
        );
        assert_eq!(
            t.export_png_with_annotations(),
            all,
            "the merged read does not"
        );
        assert_eq!(
            t.editing_shape_id,
            Some(id),
            "and the shape is still being edited"
        );
    }

    #[test]
    fn an_overlay_restored_by_index_takes_no_history_step() {
        let mut t = ImageHorseTool::new(8, 8);
        let undo = t.undo_count();
        assert!(t.restore_layer_color_overlay(0, 0, 128, 255, 0.3));
        let id = t.layers[0].id;
        assert!(t.has_layer_color_overlay(id));
        assert_eq!(t.undo_count(), undo, "a restore, not an edit");
        assert!(
            !t.restore_layer_color_overlay(5, 0, 0, 0, 1.0),
            "out of range: nothing changes"
        );
    }
}
