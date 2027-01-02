//! Layer stack: the `Layer` type, the composite/render pipeline, and the layer
//! CRUD / mask / merge impl block. Split out of `lib.rs`; behavior is unchanged.

use crate::annotations::{
    annotations_to_json, build_text_annotation, render_shape_into, shapes_to_json, ShapeAnnotation,
    TextAnnotation,
};
use crate::core::ImageBuffer;
use crate::utils::{json_escape, sane_opacity};
use crate::ImageHorseTool;
use crate::PastePreview;
use crate::{codec, transform};
use wasm_bindgen::prelude::*;

/// What a layer *is* to the document — the answer to "is this the Canvas?".
///
/// This is an explicit flag, set at creation and carried with the layer,
/// because the alternative (matching `name == "Background"`) is a bug waiting
/// to happen: the name is user-editable, and the engine has historically used
/// "Background" for BOTH the artboard fill (`load_image_artboard`) and the
/// photo itself (`load_image`). One rename — or one artboard-off document with
/// a pasted layer — and a name match reads the wrong layer. See ADR-016's
/// pre-mortem.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum LayerKind {
    /// The artboard fill at the bottom of the stack (ADR-016). A layer to the
    /// user — visible in the Layers panel, toggleable, movable — but DOCUMENT
    /// METADATA to the op log, which counts only `Content` layers. This is what
    /// lets a default (Canvas + Photo) document read as ONE pixel layer and
    /// stay in op-log scope.
    Canvas,
    /// Real pixel content: the photo, pastes, added layers. The default.
    Content,
}

/// A non-destructive Photoshop-style **Color Overlay** layer style: a solid
/// color laid over the layer's own pixels at composite time, clipped to the
/// layer's existing alpha so it tints what is there rather than filling the
/// frame.
///
/// Normal blend only (Photoshop's default for this effect). `opacity` is
/// 0.0..=1.0; the layer's alpha is never changed, so a fully-opaque overlay
/// recolors the layer and leaves its silhouette exactly as it was.
///
/// `Copy` because it is four small scalars — snapshots and `Layer::clone`
/// carry it for free, which is what makes undo/redo reverse it.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct ColorOverlay {
    pub r: u8,
    pub g: u8,
    pub b: u8,
    /// 0.0..=1.0. Zero is a no-op, not an error — the UI slider can reach it.
    pub opacity: f64,
}

/// A single Photoshop-style layer: an independent RGBA pixel buffer plus its
/// own live (non-destructive) text and shape annotations. Layers share the
/// canvas dimensions held on `ImageHorseTool`. The display canvas is the
/// composite of every visible layer, bottom → top, each blended source-over
/// scaled by `opacity`.
///
/// `Clone` is derived so each history snapshot can carry an independent copy of
/// the whole stack (undo/redo restores layer structure, pixels and overlays) —
/// `kind` rides along, so undo can't launder a Canvas into content.
#[derive(Clone)]
pub struct Layer {
    pub id: u32,
    pub name: String,
    /// Canvas or Content — see [`LayerKind`]. Never inferred from `name`.
    pub kind: LayerKind,
    pub visible: bool,
    pub opacity: f64, // 0.0..=1.0
    pub buf: ImageBuffer,
    /// Optional non-destructive layer mask — one grayscale byte per pixel
    /// (255 = fully revealed, 0 = fully hidden), same w×h as the canvas. It
    /// scales the layer's alpha at composite time (see `render_layer`) without
    /// touching `buf`, so masking is fully reversible until "Apply Mask" bakes
    /// it in. `None` when the layer has no mask.
    pub mask: Option<Vec<u8>>,
    /// Optional non-destructive color overlay (see [`ColorOverlay`]). Applied
    /// in `render_layer` AFTER the shape/text overlays and BEFORE the mask —
    /// the Photoshop order, where a layer style tints the whole styled layer
    /// and the mask then hides the styled result. `None` when unset.
    pub overlay: Option<ColorOverlay>,
    pub text_annotations: Vec<TextAnnotation>,
    pub shape_annotations: Vec<ShapeAnnotation>,
}

impl Layer {
    /// This layer with an empty pixel buffer of the same size: everything but
    /// the pixels, for a history step that holds them elsewhere (a packed
    /// restored step, `history::Snapshot::pack`). The mask and the overlays
    /// come along.
    pub(crate) fn clone_without_pixels(&self) -> Layer {
        Layer {
            id: self.id,
            name: self.name.clone(),
            kind: self.kind,
            visible: self.visible,
            opacity: self.opacity,
            buf: crate::ImageBuffer {
                width: self.buf.width,
                height: self.buf.height,
                data: Vec::new(),
            },
            mask: self.mask.clone(),
            overlay: self.overlay,
            text_annotations: self.text_annotations.clone(),
            shape_annotations: self.shape_annotations.clone(),
        }
    }

    /// A new `Content` layer — the default for everything the user creates.
    /// The Canvas fill is built with [`Layer::new_canvas`].
    pub(crate) fn new(id: u32, name: String, width: u32, height: u32) -> Self {
        Layer {
            id,
            name,
            kind: LayerKind::Content,
            visible: true,
            opacity: 1.0,
            buf: ImageBuffer::new(width, height),
            mask: None,
            overlay: None,
            text_annotations: Vec::new(),
            shape_annotations: Vec::new(),
        }
    }

    /// The single flattened `Content` layer a restored op-log snapshot is made
    /// of: id 1, named "Background", fully visible and opaque, carrying `data`
    /// verbatim, with no mask, no color overlay and no live annotations.
    ///
    /// Both `inject_undo_snapshot` and `inject_redo_snapshot` built this by
    /// hand, identically. Naming it means a new `Layer` field is set in ONE
    /// place instead of two — which is how it earned its keep: adding
    /// `overlay` broke both copies at once.
    ///
    /// "Background" here means the PHOTO, not the artboard fill — a restored
    /// snapshot is a flattened single plane, so `Content` is correct and
    /// `Canvas` would hand the op log the wrong content plane (ADR-016).
    pub(crate) fn from_snapshot_pixels(data: &[u8], w: u32, h: u32) -> Self {
        Layer {
            id: 1,
            name: "Background".to_string(),
            kind: LayerKind::Content,
            visible: true,
            opacity: 1.0,
            buf: ImageBuffer {
                width: w,
                height: h,
                data: data.to_vec(),
            },
            mask: None,
            overlay: None,
            text_annotations: Vec::new(),
            shape_annotations: Vec::new(),
        }
    }

    /// The artboard fill (ADR-016) — `LayerKind::Canvas`, named "Canvas".
    /// Only `load_image_artboard` / `set_artboard_border` build one.
    pub(crate) fn new_canvas(id: u32, width: u32, height: u32) -> Self {
        Layer {
            kind: LayerKind::Canvas,
            ..Layer::new(id, CANVAS_LAYER_NAME.to_string(), width, height)
        }
    }

    /// Is this the artboard fill?
    pub(crate) fn is_canvas(&self) -> bool {
        self.kind == LayerKind::Canvas
    }

    /// True when every pixel is byte-identical — what an artboard fill is by
    /// construction (`load_image_artboard` / `set_artboard_border` write one
    /// RGBA value across the whole buffer, or leave it zeroed when `bg_a == 0`)
    /// and what a photo essentially never is. Used ONLY at the legacy-restore
    /// boundary, where documents predate `kind` and the name alone can't be
    /// trusted (ADR-016 step 6).
    pub(crate) fn is_uniform_fill(&self) -> bool {
        let data = &self.buf.data;
        let Some(first) = data.get(0..4) else {
            return false;
        };
        data.chunks_exact(4).all(|px| px == first)
    }
}

/// The artboard fill's layer name. "Canvas" means exactly one thing (ADR-016);
/// "Background" now always means CONTENT (the photo of a `load_image` document,
/// a flattened stack, a restored snapshot).
pub(crate) const CANVAS_LAYER_NAME: &str = "Canvas";
/// Tint `rgba` in place with a [`ColorOverlay`] — Photoshop's Color Overlay at
/// Normal blend. Pure per-channel lerp toward the overlay color, weighted by
/// `opacity`; the alpha byte is never touched, so the layer keeps its exact
/// silhouette.
///
/// Fully-transparent pixels are skipped rather than tinted. Their RGB is
/// invisible either way, but writing color into them bleeds a halo the moment
/// anything downsamples the buffer (export, thumbnail, layer resize).
///
/// Shared by `render_layer` (the live, non-destructive path) and the two bake
/// paths (`apply_layer_color_overlay`, `merge_down`) so a baked overlay is
/// byte-identical to the one that was on screen.
pub(crate) fn apply_color_overlay(rgba: &mut [u8], ov: ColorOverlay) {
    let o = ov.opacity.clamp(0.0, 1.0);
    if o <= 0.0 {
        return;
    }
    // 0..=255 weight applied once up front — the inner loop stays integer-only,
    // matching `blend_over`'s convention (no f64 per channel per pixel).
    let ow = (o * 255.0).round() as u32;
    let inv = 255 - ow;
    let src = [ov.r as u32 * ow, ov.g as u32 * ow, ov.b as u32 * ow];
    for px in rgba.chunks_exact_mut(4) {
        if px[3] == 0 {
            continue;
        }
        for c in 0..3 {
            px[c] = ((px[c] as u32 * inv + src[c] + 127) / 255) as u8;
        }
    }
}

/// Render one layer (its pixels with shapes + text overlays composited on top)
/// into a fresh RGBA buffer of `w×h`. The shape being edited (if any) is
/// skipped so the JS overlay preview is the only thing drawn for it.
pub(crate) fn render_layer(
    layer: &Layer,
    w: u32,
    h: u32,
    editing_shape_id: Option<u32>,
    editing_text_id: Option<u32>,
) -> Vec<u8> {
    let mut out = layer.buf.data.clone();
    let wi = w as i32;
    let hi = h as i32;
    // Shapes underneath.
    for s in &layer.shape_annotations {
        if editing_shape_id == Some(s.id) {
            continue;
        }
        render_shape_into(&mut out, w, h, s);
    }
    // Text on top.
    for a in &layer.text_annotations {
        if editing_text_id == Some(a.id) {
            continue;
        }
        crate::transform::paste_region(
            &mut out,
            wi,
            hi,
            a.tile_pixels.as_ref(),
            a.tile_w,
            a.tile_h,
            a.x + a.tile_offset_x,
            a.y + a.tile_offset_y,
        );
    }
    // Color overlay BEFORE the mask: a layer style tints the styled layer
    // (pixels + shapes + text), and the mask then hides the styled result —
    // Photoshop's order. Clipped to the layer's own alpha, so it recolors
    // what is there instead of flooding the frame.
    if let Some(ov) = layer.overlay {
        apply_color_overlay(&mut out, ov);
    }
    // Layer mask LAST: scale the whole layer's alpha (pixels + overlays) by the
    // grayscale mask, so a mask hides the layer's entire contribution. Applied
    // here means every composite/export/thumbnail/flatten path honours it for
    // free. Only the alpha byte is touched; RGB is left intact.
    if let Some(mask) = &layer.mask {
        if mask.len() == (w as usize) * (h as usize) {
            for (i, &m) in mask.iter().enumerate() {
                let a = i * 4 + 3;
                if a < out.len() {
                    out[a] = ((out[a] as u16 * m as u16 + 127) / 255) as u8;
                }
            }
        }
    }
    out
}

/// Blend `src` (RGBA, same `w×h` as `dst`) over `dst` source-over, with the
/// source alpha pre-scaled by `opacity` (0.0..=1.0).
pub(crate) fn blend_over(dst: &mut [u8], src: &[u8], opacity: f64) {
    let op = opacity.clamp(0.0, 1.0);
    if op <= 0.0 {
        return;
    }
    // Layer opacity as a 0..=255 integer multiplier, applied once up front so the
    // per-pixel inner loop is pure integer source-over (same trick as
    // drawing::blend_pixel — no f32 / ÷255.0 per channel per pixel).
    let op255 = (op * 255.0).round() as u32;
    let n = dst.len().min(src.len());
    let mut i = 0;
    while i + 3 < n {
        let sa = ((src[i + 3] as u32 * op255 + 127) / 255).min(255);
        if sa > 0 {
            let da = dst[i + 3] as u32;
            let dst_w = da * (255 - sa);
            let out_a_hi = sa * 255 + dst_w; // out_a ×255 — no intermediate rounding
            if out_a_hi > 0 {
                let half = out_a_hi / 2;
                for c in 0..3 {
                    let num = src[i + c] as u32 * sa * 255 + dst[i + c] as u32 * dst_w;
                    dst[i + c] = ((num + half) / out_a_hi) as u8;
                }
            }
            dst[i + 3] = ((out_a_hi + 127) / 255) as u8;
        }
        i += 4;
    }
}

/// True if `layer` has no live overlays (so its composite is just its pixels).
pub(crate) fn layer_has_no_overlays(layer: &Layer) -> bool {
    layer.text_annotations.is_empty() && layer.shape_annotations.is_empty()
}

/// The index of the one layer whose pixels ARE the composite, byte for byte:
/// the only visible layer, opaque (opacity ≥ 0.999), with no mask, no Color
/// Overlay, no texts or shapes, and a buffer of the canvas's size. The
/// compositor's straight-copy fast path, and the history pack's test for a
/// composite it can share instead of encoding (`PackedLayers::of`), so the
/// two can never disagree. `n` is the canvas's RGBA byte length.
pub(crate) fn layer_that_is_the_composite(layers: &[Layer], n: usize) -> Option<usize> {
    let mut visible = layers.iter().enumerate().filter(|(_, l)| l.visible);
    match (visible.next(), visible.next()) {
        // A masked or color-overlaid layer isn't a straight copy — it must go
        // through render_layer so the mask scales its alpha and the overlay
        // tints it. (Missing the overlay guard would make the style invisible
        // on exactly the common single-layer document.)
        (Some((i, only)), None)
            if only.opacity >= 0.999
                && only.mask.is_none()
                && only.overlay.is_none()
                && layer_has_no_overlays(only)
                && only.buf.data.len() == n =>
        {
            Some(i)
        }
        _ => None,
    }
}

/// Composite an entire layer stack into `out` (reused across frames to avoid a
/// per-flush allocation), bottom → top. Hidden layers are skipped; each visible
/// layer is blended source-over scaled by its opacity. Includes a fast path for
/// the common single-visible-opaque-layer-with-no-overlays case (a straight
/// copy — what the old zero-copy blit did).
pub(crate) fn composite_layers_into(
    out: &mut Vec<u8>,
    layers: &[Layer],
    w: u32,
    h: u32,
    editing_shape_id: Option<u32>,
    editing_text_id: Option<u32>,
    // Live Move-tool preview: (active_index, dx, dy). When set, that layer's
    // rendered pixels are shifted by (dx, dy) before blending — non-destructive,
    // operating on the temporary render only.
    move_preview: Option<(usize, i32, i32)>,
    // Layer-resize preview: the layer at this index is skipped entirely — its
    // own (still-unmodified) pixels would otherwise double up with the scaled
    // copy `recomposite` overlays on top via `paste_preview`. `None` outside a
    // "Resize Layer" drag.
    hide_layer: Option<usize>,
) {
    let n = (w as usize) * (h as usize) * 4;
    if out.len() != n {
        out.clear();
        out.resize(n, 0);
    }

    // Fast path: exactly one visible, fully-opaque layer with no overlays →
    // copy its pixels straight in. Avoids the zero-fill + per-pixel blend that
    // would otherwise run on every paint/stamp dab. Skipped during a move
    // preview (so the shift actually applies) or a layer-resize preview (so
    // the hidden layer doesn't show through).
    if move_preview.is_none() && hide_layer.is_none() {
        if let Some(i) = layer_that_is_the_composite(layers, n) {
            out.copy_from_slice(&layers[i].buf.data);
            return;
        }
        let mut visible = layers.iter().filter(|l| l.visible);
        if let (Some(only), None) = (visible.next(), visible.next()) {
            // Live shapes used to force a full source-over blend over an empty
            // output even when every source pixel is opaque. On a 12 MP photo
            // that costs more than the pin/path itself. Keep translucent,
            // styled and masked layers on the generic path; an opaque overlay
            // rendered on opaque pixels is still opaque, so copying is exact.
            if only.opacity == 1.0
                && only.mask.is_none()
                && only.overlay.is_none()
                && only.buf.data.len() == n
                && only.buf.data.chunks_exact(4).all(|px| px[3] == 255)
            {
                out.copy_from_slice(&render_layer(only, w, h, editing_shape_id, editing_text_id));
                return;
            }
        }
    }

    out.iter_mut().for_each(|b| *b = 0);
    for (idx, layer) in layers.iter().enumerate() {
        if !layer.visible || hide_layer == Some(idx) {
            continue;
        }
        let mut rendered = render_layer(layer, w, h, editing_shape_id, editing_text_id);
        if let Some((active_idx, dx, dy)) = move_preview {
            if idx == active_idx && (dx != 0 || dy != 0) {
                rendered = crate::transform::translate(&rendered, w as i32, h as i32, dx, dy);
            }
        }
        blend_over(out, &rendered, layer.opacity);
    }
}

/// Allocating variant — composite a stack into a fresh buffer. Used by export /
/// thumbnail / snapshot-PNG paths that aren't on the per-frame hot path.
pub(crate) fn composite_layers(
    layers: &[Layer],
    w: u32,
    h: u32,
    editing_shape_id: Option<u32>,
    editing_text_id: Option<u32>,
) -> Vec<u8> {
    let mut out = Vec::new();
    composite_layers_into(
        &mut out,
        layers,
        w,
        h,
        editing_shape_id,
        editing_text_id,
        None,
        None,
    );
    out
}

/// Build the cached tile (rotated if needed) for an annotation's current
/// text / font / color / rotation, optionally including a filled
/// background (rect or speech bubble). Returns (pixels, w, h, off_x, off_y).
/// `off_x/off_y` are the offsets of the rotated bounding box relative to
/// the unrotated top-left (x,y) so that rotation pivots around the center
/// of the unrotated tile.
///
/// `background_kind`: 0 = none, 1 = filled rounded rect, 2 = rounded rect
/// with a small triangular tail.
/// Paint a soft drop shadow into `tile` from the given silhouette(s): an
/// optional box coverage mask and/or an optional text-alpha source. The union is
/// offset by (dx,dy), blurred twice (≈ Gaussian), and composited as the shadow
/// color — call it BEFORE drawing the box/text so it sits behind them.
#[allow(clippy::too_many_arguments)]
pub(crate) fn composite_drop_shadow(
    tile: &mut [u8],
    tile_w: u32,
    tile_h: u32,
    box_cov: Option<&[f32]>,
    text_src: Option<(&[u8], u32, u32, i32, i32)>, // pixels, w, h, paste_x, paste_y
    dx: i32,
    dy: i32,
    blur: u32,
    sr: u8,
    sg: u8,
    sb: u8,
    sa: u8,
) {
    if sa == 0 {
        return;
    }
    let n = (tile_w * tile_h) as usize;
    let mut mask = vec![0f32; n];
    if let Some(cov) = box_cov {
        for (m, c) in mask.iter_mut().zip(cov.iter()) {
            *m = m.max(*c);
        }
    }
    if let Some((px, sw, sh, ox, oy)) = text_src {
        for yy in 0..sh as i32 {
            for xx in 0..sw as i32 {
                let a = px[((yy * sw as i32 + xx) * 4 + 3) as usize];
                if a == 0 {
                    continue;
                }
                let tx = ox + xx;
                let ty = oy + yy;
                if tx >= 0 && ty >= 0 && (tx as u32) < tile_w && (ty as u32) < tile_h {
                    let i = (ty as u32 * tile_w + tx as u32) as usize;
                    mask[i] = mask[i].max(a as f32 / 255.0);
                }
            }
        }
    }
    // Offset by (dx,dy): sample the source at the inverse offset.
    let mut shifted = vec![0f32; n];
    for ty in 0..tile_h as i32 {
        for tx in 0..tile_w as i32 {
            let sx = tx - dx;
            let sy = ty - dy;
            if sx >= 0 && sy >= 0 && (sx as u32) < tile_w && (sy as u32) < tile_h {
                shifted[(ty as u32 * tile_w + tx as u32) as usize] =
                    mask[(sy as u32 * tile_w + sx as u32) as usize];
            }
        }
    }
    if blur > 0 {
        crate::drawing::box_blur_f32(&mut shifted, tile_w, tile_h, blur);
        crate::drawing::box_blur_f32(&mut shifted, tile_w, tile_h, blur);
    }
    crate::drawing::blend_coverage(tile, &shifted, sr, sg, sb, sa);
}

/// Speech-bubble tail geometry (`background_kind == 2`). SSOT for these
/// numbers: the tile builder below, `tail_margin`, and (via the
/// `text_ink_offset_bg` export) the JS overlay's anchor mapping all flow
/// from here — never hardcode them JS-side.
const TAIL_LEN: f64 = 46.0; // how far the apex sticks out past the rect edge
const TAIL_HALF: f64 = 16.0; // half-width of the tail base

/// Uniform margin reserved on EVERY side of a bubble tile so the tail fits
/// at any angle — the apex lands inside the margin no matter the direction.
/// 0 for plain text and plain rects.
pub(crate) fn tail_margin(background_kind: u8) -> u32 {
    if background_kind == 2 {
        (TAIL_LEN.ceil() as u32) + (TAIL_HALF.ceil() as u32)
    } else {
        0
    }
}

#[allow(clippy::too_many_arguments)]
pub(crate) fn build_annotation_tile(
    text: &str,
    font_size: f32,
    // Minimum BOX height in px; 0 = size the box to the text, which is what
    // every annotation written before v8.41 means. When it exceeds the
    // rendered text's own height the block is grown and the text centered in it
    // (`text::grow_to_box_height_aligned`) BEFORE anything else looks at the
    // dimensions — so the background rect, the bubble tail, the shadow and the
    // rotation bounds all follow the box for free, with no second place to
    // keep in step.
    box_height: u32,
    r: u8,
    g: u8,
    b: u8,
    bold: bool,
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
    // Which typeface to rasterise with; "" is the embedded Liberation Sans and
    // what every annotation written before v8.76 means. See `crate::fonts`.
    font_id: &str,
    // Outline around the glyphs; `TextStroke::default()` = none.
    stroke: crate::annotations::TextStroke,
    // Where each line sits in the box (v16, ADR-104): 0 left, 1 center,
    // 2 right; and the BOX width it aligns in (`wrap_width`, 0 = none, align
    // against the widest line). Appended for the same reason as `font_id`.
    align: u8,
    box_w: u32,
    // The border around the BOX (v17, ADR-109); `TextBorder::default()` =
    // none. Drawn only on the background path: with no box there is nothing
    // to go around. Appended for the same reason as `font_id`.
    border: crate::annotations::TextBorder,
    // The glyph fill's alpha (v18); 255 = opaque, every older text. Applied
    // once to the finished glyph coverage, never per glyph. Appended for the
    // same reason as `font_id`.
    text_a: u8,
) -> (Vec<u8>, u32, u32, i32, i32) {
    // `align` is a 3×3 cell (ADR-104): the column places each line, the row
    // places the block in a box taller than the text.
    let rendered = crate::text::grow_to_box_height_aligned(
        crate::text::render_text_aligned(text, font_size, r, g, b, bold, font_id, align % 3, box_w),
        box_height,
        align / 3,
    );
    let raw_w = rendered.width;
    let raw_h = rendered.height;

    // TEXT STROKE. The outlined glyphs are `st` px bigger than the plain ones
    // on every side, and they are pasted `st` px up-left of where the plain
    // glyphs would go, so the LETTERS never move. The tile grows by `st` on
    // every side to hold the outline, and the returned offset is `-st` so the
    // tile's origin moves out instead of the text moving in — the anchor→ink
    // mapping (`annotation_ink_offset`) needs no stroke term.
    let st: u32 = if stroke.is_on() { stroke.width } else { 0 };
    let outlined: Option<Vec<u8>> = (st > 0).then(|| {
        outline_glyphs(
            &rendered.pixels,
            raw_w,
            raw_h,
            st,
            [stroke.r, stroke.g, stroke.b, stroke.a],
        )
    });
    // What actually gets painted (and casts the text shadow): the outlined
    // glyphs when there is a stroke, else the plain ones. `(pixels, w, h)`.
    let (glyph_px, glyph_w, glyph_h): (&[u8], u32, u32) = match &outlined {
        Some(px) => (px.as_slice(), raw_w + st * 2, raw_h + st * 2),
        None => (rendered.pixels.as_slice(), raw_w, raw_h),
    };
    let st_i = st as i32;
    // TRANSLUCENT TEXT (v18). `glyph_px` stays the opaque glyphs: it is what
    // casts the text shadow, and a CSS `text-shadow` (the live preview) is
    // cast by the glyph shapes whatever the text color's alpha. What gets
    // PAINTED is the same pixels with the fill's alpha applied once, the
    // outline knocked out under the letters so the fill is see-through rather
    // than tinted by the outline it covers. `None` at 255: opaque text paints
    // exactly the bytes it always did.
    let translucent: Option<Vec<u8>> = (text_a < 255).then(|| {
        if st > 0 {
            outline_glyphs_translucent(
                &rendered.pixels,
                raw_w,
                raw_h,
                st,
                [stroke.r, stroke.g, stroke.b, stroke.a],
                text_a,
            )
        } else {
            let mut px = rendered.pixels.clone();
            scale_alpha(&mut px, text_a);
            px
        }
    });

    // Reserve a uniform margin so the offset+blurred shadow isn't clipped — and
    // so the tile bbox (used by the Align tool) grows to include the shadow.
    let any_shadow = (shadow_box || shadow_text) && shadow_a > 0;
    let sh_margin: u32 = if any_shadow {
        shadow_blur + shadow_dx.unsigned_abs().max(shadow_dy.unsigned_abs())
    } else {
        0
    };

    // No background.
    if background_kind == 0 {
        // Fast path: nothing to compose (no shadow, no rotation).
        if !any_shadow && rotation_deg.abs() < 0.5 {
            if let Some(px) = translucent {
                return (px, glyph_w, glyph_h, -st_i, -st_i);
            }
            return match outlined {
                Some(px) => (px, glyph_w, glyph_h, -st_i, -st_i),
                None => (rendered.pixels, raw_w, raw_h, 0, 0),
            };
        }
        let tile_w = raw_w + sh_margin * 2 + st * 2;
        let tile_h = raw_h + sh_margin * 2 + st * 2;
        // Where the (outlined) glyph block's top-left lands in the tile.
        let tx = sh_margin as i32;
        let ty = sh_margin as i32;
        let mut tile = vec![0u8; (tile_w * tile_h * 4) as usize];
        // No background box exists, so there is nothing for `shadow_box` to cast
        // from — the only silhouette available is the text. Fall back to casting
        // ANY enabled shadow (Box, Text, or Both) from the glyphs, so picking
        // "Box" with Background = None still produces a visible shadow instead of
        // silently doing nothing. (With a box present, Box vs Text stay distinct
        // — see the background path below.)
        if any_shadow {
            composite_drop_shadow(
                &mut tile,
                tile_w,
                tile_h,
                None,
                Some((glyph_px, glyph_w, glyph_h, tx, ty)),
                shadow_dx,
                shadow_dy,
                shadow_blur,
                shadow_r,
                shadow_g,
                shadow_b,
                shadow_a,
            );
        }
        crate::transform::paste_region(
            &mut tile,
            tile_w as i32,
            tile_h as i32,
            translucent.as_deref().unwrap_or(glyph_px),
            glyph_w,
            glyph_h,
            tx,
            ty,
        );
        return finish_tile(tile, tile_w, tile_h, rotation_deg, st);
    }

    // Background path: expand the tile by `bg_padding` on all sides, plus a
    // uniform tail margin for bubbles (`bg_tail` is an angle in degrees, so
    // the margin is reserved on every side — see `tail_margin`).
    let tail_margin: u32 = tail_margin(background_kind);
    let pad = bg_padding;
    let tile_w = raw_w + pad * 2 + tail_margin * 2 + sh_margin * 2 + st * 2;
    let tile_h = raw_h + pad * 2 + tail_margin * 2 + sh_margin * 2 + st * 2;
    let mut tile = vec![0u8; (tile_w * tile_h * 4) as usize];

    // Origin offset = tail margin + shadow margin + stroke margin; the
    // background rect occupies the padded text area, inset by all three.
    let origin = (tail_margin + sh_margin + st) as i32;
    let rect_x0 = origin;
    let rect_y0 = origin;
    let rect_x1 = origin + (raw_w + pad * 2) as i32;
    let rect_y1 = origin + (raw_h + pad * 2) as i32;

    // Build the bubble as a single coverage mask (rect ∪ tail), then composite
    // the color ONCE. This keeps the tail flush with the body — no AA seam at
    // the join, and translucent fills don't double up where the two overlap.
    let mut cov = vec![0f32; (tile_w * tile_h) as usize];
    crate::drawing::rounded_rect_coverage(
        &mut cov,
        tile_w,
        tile_h,
        rect_x0,
        rect_y0,
        rect_x1,
        rect_y1,
        bg_corner_radius,
    );

    // Speech-bubble tail at `bg_tail` degrees. Project a ray from the rect
    // center (CW from +x, screen coords with y down) onto the bounding edge;
    // the exit point picks WHICH edge the tail leaves from. The base runs
    // straight ALONG that edge (not perpendicular to the ray) so it's always
    // flush — both base corners sit on the body. The base is clamped to the
    // straight part of the edge (off the rounded corners) and sunk
    // TAIL_OVERLAP into the body so it fuses with the rect in the mask. The
    // apex sits TAIL_LEN out, offset toward the chosen angle.
    if background_kind == 2 {
        const TAIL_OVERLAP: f64 = 4.0;
        let cx = (rect_x0 + rect_x1) as f64 * 0.5;
        let cy = (rect_y0 + rect_y1) as f64 * 0.5;
        let hw = (rect_x1 - rect_x0) as f64 * 0.5;
        let hh = (rect_y1 - rect_y0) as f64 * 0.5;

        let theta = (bg_tail as f64).to_radians();
        let dx = theta.cos();
        let dy = theta.sin();

        let tx = if dx.abs() > 1e-6 {
            hw / dx.abs()
        } else {
            f64::INFINITY
        };
        let ty = if dy.abs() > 1e-6 {
            hh / dy.abs()
        } else {
            f64::INFINITY
        };
        let t = tx.min(ty);
        let ex = cx + dx * t;
        let ey = cy + dy * t;

        let max_r = hw.min(hh);
        let rad_eff = (bg_corner_radius as f64).min(max_r);

        let (b1, b2, apex);
        if tx <= ty {
            // Left/right edge — vertical base running along the edge.
            let lo = rect_y0 as f64 + rad_eff + TAIL_HALF;
            let hi = rect_y1 as f64 - rad_eff - TAIL_HALF;
            let yc = if lo <= hi { ey.clamp(lo, hi) } else { cy };
            let inward = if dx >= 0.0 {
                -TAIL_OVERLAP
            } else {
                TAIL_OVERLAP
            };
            let bx = ex + inward;
            b1 = (bx, yc - TAIL_HALF);
            b2 = (bx, yc + TAIL_HALF);
            apex = (ex + dx * TAIL_LEN, yc + dy * TAIL_LEN);
        } else {
            // Top/bottom edge — horizontal base running along the edge.
            let lo = rect_x0 as f64 + rad_eff + TAIL_HALF;
            let hi = rect_x1 as f64 - rad_eff - TAIL_HALF;
            let xc = if lo <= hi { ex.clamp(lo, hi) } else { cx };
            let inward = if dy >= 0.0 {
                -TAIL_OVERLAP
            } else {
                TAIL_OVERLAP
            };
            let by = ey + inward;
            b1 = (xc - TAIL_HALF, by);
            b2 = (xc + TAIL_HALF, by);
            apex = (xc + dx * TAIL_LEN, ey + dy * TAIL_LEN);
        }

        crate::drawing::triangle_coverage(&mut cov, tile_w as i32, tile_h as i32, b1, b2, apex);
    }

    // Text sits inside the rect with `pad` margin (origin already folds in the
    // tail + shadow margins).
    let text_dx = origin + pad as i32;
    let text_dy = origin + pad as i32;

    // Soft drop shadow behind everything — cast from the box coverage and/or the
    // text silhouette, per the toggles.
    if any_shadow {
        composite_drop_shadow(
            &mut tile,
            tile_w,
            tile_h,
            if shadow_box {
                Some(cov.as_slice())
            } else {
                None
            },
            if shadow_text {
                Some((glyph_px, glyph_w, glyph_h, text_dx - st_i, text_dy - st_i))
            } else {
                None
            },
            shadow_dx,
            shadow_dy,
            shadow_blur,
            shadow_r,
            shadow_g,
            shadow_b,
            shadow_a,
        );
    }

    crate::drawing::blend_coverage(&mut tile, &cov, bg_r, bg_g, bg_b, bg_a);

    // BOX BORDER (v17, ADR-109) — over the fill, under the text. A ring of the
    // same coverage mask the fill used, so it follows the rounded corners and
    // a bubble's tail with no second geometry to keep in step, and it sits
    // INSIDE the box edge, so the tile, the anchor and the ink offset are
    // exactly what they were with no border.
    if border.is_on() {
        let ring = box_border_ring(&cov, tile_w, tile_h, border.width);
        crate::drawing::blend_coverage(&mut tile, &ring, border.r, border.g, border.b, border.a);
    }

    crate::transform::paste_region(
        &mut tile,
        tile_w as i32,
        tile_h as i32,
        translucent.as_deref().unwrap_or(glyph_px),
        glyph_w,
        glyph_h,
        text_dx - st_i,
        text_dy - st_i,
    );

    // Rotate the composed tile (background + text together).
    finish_tile(tile, tile_w, tile_h, rotation_deg, st)
}

/// The `width`-px band just inside the edge of a coverage mask, as coverage:
/// what the box border (v17, ADR-109) paints.
///
/// Works on the mask, not on the shape that made it, so the rect, the rounded
/// rect and the bubble (rect ∪ tail) all get the same treatment: each pixel's
/// Euclidean distance to the nearest pixel OUTSIDE the mask (coverage < ½,
/// the tile's surround counting as outside) decides whether it is in the band.
/// A pixel touching the outside is at distance 1, so a band of `width` keeps
/// distances `1..=width` at full strength and fades over the next pixel. The
/// outer edge keeps the mask's own anti-aliasing (the band is `cov` times the
/// inner fade), so the border's outside is exactly the fill's outside.
///
/// An exact distance transform (Felzenszwalb–Huttenlocher, two separable
/// passes), so the cost is linear in the tile and the same at any width —
/// the lesson of ADR-099's pre-mortem, where the outline's disc splat grows
/// with the square of the width.
pub(crate) fn box_border_ring(cov: &[f32], w: u32, h: u32, width: u32) -> Vec<f32> {
    let (w, h) = (w as usize, h as usize);
    if width == 0 || w == 0 || h == 0 {
        return vec![0f32; w * h];
    }
    // A one-pixel OUTSIDE frame, so a box that fills its tile edge to edge
    // still has an outside to measure from.
    let (pw, ph) = (w + 2, h + 2);
    let mut grid = vec![0f64; pw * ph];
    for y in 0..h {
        for x in 0..w {
            if cov[y * w + x] >= 0.5 {
                grid[(y + 1) * pw + x + 1] = EDT_INF;
            }
        }
    }
    let n = pw.max(ph);
    let mut f = vec![0f64; n];
    let mut d = vec![0f64; n];
    let mut v: Vec<usize> = Vec::with_capacity(n);
    let mut z: Vec<f64> = Vec::with_capacity(n);
    for x in 0..pw {
        for y in 0..ph {
            f[y] = grid[y * pw + x];
        }
        edt_1d(&f[..ph], &mut d[..ph], &mut v, &mut z);
        for y in 0..ph {
            grid[y * pw + x] = d[y];
        }
    }
    for y in 0..ph {
        let row = y * pw..(y + 1) * pw;
        f[..pw].copy_from_slice(&grid[row.clone()]);
        edt_1d(&f[..pw], &mut d[..pw], &mut v, &mut z);
        grid[row].copy_from_slice(&d[..pw]);
    }
    let wf = width as f64;
    let mut ring = vec![0f32; w * h];
    for y in 0..h {
        for x in 0..w {
            let c = cov[y * w + x];
            if c <= 0.0 {
                continue;
            }
            let dist = grid[(y + 1) * pw + x + 1].sqrt();
            ring[y * w + x] = c * (wf + 1.0 - dist).clamp(0.0, 1.0) as f32;
        }
    }
    ring
}

/// "Inside the mask": not a source of distance.
const EDT_INF: f64 = f64::INFINITY;

/// One pass of the squared Euclidean distance transform: `d[q]` =
/// `min_p (q − p)² + f[p]` over the finite `p`. The lower envelope of the
/// parabolas rooted at each finite sample; infinite samples are skipped
/// rather than pushed, so no ∞ − ∞ ever reaches the intersection formula.
/// `v`/`z` are scratch (parabola roots and their left boundaries).
fn edt_1d(f: &[f64], d: &mut [f64], v: &mut Vec<usize>, z: &mut Vec<f64>) {
    v.clear();
    z.clear();
    for q in 0..f.len() {
        if !f[q].is_finite() {
            continue;
        }
        let fq = f[q] + (q * q) as f64;
        while let Some(&p) = v.last() {
            let s = (fq - (f[p] + (p * p) as f64)) / (2.0 * (q as f64 - p as f64));
            if z.last().is_some_and(|&zl| s <= zl) {
                v.pop();
                z.pop();
                continue;
            }
            v.push(q);
            z.push(s);
            break;
        }
        if v.is_empty() {
            v.push(q);
            z.push(f64::NEG_INFINITY);
        }
    }
    if v.is_empty() {
        d.fill(EDT_INF);
        return;
    }
    let mut k = 0;
    for (q, out) in d.iter_mut().enumerate() {
        while k + 1 < v.len() && z[k + 1] < q as f64 {
            k += 1;
        }
        let p = v[k];
        let dq = q as f64 - p as f64;
        *out = dq * dq + f[p];
    }
}

/// The shared tail of both `build_annotation_tile` paths: rotate (if at all)
/// and return the tile with its offset from the annotation's (x, y).
///
/// `st` is the stroke margin: the tile's top-left sits `st` px up-left of
/// (x, y), so the unrotated offset is `-st`, and the rotation pivot — the
/// annotation's TOP-LEFT (ADR-050), not the tile's — is `st` px inside the
/// tile. Passing `rotated_tile_offset` the tile shrunk by `st` on every side
/// puts its center exactly where the pivot math expects it. With `st == 0`
/// this is the code both paths always ran.
fn finish_tile(
    tile: Vec<u8>,
    tile_w: u32,
    tile_h: u32,
    rotation_deg: f64,
    st: u32,
) -> (Vec<u8>, u32, u32, i32, i32) {
    let st_i = st as i32;
    if rotation_deg.abs() < 0.5 {
        return (tile, tile_w, tile_h, -st_i, -st_i);
    }
    // `rotate_pixels(+θ)` is clockwise — matches the CSS preview.
    let rotated = crate::text::rotate_pixels(&tile, tile_w, tile_h, rotation_deg as f32);
    // TOP-LEFT anchor, not center — see `text::rotated_tile_offset` (ADR-050).
    let (off_x, off_y) = crate::text::rotated_tile_offset(
        tile_w - st * 2,
        tile_h - st * 2,
        rotated.width,
        rotated.height,
        rotation_deg as f32,
    );
    (rotated.pixels, rotated.width, rotated.height, off_x, off_y)
}

/// Rendered glyphs with an outline `width` px wide drawn OUTSIDE them, as a
/// block `width` px bigger on every side (glyph (0, 0) lands at
/// (width, width)).
///
/// The outline is the glyph alpha dilated by a disc of radius `width`, with a
/// one-pixel anti-aliased rim, filled with `rgba`; the original glyphs are
/// then painted over it so the letters keep their exact color and weight.
///
/// Splatted from each inked source pixel rather than gathered per output
/// pixel, and a fully opaque pixel whose four neighbours are also fully
/// opaque is skipped: its disc is covered by theirs, and the interior of a
/// glyph is most of its ink.
/// Multiply every pixel's alpha by `a / 255`: one composite's worth of
/// opacity, applied to finished coverage so nothing inside it compounds.
pub(crate) fn scale_alpha(px: &mut [u8], a: u8) {
    for p in px.chunks_exact_mut(4) {
        p[3] = ((p[3] as u32 * a as u32 + 127) / 255) as u8;
    }
}

/// [`outline_glyphs`] for TRANSLUCENT text (v18): the outline with the
/// letters knocked out of it, and the letters on top at `text_a`. Opaque
/// letters hide the outline beneath them, so `outline_glyphs` can fill the
/// whole silhouette; see-through letters would show it, and the fill would
/// read as the outline's color instead of the photo's.
pub(crate) fn outline_glyphs_translucent(
    px: &[u8],
    w: u32,
    h: u32,
    width: u32,
    rgba: [u8; 4],
    text_a: u8,
) -> Vec<u8> {
    // The opaque silhouette (outline ∪ letters), whose alpha is the coverage
    // to cut the letters back out of.
    let full = outline_glyphs(px, w, h, width, [rgba[0], rgba[1], rgba[2], 255]);
    let mut out = vec![0u8; full.len()];
    let s = width as usize;
    let ow = (w + width * 2) as usize;
    for (i, o) in out.chunks_exact_mut(4).enumerate() {
        let ring = full[i * 4 + 3] as u32;
        if ring == 0 {
            continue;
        }
        let (x, y) = (i % ow, i / ow);
        let glyph = if x >= s && y >= s && x - s < w as usize && y - s < h as usize {
            px[((y - s) * w as usize + (x - s)) * 4 + 3] as u32
        } else {
            0
        };
        // The outline's own coverage is the silhouette's, less the letters.
        let cov = ring.saturating_sub(glyph);
        o[0] = rgba[0];
        o[1] = rgba[1];
        o[2] = rgba[2];
        o[3] = ((cov * rgba[3] as u32 + 127) / 255) as u8;
    }
    let mut glyphs = px.to_vec();
    scale_alpha(&mut glyphs, text_a);
    crate::transform::paste_region(
        &mut out,
        ow as i32,
        (h + width * 2) as i32,
        &glyphs,
        w,
        h,
        s as i32,
        s as i32,
    );
    out
}

pub(crate) fn outline_glyphs(px: &[u8], w: u32, h: u32, width: u32, rgba: [u8; 4]) -> Vec<u8> {
    let s = width as i32;
    let ow = w + width * 2;
    let oh = h + width * 2;
    let mut cov = vec![0u8; (ow * oh) as usize];
    // The disc's offsets and their weights, once: weight 1 inside, a 1 px
    // ramp at the rim.
    let reach = s as f32 + 0.5;
    let mut disc: Vec<(i32, i32, f32)> = Vec::new();
    for dy in -s..=s {
        for dx in -s..=s {
            let d = ((dx * dx + dy * dy) as f32).sqrt();
            let k = (reach - d).clamp(0.0, 1.0);
            if k > 0.0 {
                disc.push((dx, dy, k));
            }
        }
    }
    let wi = w as i32;
    let hi = h as i32;
    let alpha = |x: i32, y: i32| -> u8 {
        if x < 0 || y < 0 || x >= wi || y >= hi {
            0
        } else {
            px[((y * wi + x) * 4 + 3) as usize]
        }
    };
    for y in 0..hi {
        for x in 0..wi {
            let a = alpha(x, y);
            if a == 0 {
                continue;
            }
            if a == 255
                && alpha(x - 1, y) == 255
                && alpha(x + 1, y) == 255
                && alpha(x, y - 1) == 255
                && alpha(x, y + 1) == 255
            {
                // Interior — but it still covers itself.
                let i = ((y + s) * ow as i32 + (x + s)) as usize;
                cov[i] = 255;
                continue;
            }
            let af = a as f32;
            for &(dx, dy, k) in &disc {
                let i = ((y + s + dy) * ow as i32 + (x + s + dx)) as usize;
                let v = (af * k).round() as u8;
                if v > cov[i] {
                    cov[i] = v;
                }
            }
        }
    }
    let mut out = vec![0u8; (ow * oh * 4) as usize];
    for (o, &c) in out.chunks_exact_mut(4).zip(cov.iter()) {
        if c == 0 {
            continue;
        }
        o[0] = rgba[0];
        o[1] = rgba[1];
        o[2] = rgba[2];
        o[3] = ((c as u32 * rgba[3] as u32 + 127) / 255) as u8;
    }
    crate::transform::paste_region(&mut out, ow as i32, oh as i32, px, w, h, s, s);
    out
}

/// Where the FIRST line's glyph ink begins inside the tile that
/// `build_annotation_tile` would produce for these parameters, as offsets
/// from the tile origin — i.e. from the annotation's stored (x, y) when
/// unrotated. Mirrors the no-shadow tile geometry above: `render_text`'s
/// own ink inset (0.25·font_size pad + bearing/ascent inset, true embedded-
/// font metrics) for plain text, plus `tail_margin + bg_padding` for
/// background kinds (rect/bubble) whose text sits at `origin + bg_padding`.
///
/// This is the shared anchor→ink convention for the typing overlay: commit
/// stores `(x, y) = overlay ink − this`, re-edit applies the exact inverse.
/// Lives next to `build_annotation_tile` so the two can't drift; proven
/// against the real tile builder in the tests below.
pub(crate) fn annotation_ink_offset(
    text: &str,
    font_size: f32,
    bold: bool,
    background_kind: u8,
    bg_padding: u32,
    font_id: &str,
) -> (i32, i32) {
    let pad = (font_size * 0.25).ceil() as i32;
    let first = text.lines().next().unwrap_or("");
    let (ink_x, ink_y) = if first.trim().is_empty() {
        (pad, pad)
    } else {
        let rendered = crate::text::render_text(first, font_size, 255, 255, 255, bold, font_id);
        crate::utils::ink_bounds(&rendered.pixels, rendered.width, rendered.height)
            .map(|(min_x, min_y, _, _)| (min_x as i32, min_y as i32))
            .unwrap_or((pad, pad))
    };
    let margin = if background_kind == 0 {
        0
    } else {
        (tail_margin(background_kind) + bg_padding) as i32
    };
    // ⚠️ `box_height` is deliberately NOT a parameter here. The box grows
    // BELOW the text (`text::grow_to_box_height_aligned`, top row), so a
    // taller box moves no glyph and the ink offset is genuinely independent of
    // it. Pinned by the sweep in `ink_offset_matches_tile_geometry`, which
    // varies the height and asserts this answer does not move — if the layout
    // ever goes centered, that test fails first and this comment is the reason
    // why.
    (ink_x + margin, ink_y + margin)
}

/// Minimum paste-placement size (px), matching the crop overlay's own floor —
/// keeps a resize from collapsing the box to nothing.
const PASTE_MIN_SIZE: u32 = 10;

impl ImageHorseTool {
    /// The snap-free core of [`add_layer`]: mint an id, insert a transparent
    /// `Content` layer directly above the active one, make it active. Split
    /// out so `selection_to_new_layer` (selection.rs) can reuse the exact
    /// insert-above-active semantics inside its OWN single history step — the
    /// one caller-visible difference from `add_layer` is that no "Add Layer"
    /// snapshot is pushed here.
    pub(crate) fn insert_layer_above_active(&mut self, name: &str) -> u32 {
        let id = self.next_layer_id;
        self.next_layer_id = self.next_layer_id.wrapping_add(1).max(1);
        let display = if name.is_empty() {
            format!("Layer {}", id)
        } else {
            name.to_string()
        };
        let layer = Layer::new(id, display, self.width, self.height);
        let insert_at = self.active + 1;
        self.layers.insert(insert_at, layer);
        self.active = insert_at;
        id
    }
}

impl ImageHorseTool {
    /// Tight non-transparent bounding box `(x, y, w, h)` of the layer at
    /// `idx`, in document coordinates. A fully transparent layer falls back to
    /// the whole document, which is the only answer that keeps callers from
    /// having to special-case an empty layer.
    pub(crate) fn layer_content_bbox(&self, idx: usize) -> (u32, u32, u32, u32) {
        let (ow, oh) = (self.width, self.height);
        crate::tight_bbox(&self.layers[idx].buf.data, ow, oh).unwrap_or((0, 0, ow, oh))
    }
}

#[wasm_bindgen]
impl ImageHorseTool {
    // ── Layers ───────────────────────────────────────────────────────────

    /// The PHOTO's bounds inside the document: `[x, y, w, h]` in image px.
    ///
    /// This is what "how big is my picture" means, and it is NOT the document
    /// size. A default import is an artboard — a Canvas fill with the photo
    /// centered on it — so the document is `photo + 2 * canvasPadding`, and
    /// reporting the document told the user a number 20px larger than the file
    /// they opened and then sized their resizes from it (#81).
    ///
    /// ⚠️ THE TEST IS STRUCTURAL, NOT PIXEL-BASED, and that is the whole
    /// subtlety. The obvious implementation — "measure the non-transparent
    /// box" — gets the FLATTENED case wrong: `canvasBgColor` defaults to
    /// transparent, so flattening a photo onto a transparent canvas leaves a
    /// layer whose non-transparent box is still just the photo, and the number
    /// would not change when it should. Chris's rule is that a flattened image
    /// IS the image, canvas included.
    ///
    /// So: a Canvas layer present means the photo is mounted on something and
    /// its own bounds are the answer; no Canvas layer means the document has
    /// been flattened (or the Canvas removed) and the document IS the picture.
    pub fn photo_bounds(&self) -> Vec<u32> {
        // No Canvas → nothing is mounted on anything → the document is it.
        let Some(_) = self.canvas_idx() else {
            return vec![0, 0, self.width, self.height];
        };
        // The photo is the bottom-most CONTENT layer, keyed on `kind` and not
        // on a name (ADR-016): an artboard import calls it "Photo", a plain
        // `load_image` document calls it "Background".
        let Some(photo_idx) = self.layers.iter().position(|l| !l.is_canvas()) else {
            return vec![0, 0, self.width, self.height];
        };
        let (x, y, w, h) = self.layer_content_bbox(photo_idx);
        // An opened file is its own box, clear margins and all (ADR-127),
        // while its pixels are still inside it.
        if let Some(file) = self.file_box() {
            if crate::frame::union(file, (x, y, w, h)) == file
                || crate::tight_bbox(&self.layers[photo_idx].buf.data, self.width, self.height)
                    .is_none()
            {
                return vec![file.0, file.1, file.2, file.3];
            }
        }
        vec![x, y, w, h]
    }

    /// The ACTIVE layer's pixel bounds — the tightest rect of non-transparent
    /// pixels, `[x, y, w, h]` in image px — or an EMPTY vec when the layer has
    /// no pixels at all (a text-only or shapes-only layer).
    ///
    /// What the Perspective tool's LAYER scope starts its quad on: it unions
    /// this with the layer's text and shape boxes, so one quad covers
    /// everything on the layer. Empty is an answer, not an error: the caller
    /// then skips the pixel warp entirely instead of resampling a clear rect.
    ///
    /// Deliberately NOT `layer_content_bbox`, which falls back to the whole
    /// document for an empty layer — right for a resize preview, wrong here,
    /// where it would put the quad around nothing and warp transparency.
    ///
    /// One alpha scan per call (`get_layers` explains why that must stay off
    /// hot paths). The tool asks once per seed, not per frame.
    pub fn active_layer_content_bounds(&self) -> Vec<u32> {
        let Some(layer) = self.active_layer() else {
            return Vec::new();
        };
        crate::tight_bbox(&layer.buf.data, self.width, self.height)
            .map(|(x, y, w, h)| vec![x, y, w, h])
            .unwrap_or_default()
    }

    /// Every layer in the stack, Canvas included — what the Layers panel shows.
    pub fn layer_count(&self) -> usize {
        self.layers.len()
    }

    /// How many real PIXEL layers the document has — the Canvas doesn't count
    /// (ADR-016). A default document (Canvas + Photo) answers **1**.
    ///
    /// This, not `layer_count()`, is the number that decides whether the op log
    /// can describe the document: JS's `isLogTrustworthy` reads it. Asking
    /// `layer_count() > 1` was what kept op-log undo and persistence dark on
    /// every default document.
    pub fn content_layer_count(&self) -> usize {
        self.layers.iter().filter(|l| !l.is_canvas()).count()
    }

    /// JSON array of the layer stack, bottom → top:
    /// `[{id,name,kind,visible,opacity,active,hasMask,overlay,textCount,shapeCount}]`.
    /// `overlay` is `null` or `{color:"#rrggbb",opacity:0..1}` — the layer's
    /// non-destructive Color Overlay style.
    /// `kind` is `"canvas"` for the artboard fill, `"content"` otherwise — the
    /// UI labels and gates on this rather than matching the name.
    ///
    /// `textCount` / `shapeCount` are the layer's live (non-destructive)
    /// annotation counts. They are here — rather than behind their own getter —
    /// because they are `Vec::len()`, which reads a field and touches no pixels.
    ///
    /// ⚠️ **That freeness is the whole reason they qualify, and it is why #71
    /// must NOT follow them here.** This function runs inside `capture_ui_state`,
    /// which `syncState` reaches from 199 call sites including per-stroke paths.
    /// An O(1) field read is free at that rate; an alpha scan (what #71's
    /// "is this layer empty" needs, measured at 1.8 ms on an empty layer) would
    /// become a per-stroke cost. #71 wants its own `layer_is_empty(&self, i)`
    /// that callers reach for deliberately, not a field on this hot struct.
    pub fn get_layers(&self) -> String {
        let mut out = String::from("[");
        for (i, l) in self.layers.iter().enumerate() {
            if i > 0 {
                out.push(',');
            }
            out.push_str(&format!(
                "{{\"id\":{},\"name\":\"{}\",\"kind\":\"{}\",\"visible\":{},\"opacity\":{},\"active\":{},\"hasMask\":{},\"overlay\":{},\"textCount\":{},\"shapeCount\":{}}}",
                l.id,
                json_escape(&l.name),
                if l.is_canvas() { "canvas" } else { "content" },
                l.visible,
                l.opacity,
                i == self.active,
                l.mask.is_some(),
                match l.overlay {
                    // `null`, not an omitted key: the UI reads this to decide
                    // between "Add color overlay" and the live controls, and an
                    // absent key and a present-but-unset one must not be the
                    // same shape on the JS side.
                    None => "null".to_string(),
                    Some(ov) => format!(
                        "{{\"color\":\"#{:02x}{:02x}{:02x}\",\"opacity\":{}}}",
                        ov.r, ov.g, ov.b, ov.opacity
                    ),
                },
                l.text_annotations.len(),
                l.shape_annotations.len(),
            ));
        }
        out.push(']');
        out
    }

    /// Add a new transparent layer directly above the active layer; it becomes
    /// the active layer. Returns its id. Pushes "Add Layer".
    pub fn add_layer(&mut self, name: &str) -> u32 {
        self.snap("Add Layer");
        self.insert_layer_above_active(name)
    }

    /// Duplicate the layer with `id` (pixels + annotations), inserting the copy
    /// directly above it and making it active. Returns the new id (0 if not found).
    pub fn duplicate_layer(&mut self, id: u32) -> u32 {
        let Some(idx) = self.layers.iter().position(|l| l.id == id) else {
            return 0;
        };
        self.snap("Duplicate Layer");
        let new_id = self.next_layer_id;
        self.next_layer_id = self.next_layer_id.wrapping_add(1).max(1);
        let mut copy = self.layers[idx].clone();
        copy.id = new_id;
        copy.name = format!("{} copy", self.layers[idx].name);
        self.layers.insert(idx + 1, copy);
        self.active = idx + 1;
        new_id
    }

    /// Remove the layer with `id`. Refuses to remove the last remaining layer.
    /// Pushes "Delete Layer". Returns true if removed.
    ///
    /// Deleting the Canvas fill (the solid/transparent fill
    /// `load_image_artboard` / `set_artboard_border` grow) also shrinks the
    /// document to the remaining content's tight bounding box — otherwise the
    /// padded canvas those calls added lingers after its fill is gone, and
    /// keeps showing up (as excess transparent/bordered space) in every
    /// subsequent export.
    ///
    /// Identified by `kind`, not name: on an artboard-off document the PHOTO is
    /// the one named "Background" (ADR-016), and shrink-to-content after
    /// deleting a photo is not what the old name match meant to do.
    pub fn remove_layer(&mut self, id: u32) -> bool {
        if self.layers.len() <= 1 {
            return false;
        }
        let Some(idx) = self.layers.iter().position(|l| l.id == id) else {
            return false;
        };
        self.snap("Delete Layer");
        let was_backing = self.layers[idx].is_canvas();
        self.layers.remove(idx);
        if self.active >= self.layers.len() {
            self.active = self.layers.len() - 1;
        } else if self.active > idx {
            self.active -= 1;
        }
        if was_backing {
            self.shrink_to_content();
        }
        true
    }

    /// Make the layer with `id` active. Returns true if found.
    pub fn set_active_layer(&mut self, id: u32) -> bool {
        if let Some(idx) = self.layers.iter().position(|l| l.id == id) {
            self.active = idx;
            self.editing_shape_id = None;
            true
        } else {
            false
        }
    }

    /// Id of the active layer (0 if the stack is somehow empty).
    pub fn active_layer_id(&self) -> u32 {
        self.layers.get(self.active).map(|l| l.id).unwrap_or(0)
    }

    pub fn set_layer_visible(&mut self, id: u32, visible: bool) -> bool {
        if let Some(l) = self.layers.iter_mut().find(|l| l.id == id) {
            l.visible = visible;
            true
        } else {
            false
        }
    }

    pub fn set_layer_opacity(&mut self, id: u32, opacity: f64) -> bool {
        if let Some(l) = self.layers.iter_mut().find(|l| l.id == id) {
            // `sane_opacity`, not `clamp` — clamp returns NaN for NaN and the
            // NaN reaches `get_layers()` as a bare token that JSON.parse
            // rejects (#79). SANITISES rather than returning false: `false`
            // already means "no such layer" to every caller, and overloading it
            // with "bad value" would be a contract change riding a bug fix.
            l.opacity = sane_opacity(opacity);
            true
        } else {
            false
        }
    }

    pub fn rename_layer(&mut self, id: u32, name: &str) -> bool {
        if let Some(l) = self.layers.iter_mut().find(|l| l.id == id) {
            l.name = name.to_string();
            true
        } else {
            false
        }
    }

    /// Move the layer with `id` to a new stack index (clamped). Bottom → top,
    /// so index 0 is the bottom of the stack. Pushes "Reorder Layer".
    ///
    /// The Canvas fill is pinned to the bottom (ADR-016): it can't be moved,
    /// and nothing can be moved beneath it. A Canvas above content would hide
    /// the photo behind an opaque fill, and the export/op-log paths take it as
    /// an invariant that the Canvas — when present — is index 0.
    pub fn move_layer(&mut self, id: u32, new_index: usize) -> bool {
        let Some(from) = self.layers.iter().position(|l| l.id == id) else {
            return false;
        };
        if self.layers[from].is_canvas() {
            return false;
        }
        let last = self.layers.len() - 1;
        let floor = match self.canvas_idx() {
            Some(c) => (c + 1).min(last),
            None => 0,
        };
        // `min` before `max`, never `clamp`: clamp panics when floor > last,
        // and a panic here would cross the WASM boundary.
        let to = new_index.min(last).max(floor);
        if from == to {
            return false;
        }
        self.snap("Reorder Layer");
        let layer = self.layers.remove(from);
        self.layers.insert(to, layer);
        // Keep the moved layer active so the UI selection follows it.
        self.active = to;
        true
    }

    /// Move tool — set the live, non-destructive drag offset for the ACTIVE
    /// layer. The next `recomposite` renders that layer shifted by (dx, dy)
    /// without altering stored pixels. `(0, 0)` clears the preview. No history.
    pub fn set_move_preview(&mut self, dx: i32, dy: i32) {
        self.move_preview = if dx == 0 && dy == 0 {
            None
        } else {
            Some((dx, dy))
        };
    }

    /// Move tool — commit a move of the ACTIVE layer's content by (dx, dy):
    /// shifts its pixel buffer AND its text/shape annotations so everything on
    /// the layer travels together. Pushes one "Move Layer" snapshot. Clears any
    /// live preview first. A zero delta clears the preview and does nothing else
    /// (no empty history entry).
    pub fn translate_active_layer(&mut self, dx: i32, dy: i32) {
        self.move_preview = None;
        if (dx == 0 && dy == 0) || self.active >= self.layers.len() {
            return;
        }
        self.snap("Move Layer");
        let (w, h) = (self.width as i32, self.height as i32);
        let layer = &mut self.layers[self.active];
        layer.buf.data = crate::transform::translate(&layer.buf.data, w, h, dx, dy);
        for a in &mut layer.text_annotations {
            a.x += dx;
            a.y += dy;
        }
        for s in &mut layer.shape_annotations {
            s.x0 += dx as f64;
            s.y0 += dy as f64;
            s.x1 += dx as f64;
            s.y1 += dy as f64;
            for p in &mut s.points {
                p.0 += dx as f64;
                p.1 += dy as f64;
            }
        }
        #[cfg(feature = "tiles")]
        {
            let active = self.active as u32;
            self.oplog_record(crate::ops::Op::LayerMove {
                layer: active,
                dx,
                dy,
            });
        }
    }

    /// Perspective tool, DESTRUCTIVE half — lift the pixels in the rectangle
    /// `(x, y, w, h)` off the active layer and resample them into the quad
    /// given as 8 flat floats (`[x0,y0,…,x3,y3]`, TL/TR/BR/BL, absolute canvas
    /// coords). Pushes one "Perspective" snapshot and records one op.
    ///
    /// Returns false — having changed nothing — for a wrong-length quad, an
    /// empty rect, or a degenerate/self-crossing quad. A half-applied warp is
    /// the one outcome worth ruling out: the source rect is cleared as part of
    /// the operation, so "failed after clearing" would be data loss dressed up
    /// as a no-op.
    ///
    /// The pixel work itself lives in `perspective::warp_region_in_place`,
    /// which the op-log replay calls too — read the ⚠️ there before adding a
    /// second copy of the resampler.
    pub fn perspective_warp_region(
        &mut self,
        x: i32,
        y: i32,
        w: u32,
        h: u32,
        quad: &[f32],
    ) -> bool {
        if self.active >= self.layers.len() || w == 0 || h == 0 {
            return false;
        }
        let Some(pairs) = crate::annotations::quad_from_flat(quad) else {
            return false;
        };
        let solved = crate::perspective::quad_from_pairs(&pairs);
        if !crate::perspective::is_valid_quad(&solved) {
            return false;
        }
        // Snap BEFORE mutating, and only once the quad is known good — so a
        // rejected gesture leaves no empty history entry either.
        self.snap("Perspective");
        let (iw, ih) = (self.width, self.height);
        let layer = &mut self.layers[self.active];
        if !crate::perspective::warp_region_in_place(
            &mut layer.buf.data,
            iw,
            ih,
            (x, y, w, h),
            &solved,
        ) {
            // `is_valid_quad` above now rejects collapsed and collinear quads
            // outright (it used to SKIP degenerate vertices, which let a
            // collapsed quad reach exactly here — past the snapshot, then fail
            // — leaving an undo entry for a warp that never happened). What
            // remains reachable is the output-size cap inside `warp_rgba`; if
            // it fires, the snapshot just pushed is the undo for a no-op,
            // which is harmless and honest.
            return false;
        }
        #[cfg(feature = "tiles")]
        {
            self.oplog_record(crate::ops::Op::PerspectiveWarp {
                rect: crate::ops::Rect { x, y, w, h },
                quad: pairs,
            });
        }
        self.recomposite();
        true
    }

    // ── Paste placement (movable/resizable bounding-box preview) ──────────
    // Same transient-preview split as the Move tool above: nothing here
    // touches a layer's stored pixel buffer until `commit_paste_preview`, so
    // the pasted image stays adjustable (not yet in undo history) until the
    // user finalizes its placement.

    /// Begin a placement preview for `pixels` (src_w × src_h RGBA), initially
    /// shown at (dest_x, dest_y, dest_w, dest_h). Transient — not part of undo
    /// history until `commit_paste_preview`. Replaces any prior preview.
    pub fn begin_paste_preview(
        &mut self,
        pixels: &[u8],
        src_w: u32,
        src_h: u32,
        dest_x: i32,
        dest_y: i32,
        dest_w: u32,
        dest_h: u32,
    ) {
        if Some(pixels.len()) != crate::core::rgba_len(src_w, src_h) || src_w == 0 || src_h == 0 {
            return;
        }
        self.paste_preview = Some(PastePreview {
            pixels: pixels.to_vec(),
            src_w,
            src_h,
            dest_x,
            dest_y,
            dest_w: dest_w.max(PASTE_MIN_SIZE),
            dest_h: dest_h.max(PASTE_MIN_SIZE),
            init_x: dest_x,
            init_y: dest_y,
            init_w: dest_w.max(PASTE_MIN_SIZE),
            init_h: dest_h.max(PASTE_MIN_SIZE),
            is_layer_source: false,
            rotation: 0.0,
        });
    }

    /// "Resize Layer" — begin a placement preview seeded from the ACTIVE
    /// layer's own current pixels, box hugging the layer's CONTENT BOUNDS
    /// (the tightest rect of non-transparent pixels). Returns that rect as
    /// `[x, y, w, h]` so JS can seed its overlay at the SAME rect — empty on
    /// no-op (no active layer, or a fully transparent one).
    ///
    /// v8.37 — this used to seed the ENGINE at the full canvas while JS drew
    /// its box at an 8%-inset "cosmetic" rect it never told the engine about
    /// (`beginLayerResize`'s old inset block). Measured on a 420×320 artboard
    /// doc: box at (26,26,368,268), engine at (0,0,420,320), content at
    /// (10,10,400,300) — three different answers, and a 2 px handle nudge
    /// snapped the whole layer 26 px inward per edge because the first
    /// `set_paste_preview_rect` call was the first time the engine heard the
    /// overlay's rect. One rect, decided HERE, returned to the caller, ends
    /// that class of bug; it also makes the box bound the CONTENT (what the
    /// user is resizing), not the buffer's transparent padding.
    ///
    /// Reuses the exact `set_paste_preview_rect`/`cancel_paste_preview`/
    /// `commit_paste_preview` flow built for paste placement. The commit's
    /// `is_layer_source` branch already clears the whole buffer and pastes
    /// the resampled snapshot at the dest rect, so a cropped snapshot needs
    /// no commit changes.
    /// Does this layer hold any non-transparent pixel? (#71)
    ///
    /// `index` is the stack position, bottom → top — the same order
    /// [`get_layers`](Self::get_layers) emits, so the UI can pass the array
    /// index it already has. Out of range answers `true`: a layer that is not
    /// there holds nothing.
    ///
    /// Pure `&self`, early-exit, no side effects. That is the whole point.
    /// [`begin_layer_resize_preview`] already scans alpha, and was tried as
    /// the probe for this — it is unusable for it twice over: it needs the
    /// tight bounding box, so it cannot stop at the first opaque pixel, and it
    /// SETS `paste_preview` as a side effect. This is a different algorithm
    /// answering a different question, not an extraction of that one; the two
    /// are meant to stay separate.
    ///
    /// ⚠️ **NOT a field on `get_layers()`.** That runs inside
    /// `capture_ui_state`, which `syncState` reaches from 199 call sites
    /// including per-stroke paths, so everything on it must be O(1) — which is
    /// why the annotation counts (#63) could ride there and this cannot. Ask
    /// this deliberately, for one layer, when the document changes.
    ///
    /// Alpha only, and deliberately ignores the mask: a fully-hiding mask
    /// makes a layer invisible, not empty, and the Color Overlay this gates is
    /// clipped to the layer's own alpha and applied BEFORE the mask (ADR-041).
    /// Un-masking must not change the answer.
    ///
    /// Scans eight bytes at a time (two pixels) and tests both alpha lanes
    /// with one mask, so a transparent layer costs a word read per two pixels
    /// instead of a byte read per pixel. Measured 4.0 ms in wasm on the
    /// empty-layer worst case, against a ~10 ms bar — which is why #71 needs
    /// no cache and no dirty flag.
    pub fn layer_is_empty(&self, index: usize) -> bool {
        let Some(layer) = self.layers.get(index) else {
            return true;
        };
        let data = &layer.buf.data;
        // RGBA little-endian: alpha is byte 3 of each pixel, so bytes 3 and 7
        // of each 8-byte word. Any bit set in either lane means content.
        const ALPHA2: u64 = 0xFF00_0000_FF00_0000;
        let mut chunks = data.chunks_exact(8);
        for w in &mut chunks {
            let word = u64::from_le_bytes([w[0], w[1], w[2], w[3], w[4], w[5], w[6], w[7]]);
            if word & ALPHA2 != 0 {
                return false;
            }
        }
        // Tail: a final pixel when the buffer is an odd number of pixels long,
        // and any trailing bytes a truncated buffer left behind.
        chunks.remainder().chunks_exact(4).all(|px| px[3] == 0)
    }

    pub fn begin_layer_resize_preview(&mut self) -> Vec<i32> {
        if self.active >= self.layers.len() {
            return Vec::new();
        }
        let buf = &self.layers[self.active].buf;
        let (bw_full, bh_full) = (buf.width as usize, buf.height as usize);
        // Tightest non-transparent rect. One pass, alpha channel only.
        let (mut x0, mut y0, mut x1, mut y1) = (usize::MAX, usize::MAX, 0usize, 0usize);
        for y in 0..bh_full {
            let row = &buf.data[y * bw_full * 4..(y + 1) * bw_full * 4];
            for x in 0..bw_full {
                if row[x * 4 + 3] != 0 {
                    if x < x0 {
                        x0 = x;
                    }
                    if x > x1 {
                        x1 = x;
                    }
                    if y < y0 {
                        y0 = y;
                    }
                    y1 = y;
                }
            }
        }
        if x0 == usize::MAX {
            return Vec::new(); // fully transparent — nothing to resize
        }
        let (bx, by) = (x0 as u32, y0 as u32);
        let (bw, bh) = ((x1 - x0 + 1) as u32, (y1 - y0 + 1) as u32);
        // Snapshot ONLY the content region — dragging then scales the content,
        // not the invisible padding around it.
        let mut pixels = vec![0u8; (bw as usize) * (bh as usize) * 4];
        for row in 0..bh as usize {
            let src_off = ((y0 + row) * bw_full + x0) * 4;
            let dst_off = row * (bw as usize) * 4;
            pixels[dst_off..dst_off + (bw as usize) * 4]
                .copy_from_slice(&buf.data[src_off..src_off + (bw as usize) * 4]);
        }
        self.paste_preview = Some(PastePreview {
            pixels,
            src_w: bw,
            src_h: bh,
            dest_x: bx as i32,
            dest_y: by as i32,
            dest_w: bw,
            dest_h: bh,
            init_x: bx as i32,
            init_y: by as i32,
            init_w: bw,
            init_h: bh,
            is_layer_source: true,
            rotation: 0.0,
        });
        vec![bx as i32, by as i32, bw as i32, bh as i32]
    }

    /// Update the live placement rect (called every move/resize drag frame).
    /// No-op if there's no active preview (e.g. `begin_paste_preview` wasn't
    /// called, or it already ended via commit/cancel).
    pub fn set_paste_preview_rect(&mut self, dest_x: i32, dest_y: i32, dest_w: u32, dest_h: u32) {
        if crate::core::rgba_len(dest_w, dest_h).is_none() {
            return;
        }
        if let Some(p) = &mut self.paste_preview {
            p.dest_x = dest_x;
            p.dest_y = dest_y;
            p.dest_w = dest_w.max(PASTE_MIN_SIZE);
            p.dest_h = dest_h.max(PASTE_MIN_SIZE);
        }
    }

    /// Set the live placement's rotation about the box center, in radians
    /// (clockwise on screen). Called every rotate-handle drag frame. No-op
    /// without an active preview; non-finite angles are ignored.
    pub fn set_paste_preview_rotation(&mut self, radians: f32) {
        if !radians.is_finite() {
            return;
        }
        if let Some(p) = &mut self.paste_preview {
            p.rotation = radians.rem_euclid(std::f32::consts::TAU);
            // Snap float noise around a full turn back to exactly axis-aligned
            // so the fast unrotated path (and pixel-exact bakes) come back.
            if p.rotation < 1e-6 || std::f32::consts::TAU - p.rotation < 1e-6 {
                p.rotation = 0.0;
            }
        }
    }

    /// Discard the in-progress preview without committing (Escape / cancel).
    /// No history.
    pub fn cancel_paste_preview(&mut self) {
        self.paste_preview = None;
    }

    /// True while a placement preview is active — lets JS gate Enter/Escape/
    /// click-away handlers without duplicating state on the JS side.
    pub fn has_paste_preview(&self) -> bool {
        self.paste_preview.is_some()
    }

    /// Bake the current preview into the ACTIVE layer's pixel buffer: resamples
    /// the ORIGINAL source pixels to (dest_w, dest_h) with `filter` (same
    /// 0=nearest/1=bilinear/2=catmull-rom/3=lanczos3 convention as
    /// `resize_with_filter`), then alpha-composites at (dest_x, dest_y) — or,
    /// for a "Resize Layer" preview (`is_layer_source`), REPLACES the buffer
    /// outright, since the source there is that same layer's own pre-drag
    /// content and blending onto it would double it up. Clears the preview.
    /// No-op if there is no active preview.
    ///
    /// History: a "Resize Layer" preview pushes ONE snapshot. A paste pushes
    /// "Paste" — and, when the box was moved/resized away from its initial
    /// fit rect, a SECOND "Resize Layer"/"Move Layer" snapshot, so the sizing
    /// shows in the History panel and undoes independently of the paste
    /// itself. Both bakes resample from the ORIGINAL source pixels (never a
    /// resample of a resample).
    pub fn commit_paste_preview(&mut self, filter: u8) {
        let Some(p) = self.paste_preview.take() else {
            return;
        };
        if self.active >= self.layers.len() {
            return;
        }
        let resized = p.dest_w != p.init_w || p.dest_h != p.init_h;
        let moved = p.dest_x != p.init_x || p.dest_y != p.init_y;
        let rotated = p.rotation != 0.0;

        if p.is_layer_source {
            self.snap(if rotated {
                "Rotate Layer"
            } else {
                "Resize Layer"
            });
            let scaled = Self::scale_paste_source(&p, p.dest_w, p.dest_h, filter);
            let (w, h) = (self.width as i32, self.height as i32);
            let buf = &mut self.layers[self.active].buf.data;
            buf.iter_mut().for_each(|b| *b = 0);
            Self::bake_paste(buf, w, h, &p, &scaled, filter);
            return;
        }

        self.snap("Paste");
        if resized || moved || rotated {
            // Intermediate bake at the initial fit rect, snapshotted, then
            // wiped — leaves history reading "Paste" → "Resize/Move Layer"
            // with the final bake done fresh over the pre-paste pixels.
            let before = self.layers[self.active].buf.data.clone();
            let init_scaled = Self::scale_paste_source(&p, p.init_w, p.init_h, filter);
            crate::transform::paste_region(
                &mut self.layers[self.active].buf.data,
                self.width as i32,
                self.height as i32,
                &init_scaled,
                p.init_w,
                p.init_h,
                p.init_x,
                p.init_y,
            );
            self.snap(if rotated {
                "Rotate Layer"
            } else if resized {
                "Resize Layer"
            } else {
                "Move Layer"
            });
            self.layers[self.active].buf.data = before;
        }
        let scaled = Self::scale_paste_source(&p, p.dest_w, p.dest_h, filter);
        let (w, h) = (self.width as i32, self.height as i32);
        Self::bake_paste(
            &mut self.layers[self.active].buf.data,
            w,
            h,
            &p,
            &scaled,
            filter,
        );
    }

    /// Composite an already-scaled (dest_w × dest_h) preview into `buf` at its
    /// dest rect, rotated about the rect's center when the preview carries a
    /// rotation. Rotated bakes interpolate unless `filter` asked for nearest.
    fn bake_paste(
        buf: &mut [u8],
        img_w: i32,
        img_h: i32,
        p: &PastePreview,
        scaled: &[u8],
        filter: u8,
    ) {
        if p.rotation == 0.0 {
            crate::transform::paste_region(
                buf, img_w, img_h, scaled, p.dest_w, p.dest_h, p.dest_x, p.dest_y,
            );
        } else {
            crate::transform::paste_region_rotated(
                buf,
                img_w,
                img_h,
                scaled,
                p.dest_w,
                p.dest_h,
                p.dest_x as f32 + p.dest_w as f32 / 2.0,
                p.dest_y as f32 + p.dest_h as f32 / 2.0,
                p.rotation,
                filter != 0,
            );
        }
    }

    /// Resample a preview's ORIGINAL source pixels to (w, h) with `filter`
    /// (0=nearest/1=bilinear/2=catmull-rom/3=lanczos3). Identity dimensions
    /// skip the resample.
    fn scale_paste_source(p: &PastePreview, w: u32, h: u32, filter: u8) -> Vec<u8> {
        if w == p.src_w && h == p.src_h {
            return p.pixels.clone();
        }
        match filter {
            0 => crate::transform::resize_nearest(&p.pixels, p.src_w, p.src_h, w, h),
            2 => crate::transform::resize_catmull_rom(&p.pixels, p.src_w, p.src_h, w, h),
            3 => crate::transform::resize_lanczos3(&p.pixels, p.src_w, p.src_h, w, h),
            _ => crate::transform::resize_bilinear(&p.pixels, p.src_w, p.src_h, w, h),
        }
    }

    /// Merge the layer with `id` down onto the layer directly below it (the
    /// lower layer keeps its id; the merged layer's rendered pixels are blended
    /// in with its opacity). Pushes "Merge Down". Returns true if merged.
    pub fn merge_down(&mut self, id: u32) -> bool {
        let Some(idx) = self.layers.iter().position(|l| l.id == id) else {
            return false;
        };
        if idx == 0 {
            return false; // nothing below to merge into
        }
        self.snap("Merge Down");
        let w = self.width;
        let h = self.height;
        // Render the upper layer (with its overlays) and blend over the lower
        // layer's flattened pixels.
        let upper = render_layer(&self.layers[idx], w, h, None, None);
        let upper_opacity = self.layers[idx].opacity;
        {
            let lower = &mut self.layers[idx - 1];
            // Flatten the lower layer's own overlays first so the result is a
            // single pixel buffer.
            let lower_shapes = std::mem::take(&mut lower.shape_annotations);
            for s in &lower_shapes {
                render_shape_into(&mut lower.buf.data, w, h, s);
            }
            let lower_text = std::mem::take(&mut lower.text_annotations);
            for a in &lower_text {
                transform::paste_region(
                    &mut lower.buf.data,
                    w as i32,
                    h as i32,
                    a.tile_pixels.as_ref(),
                    a.tile_w,
                    a.tile_h,
                    a.x + a.tile_offset_x,
                    a.y + a.tile_offset_y,
                );
            }
            // Bake the lower layer's color overlay into its pixels and drop it —
            // BEFORE the mask, the same order render_layer uses for the upper
            // layer. Skipping this would silently discard the lower layer's
            // style at merge time (the upper layer's is already baked in by
            // `render_layer` above).
            if let Some(ov) = lower.overlay.take() {
                apply_color_overlay(&mut lower.buf.data, ov);
            }
            // Bake the lower layer's own mask into its alpha and drop it, so the
            // merged pixels (including the upper layer we're about to blend in)
            // aren't re-masked by it. The upper layer's mask is already baked in
            // by `render_layer` above.
            if let Some(mask) = lower.mask.take() {
                for (i, &m) in mask.iter().enumerate() {
                    let a = i * 4 + 3;
                    if a < lower.buf.data.len() {
                        lower.buf.data[a] =
                            ((lower.buf.data[a] as u16 * m as u16 + 127) / 255) as u8;
                    }
                }
            }
            blend_over(&mut lower.buf.data, &upper, upper_opacity);
        }
        self.layers.remove(idx);
        if self.active >= idx {
            self.active = self.active.saturating_sub(1);
        }
        self.editing_shape_id = None;
        true
    }

    /// Flatten the entire stack into a single Background layer holding the
    /// composited pixels. Pushes "Flatten Image".
    pub fn flatten_all(&mut self) {
        if self.layers.len() == 1
            && self.layers[0].text_annotations.is_empty()
            && self.layers[0].shape_annotations.is_empty()
        {
            return;
        }
        self.snap("Flatten Image");
        let data = composite_layers(&self.layers, self.width, self.height, None, None);
        let id = self.layers[0].id;
        let mut base = Layer::new(id, "Background".to_string(), self.width, self.height);
        base.buf.data = data;
        self.layers = vec![base];
        self.active = 0;
        self.editing_shape_id = None;
    }

    // ── Layer masks ───────────────────────────────────────────────────────
    // A mask is a grayscale buffer (255 = revealed, 0 = hidden) scaling the
    // layer's alpha at composite time (`render_layer`) — non-destructive until
    // applied. Paint it with `mask_paint_*`. All four mutators snap history.

    /// Add a fully-revealed (white) mask to layer `id`. Returns false if the
    /// layer isn't found or already has a valid mask. (No recomposite — a white
    /// mask is visually identical until you paint on it.)
    pub fn add_layer_mask(&mut self, id: u32) -> bool {
        let n = (self.width * self.height) as usize;
        let Some(idx) = self.layers.iter().position(|l| l.id == id) else {
            return false;
        };
        if self.layers[idx].mask.as_ref().is_some_and(|m| m.len() == n) {
            return false;
        }
        self.snap("Add Mask");
        self.layers[idx].mask = Some(vec![255u8; n]);
        true
    }

    /// Discard layer `id`'s mask (reveal everything again). False if it had none.
    /// Whether layer `id` currently has a mask.
    ///
    /// Restored 09-26-2026. It was deleted as an export "nothing calls", which
    /// was true on the day that branch was cut — `tests/selection_refine.rs`
    /// arrived on master afterwards (#233, v8.98) and calls it twice. The
    /// deletion only surfaced when the two met, and only under
    /// `cargo clippy --all-targets` with NO features, which is what the
    /// pre-push hook runs; `cargo test --features tiles` compiled fine.
    pub fn has_layer_mask(&self, id: u32) -> bool {
        self.layers.iter().any(|l| l.id == id && l.mask.is_some())
    }

    pub fn remove_layer_mask(&mut self, id: u32) -> bool {
        let Some(idx) = self.layers.iter().position(|l| l.id == id) else {
            return false;
        };
        if self.layers[idx].mask.is_none() {
            return false;
        }
        self.snap("Remove Mask");
        self.layers[idx].mask = None;
        self.recomposite();
        true
    }

    /// Bake layer `id`'s mask into its alpha permanently, then drop the mask
    /// (the masked-out pixels become genuinely transparent). False if no mask.
    pub fn apply_layer_mask(&mut self, id: u32) -> bool {
        let Some(idx) = self.layers.iter().position(|l| l.id == id) else {
            return false;
        };
        if self.layers[idx].mask.is_none() {
            return false;
        }
        self.snap("Apply Mask");
        if let Some(mask) = self.layers[idx].mask.take() {
            let data = &mut self.layers[idx].buf.data;
            for (i, &m) in mask.iter().enumerate() {
                let a = i * 4 + 3;
                if a < data.len() {
                    data[a] = ((data[a] as u16 * m as u16 + 127) / 255) as u8;
                }
            }
        }
        self.recomposite();
        true
    }

    /// Invert layer `id`'s mask (reveal↔hide). False if it has none.
    pub fn invert_layer_mask(&mut self, id: u32) -> bool {
        let Some(idx) = self.layers.iter().position(|l| l.id == id) else {
            return false;
        };
        if self.layers[idx].mask.is_none() {
            return false;
        }
        self.snap("Invert Mask");
        if let Some(mask) = self.layers[idx].mask.as_mut() {
            crate::simd::color::invert_u8(mask); // SIMD 255−x (scalar fallback)
        }
        self.recomposite();
        true
    }

    // ── Layer color overlay (non-destructive style) ──────────────────────
    // Photoshop's Color Overlay: a solid color tinting the layer's own pixels
    // at composite time (`render_layer`), clipped to its alpha and sitting
    // UNDER the mask. Reversible until `apply_layer_color_overlay` bakes it.

    /// Set (or update) layer `id`'s color overlay. `opacity` is 0..=1 and is
    /// clamped. Returns false only if the layer isn't found.
    ///
    /// ## History: one snap on the first set, none on adjustment
    /// The color swatches and the opacity slider both land here, and a slider
    /// drag fires this on every pointer move — snapping each one would bury the
    /// undo stack under a hundred identical "Color Overlay" entries. So the
    /// None → Some transition snaps (undo removes the overlay outright) and
    /// subsequent tweaks ride on that entry. `set_layer_opacity` already sets
    /// this precedent for a live-dragged layer property.
    pub fn set_layer_color_overlay(&mut self, id: u32, r: u8, g: u8, b: u8, opacity: f64) -> bool {
        let Some(idx) = self.layers.iter().position(|l| l.id == id) else {
            return false;
        };
        if self.layers[idx].overlay.is_none() {
            self.snap("Color Overlay");
        }
        self.layers[idx].overlay = Some(ColorOverlay {
            r,
            g,
            b,
            // Also JSON-visible: the overlay is emitted as
            // {"color":"#rrggbb","opacity":N} inside each layer (#79).
            opacity: sane_opacity(opacity),
        });
        self.recomposite();
        true
    }

    /// Discard layer `id`'s color overlay (back to its true colors). False if
    /// it had none.
    pub fn remove_layer_color_overlay(&mut self, id: u32) -> bool {
        let Some(idx) = self.layers.iter().position(|l| l.id == id) else {
            return false;
        };
        if self.layers[idx].overlay.is_none() {
            return false;
        }
        self.snap("Remove Color Overlay");
        self.layers[idx].overlay = None;
        self.recomposite();
        true
    }

    /// Bake layer `id`'s color overlay into its pixels permanently, then drop
    /// the style. False if it had none. Uses the same `apply_color_overlay` the
    /// live render does, so the baked pixels match what was on screen.
    pub fn apply_layer_color_overlay(&mut self, id: u32) -> bool {
        let Some(idx) = self.layers.iter().position(|l| l.id == id) else {
            return false;
        };
        if self.layers[idx].overlay.is_none() {
            return false;
        }
        self.snap("Apply Color Overlay");
        if let Some(ov) = self.layers[idx].overlay.take() {
            apply_color_overlay(&mut self.layers[idx].buf.data, ov);
        }
        self.recomposite();
        true
    }

    /// Whether layer `id` currently carries a color overlay.
    pub fn has_layer_color_overlay(&self, id: u32) -> bool {
        self.layers
            .iter()
            .any(|l| l.id == id && l.overlay.is_some())
    }

    // ── Layer persistence (serialize / restore) ──────────────────────────
    // These let the JS persistence layer round-trip the full layer stack
    // (pixels + per-layer overlays) across reloads. Serialization reads each
    // layer individually (not the active one); restore rebuilds the stack
    // without polluting history.

    /// PNG of a single layer's raw pixels (NOT composited, NOT including
    /// overlays — those serialize separately). Empty vec if index out of range.
    pub fn get_layer_png(&self, index: usize) -> Vec<u8> {
        match self.layers.get(index) {
            None => Vec::new(),
            Some(l) => codec::export_png(&l.buf),
        }
    }

    /// Layer `index`'s mask as raw grayscale bytes, one per pixel, row-major
    /// (255 = revealed, 0 = hidden). Empty when the layer has no mask or the
    /// index is out of range. For the `.ihorse` project file (ADR-117), which
    /// reads masks this way; the autosave reads them in `capture_state`.
    pub fn get_layer_mask(&self, index: usize) -> Vec<u8> {
        let n = (self.width * self.height) as usize;
        match self.layers.get(index).and_then(|l| l.mask.as_ref()) {
            Some(m) if m.len() == n => m.clone(),
            _ => Vec::new(),
        }
    }

    /// Put a saved mask back on layer `index` (ADR-117). `mask` is what
    /// `get_layer_mask` returned: one byte per pixel of the current canvas.
    /// A restore, not an edit: NO history step, so opening a project does not
    /// leave "Add Mask" on the undo stack. False, and nothing changes, when
    /// the index is out of range or the length is not width × height.
    pub fn restore_layer_mask(&mut self, index: usize, mask: &[u8]) -> bool {
        let n = (self.width * self.height) as usize;
        if mask.len() != n || index >= self.layers.len() {
            return false;
        }
        self.layers[index].mask = Some(mask.to_vec());
        self.recomposite();
        true
    }

    /// Put a saved Color Overlay back on layer `index`, the overlay's
    /// counterpart of `restore_layer_mask`: a restore, not an edit, so NO
    /// history step, and addressed by INDEX because a restore hands out new
    /// layer ids. A file open sends it right after `finish_layer_restore`, in
    /// the same burst of engine calls, so nothing can land between the
    /// rebuild and its overlays. False, and nothing changes, when the index is
    /// out of range.
    pub fn restore_layer_color_overlay(
        &mut self,
        index: usize,
        r: u8,
        g: u8,
        b: u8,
        opacity: f64,
    ) -> bool {
        let Some(layer) = self.layers.get_mut(index) else {
            return false;
        };
        layer.overlay = Some(ColorOverlay {
            r,
            g,
            b,
            opacity: sane_opacity(opacity),
        });
        self.recomposite();
        true
    }

    /// JSON of a specific layer's text annotations (mirrors `get_text_annotations`).
    pub fn get_layer_text_annotations(&self, index: usize) -> String {
        match self.layers.get(index) {
            None => String::from("[]"),
            Some(l) => annotations_to_json(&l.text_annotations),
        }
    }

    /// JSON of a specific layer's shape annotations (mirrors `get_shape_annotations`).
    pub fn get_layer_shape_annotations(&self, index: usize) -> String {
        match self.layers.get(index) {
            None => String::from("[]"),
            Some(l) => shapes_to_json(&l.shape_annotations),
        }
    }

    /// Begin rebuilding the layer stack from persisted data: empties the stack
    /// and clears history + id counters. Must be followed by one or more
    /// `push_restored_layer` calls and a `finish_layer_restore`.
    /// The active layer, or `None` while the stack is empty — which it is
    /// between `begin_layer_restore` and `finish_layer_restore`. A saved
    /// photo is rebuilt over many separate worker messages, and the UI's own
    /// polls (annotation lists, hit tests) share that queue, so a read can
    /// land mid-rebuild. Indexing `self.layers[self.active]` there panicked
    /// (annotations.rs `get_text_annotations` / `get_shape_annotations`,
    /// measured on fast photo switching), and a panic poisons the instance
    /// for the rest of the session: black canvas, hung loads, and saves that
    /// captured the wrong document. Read-only getters go through this.
    pub(crate) fn active_layer(&self) -> Option<&Layer> {
        self.layers.get(self.active)
    }

    pub fn begin_layer_restore(&mut self) {
        self.layers.clear();
        self.hist.clear();
        self.editing_shape_id = None;
        self.editing_text_id = None;
        self.next_text_id = 1;
        self.next_shape_id = 1;
        self.text_restore_target = (0, 0);
        self.next_layer_id = 1;
        self.restore_text_id = 0;
    }

    /// `begin_layer_restore` WITHOUT clearing history, for the v7 restore
    /// (ADR-112): each saved step is rebuilt as the live document and then
    /// moved into history with `stash_live_as_snapshot`, so the history built
    /// so far has to survive the next step's rebuild.
    ///
    /// The text and shape id counters are NOT reset here: they only grow, so
    /// an id handed out in one step is never handed out again in a later step
    /// or the live document. (`restore_snapshot` does not touch the counters,
    /// so a reset would let an undo bring back a text whose id the next new
    /// text then reuses.) Layer ids do restart: each step is its own stack.
    pub fn begin_layer_restore_keep_history(&mut self) {
        self.layers.clear();
        self.editing_shape_id = None;
        self.editing_text_id = None;
        self.text_restore_target = (0, 0);
        self.next_layer_id = 1;
        self.restore_text_id = 0;
    }

    /// Make the NEXT `restore_text_annotation` use `id` instead of minting one
    /// (ADR-112: a v7 restore keeps each text's saved id). One-shot: the call
    /// after that mints again. `next_text_id` moves past `id`, so no later text
    /// can collide with it. An id already on the target layer is not reused;
    /// that text gets a fresh one instead. 0 clears it.
    pub fn set_text_restore_id(&mut self, id: u32) {
        self.restore_text_id = id;
    }

    /// Append a restored layer (bottom → top order) from raw RGBA `pixels` and
    /// make it active so subsequent `restore_text_annotation` /
    /// `restore_shape_annotation` calls attach to it. The first restored layer
    /// establishes the canvas dimensions. No history. Returns the layer id.
    ///
    /// `pixels` is taken by value: wasm-bindgen has already copied the JS
    /// array into wasm memory, and that buffer becomes the layer's. Borrowed,
    /// the pixels were in wasm twice at the peak (that copy, then the layer's
    /// own), and a restore of many steps grew memory by one extra document
    /// per step (ADR-113 "Measured", 12-18-2026). Pixels of the wrong size
    /// still give a transparent layer of the canvas's size.
    pub fn push_restored_layer(
        &mut self,
        pixels: Vec<u8>,
        w: u32,
        h: u32,
        name: &str,
        visible: bool,
        opacity: f64,
    ) -> u32 {
        if self.layers.is_empty() {
            self.frame = None; // `set_frame` gives a saved one back
            self.width = w;
            self.height = h;
        }
        let id = self.next_layer_id;
        self.next_layer_id = self.next_layer_id.wrapping_add(1).max(1);
        let len = (self.width as usize) * (self.height as usize) * 4;
        let buf = if pixels.len() == len {
            ImageBuffer {
                width: self.width,
                height: self.height,
                data: pixels,
            }
        } else {
            ImageBuffer::new(self.width, self.height)
        };
        self.layers.push(Layer {
            id,
            name: if name.is_empty() {
                format!("Layer {}", id)
            } else {
                name.to_string()
            },
            // Content by default; `finish_layer_restore` promotes the bottom
            // layer to Canvas when the persisted document was an artboard (see
            // its legacy-read doc). A restored layer is never assumed to be a
            // Canvas here — at push time the stack is still incomplete, so
            // "is this the bottom of a multi-layer document?" has no answer yet.
            kind: LayerKind::Content,
            visible,
            // The .ora import path: `parseFloat` on a file attribute (#79).
            opacity: sane_opacity(opacity),
            buf,
            // The mask and the Color Overlay go on after the whole stack is
            // pushed, by index, with `restore_layer_mask` and
            // `restore_layer_color_overlay` (the autosave's MASK trailer, a
            // `.ihorse`, a PSD).
            mask: None,
            overlay: None,
            text_annotations: Vec::new(),
            shape_annotations: Vec::new(),
        });
        self.active = self.layers.len() - 1;
        id
    }

    /// Where the next `restore_text_annotation` calls put their text: `stack`
    /// 0 = the active layer (the default), 1 = undo snapshot `index`, 2 = redo
    /// snapshot `index`. Reset to the layer by `begin_layer_restore`.
    ///
    /// This replaced `push_annotation_to_undo_snapshot` / `_redo_snapshot`,
    /// which took only the first 19 fields: every text re-injected into the
    /// history after a reload from the archive lost its box, its perspective,
    /// its shadow and its outline, so the first undo after that reload put the
    /// text back unwrapped (33a, ADR-024-F7). With one restore call there is
    /// one argument list, and a field added to it reaches all three.
    pub fn set_text_restore_target(&mut self, stack: u8, index: usize) {
        self.text_restore_target = (stack, index);
    }

    /// Restore a text annotation WITHOUT pushing history, onto the active
    /// (just-pushed) layer or the history snapshot `set_text_restore_target`
    /// named. Mirrors `restore_shape_annotation` for text. The tile is rebuilt
    /// from config; a fresh id is assigned. Returns 0, adding nothing, when the
    /// target snapshot doesn't exist.
    #[allow(clippy::too_many_arguments)]
    pub fn restore_text_annotation(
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
        shadow_box: bool,
        shadow_text: bool,
        shadow_r: u8,
        shadow_g: u8,
        shadow_b: u8,
        shadow_a: u8,
        shadow_dx: i32,
        shadow_dy: i32,
        shadow_blur: u32,
        // The typeface. Carried since v8.76 - it was the first of the four
        // appended text axes to reach this path, and for two versions it was
        // the ONLY one, on the argument that a lost font has no handle to grab
        // while a lost box "degrades to a look the user can restore with a
        // drag". That argument was wrong about the user: a box dragged narrow
        // comes back as text running off the canvas, and the drag that would
        // restore it is the same drag that got lost. The other three follow
        // below.
        font_id: &str,
        // THE THREE AXES THAT USED TO BE DROPPED HERE - ADR-060.
        //
        // Until v8.81 this path hard-coded `0`, `0` and the identity quad and
        // said so in three comments filed as ADR-024-F7: "the op-log path
        // (which DOES carry it) is the one the resume actually uses." That
        // premise is FALSE in the case that matters. Measured on production
        // 2026-09-20: in every run where the user dragged the text box before
        // the first save, no op log was persisted at all, so the resume landed
        // on exactly this path - the one that carried none of it - and the
        // text came back unwrapped, on one line, running off the canvas.
        //
        // `annotations_to_json` has always written all three. The archive
        // stripper dropped them on the way to disk and this signature had
        // nowhere to put them if it had not; both halves are fixed together
        // because either one alone still loses the box.
        wrap_width: u32,
        box_height: u32,
        // The normalized corner quad as a flat `[x0,y0,x1,y1,x2,y2,x3,y3]` -
        // `annotations_to_json`'s own layout, so the persisted JSON rides
        // straight in. Any OTHER length means "no quad recorded", which is
        // every archive written before v8.81, and restores to the identity:
        // exactly what those documents meant.
        perspective: &[f32],
        // The text OUTLINE, as `annotations_to_json` writes it. An archive
        // written before the outline existed has none of these and JS passes
        // zeros: width 0 is "no outline", exactly what that document meant.
        stroke_width: u32,
        stroke_r: u8,
        stroke_g: u8,
        stroke_b: u8,
        stroke_a: u8,
        // Where the text sits in its box, `row * 3 + column` (v16, ADR-104).
        // An archive written before it has none and JS passes 0: top-left.
        align: u8,
        // The BOX BORDER (v17, ADR-109), as `annotations_to_json` writes it.
        // An archive written before it has none and JS passes zeros: width 0
        // is "no border", exactly what that document meant.
        border_width: u32,
        border_r: u8,
        border_g: u8,
        border_b: u8,
        border_a: u8,
        // The glyph fill's ALPHA (v18), as `annotations_to_json` writes it
        // (`"a"`). Optional and last: an archive written before it has no key,
        // JS passes `undefined`, and the text restores opaque — what it was.
        a: Option<u8>,
    ) -> u32 {
        let wanted = std::mem::take(&mut self.restore_text_id);
        let taken = wanted != 0
            && self
                .text_restore_layer()
                .is_some_and(|l| l.text_annotations.iter().any(|a| a.id == wanted));
        let id = if wanted != 0 && !taken {
            self.next_text_id = self.next_text_id.max(wanted.wrapping_add(1).max(1));
            wanted
        } else {
            let id = self.next_text_id;
            self.next_text_id = self.next_text_id.wrapping_add(1).max(1);
            id
        };
        let quad = if perspective.len() == 8 {
            [
                (perspective[0], perspective[1]),
                (perspective[2], perspective[3]),
                (perspective[4], perspective[5]),
                (perspective[6], perspective[7]),
            ]
        } else {
            crate::perspective::IDENTITY_QUAD
        };
        let ann = build_text_annotation(
            id,
            text,
            wrap_width,
            box_height,
            quad,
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
            crate::annotations::TextStroke::new(
                stroke_width,
                stroke_r,
                stroke_g,
                stroke_b,
                stroke_a,
            ),
            align,
            crate::annotations::TextBorder::new(
                border_width,
                border_r,
                border_g,
                border_b,
                border_a,
            ),
            a.unwrap_or(255),
        );
        let layer = match self.text_restore_target {
            (0, _) => self.layers.get_mut(self.active),
            (stack, index) => {
                let snap = if stack == 1 {
                    self.hist.undo_stack.get_mut(index)
                } else {
                    self.hist.redo_stack.get_mut(index)
                };
                snap.and_then(|snap| {
                    snap.png.take(); // its pixels change: the cached PNG is stale
                    let a = snap.active;
                    snap.layers.get_mut(a)
                })
            }
        };
        match layer {
            Some(layer) => {
                layer.text_annotations.push(ann);
                id
            }
            None => 0,
        }
    }

    /// The layer the next `restore_text_annotation` writes to, read-only.
    fn text_restore_layer(&self) -> Option<&Layer> {
        match self.text_restore_target {
            (0, _) => self.layers.get(self.active),
            (stack, index) => {
                let snap = if stack == 1 {
                    self.hist.undo_stack.get(index)
                } else {
                    self.hist.redo_stack.get(index)
                };
                snap.and_then(|s| s.layers.get(s.active))
            }
        }
    }

    /// Finish a layer-restore: recover the Canvas flag for documents persisted
    /// before it existed, clamp the active layer to `active_index`, guarantee a
    /// non-empty stack, and rebuild the composite cache.
    ///
    /// ## The legacy read (ADR-016 step 6)
    /// Persisted documents predate `kind` — they carry only a layer NAME, and
    /// the archive that wrote them called the artboard fill "Background". These
    /// are real user documents with no backup, so they must still open with the
    /// fill understood as the Canvas.
    ///
    /// Inferring from the name ALONE is what the ADR's pre-mortem warns
    /// against, and it is not paranoia: an artboard-OFF document whose bottom
    /// layer is the PHOTO is also named "Background" (`load_image`), and one
    /// pasted layer makes it a >1-layer document — indistinguishable by name.
    /// Calling that photo a Canvas would hand the op log the wrong content
    /// plane and drop the photo from exports.
    ///
    /// So the name is necessary but not sufficient: the layer must ALSO be a
    /// uniform fill, which every `load_image_artboard` / `set_artboard_border`
    /// canvas is by construction and a photograph is not. The only documents
    /// this can misread are ones whose bottom layer is a perfectly solid
    /// color — and there the misreading is harmless, because the Canvas
    /// metadata reproduces that exact plane at composite time.
    pub fn finish_layer_restore(&mut self, active_index: usize) {
        if self.layers.is_empty() {
            self.layers.push(Layer::new(
                1,
                "Background".to_string(),
                self.width,
                self.height,
            ));
            self.next_layer_id = 2;
        }
        if self.layers.len() > 1 {
            let bottom = &mut self.layers[0];
            let named_like_a_canvas =
                bottom.name == CANVAS_LAYER_NAME || bottom.name == "Background";
            if named_like_a_canvas && bottom.is_uniform_fill() {
                bottom.kind = LayerKind::Canvas;
                bottom.name = CANVAS_LAYER_NAME.to_string();
            }
        }
        self.active = active_index.min(self.layers.len() - 1);
        self.editing_shape_id = None;
        self.recomposite();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A `w×h` buffer of one repeated RGBA value.
    fn solid(w: u32, h: u32, rgba: [u8; 4]) -> Vec<u8> {
        let mut v = Vec::with_capacity((w * h * 4) as usize);
        for _ in 0..(w * h) {
            v.extend_from_slice(&rgba);
        }
        v
    }

    /// One pixel of the COMPOSITE (what the canvas shows), not of a layer.
    fn px(tool: &ImageHorseTool, x: u32, y: u32) -> [u8; 4] {
        let data = tool.get_image_data();
        let i = ((y * tool.width + x) * 4) as usize;
        [data[i], data[i + 1], data[i + 2], data[i + 3]]
    }

    // ── Rotated text anchor (ADR-050) ────────────────────────────────────

    /// Ink bounding box of the composite — where the drawn pixels actually
    /// START. This is the measurement that caught the bug: the ANNOTATION's
    /// stored (x, y) never moved, so anything asserting on that would have
    /// passed throughout. Only the pixels moved.
    fn ink_min(tool: &ImageHorseTool) -> Option<(u32, u32)> {
        let data = tool.get_image_data();
        let (mut mx, mut my) = (u32::MAX, u32::MAX);
        for y in 0..tool.height {
            for x in 0..tool.width {
                let i = ((y * tool.width + x) * 4) as usize;
                // The canvas starts white; ink is anything darker.
                if data[i] < 200 || data[i + 1] < 200 || data[i + 2] < 200 {
                    mx = mx.min(x);
                    my = my.min(y);
                }
            }
        }
        (mx != u32::MAX).then_some((mx, my))
    }

    fn text_at_angle(text: &str, deg: f64) -> Option<(u32, u32)> {
        let mut t = ImageHorseTool::new(600, 400);
        t.load_image(&solid(600, 400, [255, 255, 255, 255]));
        // (text, font_size, r, g, b, bold, x, y, rotation_deg, background_kind,
        //  bg_r, bg_g, bg_b, bg_a, bg_padding, bg_corner_radius, bg_tail)
        t.add_text_annotation(
            text, 24.0, 0, 0, 0, false, 100, 100, deg, 0, 0, 0, 0, 0, 0, 0, 0, "",
        );
        ink_min(&t)
    }

    /// THE ADR-050 REGRESSION. Rotation used to pivot about the unrotated
    /// tile's CENTER, and that center is `tile_w / 2` — a function of the
    /// text's own length. So typing moved the committed ink: measured at 30°,
    /// ink minX/minY went (107, 104) -> (118, 67) for the same text getting
    /// four times longer.
    ///
    /// ⚠️ The obvious test — assert the annotation's stored (x, y) — is
    /// VACUOUS here. (x, y) was always stable; the tile OFFSET moved under it.
    /// Assert on pixels or assert on nothing.
    #[test]
    fn rotated_text_ink_origin_does_not_move_as_the_text_grows() {
        let short = text_at_angle("AAA", 30.0).expect("short text drew ink"); // allow: rust-panic
        let long = text_at_angle("AAA AAA AAA AAA", 30.0).expect("long text drew ink"); // allow: rust-panic
        assert_eq!(
            short, long,
            "rotated ink origin moved as the text grew: {short:?} -> {long:?} \
             (ADR-050 — the pivot must not depend on tile width)"
        );
    }

    /// The control. If 0° ever starts drifting too, the test above would still
    /// pass while the feature was broken for everyone.
    #[test]
    fn unrotated_text_ink_origin_was_already_stable_and_stays_so() {
        let short = text_at_angle("AAA", 0.0).expect("short text drew ink"); // allow: rust-panic
        let long = text_at_angle("AAA AAA AAA AAA", 0.0).expect("long text drew ink"); // allow: rust-panic
        assert_eq!(
            short, long,
            "unrotated ink origin moved: {short:?} -> {long:?}"
        );
    }

    /// Rotating by zero must be the identity the early-return already assumes,
    /// and the offset helper must agree with it — otherwise text jumps the
    /// instant a user nudges the angle off 0.
    #[test]
    fn offset_helper_is_continuous_across_the_zero_angle_early_return() {
        // A hair over the 0.5 deg early-return threshold: the offset here must
        // be within a pixel of the (0, 0) the early return hands back.
        let (w, h) = (200u32, 60u32);
        let rot = crate::text::rotate_pixels(&vec![0u8; (w * h * 4) as usize], w, h, 0.6);
        let (ox, oy) = crate::text::rotated_tile_offset(w, h, rot.width, rot.height, 0.6);
        assert!(
            ox.abs() <= 2 && oy.abs() <= 2,
            "offset jumps at the early-return boundary: ({ox}, {oy})"
        );
    }

    // ── Color overlay (Photoshop's Color Overlay layer style) ───────────

    /// THE trap this feature had: `composite_layers_into`'s fast path copies a
    /// lone opaque un-overlaid layer straight out without calling
    /// `render_layer` at all. A single-layer document — the common case, what
    /// `load_image` produces — takes that path, so an overlay applied only
    /// inside `render_layer` would be invisible for exactly the documents most
    /// users have, while working fine the moment a second layer existed.
    #[test]
    fn color_overlay_tints_through_the_single_visible_layer_fast_path() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [255, 255, 255, 255]));
        assert_eq!(t.layer_count(), 1, "precondition: the fast path's shape");
        let id = t.layers[t.active].id;

        assert!(t.set_layer_color_overlay(id, 255, 0, 0, 1.0));
        assert_eq!(
            px(&t, 1, 1),
            [255, 0, 0, 255],
            "a full-opacity overlay recolors the layer"
        );
    }

    /// The overlay is clipped to the layer's own alpha: it tints what is there
    /// and never fills the frame. Alpha itself is untouched, so the layer keeps
    /// its exact silhouette (this is what separates an overlay from a fill).
    #[test]
    fn color_overlay_never_changes_alpha_or_paints_empty_pixels() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [0, 0, 0, 0])); // fully transparent layer
        let id = t.layers[t.active].id;
        // One opaque pixel in an otherwise empty layer.
        t.layers[t.active].buf.data[0..4].copy_from_slice(&[10, 20, 30, 255]);
        t.recomposite();

        assert!(t.set_layer_color_overlay(id, 0, 0, 255, 1.0));
        assert_eq!(px(&t, 0, 0), [0, 0, 255, 255], "the opaque pixel is tinted");
        assert_eq!(
            px(&t, 2, 2),
            [0, 0, 0, 0],
            "a transparent pixel stays fully transparent — no frame fill"
        );
    }

    /// Half opacity is a straight lerp toward the overlay color, and it is the
    /// SAME arithmetic on the live path and the bake path — `apply` must not
    /// shift the image it was previewing.
    #[test]
    fn apply_color_overlay_bakes_exactly_what_was_on_screen() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [0, 0, 0, 255]));
        let id = t.layers[t.active].id;

        assert!(t.set_layer_color_overlay(id, 255, 255, 255, 0.5));
        let live = px(&t, 2, 2);
        assert_eq!(live, [128, 128, 128, 255], "black + 50% white = mid gray");

        assert!(t.apply_layer_color_overlay(id));
        assert_eq!(px(&t, 2, 2), live, "bake must not move the pixels");
        assert!(
            !t.has_layer_color_overlay(id),
            "the style is consumed once baked"
        );
        assert!(
            !t.apply_layer_color_overlay(id),
            "nothing left to apply a second time"
        );
    }

    /// History contract (documented on `set_layer_color_overlay`): the first
    /// set snaps so undo can remove the style, and adjusting color/opacity
    /// afterwards rides on that one entry rather than flooding the undo stack
    /// — the opacity slider fires this on every pointer move.
    #[test]
    fn color_overlay_snaps_once_then_adjusts_free() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [255, 255, 255, 255]));
        let id = t.layers[t.active].id;
        let base = t.undo_count();

        t.set_layer_color_overlay(id, 255, 0, 0, 1.0);
        assert_eq!(t.undo_count(), base + 1, "the first set is undoable");
        for op in [0.9, 0.8, 0.7, 0.6] {
            t.set_layer_color_overlay(id, 0, 255, 0, op);
        }
        assert_eq!(
            t.undo_count(),
            base + 1,
            "a slider drag must not push four more entries"
        );

        assert!(t.undo());
        assert!(
            !t.has_layer_color_overlay(id),
            "one undo clears the overlay entirely"
        );
        assert_eq!(
            px(&t, 1, 1),
            [255, 255, 255, 255],
            "and restores the pixels"
        );
    }

    /// `remove` discards the style non-destructively — the pixels underneath
    /// come back untouched, which is the whole point of it being a style.
    #[test]
    fn remove_color_overlay_restores_the_true_pixels() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [12, 34, 56, 255]));
        let id = t.layers[t.active].id;

        assert!(!t.remove_layer_color_overlay(id), "nothing to remove yet");
        t.set_layer_color_overlay(id, 255, 0, 0, 1.0);
        assert!(t.remove_layer_color_overlay(id));
        assert_eq!(px(&t, 1, 1), [12, 34, 56, 255]);
    }

    /// The UI decides between "Add color overlay" and the live controls from
    /// this JSON, so `overlay` must be present as an explicit `null` when unset
    /// and carry color + opacity when set.
    #[test]
    fn get_layers_reports_the_color_overlay() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [255, 255, 255, 255]));
        let id = t.layers[t.active].id;

        assert!(
            t.get_layers().contains("\"overlay\":null"),
            "unset must serialize as null, not a missing key: {}",
            t.get_layers()
        );

        t.set_layer_color_overlay(id, 0x33, 0x66, 0x99, 0.25);
        let js = t.get_layers();
        assert!(
            js.contains("\"overlay\":{\"color\":\"#336699\",\"opacity\":0.25}"),
            "got {js}"
        );
    }

    /// `merge_down` flattens the LOWER layer by hand rather than through
    /// `render_layer`, so its overlay needs baking explicitly. Without that the
    /// style vanishes at merge time — silently, since the merge itself works.
    #[test]
    fn merge_down_bakes_the_lower_layers_color_overlay() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [0, 0, 0, 255]));
        let lower_id = t.layers[t.active].id;
        t.set_layer_color_overlay(lower_id, 255, 255, 255, 1.0);

        let upper_id = t.add_layer("Upper"); // transparent, above the base
        assert!(t.merge_down(upper_id));

        assert_eq!(
            px(&t, 1, 1),
            [255, 255, 255, 255],
            "the lower layer's overlay must survive the merge as pixels"
        );
    }

    /// `annotation_ink_offset` must agree with the REAL tile builder: build
    /// the tile with a fully transparent background (isolates the glyph ink
    /// inside the true bg-kind geometry — margins still apply) and no
    /// shadow/rotation, then assert the tile's ink bounds start exactly at
    /// the predicted offset. Covers plain / rect / bubble across paddings
    /// and font sizes so the overlay's anchor mapping can't silently drift
    /// from `build_annotation_tile`.
    ///
    /// v8.41 added `box_height` to the tile builder, so the sweep covers it:
    /// 0 (box sized to the text), a height SHORTER than the text (a minimum,
    /// not a clip — must change nothing), and heights taller than it. The
    /// prediction does NOT take a height, and that is the property under test
    /// — the box grows below top-aligned text, so the ink must not move.
    #[test]
    fn ink_offset_matches_tile_geometry() {
        for &kind in &[0u8, 1, 2] {
            for &pad in &[0u32, 8, 24] {
                for &fs in &[16.0f32, 24.0, 54.0] {
                    for &bold in &[false, true] {
                        for &box_h in &[0u32, 4, 90, 240] {
                            let (tile, w, h, off_x, off_y) = build_annotation_tile(
                                "Hg",
                                fs,
                                box_h,
                                255,
                                255,
                                255,
                                bold,
                                0.0,
                                kind,
                                0,
                                0,
                                0,
                                0, // bg_a = 0: transparent bg, geometry unchanged
                                pad,
                                6,
                                135,
                                false,
                                false,
                                0,
                                0,
                                0,
                                0,
                                0,
                                0,
                                0,
                                "",
                                Default::default(),
                                0,
                                0,
                                Default::default(),
                                255,
                            );
                            assert_eq!((off_x, off_y), (0, 0), "unrotated tile offset");
                            let ink = crate::utils::ink_bounds(&tile, w, h)
                                .expect("tile has visible ink"); // allow: rust-panic
                            let want = annotation_ink_offset("Hg", fs, bold, kind, pad, "");
                            assert_eq!(
                                (ink.0 as i32, ink.1 as i32),
                                want,
                                "kind={kind} pad={pad} fs={fs} bold={bold} box_h={box_h}"
                            );
                        }
                    }
                }
            }
        }
    }

    /// A box TALLER than its text grows the tile to exactly that height and
    /// leaves the text at the top; a box shorter than the text (or 0) leaves
    /// the tile exactly as it was. Pinned on the no-background fast path,
    /// where the tile height IS the box height with nothing else added.
    #[test]
    fn box_height_grows_the_tile_downwards_and_leaves_the_text_at_the_top() {
        let plain = |box_h: u32| {
            let (tile, w, h, _, _) = build_annotation_tile(
                "Hg",
                24.0,
                box_h,
                255,
                255,
                255,
                false,
                0.0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                false,
                false,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                "",
                Default::default(),
                0,
                0,
                Default::default(),
                255,
            );
            let ink = crate::utils::ink_bounds(&tile, w, h).expect("tile has visible ink"); // allow: rust-panic
            (w, h, ink.1)
        };
        let (nat_w, nat_h, nat_ink_y) = plain(0);
        assert_eq!(
            plain(nat_h - 1),
            (nat_w, nat_h, nat_ink_y),
            "a shorter box is a floor, not a clip"
        );
        assert_eq!(
            plain(nat_h),
            (nat_w, nat_h, nat_ink_y),
            "an exact box changes nothing"
        );
        let tall = nat_h + 100;
        assert_eq!(
            plain(tall),
            (nat_w, tall, nat_ink_y),
            "a taller box IS the tile height, and the text stays put at the top"
        );
    }

    /// Bubble margin = ceil(TAIL_LEN) + ceil(TAIL_HALF); other kinds 0.
    #[test]
    fn tail_margin_values() {
        assert_eq!(tail_margin(0), 0);
        assert_eq!(tail_margin(1), 0);
        assert_eq!(
            tail_margin(2),
            (TAIL_LEN.ceil() as u32) + (TAIL_HALF.ceil() as u32)
        );
    }
}

#[cfg(test)]
mod opaque_annotation_composite_tests {
    use super::*;
    use crate::ImageHorseTool;

    #[test]
    fn overlay_fast_path_is_byte_identical_to_the_generic_compositor() {
        for alpha in [255, 90, 0] {
            let mut t = ImageHorseTool::new(64, 64);
            let mut pixels = vec![170; 64 * 64 * 4];
            for px in pixels.chunks_exact_mut(4) {
                px[3] = alpha;
            }
            t.load_image(&pixels);
            t.add_pin_annotation(5.0, 5.0, 29.0, 29.0, 12, "#ef4444", 0);
            t.add_bezier_annotation(
                &[10.0, 40.0, 20.0, 30.0, 30.0, 50.0, 50.0, 40.0],
                "#00ff00",
                3.0,
                0,
                "#000000",
            );
            for editing in [None, Some(1)] {
                let mut fast = Vec::new();
                let mut generic = Vec::new();
                composite_layers_into(&mut fast, &t.layers, 64, 64, editing, None, None, None);
                // A nonexistent hidden layer bypasses only the fast-path gate.
                composite_layers_into(
                    &mut generic,
                    &t.layers,
                    64,
                    64,
                    editing,
                    None,
                    None,
                    Some(usize::MAX),
                );
                assert_eq!(fast, generic, "alpha={alpha}, editing={editing:?}");
            }
        }
    }
}

#[cfg(test)]
mod text_stroke_tile_tests {
    use super::*;
    use crate::annotations::TextStroke;

    fn tile(kind: u8, rot: f64, stroke: TextStroke) -> (Vec<u8>, u32, u32, i32, i32) {
        build_annotation_tile(
            "Hg",
            32.0,
            0,
            255,
            255,
            255,
            true,
            rot,
            kind,
            0,
            0,
            255,
            255,
            6,
            16,
            135,
            false,
            false,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            "",
            stroke,
            0,
            0,
            Default::default(),
            255,
        )
    }

    /// The glyph pixels of the outlined tile, put back at their canvas
    /// position, are exactly where the plain tile put them — for no
    /// background, a box and a bubble. The outline grows the tile OUTWARD.
    #[test]
    fn an_outline_never_moves_the_letters() {
        let red = TextStroke::new(4, 255, 0, 0, 255);
        for kind in [0u8, 1, 2] {
            let (p, pw, ph, px, py) = tile(kind, 0.0, TextStroke::default());
            let (o, ow, oh, ox, oy) = tile(kind, 0.0, red);
            assert_eq!((ow, oh), (pw + 8, ph + 8), "kind {kind}: grows 4 px a side");
            assert_eq!(
                (ox - px, oy - py),
                (-4, -4),
                "kind {kind}: origin moves out"
            );
            // Every fully-opaque WHITE pixel of the plain tile is still white
            // at the same canvas position in the outlined one.
            for y in 0..ph {
                for x in 0..pw {
                    let i = ((y * pw + x) * 4) as usize;
                    if p[i..i + 4] != [255, 255, 255, 255] {
                        continue;
                    }
                    let j = (((y + 4) * ow + (x + 4)) * 4) as usize;
                    assert_eq!(
                        &o[j..j + 4],
                        &[255, 255, 255, 255],
                        "kind {kind} at ({x},{y})"
                    );
                }
            }
            assert!(
                o.chunks_exact(4).any(|c| c == [255, 0, 0, 255]),
                "kind {kind}: the outline is drawn"
            );
        }
    }

    /// Rotated, the pivot stays the annotation's top-left: the outlined
    /// tile's center lands where the plain one's does.
    #[test]
    fn a_rotated_outline_keeps_the_pivot() {
        let red = TextStroke::new(5, 255, 0, 0, 255);
        let (_, pw, ph, px, py) = tile(0, 30.0, TextStroke::default());
        let (_, ow, oh, ox, oy) = tile(0, 30.0, red);
        let pc = (px as f32 + pw as f32 / 2.0, py as f32 + ph as f32 / 2.0);
        let oc = (ox as f32 + ow as f32 / 2.0, oy as f32 + oh as f32 / 2.0);
        assert!(
            (pc.0 - oc.0).abs() <= 1.0 && (pc.1 - oc.1).abs() <= 1.0,
            "{pc:?} vs {oc:?}"
        );
    }

    #[test]
    fn zero_width_or_alpha_is_no_outline() {
        assert_eq!(TextStroke::new(0, 1, 2, 3, 255), TextStroke::default());
        assert_eq!(TextStroke::new(5, 1, 2, 3, 0), TextStroke::default());
        assert_eq!(
            TextStroke::new(500, 1, 2, 3, 255).width,
            crate::annotations::MAX_TEXT_STROKE_WIDTH
        );
        assert_eq!(
            tile(1, 0.0, TextStroke::default()),
            tile(1, 0.0, TextStroke::new(0, 255, 0, 0, 255))
        );
    }
}

#[cfg(test)]
mod text_border_tile_tests {
    //! The box border (v17, ADR-109): a ring of the box's own coverage mask,
    //! inside its edge, so it never moves the text or grows the tile.
    use super::*;
    use crate::annotations::TextBorder;

    /// Green text on a transparent rect (bg alpha 0), square corners, padding
    /// 10 — the stamp's own recipe.
    fn tile(kind: u8, rot: f64, border: TextBorder) -> (Vec<u8>, u32, u32, i32, i32) {
        build_annotation_tile(
            "OK",
            32.0,
            0,
            0,
            160,
            0,
            true,
            rot,
            kind,
            0,
            160,
            0,
            0,
            10,
            0,
            90,
            false,
            false,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            "",
            Default::default(),
            1,
            0,
            border,
            255,
        )
    }

    /// Brute force: for each inside pixel, the distance to the nearest
    /// outside pixel center (the surround counts as outside).
    fn brute_ring(cov: &[f32], w: u32, h: u32, width: u32) -> Vec<f32> {
        let (w, h) = (w as i32, h as i32);
        let outside =
            |x: i32, y: i32| x < 0 || y < 0 || x >= w || y >= h || cov[(y * w + x) as usize] < 0.5;
        let mut out = vec![0f32; (w * h) as usize];
        for y in 0..h {
            for x in 0..w {
                let c = cov[(y * w + x) as usize];
                if c <= 0.0 {
                    continue;
                }
                let mut best = f64::INFINITY;
                for oy in -1..=h {
                    for ox in -1..=w {
                        if outside(ox, oy) {
                            let d = (((ox - x).pow(2) + (oy - y).pow(2)) as f64).sqrt();
                            best = best.min(d);
                        }
                    }
                }
                out[(y * w + x) as usize] = c * (width as f64 + 1.0 - best).clamp(0.0, 1.0) as f32;
            }
        }
        out
    }

    #[test]
    fn the_ring_matches_a_brute_force_distance_on_any_mask() {
        // A rounded rect, a bubble-ish union, and a noisy blob.
        let (w, h) = (37u32, 29u32);
        let mut masks: Vec<Vec<f32>> = Vec::new();
        let mut rr = vec![0f32; (w * h) as usize];
        crate::drawing::rounded_rect_coverage(&mut rr, w, h, 3, 4, 30, 24, 7);
        masks.push(rr.clone());
        crate::drawing::triangle_coverage(
            &mut rr,
            w as i32,
            h as i32,
            (20.0, 22.0),
            (28.0, 22.0),
            (34.0, 28.0),
        );
        masks.push(rr);
        let mut seed = 0x2545_f491u32;
        masks.push(
            (0..w * h)
                .map(|_| {
                    seed ^= seed << 13;
                    seed ^= seed >> 17;
                    seed ^= seed << 5;
                    (seed % 1000) as f32 / 999.0
                })
                .collect(),
        );
        masks.push(vec![1.0; (w * h) as usize]); // fills the tile edge to edge
        for (m, cov) in masks.iter().enumerate() {
            for width in [1u32, 2, 3, 6] {
                let fast = box_border_ring(cov, w, h, width);
                let slow = brute_ring(cov, w, h, width);
                for (i, (a, b)) in fast.iter().zip(&slow).enumerate() {
                    assert!(
                        (a - b).abs() < 1e-4,
                        "mask {m} width {width} px {i}: {a} vs {b}"
                    );
                }
            }
        }
    }

    #[test]
    fn a_square_box_gets_a_band_exactly_width_pixels_wide() {
        let (w, h) = (20u32, 12u32);
        let mut cov = vec![0f32; (w * h) as usize];
        crate::drawing::rounded_rect_coverage(&mut cov, w, h, 2, 2, 18, 10, 0);
        let ring = box_border_ring(&cov, w, h, 3);
        // Middle row, walking in from the left edge of the box at x = 2.
        let row = 6 * w as usize;
        let along: Vec<f32> = (0..10).map(|x| ring[row + x]).collect();
        assert_eq!(&along[..2], &[0.0, 0.0], "outside the box");
        assert_eq!(&along[2..5], &[1.0, 1.0, 1.0], "3 px of border");
        assert_eq!(along[5], 0.0, "then the inside is untouched");
    }

    /// The border is inside the box: the tile, its offset and the letters are
    /// exactly where they were, for a rect, a bubble, and rotated.
    #[test]
    fn a_border_never_moves_the_tile_or_the_text() {
        let red = TextBorder::new(4, 255, 0, 0, 255);
        for (kind, rot) in [(1u8, 0.0), (2, 0.0), (1, -5.0)] {
            let (p, pw, ph, px, py) = tile(kind, rot, TextBorder::default());
            let (o, ow, oh, ox, oy) = tile(kind, rot, red);
            assert_eq!((ow, oh, ox, oy), (pw, ph, px, py), "kind {kind} rot {rot}");
            if rot == 0.0 {
                // Every pixel of the plain tile that has ink — the green
                // letters — is identical in the bordered one.
                for (i, (a, b)) in p.chunks_exact(4).zip(o.chunks_exact(4)).enumerate() {
                    if a[3] == 255 && a[1] == 160 {
                        assert_eq!(a, b, "kind {kind}: letter pixel {i}");
                    }
                }
            }
            assert!(
                o.chunks_exact(4).any(|c| c == [255, 0, 0, 255]),
                "kind {kind}: the border is drawn"
            );
        }
    }

    #[test]
    fn no_box_means_no_border_and_off_means_byte_identical() {
        let red = TextBorder::new(4, 255, 0, 0, 255);
        assert_eq!(
            tile(0, 0.0, TextBorder::default()),
            tile(0, 0.0, red),
            "kind 0 has no box"
        );
        assert_eq!(
            tile(1, 0.0, TextBorder::default()),
            tile(1, 0.0, TextBorder::new(0, 255, 0, 0, 255)),
            "width 0 is off"
        );
        assert_eq!(
            tile(1, 0.0, TextBorder::default()),
            tile(1, 0.0, TextBorder::new(4, 255, 0, 0, 0)),
            "alpha 0 is off"
        );
    }

    /// A bubble's tail is bordered along its sides, and the mouth where it
    /// meets the body stays open — no line drawn across it.
    #[test]
    fn a_bubble_border_follows_the_tail_and_leaves_its_mouth_open() {
        let red = TextBorder::new(3, 255, 0, 0, 255);
        // Tail pointing straight down (90°): it leaves the bottom edge.
        let (o, w, h, _, _) = build_annotation_tile(
            "OK",
            32.0,
            0,
            0,
            160,
            0,
            true,
            0.0,
            2,
            255,
            255,
            255,
            255,
            10,
            0,
            90,
            false,
            false,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            "",
            Default::default(),
            1,
            0,
            red,
            255,
        );
        let is_red = |x: u32, y: u32| {
            let i = ((y * w + x) * 4) as usize;
            o[i] > 200 && o[i + 1] < 60 && o[i + 3] > 200
        };
        let cx = w / 2;
        // Walk up from the bottom of the tile through the apex into the body:
        // red at the tail's tip, white inside the tail, and NO red band where
        // the body's bottom edge would cross the tail.
        let column: Vec<bool> = (0..h).map(|y| is_red(cx, y)).collect();
        let first_red = column
            .iter()
            .rposition(|&r| r)
            .expect("tail tip is bordered"); // allow: rust-panic
        let red_runs = column[..=first_red]
            .windows(2)
            .filter(|p| p[0] != p[1])
            .count();
        // Top edge of the body (one red run) and the tip (one red run): two
        // runs → four transitions at most; a band across the mouth would add
        // a third run.
        assert!(red_runs <= 4, "a line crosses the tail's mouth: {column:?}");
        let _ = h;
    }
}
