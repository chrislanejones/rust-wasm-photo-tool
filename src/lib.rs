//! Yet Another Image App — WASM Processing Layer
//!
//! Single `.wasm` binary, internally organized as Rust modules:
//!
//! - `core`      — ImageBuffer (pixel data, bilinear sampling)
//! - `history`   — Undo / redo snapshot system
//! - `stamp`     — Clone stamp brush engine
//! - `transform` — Flip, rotate, copy/paste regions
//! - `filters`   — Brightness, contrast, saturation, shadows, highlights, blur, sharpen
//! - `codec`     — PNG encoding, thumbnail generation
//!
//! The JS side imports `ImageHorseTool` — the API surface is unchanged.

// Several drawing / annotation / composite functions take many positional
// params (colors, coords, flags) by design; grouping them into structs would
// obscure the call sites more than it helps. Allow the lint crate-wide.
#![allow(clippy::too_many_arguments)]

use wasm_bindgen::prelude::*;

mod annotation_group;
#[cfg(feature = "dirty-regions")]
mod annotation_region;
mod annotations;
#[cfg(feature = "dirty-regions")]
pub use annotation_region::AnnotationRegionPrototype;
mod capture;
mod codec;
mod core;
mod describe;
// Find duplicates (ticket 232): dHash + average color of a gallery thumbnail.
mod dhash;
mod diagram;
mod drawing;
mod edges;
mod effects;
pub mod exif;
mod fonts;
mod history;
pub mod image_diff;
mod layer;
mod levels;
mod livewire;
#[cfg(feature = "tiles")]
mod log_history;
#[cfg(feature = "tiles")]
mod look;
mod paint;
mod presets;
mod quantize;
// Pure-geometry projective transforms (the Perspective tool). `pub` for the
// same reason `ops`/`tiles` are: the integration tests in `tests/` build
// `TextParams` literals and need `IDENTITY_QUAD` by name. No wasm-bindgen
// surface of its own, and visibility is a compile-time check — the emitted
// bytes are identical either way.
mod adjust;
mod auto_tone;
pub mod perspective;
mod selection;
mod selection_refine;
mod settings;
mod stabilizer;
mod stamp;
mod text;
mod tonal_preview;
mod transform;
mod utils;

// `filters`/`simd` are private by default (unchanged from before this
// session). They're only made `pub` under the `threads` feature so
// `benches/blur_threads.rs` — compiled as a separate crate, like any Cargo
// bench target — can reach `simd::blur`'s rayon-parallel functions and
// `filters::build_gaussian_kernel` to build a matching kernel. Same pattern
// already used for `ops`/`tiles` below. Zero effect on the default build's
// emitted bytes either way (visibility is a compile-time check only) — gated
// purely so the default build's public Rust API surface doesn't grow for a
// bench-only need.
#[cfg(feature = "threads")]
pub mod filters;
#[cfg(not(feature = "threads"))]
mod filters;
#[cfg(feature = "threads")]
pub mod simd;
#[cfg(not(feature = "threads"))]
mod simd;

// Tile engine core + operation log. Feature-gated (`tiles`) and NOT part of the
// wasm build or the wasm-bindgen surface — see src/tiles.rs / src/ops.rs.
#[cfg(feature = "tiles")]
pub mod ops;
#[cfg(feature = "tiles")]
pub mod tiles;

// PatchMatch object-removal kernel (day 1: NNF core only — see
// src/patchmatch.rs and docs/adr). Feature-gated (`patchmatch`) and NOT part
// of the default wasm build; the default build must stay byte-for-byte
// unchanged with the feature off. `pub` (not just visible under `#[cfg(test)]`)
// so a later Task wires a wasm-bindgen entry point against it the same way
// `tiles`/`ops` do.
#[cfg(feature = "patchmatch")]
pub mod patchmatch;

// Engine-vs-replay parity: unit tests that drive the REAL ImageHorseTool
// (paint_down/effect_down/add_text_annotation) and assert op-log replay
// reproduces the engine's own output byte-for-byte. Lives in src (not
// tests/) because it reads the tool's composite_cache directly.
#[cfg(all(test, feature = "tiles"))]
mod ops_engine_parity;

// Rayon thread-pool bootstrap. Feature-gated (`threads`) and NOT part of the
// default wasm build — see the `threads` feature comment in Cargo.toml and
// `src/simd/blur.rs` for the parallel kernel itself. Re-exporting this is what
// exposes an `initThreadPool(numThreads)` async function in the generated JS
// glue *when* the crate is built with `--features threads` under the
// nightly + atomics toolchain a real wasm32 thread pool needs (not done by
// this crate; see the feature comment). On native, this is inert plumbing —
// nothing calls it, `cargo test --features threads` just proves it compiles.
#[cfg(feature = "threads")]
pub use wasm_bindgen_rayon::init_thread_pool;

use crate::annotations::build_text_annotation;
use crate::core::ImageBuffer;
use crate::history::{History, Snapshot};
use crate::layer::{composite_layers, composite_layers_into, Layer};
use crate::stamp::StampState;

/// Module-init hook: route Rust panics to `console.error` with a readable
/// message + stack (instead of the opaque "unreachable executed" RuntimeError).
/// `set_once` is idempotent, and `#[wasm_bindgen(start)]` runs this exactly once
/// when the module is instantiated — before any tool method or free function —
/// so it covers every entry point. Purely additive; no API surface changes.
#[wasm_bindgen(start)]
pub fn start() {
    console_error_panic_hook::set_once();
}

/// Diagnostics-only microbench (Task D, `feat/rayon-parallel-blur`): runs the
/// rayon-parallel two-pass Gaussian blur over a synthetic `width`×`height`
/// RGBA buffer at kernel `radius` and discards the result. Exists purely so
/// the Resources diagnostics panel can measure the REAL in-browser speedup
/// once a `--features threads` wasm build + COOP/COEP headers exist (a
/// separate, later decision — see ADR-011) — not reachable from the default
/// build. Deliberately returns no timing itself (no `web_sys`/`js-sys` timer
/// dependency needed for a bench-only export): the JS caller wraps this call
/// in `performance.now()` before/after.
#[cfg(feature = "threads")]
#[wasm_bindgen]
pub fn bench_blur_threaded(width: u32, height: u32, radius: u32) -> u32 {
    let w = width as usize;
    let h = height as usize;
    let len = w.saturating_mul(h).saturating_mul(4);
    if len == 0 {
        return 0;
    }
    // Deterministic synthetic content — a real bench of the kernel's cost, not
    // its input; there's nothing to visually verify here (see the byte-identical
    // correctness tests in src/simd/blur.rs for that).
    let mut data = vec![0u8; len];
    for (i, px) in data.iter_mut().enumerate() {
        *px = (i % 256) as u8;
    }
    let kernel = filters::build_gaussian_kernel(radius);
    let kr = radius as i32;
    let mut h_pass = vec![0u8; len];
    let mut out = vec![0u8; len];
    simd::blur::blur_horizontal_parallel(&data, &mut h_pass, w, h, kr, &kernel);
    simd::blur::blur_vertical_parallel(&h_pass, &mut out, w, h, kr, &kernel);
    out.len() as u32
}

/// Build a solid-color RGBA image and return it PNG-encoded.
///
/// Backs the upload dialog's "Blank Canvas" action so the blank surface is
/// produced entirely in Rust — no JS `<canvas>` allocation or `toBlob`
/// encode/decode round-trip. `r`/`g`/`b`/`a` are all `0..=255`; pass `a = 0`
/// for a fully transparent drawing surface, `a = 255` for an opaque fill.
#[wasm_bindgen]
pub fn blank_png(width: u32, height: u32, r: u8, g: u8, b: u8, a: u8) -> Vec<u8> {
    let px = (width as usize).saturating_mul(height as usize);
    let mut data = Vec::with_capacity(px.saturating_mul(4));
    for _ in 0..px {
        data.extend_from_slice(&[r, g, b, a]);
    }
    codec::export_png(&ImageBuffer {
        width,
        height,
        data,
    })
}

/// Compute the line geometry for the canvas "Rulers & Grids" overlay. The
/// frontend renders the returned segments as a non-destructive SVG overlay
/// (scaled by zoom) — this is the single source for grid-layout math, so all
/// three grid kinds agree everywhere.
///
/// Returns a flat list of segments `[x1, y1, x2, y2, …]` in **image-space pixel
/// coordinates** (origin top-left). Only interior dividers are emitted (no
/// border at 0 / width / height).
///
/// `kind`:
/// - `0` — **square** grid at a fixed pixel spacing (`param_a` = spacing px)
/// - `1` — **golden ratio**: lines at φ⁻¹ ≈ 0.382 and 0.618 on each axis
/// - `2` — **columns × rows**: evenly divide into `param_a` cols, `param_b` rows
#[wasm_bindgen]
pub fn grid_lines(width: u32, height: u32, kind: u8, param_a: f32, param_b: f32) -> Vec<f32> {
    let w = width as f32;
    let h = height as f32;
    let mut out: Vec<f32> = Vec::new();
    if w < 1.0 || h < 1.0 {
        return out;
    }
    match kind {
        // Square grid at a fixed pixel spacing (interior lines only).
        0 => {
            let step = param_a.max(2.0);
            let mut x = step;
            while x < w - 0.5 {
                out.extend_from_slice(&[x, 0.0, x, h]);
                x += step;
            }
            let mut y = step;
            while y < h - 0.5 {
                out.extend_from_slice(&[0.0, y, w, y]);
                y += step;
            }
        }
        // Golden ratio: φ and 1-φ on each axis.
        1 => {
            let phi: f32 = 0.618_034;
            for f in [1.0 - phi, phi] {
                out.extend_from_slice(&[w * f, 0.0, w * f, h]);
                out.extend_from_slice(&[0.0, h * f, w, h * f]);
            }
        }
        // Columns × rows: evenly-spaced interior dividers.
        2 => {
            let cols = (param_a.round() as i32).clamp(1, 64);
            let rows = (param_b.round() as i32).clamp(1, 64);
            for i in 1..cols {
                let x = w * (i as f32) / (cols as f32);
                out.extend_from_slice(&[x, 0.0, x, h]);
            }
            for j in 1..rows {
                let y = h * (j as f32) / (rows as f32);
                out.extend_from_slice(&[0.0, y, w, y]);
            }
        }
        _ => {}
    }
    out
}

/// Web-performance indicators for the Resize &amp; Compress panel.
///
/// Returns `[delivery_score, web_performance_gain]`.
///
/// # WHAT THE AUDIT ACTUALLY MEASURES
///
/// This used to score **absolute bytes** against a fabricated log-normal curve
/// (`GOOD = 100 KB`, `MEDIAN = 500 KB`) and penalise anything wider than
/// 1920 px. Lighthouse measures neither of those things. From
/// `ImageDelivery.js` in `@paulirish/trace_engine`, which backs the current
/// `image-delivery-insight` — it has since replaced `modern-image-formats`,
/// `uses-optimized-images` and `uses-responsive-images`:
///
/// ```js
/// const TARGET_BYTES_PER_PIXEL_AVIF = 2 * 1 / 12;   // 0.1667 bytes/px
/// const bytesPerPixel = imageBytes / imageFilePixels;
/// // listed when bytesPerPixel > TARGET_BYTES_PER_PIXEL_AVIF
/// ```
///
/// So the rule is **bytes per pixel** — `bytes <= pixels / 6` — and there is no
/// 0–100 image score anywhere in it. 1920 px is not in it either: "properly
/// size images" is now a comparison of the file's pixel count against the
/// *displayed* size corrected for DPR, which this function cannot know.
///
/// The two models disagree in BOTH directions, which is what made the old one
/// actively misleading rather than merely imprecise:
///
/// | Image | Bytes | B/px | Real verdict | Old score |
/// |---|---|---|---|---|
/// | 1600×1200 JPEG q60 | 32,950 | 0.017 | passes, 10× margin | ~90 |
/// | 6000×4000 JPEG | 10,000,000 | 0.417 | **fails** | ~50 |
///
/// A small clean photo scored well; a large heavy one — the case users actually
/// bring — scored middling.
///
/// # THE TWO NUMBERS
///
/// - **PageSpeed Insights Score** — now the real ratio, expressed as a
///   percentage of the budget USED, so it keeps the 0–100 shape the panel and
///   its bar already have. `100` means at or under the budget; `250` means two
///   and a half times over. It is not a Lighthouse score and does not claim to
///   be — the label in the panel says what it is. A value over 100 is the
///   useful case: it says *this image is flagged, by this much*.
/// - **Web Performance Gain** — unchanged, and still the honest one: how much
///   smaller the delivered image will be vs. the *original upload*.
///
/// Format codes: 0 = PNG, 1 = JPEG, 2 = WebP, 3 = AVIF, other = unknown (1.0).
///
/// `cur_bytes` is the current on-disk size of the active photo and `orig_bytes`
/// the immutable size at upload. Passing `0` for either (size unknown) yields a
/// `0` rather than a misleading perfect value.
#[wasm_bindgen]
pub fn web_perf_metrics(
    cur_w: u32,
    cur_h: u32,
    cur_bytes: f64,
    orig_bytes: f64,
    new_w: u32,
    new_h: u32,
    quality: u32,
    cur_format: u8,
    new_format: u8,
) -> Vec<f64> {
    let cur_area = (cur_w as f64) * (cur_h as f64);
    let new_area = (new_w as f64) * (new_h as f64);
    let area_ratio = if cur_area > 0.0 {
        new_area / cur_area
    } else {
        1.0
    };
    let quality_ratio = (quality as f64 / 100.0).clamp(0.0, 1.0);

    // Typical photographic bytes-per-pixel relative to JPEG at equal visual
    // quality. Grounded in Lighthouse's "next-gen formats" savings estimates
    // (WebP ~25-34% smaller than JPEG, AVIF ~40-50%) and PNG's 2-4× cost for
    // photos.
    fn format_weight(code: u8) -> f64 {
        match code {
            0 => 2.6, // PNG
            1 => 1.0, // JPEG
            2 => 0.8, // WebP
            3 => 0.6, // AVIF
            _ => 1.0, // unknown
        }
    }
    let format_ratio = format_weight(new_format) / format_weight(cur_format);

    // Estimated delivered size after the pending resize + re-encode, on top of
    // whatever the current file already is (e.g. after Auto Compress).
    let projected_bytes = (cur_bytes * area_ratio * quality_ratio * format_ratio).max(0.0);

    // THE BUDGET: pixels / 6. `TARGET_BYTES_PER_PIXEL_AVIF` in Lighthouse is
    // `2 * 1 / 12`, which is the same number written the way it is written
    // there (two bits of budget per pixel, converted to bytes).
    const TARGET_BYTES_PER_PIXEL: f64 = 1.0 / 6.0;
    let budget = (new_area * TARGET_BYTES_PER_PIXEL).max(1.0);

    // Byte savings vs. the *original upload*, so progress accumulates across
    // resize, quality and Auto Compress instead of resetting to the current file.
    let savings = if orig_bytes > 0.0 {
        ((1.0 - projected_bytes / orig_bytes) * 100.0).clamp(0.0, 100.0)
    } else {
        0.0
    };

    // Budget USED, as a percentage. 100 or less clears the audit. Above 100 is
    // the flagged case and the number that says how far over it is — which the
    // old curve could not express, because it compressed "twice over" and
    // "thirty times over" into the same low band.
    let score = if cur_bytes > 0.0 {
        (projected_bytes / budget) * 100.0
    } else {
        // Unknown source size → don't pretend the image is perfectly optimized.
        0.0
    };

    vec![score, savings]
}

/// Bytes per pixel the budget loop iterates toward for an image of `w × h`.
/// One definition shared with `lib/webPerf.ts`'s `webTargetBytes`, which is
/// what the UI calls; this is the engine-side half so a caller holding only
/// the engine can ask the same question.
#[wasm_bindgen]
pub fn web_image_budget(w: u32, h: u32) -> f64 {
    // Lighthouse does not list an image saving fewer bytes than this.
    const BYTE_SAVINGS_THRESHOLD: f64 = 4096.0;
    // Reachable clamps: an ideal below the floor has no smaller encode to find,
    // and an unbounded ceiling lets a huge image run the loop for minutes.
    const MIN: f64 = 24.0 * 1024.0 + BYTE_SAVINGS_THRESHOLD;
    const MAX: f64 = 1024.0 * 1024.0;
    let ideal = (w as f64) * (h as f64) / 6.0;
    ideal.clamp(MIN, MAX)
}

// ── Beta: the OLD scoring model, kept beside the new one (ih_web_budget) ────
//
// PR #289 replaced this with the budget Lighthouse actually uses
// (`web_perf_metrics` above). Settings › Beta lets a device opt into the new
// model; everyone else keeps reading this one until the budget is promoted, at
// which point this whole block goes. Unchanged from master except the name.

/// Web-performance indicators for the Resize &amp; Compress panel.
///
/// Returns `[lighthouse_score, web_performance_gain]`, both in `0..=100`:
///
/// - **Web Performance Gain** — how much smaller the delivered image will be
///   vs. the *original upload* (`orig_bytes`), accounting for everything done so
///   far plus the pending resize + quality: `1 - projected_bytes / orig_bytes`.
///   A freshly uploaded, untouched photo reads `+0%`; resizing, lowering
///   quality, or running Auto Compress (which shrinks `cur_bytes`) all push it
///   up.
/// - **PageSpeed Insights Score** — a Google-PSI-style score derived from the
///   *projected delivered byte size*, mapped through a log-normal curve (the
///   same curve family Lighthouse uses to score its metrics), then adjusted
///   for the three image audits PSI actually runs:
///   - "Efficiently encode images" — the byte projection scales with quality.
///   - "Serve images in next-gen formats" — `cur_format`/`new_format` fold the
///     typical compression ratio of the target codec into the projection
///     (PNG photos ≈ 2.6× JPEG, WebP ≈ 0.8×, AVIF ≈ 0.6×), so switching the
///     Format dropdown to WebP/AVIF raises the score like PSI's audit would.
///   - "Properly size images" — output wider than 1920 px (the widest common
///     desktop display) accrues a linear penalty: those pixels can't be seen
///     and PSI flags them as pure waste.
///
/// Format codes: 0 = PNG, 1 = JPEG, 2 = WebP, 3 = AVIF, other = unknown (1.0).
///
/// `cur_bytes` is the current on-disk size of the active photo and `orig_bytes`
/// the immutable size at upload. Passing `0` for either (size unknown) yields a
/// `0` rather than a misleading perfect value.
#[wasm_bindgen]
pub fn web_perf_metrics_score(
    cur_w: u32,
    cur_h: u32,
    cur_bytes: f64,
    orig_bytes: f64,
    new_w: u32,
    new_h: u32,
    quality: u32,
    cur_format: u8,
    new_format: u8,
) -> Vec<f64> {
    let cur_area = (cur_w as f64) * (cur_h as f64);
    let new_area = (new_w as f64) * (new_h as f64);
    let area_ratio = if cur_area > 0.0 {
        new_area / cur_area
    } else {
        1.0
    };
    let quality_ratio = (quality as f64 / 100.0).clamp(0.0, 1.0);

    // Typical photographic bytes-per-pixel relative to JPEG at equal visual
    // quality. Grounded in Lighthouse's "next-gen formats" savings estimates
    // (WebP ~25-34% smaller than JPEG, AVIF ~40-50%) and PNG's 2-4× cost for
    // photos.
    fn format_weight(code: u8) -> f64 {
        match code {
            0 => 2.6, // PNG
            1 => 1.0, // JPEG
            2 => 0.8, // WebP
            3 => 0.6, // AVIF
            _ => 1.0, // unknown
        }
    }
    let format_ratio = format_weight(new_format) / format_weight(cur_format);

    // Estimated delivered size after the pending resize + re-encode, on top of
    // whatever the current file already is (e.g. after Auto Compress).
    let projected_bytes = (cur_bytes * area_ratio * quality_ratio * format_ratio).max(0.0);

    // "Properly size images": pixels beyond a 1920px-wide display are waste.
    // Score-only penalty (the bytes still ship, so savings stays honest).
    // Linear (not quadratic) so 4K originals are nudged, not cliffed.
    const MAX_USEFUL_WIDTH: f64 = 1920.0;
    let scored_bytes = if (new_w as f64) > MAX_USEFUL_WIDTH {
        projected_bytes * (new_w as f64 / MAX_USEFUL_WIDTH)
    } else {
        projected_bytes
    };

    // Byte savings vs. the *original upload*, so progress accumulates across
    // resize, quality and Auto Compress instead of resetting to the current file.
    let savings = if orig_bytes > 0.0 {
        ((1.0 - projected_bytes / orig_bytes) * 100.0).clamp(0.0, 100.0)
    } else {
        0.0
    };

    let score = if cur_bytes > 0.0 {
        // Unknown source size → don't pretend the image is perfectly optimized.
        lighthouse_score(scored_bytes)
    } else {
        0.0
    };

    vec![score, savings]
}

/// Map a projected transfer size (bytes) to a 0..=100 Lighthouse-style score
/// using a log-normal curve, the way Lighthouse scores its metrics. `GOOD` is
/// the size that earns ~90 and `MEDIAN` the size that earns 50; heavier images
/// fall off smoothly toward 0.
fn lighthouse_score(bytes: f64) -> f64 {
    // Control points: a well-optimized web image vs. a heavy one.
    const GOOD: f64 = 100_000.0; // ~100 KB → score ~90
    const MEDIAN: f64 = 500_000.0; // ~500 KB → score 50
                                   // erfc(-Z_P90)/2 = 0.9, i.e. Z_P90 = -erfc⁻¹(1.8); sigma is chosen so that
                                   // score(GOOD) lands on 0.9 and score(MEDIAN) on 0.5.
    const Z_P90: f64 = 0.906_193_802_436_823_2;

    if bytes <= 0.0 {
        return 100.0;
    }
    let sqrt2 = std::f64::consts::SQRT_2;
    let sigma = (MEDIAN.ln() - GOOD.ln()) / (sqrt2 * Z_P90);
    let z = (bytes.ln() - MEDIAN.ln()) / (sqrt2 * sigma);
    (0.5 * erfc(z) * 100.0).clamp(0.0, 100.0)
}

/// Complementary error function via the Abramowitz &amp; Stegun 7.1.26
/// rational approximation (|error| &lt; 1.5e-7) — enough for UI scoring.
fn erfc(x: f64) -> f64 {
    1.0 - erf(x)
}

fn erf(x: f64) -> f64 {
    let sign = if x < 0.0 { -1.0 } else { 1.0 };
    let x = x.abs();
    let t = 1.0 / (1.0 + 0.327_591_1 * x);
    let y = 1.0
        - (((((1.061_405_429 * t - 1.453_152_027) * t) + 1.421_413_741) * t - 0.284_496_736) * t
            + 0.254_829_592)
            * t
            * (-x * x).exp();
    sign * y
}

/// Live, non-destructive "placing" preview for a pasted image: holds the
/// ORIGINAL decoded source pixels (never cumulatively re-resampled) plus the
/// user's current placement rect. `recomposite()` scales+composites this onto
/// the render-only cache every frame; the active layer's stored buffer is
/// untouched until `commit_paste_preview`. Never part of a history `Snapshot`
/// (mirrors `move_preview`).
///
/// Also doubles as the "Resize Layer" preview (`begin_layer_resize_preview`):
/// same drag/commit/cancel flow, except the source pixels are the active
/// layer's OWN current content rather than externally pasted bytes. That case
/// is flagged by `is_layer_source` so `recomposite` can hide the (otherwise
/// untouched, would-double-up) active layer, and `commit_paste_preview` can
/// replace its buffer outright instead of blending onto it.
struct PastePreview {
    pixels: Vec<u8>, // src_w × src_h RGBA, at native/original resolution
    src_w: u32,
    src_h: u32,
    dest_x: i32,
    dest_y: i32,
    dest_w: u32,
    dest_h: u32,
    /// The rect the preview STARTED at (the centered fit box). Compared with
    /// the final dest rect on commit: when they differ, the commit records the
    /// user's move/resize as its own history step after "Paste", so the sizing
    /// shows up in the History panel and undoes independently of the paste.
    init_x: i32,
    init_y: i32,
    init_w: u32,
    init_h: u32,
    is_layer_source: bool,
    /// Rotation of the placed box about its own center, in radians (clockwise
    /// on screen). 0 = axis-aligned, which keeps the plain `paste_region` path.
    rotation: f32,
}

/// Export quality a fresh document starts at, 1..=100. ADR-031.
///
/// MUST match `useToolStore`'s `quality: 75`. Two defaults that disagree would
/// have the slider showing one value while the engine held another, which is
/// the drift this ADR exists to remove — one owner is only one owner if they
/// start in the same place.
const DEFAULT_EXPORT_QUALITY: u8 = 75;

/// `(x, y, w, h)` in document px.
type PageBox = (u32, u32, u32, u32);

#[wasm_bindgen]
pub struct ImageHorseTool {
    /// Layer stack, bottom (index 0) → top (last). Always non-empty.
    layers: Vec<Layer>,
    /// Index of the active layer in `layers` — receives all tool edits.
    active: usize,
    next_layer_id: u32,
    /// Canvas dimensions, shared by every layer.
    width: u32,
    height: u32,
    /// Where the page sits inside its artboard border: `(document size, page
    /// box)`, read only when nothing is drawn. An empty page has no pixels to
    /// measure, so without this it exported at the border's size (500×500 came
    /// out 520×520). Kept per document size, so an undone border, resize or
    /// rotation finds the old page again whichever way undo rebuilt it. Lives
    /// in memory only: a document reopened from its record or log has none and
    /// answers the whole document.
    pages: Vec<((u32, u32), PageBox)>,
    /// Cached composite of all visible layers; `data_ptr`/`data_len` expose
    /// this to JS for a zero-copy blit. Rebuilt by `recomposite()`.
    composite_cache: Vec<u8>,
    /// PNGs the last `capture_state` encoded, reused while their pixels are
    /// unchanged — see `capture::SavePngs`.
    save_pngs: std::cell::RefCell<crate::capture::SavePngs>,
    /// The undo steps' layer PNGs the last `capture_state` wrote, by pixel
    /// print, so a step's pixels are encoded once however many saves carry
    /// them (ADR-112) — `SavePngs`' rule, for history instead of the live
    /// stack.
    step_pngs: std::cell::RefCell<crate::capture::StepPngs>,
    /// The layer-mask PNGs the last `capture_state` wrote, by print: a mask
    /// is encoded once however many saves and undo steps carry it.
    mask_pngs: std::cell::RefCell<crate::capture::MaskPngs>,
    /// Undo steps `capture_state` rebuilt from the op log after a resume,
    /// kept by (log id, generation, op position) until the log moves on.
    /// ADR-112 §2.
    log_steps: std::cell::RefCell<Vec<crate::capture::LogStep>>,
    /// Where the idle build's replay stopped: (log id, generation, op count,
    /// the document after that many ops), so its next chunk carries on
    /// instead of replaying from the keyframe (feat/243-cost). Dropped when
    /// the build finishes.
    #[cfg(feature = "tiles")]
    log_replay: std::cell::RefCell<Option<(u64, u64, usize, crate::ops::Document)>>,
    /// Test seam: how many steps `refresh_log_steps` has rebuilt from the
    /// log, so a test can say "this save rebuilt nothing".
    #[cfg(all(test, feature = "tiles"))]
    pub(crate) log_steps_built: std::cell::Cell<usize>,
    /// One-shot id for the next `restore_text_annotation` (ADR-112: a v7
    /// restore keeps each text's saved id). 0 = mint a fresh one.
    restore_text_id: u32,
    /// Tile-engine mirror of `composite_cache`, single-document-layer scope
    /// only (see `tiles_flush`). Feature-gated (`tiles`) and NOT part of the
    /// default wasm build — see the `tiles`/`ops` module comments above.
    #[cfg(feature = "tiles")]
    tile_buf: crate::tiles::TileBuffer,
    hist: History,
    stamp: StampState,
    zoom: f64,
    /// Export quality, 1..=100. ADR-031.
    ///
    /// The engine never reads this — the codec worker and the JS export path
    /// do the encoding. It lives here solely so it can ride the undo history:
    /// a quality-only Apply changes no pixels, so before ADR-031 its
    /// `"Compress"` step restored an identical document and the slider stayed
    /// put. An undo that consumed a step and reversed nothing.
    ///
    /// Owning it here rather than mirroring it in React is the point. The two
    /// production incidents preceding this decision (archive corruption
    /// 2026-08-04, syncState drift 2026-08-05) were both a JS-side copy of
    /// engine truth that nothing owned.
    export_quality: u8,
    // Scratch buffers reused across blur_region calls to avoid per-stroke allocation.
    blur_scratch_a: Vec<u8>,
    blur_scratch_b: Vec<u8>,
    // Cached Gaussian kernel keyed on intensity — blur strokes call into us
    // many times per second with the same intensity, so rebuilding the kernel
    // on every dab is wasted work.
    blur_kernel_cache: Option<(u32, Vec<f32>)>,
    next_text_id: u32,
    next_shape_id: u32,
    /// When a shape is being edited via the JS Figma-style overlay, it is
    /// suppressed from the composite so the live preview doesn't double up with
    /// the committed pixels. `None` when nothing is editing.
    editing_shape_id: Option<u32>,
    /// Same idea for text: while a text annotation is open in the JS textarea
    /// overlay, suppress its baked tile from the composite so the user sees only
    /// the live overlay (not a doubled copy underneath). `None` when idle.
    editing_text_id: Option<u32>,
    /// Magic-wand selection mask (one bool per pixel, row-major w×h). `None` when
    /// nothing is selected. Built by the Selection Marker tool's flood-fill /
    /// select-all; `delete_selection` clears the masked pixels.
    selection: Option<Vec<bool>>,
    /// How the NEXT tool-produced selection mask combines with the current
    /// selection: 0 = replace (default / historical behavior), 1 = add
    /// (union), 2 = subtract, 3 = intersect. Set by JS from the panel's
    /// Combine group or the Shift/Alt modifier; the producers (wand/edge/
    /// color-range and the lasso at close) route through
    /// `apply_produced_selection`.
    selection_combine: u8,
    /// The last click-once selection, kept so a tolerance change can re-run
    /// it in place (`selection_retune`). See `selection::SelectionRetune`.
    selection_retune: Option<crate::selection::SelectionRetune>,
    /// The Refine sliders' preview copy — only feeds the readout.
    refine_preview: Option<Vec<bool>>,
    /// Monotonic counter feeding `patchmatch::inpaint`'s seed, one
    /// `remove_object` call at a time (post-increment). Keeps the kernel's own
    /// RNG seeded and deterministic (never reads system time/entropy) while
    /// still giving successive Remove Object calls in the same session a
    /// different starting point, so retrying after an undo isn't locked to an
    /// identical result. Feature-gated with the kernel it feeds.
    #[cfg(feature = "patchmatch")]
    patchmatch_seed_counter: u64,
    /// In-progress magnetic-lasso session (edge cost map + anchors + the
    /// committed path). `None` when the lasso isn't running — which is always,
    /// unless the user is mid-loop. Ends by writing `selection` like every
    /// other selection tool; see `selection.rs`'s lasso block.
    lasso: Option<crate::livewire::LassoState>,
    /// Smart Brush: when on, a stroke is walled in by strong edges (the SECOND
    /// consumer of the shared edge cost map — the lasso is the first). Off by
    /// default; with it off the brush is byte-for-byte the one that shipped.
    smart_brush: bool,
    /// How hard an edge must be to contain a stroke (0..=255; higher = fewer
    /// walls). See `edges::is_wall`.
    smart_strength: u8,
    /// Edge cost map for the current stroke, built once at `paint_begin` — a
    /// Sobel pass per dab would be unusable. Empty when the Smart Brush is off.
    smart_cost: Vec<u16>,
    /// The Canvas `smart_cost` was built over, captured with it at
    /// `paint_begin`. A Smart stroke records THIS Canvas, not the one at
    /// `paint_up`: a recolor mid-drag (another tab's preference) must not
    /// change the edges replay reads (ADR-116).
    #[cfg(feature = "tiles")]
    smart_cost_canvas: Option<crate::ops::CanvasParams>,
    /// Per-dab scratch for the containment region-grow: reachability plane
    /// (`w*h`), the flood's stack, and the bbox-local snapshot of the coverage
    /// each dab is about to overwrite. Persistent so a 60-dab/s stroke
    /// allocates NOTHING per dab — see `accumulate_dab`.
    smart_reach: Vec<bool>,
    smart_stack: Vec<usize>,
    smart_prev: Vec<u8>,
    /// Live, non-destructive offset for the Move tool: while the user drags, the
    /// ACTIVE layer is composited shifted by this (dx, dy) without touching its
    /// stored pixels. `None` when no move is in progress. Committed by
    /// `translate_active_layer`; transient (never part of a history snapshot).
    move_preview: Option<(i32, i32)>,
    /// Live, non-destructive placement preview for a pasted image (see
    /// `PastePreview`). `None` when no placement is in progress. Committed by
    /// `commit_paste_preview`; transient (never part of a history snapshot).
    paste_preview: Option<PastePreview>,
    /// Paint stroke stabilizer ("lazy mouse"): this stroke's leash plus its
    /// trailing tip. The math lives in `stabilizer.rs` so the blur and clone
    /// engines can share it rather than each re-derive it.
    paint_stab: crate::stabilizer::Stabilizer,

    // ── Paint-brush stroke state ──────────────────────────────────────────
    /// Per-pixel max coverage (0..255) for the active paint stroke. Dabs combine
    /// with max(), so overlapping dabs within one stroke can't compound alpha —
    /// the whole stroke gets its opacity applied once on composite.
    paint_cov: Vec<u8>,
    /// Active-layer snapshot at stroke start; the stroke is recomposited over it
    /// each move so the rendered opacity stays exactly the slider value.
    paint_base: Vec<u8>,
    /// Stroke color / opacity / radius — fixed for the whole stroke.
    paint_color: (u8, u8, u8),
    paint_opacity: f32,
    paint_radius: f64,
    /// Last raw-path point (non-stabilized). The leash itself now lives on
    /// `paint_stab` above.
    paint_last: Option<(f64, f64)>,
    paint_raw: (f64, f64),
    /// Brush-edge hardness (0..1): fraction of the radius at full coverage before
    /// the smoothstep falloff. 1.0 = crisp edge, lower = softer. Shared by the
    /// paint brush and the eraser (set on `paint_down` / `erase_down`).
    paint_hardness: f32,
    /// When true the active stroke is an ERASER: instead of laying down color it
    /// clears the active layer's alpha (coverage × opacity) toward transparent,
    /// keeping the base RGB so partial erases fade out without a color shift.
    paint_erase: bool,
    /// When true the active stroke paints the active layer's MASK (grayscale)
    /// rather than its pixels — same dab/coverage/stabilizer engine, but the
    /// recomposite writes `paint_mask_value` into the mask. `paint_mask_base` is
    /// the mask snapshot at stroke start (keeps opacity from building up).
    paint_mask: bool,
    paint_mask_value: u8,
    paint_mask_base: Vec<u8>,
    /// When true the active stroke paints `selection` (the same `Vec<bool>`
    /// mask wand/lasso/color-range build and `remove_object` consumes)
    /// instead of pixels or the layer mask — the Magic Eraser brush
    /// (`magic_eraser_brush_down/move/up`, feature `patchmatch`). Hard edge
    /// only: a pixel is marked the moment the stroke's coverage there is
    /// > 0, and marking only ever accumulates within the stroke, never
    /// un-marks. No base/blend snapshot needed (unlike `paint_mask_base`)
    /// since there's nothing to fade between — a pixel is either selected
    /// or it isn't.
    #[cfg(feature = "patchmatch")]
    paint_selection_mask: bool,

    // ── Effects-brush (blur / pixelate / redaction) stroke state ──────────
    /// 0 = blur, 1 = pixelate, 2 = redaction (set on effect_down).
    effect_mode: u8,
    effect_radius: f64,
    effect_intensity: u32,      // blur strength
    effect_pixel: u32,          // pixelate block size
    effect_color: (u8, u8, u8), // redaction fill
    /// Blur/pixelate/redact stabilizer — same leash as `paint_stab`.
    effect_stab: crate::stabilizer::Stabilizer,
    effect_last: Option<(f64, f64)>,

    // ── Op-log recorder (tiles feature only — Stage 4 of tile-wiring) ─────
    /// The live operation log for the current single-layer document. Started
    /// by `load_image`; `None` for multi-layer documents. Recording is
    /// always-on when present; whether UNDO consults it is
    /// `oplog_use_for_undo` (the runtime verification switch).
    #[cfg(feature = "tiles")]
    oplog: Option<crate::ops::OpLog>,
    /// Set when the log is known stale (an unrecorded edit changed the
    /// canvas — detected by the composite-hash check at undo time, or by an
    /// explicitly unloggable path). Broken = snapshot undo only, until the
    /// next `load_image` starts a fresh log.
    #[cfg(feature = "tiles")]
    oplog_broken: bool,
    /// JS-controlled: prefer op-log replay for undo/redo when the log is
    /// consistent. Off = snapshot undo exactly as today.
    #[cfg(feature = "tiles")]
    oplog_use_for_undo: bool,
    /// Ops recorded since the last `snap()` — the gesture in progress
    /// (ADR-088). `oplog_record` writes `Op::SameGesture` in front of every op
    /// after the first, which is what lets one undo take the whole gesture
    /// back even after a reload, when no snapshot survives to say where it
    /// began.
    #[cfg(feature = "tiles")]
    oplog_gesture_ops: u32,
    /// Steps that joined an open one through `continue_step`. They change the
    /// document without moving `hist.generation`, so `oplog_edit_revision` adds
    /// them in.
    #[cfg(feature = "tiles")]
    oplog_joined_steps: u32,
    /// Set by `continue_step`: the next `snap()` joins the step in progress
    /// instead of pushing one. Cleared by that snap or the next recomposite.
    join_next_step: bool,
    /// Where `restore_text_annotation` puts the text it builds: 0 = the
    /// active layer, 1 = undo snapshot `.1`, 2 = redo snapshot `.1`. Set by
    /// `set_text_restore_target`; back to the layer on every
    /// `begin_layer_restore`. One restore call for all three is what keeps a
    /// stored text's fields from being dropped on one of them (33a).
    text_restore_target: (u8, usize),
    /// In-flight paint/erase stroke being recorded: (painted polyline, brush).
    #[cfg(feature = "tiles")]
    rec_stroke: Option<(Vec<(f64, f64)>, crate::ops::Brush)>,
    /// In-flight effects stroke: (dab centers, radius, intensity, mode).
    #[cfg(feature = "tiles")]
    #[allow(clippy::type_complexity)]
    rec_effect: Option<(Vec<(f64, f64)>, f64, u32, u8)>,
    /// Open tonal preview (Levels or a color preset): the untouched layer
    /// copy. ONE slot for both — see `tonal_preview.rs`.
    tonal_preview: Option<crate::tonal_preview::TonalPreview>,
}

impl ImageHorseTool {
    // ── Canvas vs content (ADR-016) ──────────────────────────────────────
    //
    // The Canvas is the artboard fill at index 0. It is a LAYER to the user
    // (visible, toggleable) and DOCUMENT METADATA to the op log, which counts
    // and indexes only CONTENT layers. Everything that used to ask
    // "is `layers.len()` 1?" or "is `layers[0]` the photo?" must ask these
    // instead — a default document is Canvas + Photo, i.e. ONE content layer.

    /// Index of the Canvas fill, if the document has one.
    pub(crate) fn canvas_idx(&self) -> Option<usize> {
        self.layers.iter().position(|l| l.is_canvas())
    }

    /// Index of the document's ONLY content layer — `None` when there are zero
    /// or several (i.e. when the document is out of op-log scope). Every op-log
    /// path reads/writes pixels through this, never `layers[0]`: with a Canvas
    /// at index 0, `layers[0]` is the fill, not the photo.
    #[cfg(feature = "tiles")]
    pub(crate) fn content_idx(&self) -> Option<usize> {
        let mut it = self
            .layers
            .iter()
            .enumerate()
            .filter(|(_, l)| !l.is_canvas());
        match (it.next(), it.next()) {
            (Some((i, _)), None) => Some(i),
            _ => None,
        }
    }

    /// The Canvas as op-log document metadata: the fill's RGBA (read from its
    /// first pixel — the fill is uniform by construction) plus the compositing
    /// state the engine applies to it. `None` when the document has no Canvas.
    ///
    /// O(1): no scan, so `recomposite` can refresh this every frame without
    /// touching the zero-copy flush budget.
    #[cfg(feature = "tiles")]
    pub(crate) fn canvas_params(&self) -> Option<crate::ops::CanvasParams> {
        let l = self.layers.get(self.canvas_idx()?)?;
        let px = l.buf.data.get(0..4).unwrap_or(&[0, 0, 0, 0]);
        Some(crate::ops::CanvasParams {
            r: px[0],
            g: px[1],
            b: px[2],
            a: px[3],
            visible: l.visible,
            opacity: l.opacity,
        })
    }

    /// A snapshot of `layers` in place of the live stack, everything else as
    /// it is now, no selection (a state the op log replayed).
    #[cfg(feature = "tiles")]
    fn make_snapshot_of(&self, layers: Vec<Layer>, active: usize, w: u32, h: u32) -> Snapshot {
        Snapshot {
            node: 0,
            png: Default::default(),
            prints: Default::default(),
            label: String::new(),
            layers,
            active,
            width: w,
            height: h,
            selection: None,
            selection_only: false,
            export_quality: self.export_quality,
            oplog_cursor: None,
            packed: None,
        }
    }

    /// Build a history snapshot of the entire current layer stack.
    fn make_snapshot(&self, label: &str) -> Snapshot {
        Snapshot {
            node: self.hist.current_node(), // the live document's identity
            png: Default::default(),
            prints: Default::default(),
            label: label.to_string(),
            layers: self.layers.clone(),
            active: self.active,
            width: self.width,
            height: self.height,
            selection: self.selection.clone(),
            selection_only: false,
            export_quality: self.export_quality,
            #[cfg(feature = "tiles")]
            oplog_cursor: self.oplog.as_ref().map(|l| l.cursor()),
            packed: None,
            #[cfg(not(feature = "tiles"))]
            oplog_cursor: None,
        }
    }

    /// Push a full-stack history snapshot. Every history-creating action
    /// (pixel edits, annotation CRUD, transforms, layer structural ops) records
    /// the whole stack so undo/redo restores layers, pixels and overlays.
    ///
    /// With the `tiles` feature this is ALSO the op-log's pre-mutation choke
    /// point: every recordable edit snaps BEFORE mutating, so this is the one
    /// safe moment to lazily capture the log's base document.
    fn snap(&mut self, label: &str) {
        // `continue_step`: this change belongs to the step already open.
        if std::mem::take(&mut self.join_next_step) {
            #[cfg(feature = "tiles")]
            {
                self.oplog_joined_steps = self.oplog_joined_steps.wrapping_add(1);
            }
            return;
        }
        #[cfg(feature = "tiles")]
        {
            self.oplog_maybe_start();
            // A snapshot is a gesture boundary: whatever records next starts
            // a new undo step.
            self.oplog_gesture_ops = 0;
        }
        let s = self.make_snapshot(label);
        self.hist.push(s);
    }

    /// Push a SELECTION-ONLY history step (each select / add / subtract /
    /// deselect is undoable, Photoshop-style). Unlike `snap` this records no
    /// op and deliberately does NOT start the op log — the step is
    /// transparent to it: `undo`/`redo` restore just the mask for these
    /// snapshots and never move the log cursor, so the "one recorded op ↔
    /// one snapshot" lockstep the op-log undo path relies on still holds.
    fn snap_selection(&mut self, label: &str) {
        let mut s = self.make_snapshot(label);
        s.selection_only = true;
        self.hist.push(s);
    }

    /// Replace the live state with a snapshot's layer stack (used by undo/redo).
    fn restore_snapshot(&mut self, mut snap: Snapshot) {
        // A packed restored step (ADR-112 §3, 2c) is decoded here, when it is
        // used, and not before.
        snap.unpack();
        // A snapshot restore rewinds the engine in a way an append-only op
        // log cannot represent — if a log with recorded ops exists, it is
        // now stale. Mark it broken (recording + oplog-undo stop; snapshot
        // undo continues exactly as today). An EMPTY log just rebases on
        // the next snap(), so plain undo-after-load costs nothing.
        #[cfg(feature = "tiles")]
        if self.oplog.as_ref().is_some_and(|l| !l.is_empty()) {
            self.oplog_broken = true;
        }
        self.layers = snap.layers;
        // Restored layers keep the ids they were saved with, and a rebuilt
        // restore (ADR-112) starts the counter again for each step. Keep it
        // above every id that just came back; never lower it, because redo
        // needs the ids undo released to stay unissued.
        let top = self.layers.iter().map(|l| l.id).max().unwrap_or(0);
        self.next_layer_id = self.next_layer_id.max(top.wrapping_add(1).max(1));
        self.active = snap.active.min(self.layers.len().saturating_sub(1));
        self.width = snap.width;
        self.height = snap.height;
        // The mask that was live at that moment comes back too — undoing a
        // Delete Selection / Layer Via Cut restores what was selected.
        self.selection = snap.selection;
        // ADR-031: restore APPLIES the parameter, it does not merely carry it.
        // Storing without applying is exactly what the old "Compress" marker
        // did, and that is the bug this exists to fix.
        //
        // Deliberately NOT mirrored in the two selection-only undo/redo paths
        // below: those restore just the mask by design, and a selection step
        // cannot change quality, so the value there always equals the live one.
        self.export_quality = snap.export_quality;
        // Source point may now reference out-of-bounds pixels.
        self.stamp.source_x = None;
        self.stamp.source_y = None;
    }

    /// Crop every layer + the document to `(x, y, w, h)` without pushing a
    /// history snapshot — callers that need one push their own label first
    /// (see `crop`) so a compound operation (e.g. delete-layer +
    /// shrink-to-content) records as a single undo step.
    pub(crate) fn crop_in_place(&mut self, x: u32, y: u32, w: u32, h: u32) {
        let (ow, oh) = (self.width, self.height);
        let mut nw = self.width;
        let mut nh = self.height;
        // Mirror `transform::crop`'s own x/y clamping so the annotation offset
        // matches the pixel crop exactly even when the requested rect
        // overhangs the canvas.
        let (dx, dy) = if ow == 0 || oh == 0 {
            (0, 0)
        } else {
            let cx = x.min(ow - 1);
            let cy = y.min(oh - 1);
            (-(cx as i32), -(cy as i32))
        };
        for layer in &mut self.layers {
            let (new_data, cw, ch) = transform::crop(&layer.buf.data, ow, oh, x, y, w, h);
            layer.buf.data = new_data;
            layer.buf.width = cw;
            layer.buf.height = ch;
            nw = cw;
            nh = ch;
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
        }
        self.width = nw;
        self.height = nh;
        if (nw, nh) != (ow, oh) {
            self.forget_page();
        }
        self.stamp.source_x = None;
        self.stamp.source_y = None;
    }

    /// Shrink the document to the tight bounding box of its own composite's
    /// opaque pixels. Used after the artboard's backing "Background" layer is
    /// deleted — the inverse of `set_artboard_border` / `load_image_artboard`
    /// growing one — so the padded canvas doesn't linger (and keep exporting)
    /// once its fill is gone. No-op if the composite is fully transparent, or
    /// already tight.
    pub(crate) fn shrink_to_content(&mut self) {
        let (w, h) = (self.width, self.height);
        if w == 0 || h == 0 {
            return;
        }
        let composite = composite_layers(
            &self.layers,
            w,
            h,
            self.editing_shape_id,
            self.editing_text_id,
        );
        let Some((x, y, cw, ch)) = tight_bbox(&composite, w, h) else {
            return;
        };
        if x == 0 && y == 0 && cw == w && ch == h {
            return; // Already tight — nothing to shrink.
        }
        self.crop_in_place(x, y, cw, ch);
    }

    /// Composite every layer except the Canvas fill (see
    /// `get_image_data_excluding_background`), cropped to the tight bounding
    /// box of what's left. Cropping matters — leaving the full canvas with
    /// just the fill zeroed out would still export at the padded size (a
    /// black border baked in on any format without alpha, e.g. JPEG). Falls
    /// back to the full, untrimmed composite when there's no Canvas to
    /// exclude, or nothing to crop to.
    ///
    /// Selects the Canvas by `kind`, not by name. The old name match
    /// (`layers.len() > 1 && layers[0].name == "Background"`) dropped the
    /// PHOTO of any artboard-off document that had gained a second layer —
    /// `load_image` names the photo "Background" too (ADR-016).
    fn composite_excluding_background(&self) -> (Vec<u8>, u32, u32) {
        let (full, w, h, bbox) = self.excluding_background_parts();
        match bbox {
            Some((x, y, cw, ch)) => transform::crop(&full, w, h, x, y, cw, ch),
            None => (full, w, h),
        }
    }

    /// The composite and the box it wants cropping to, BEFORE the crop happens.
    ///
    /// Split out so the dimensions-only path does not have to buy the crop.
    /// `export_dims_excluding_background` needs the box and throws the pixels
    /// away; going through `composite_excluding_background` would allocate and
    /// memcpy a second full-size buffer purely to measure it.
    ///
    /// `None` means "no crop applies" — either there is no Canvas layer to
    /// exclude, or the content already fills the document. Both callers then
    /// use the untrimmed `w`/`h`, which is the same fallback the single
    /// function had.
    #[allow(clippy::type_complexity)]
    fn excluding_background_parts(&self) -> (Vec<u8>, u32, u32, Option<(u32, u32, u32, u32)>) {
        let (w, h) = (self.width, self.height);
        // The Canvas is the bottom layer by construction, and `move_layer`
        // enforces it — so excluding it is a slice, not a copy (layer buffers
        // are full-document RGBA; cloning the stack here would cost tens of MB
        // on a large export).
        let layers: &[Layer] = if self.canvas_idx() == Some(0) && self.layers.len() > 1 {
            &self.layers[1..]
        } else {
            &self.layers[..]
        };
        let full = composite_layers(layers, w, h, self.editing_shape_id, self.editing_text_id);
        let bbox = tight_bbox(&full, w, h)
            .or_else(|| self.page())
            .filter(|&b| b != (0, 0, w, h));
        (full, w, h, bbox)
    }

    /// The page inside the border, for a document of today's size that still
    /// has its Canvas (see `pages`).
    fn page(&self) -> Option<PageBox> {
        let size = (self.width, self.height);
        self.canvas_idx()?;
        self.pages.iter().find(|(s, _)| *s == size).map(|(_, b)| *b)
    }

    /// Note where the page sits in a document of today's size.
    fn set_page(&mut self, page: PageBox) {
        self.forget_page();
        self.pages.push(((self.width, self.height), page));
    }

    /// Today's size was chosen outright (a crop, a canvas size): the page is
    /// the whole document.
    fn forget_page(&mut self) {
        let size = (self.width, self.height);
        self.pages.retain(|(s, _)| *s != size);
    }

    /// The box a save or an export crops to, as `(x, y, w, h)` in document px:
    /// `excluding_background_parts`' answer, without building the composite
    /// when one plain layer is all there is to see (the ordinary photo, which
    /// asks after every edit). Nothing visible means the page (see `pages`).
    pub(crate) fn excluding_background_box(&self) -> (u32, u32, u32, u32) {
        let (w, h) = (self.width, self.height);
        let skip = usize::from(self.canvas_idx() == Some(0) && self.layers.len() > 1);
        let mut visible = self.layers[skip..].iter().filter(|l| l.visible);
        let bbox = match (visible.next(), visible.next()) {
            (Some(only), None)
                if only.opacity >= 0.999
                    && only.mask.is_none()
                    && only.overlay.is_none()
                    && layer::layer_has_no_overlays(only) =>
            {
                tight_bbox(&only.buf.data, w, h).or_else(|| self.page())
            }
            _ => self.excluding_background_parts().3,
        };
        bbox.unwrap_or((0, 0, w, h))
    }
}

/// `rect` in a document resized from `from` to `to`, never less than 1 px.
fn scale_rect(rect: PageBox, from: (u32, u32), to: (u32, u32)) -> PageBox {
    let (sx, sy) = (to.0 as f64 / from.0 as f64, to.1 as f64 / from.1 as f64);
    let (x, y, w, h) = rect;
    let nx0 = ((x as f64 * sx).round() as u32).min(to.0 - 1);
    let ny0 = ((y as f64 * sy).round() as u32).min(to.1 - 1);
    let nx1 = (((x + w) as f64 * sx).round() as u32).clamp(nx0 + 1, to.0);
    let ny1 = (((y + h) as f64 * sy).round() as u32).clamp(ny0 + 1, to.1);
    (nx0, ny0, nx1 - nx0, ny1 - ny0)
}

/// `Some((x, y, w, h))` when the layer is exactly one solid rectangle — every
/// pixel inside its tight bounding box fully opaque, every pixel outside it
/// fully transparent — and that rectangle sits strictly inside the document.
/// `None` for anything else (soft-edged strokes, holes, a full-bleed layer),
/// which `resize_with_filter` resamples whole as before.
pub(crate) fn opaque_rect(data: &[u8], w: u32, h: u32) -> Option<(u32, u32, u32, u32)> {
    let (x, y, rw, rh) = tight_bbox(data, w, h)?;
    if x == 0 && y == 0 && rw == w && rh == h {
        return None;
    }
    for ry in y..y + rh {
        let row = (ry * w + x) as usize * 4;
        if data[row..row + rw as usize * 4]
            .chunks_exact(4)
            .any(|px| px[3] != 255)
        {
            return None;
        }
    }
    Some((x, y, rw, rh))
}

/// Tight bounding box `(x, y, w, h)` of every pixel with non-zero alpha in an
/// RGBA `w×h` buffer. `None` if every pixel is fully transparent (nothing to
/// crop to).
pub(crate) fn tight_bbox(data: &[u8], w: u32, h: u32) -> Option<(u32, u32, u32, u32)> {
    let (mut minx, mut miny, mut maxx, mut maxy) = (u32::MAX, u32::MAX, 0u32, 0u32);
    let mut found = false;
    for y in 0..h {
        let row = (y * w) as usize * 4;
        for x in 0..w {
            if data[row + x as usize * 4 + 3] != 0 {
                found = true;
                minx = minx.min(x);
                miny = miny.min(y);
                maxx = maxx.max(x);
                maxy = maxy.max(y);
            }
        }
    }
    found.then(|| (minx, miny, maxx - minx + 1, maxy - miny + 1))
}

#[wasm_bindgen]
impl ImageHorseTool {
    // ── Constructor & dimensions ─────────────────────────────────────────

    #[wasm_bindgen(constructor)]
    pub fn new(width: u32, height: u32) -> ImageHorseTool {
        // A size the engine can't address is a 0×0 document, as in `ImageBuffer`.
        let (width, height) = core::rgba_len(width, height).map_or((0, 0), |_| (width, height));
        let base = Layer::new(1, "Background".to_string(), width, height);
        ImageHorseTool {
            export_quality: DEFAULT_EXPORT_QUALITY,
            layers: vec![base],
            active: 0,
            next_layer_id: 2,
            width,
            height,
            pages: Vec::new(),
            composite_cache: Vec::new(),
            save_pngs: Default::default(),
            step_pngs: Default::default(),
            mask_pngs: Default::default(),
            log_steps: Default::default(),
            #[cfg(feature = "tiles")]
            log_replay: Default::default(),
            #[cfg(all(test, feature = "tiles"))]
            log_steps_built: Default::default(),
            restore_text_id: 0,
            #[cfg(feature = "tiles")]
            tile_buf: crate::tiles::TileBuffer::new(width, height),
            hist: History::new(),
            stamp: StampState::new(),
            zoom: 1.0,
            blur_scratch_a: Vec::new(),
            blur_scratch_b: Vec::new(),
            blur_kernel_cache: None,
            next_text_id: 1,
            next_shape_id: 1,
            editing_shape_id: None,
            editing_text_id: None,
            selection: None,
            selection_combine: 0,
            selection_retune: None,
            refine_preview: None,
            #[cfg(feature = "patchmatch")]
            patchmatch_seed_counter: 0,
            lasso: None,
            smart_brush: false,
            smart_strength: 128,
            smart_cost: Vec::new(),
            #[cfg(feature = "tiles")]
            smart_cost_canvas: None,
            smart_reach: Vec::new(),
            smart_stack: Vec::new(),
            smart_prev: Vec::new(),
            move_preview: None,
            paste_preview: None,
            paint_stab: crate::stabilizer::Stabilizer::default(),
            paint_cov: Vec::new(),
            paint_base: Vec::new(),
            paint_color: (0, 0, 0),
            paint_opacity: 1.0,
            paint_radius: 0.0,
            paint_last: None,
            paint_raw: (0.0, 0.0),
            paint_hardness: 0.8,
            paint_erase: false,
            paint_mask: false,
            paint_mask_value: 0,
            paint_mask_base: Vec::new(),
            #[cfg(feature = "patchmatch")]
            paint_selection_mask: false,
            effect_mode: 0,
            effect_stab: crate::stabilizer::Stabilizer::default(),
            effect_radius: 0.0,
            effect_intensity: 8,
            effect_pixel: 12,
            effect_color: (0, 0, 0),
            effect_last: None,
            #[cfg(feature = "tiles")]
            oplog: None,
            #[cfg(feature = "tiles")]
            oplog_broken: false,
            #[cfg(feature = "tiles")]
            oplog_use_for_undo: false,
            #[cfg(feature = "tiles")]
            oplog_gesture_ops: 0,
            #[cfg(feature = "tiles")]
            oplog_joined_steps: 0,
            join_next_step: false,
            text_restore_target: (0, 0),
            #[cfg(feature = "tiles")]
            rec_stroke: None,
            #[cfg(feature = "tiles")]
            rec_effect: None,
            tonal_preview: None,
        }
    }

    pub fn width(&self) -> u32 {
        self.width
    }

    pub fn height(&self) -> u32 {
        self.height
    }

    // ── Image loading ───────────────────────────────────────────────────

    /// Load a fresh image into a single Background layer, discarding any
    /// existing layer stack, history and overlays.
    pub fn load_image(&mut self, pixels: &[u8]) {
        let mut base = Layer::new(1, "Background".to_string(), self.width, self.height);
        if !base.buf.load(pixels) {
            return;
        }
        self.layers = vec![base];
        self.pages.clear();
        self.active = 0;
        self.next_layer_id = 2;
        self.hist.clear();
        self.stamp.stroke_counter = 0;
        self.stamp.source_x = None;
        self.stamp.source_y = None;
        self.next_text_id = 1;
        self.next_shape_id = 1;
        self.editing_shape_id = None;
        self.editing_text_id = None;
        // A lasso session mid-loop on the OLD document holds an edge cost map
        // sized to the OLD width/height; left alive, `lasso_active()` would
        // still read true on the new document and a stray commit/close would
        // read/write out of step with `self.width`/`self.height`. Same reason
        // `hist`/`stamp` reset here — a fresh document has no in-progress
        // session.
        self.lasso = None;
        // Fresh document, fresh (lazily-started) op log.
        #[cfg(feature = "tiles")]
        {
            self.oplog = None;
            self.oplog_broken = false;
            self.rec_stroke = None;
            self.rec_effect = None;
        }
    }

    /// Load an image as a two-layer "artboard" (Photoshop-style New Document with
    /// the photo placed on a canvas). The document grows to
    /// `(img_w + 2*pad) × (img_h + 2*pad)`, and the stack becomes:
    ///   • a **Canvas** layer (`LayerKind::Canvas`) — a solid `bg_*` fill
    ///     (`bg_a = 0` ⇒ transparent canvas), sized to the whole document, and
    ///   • a **Photo** layer — the incoming RGBA `pixels` pasted centered at
    ///     `(pad, pad)`, transparent elsewhere.
    /// The Photo layer is left active so the first edit targets the image, not
    /// the backing canvas. Otherwise mirrors `load_image` (clears history,
    /// stamp source, annotation counters, edit state). A `pad` of 0 yields the
    /// same document size as `load_image` but still as two layers.
    ///
    /// This is the DEFAULT import path (`canvasArtboard`), so it is the shape
    /// nearly every document has. The Canvas carries `LayerKind::Canvas`, which
    /// is what keeps the document at ONE content layer and therefore inside
    /// op-log scope (ADR-016) — before that flag, every default document was
    /// permanently out of scope and op-log undo/persistence could never run.
    #[allow(clippy::too_many_arguments)]
    pub fn load_image_artboard(
        &mut self,
        pixels: &[u8],
        img_w: u32,
        img_h: u32,
        pad: u32,
        bg_r: u8,
        bg_g: u8,
        bg_b: u8,
        bg_a: u8,
    ) {
        if pixels.len() != (img_w as usize) * (img_h as usize) * 4 {
            return;
        }
        let border = pad.saturating_mul(2);
        let doc_w = img_w.saturating_add(border);
        let doc_h = img_h.saturating_add(border);
        if core::rgba_len(doc_w, doc_h).is_none() {
            return;
        }
        self.width = doc_w;
        self.height = doc_h;

        // Canvas fill: solid fill (skip the write when transparent — the
        // buffer is already zero-filled).
        let mut bg = Layer::new_canvas(1, doc_w, doc_h);
        if bg_a != 0 {
            for px in bg.buf.data.chunks_exact_mut(4) {
                px[0] = bg_r;
                px[1] = bg_g;
                px[2] = bg_b;
                px[3] = bg_a;
            }
        }

        // Photo layer: paste the image into a transparent full-document buffer.
        let mut photo = Layer::new(2, "Photo".to_string(), doc_w, doc_h);
        crate::transform::paste_region(
            &mut photo.buf.data,
            doc_w as i32,
            doc_h as i32,
            pixels,
            img_w,
            img_h,
            pad as i32,
            pad as i32,
        );

        self.layers = vec![bg, photo];
        self.pages.clear();
        self.set_page((pad, pad, img_w, img_h));
        self.active = 1;
        self.next_layer_id = 3;
        self.hist.clear();
        self.stamp.stroke_counter = 0;
        self.stamp.source_x = None;
        self.stamp.source_y = None;
        self.next_text_id = 1;
        self.next_shape_id = 1;
        self.editing_shape_id = None;
        self.editing_text_id = None;
        // See `load_image`'s matching reset: a lingering lasso session would
        // reference the OLD document's dimensions.
        self.lasso = None;
        // Canvas + Photo = ONE content layer, so this document IS in op-log
        // scope (ADR-016). Fresh document, fresh (lazily-started) log — the
        // base is captured at the first `snap()`, which is also the first
        // moment the log could need it.
        #[cfg(feature = "tiles")]
        {
            self.oplog = None;
            self.oplog_broken = false;
            self.rec_stroke = None;
            self.rec_effect = None;
        }
    }

    /// Flattened composite of all visible layers (RGBA).
    pub fn get_image_data(&self) -> Vec<u8> {
        composite_layers(
            &self.layers,
            self.width,
            self.height,
            self.editing_shape_id,
            self.editing_text_id,
        )
    }

    /// Flattened composite (RGBA), cropped to its own tight content, with the
    /// artboard's backing "Background" layer left out — same convention
    /// `resize_canvas`/`set_artboard_border` use (bottom layer, named
    /// "Background", only when the doc has more than one layer). Backs
    /// Settings → General → "Canvas background on export": off by default,
    /// the padded backing canvas is a compositional guide, not real content,
    /// so exports crop to just the photo — not the full canvas with the fill
    /// merely zeroed out. Its dimensions are
    /// `export_width_excluding_background`/`export_height_excluding_background`
    /// (same convention as `thumbnail_width`/`thumbnail_height`/
    /// `thumbnail_data`). A no-op (full, untrimmed composite) when there's no
    /// backing layer to exclude.
    pub fn get_image_data_excluding_background(&self) -> Vec<u8> {
        self.composite_excluding_background().0
    }

    /// Width of `get_image_data_excluding_background`'s cropped composite.
    pub fn export_width_excluding_background(&self) -> u32 {
        self.composite_excluding_background().1
    }

    /// Height of `get_image_data_excluding_background`'s cropped composite.
    pub fn export_height_excluding_background(&self) -> u32 {
        self.composite_excluding_background().2
    }

    /// Returns true if the flattened composite has any pixel with alpha < 255.
    pub fn has_transparency(&self) -> bool {
        self.get_image_data().chunks_exact(4).any(|px| px[3] < 255)
    }

    /// Recompute the cached composite that `data_ptr`/`data_len` expose. JS
    /// calls this before each zero-copy blit so the canvas reflects the full
    /// visible layer stack (pixels + overlays + opacity).
    pub fn recomposite(&mut self) {
        // A `continue_step` that no change consumed must not leak into a
        // later, unrelated one.
        self.join_next_step = false;
        // Reuse the cache allocation across frames; take it out so we can pass
        // it as `&mut` alongside the immutable layer borrow.
        let mut cache = std::mem::take(&mut self.composite_cache);
        let move_preview = self.move_preview.map(|(dx, dy)| (self.active, dx, dy));
        // A layer-resize preview's source IS the active layer's own pixels, so
        // that layer must be hidden from the base composite below — otherwise
        // its untouched original would show through underneath the scaled
        // copy the overlay pass draws on top of it.
        let hide_layer = self
            .paste_preview
            .as_ref()
            .filter(|p| p.is_layer_source)
            .map(|_| self.active);
        composite_layers_into(
            &mut cache,
            &self.layers,
            self.width,
            self.height,
            self.editing_shape_id,
            self.editing_text_id,
            move_preview,
            hide_layer,
        );
        // Overlay the in-progress paste placement (if any) on top of the
        // flattened composite — render-only, never touches a layer's stored
        // buffer, so it stays out of undo history until `commit_paste_preview`.
        if let Some(p) = &self.paste_preview {
            let scaled = if p.dest_w == p.src_w && p.dest_h == p.src_h {
                p.pixels.clone()
            } else {
                transform::resize_nearest(&p.pixels, p.src_w, p.src_h, p.dest_w, p.dest_h)
            };
            if p.rotation == 0.0 {
                transform::paste_region(
                    &mut cache,
                    self.width as i32,
                    self.height as i32,
                    &scaled,
                    p.dest_w,
                    p.dest_h,
                    p.dest_x,
                    p.dest_y,
                );
            } else {
                // Nearest sampling — this runs every drag frame; the commit
                // bake interpolates.
                transform::paste_region_rotated(
                    &mut cache,
                    self.width as i32,
                    self.height as i32,
                    &scaled,
                    p.dest_w,
                    p.dest_h,
                    p.dest_x as f32 + p.dest_w as f32 / 2.0,
                    p.dest_y as f32 + p.dest_h as f32 / 2.0,
                    p.rotation,
                    false,
                );
            }
        }
        self.composite_cache = cache;
        // Op-log empty-base rebase FIRST (the two syncs below must run against
        // the right base), then annotation sync: recomposite is the one choke
        // point every annotation mutation flows through (JS flushes after
        // each), so a cheap engine-vs-log diff here records TextAdd/Edit/Remove
        // and ShapeAdd/Edit/Remove for EVERY mutator — align, pins, shadows,
        // bezier edits included — without per-method hooks.
        // While `begin_log_history_restore` holds the live document aside,
        // the layers here are a saved step being rebuilt, not the document
        // the log describes: syncing them would record their difference from
        // the log as edits (and cut its redo tail). The log waits until
        // `end_log_history_restore` puts the live document back.
        #[cfg(feature = "tiles")]
        if self.hist.restoring.held_live.is_none() {
            self.oplog_rebase_stale_empty();
            self.oplog_sync_annotations();
            self.oplog_sync_canvas();
        }
    }

    pub fn data_ptr(&self) -> *const u8 {
        self.composite_cache.as_ptr()
    }

    pub fn data_len(&self) -> usize {
        self.composite_cache.len()
    }

    /// Route `composite_cache` through the tile engine: single-document-layer
    /// scope only (see the field doc on `tile_buf`) — multi-layer documents
    /// return `false` and are untouched, so callers fall back to the existing
    /// flat-buffer path with zero behavior change. Call after `recomposite()`,
    /// before reading `data_ptr`/`data_len` (both keep working unchanged;
    /// this only changes what feeds them, not the JS-facing read API).
    ///
    /// First call (or any size change, e.g. crop/resize/new load) does a full
    /// `blit_from_flat` (every tile ends up dirty — there is no "previous
    /// frame" to diff against). Steady-state calls use
    /// `sync_from_flat_diffing`, so only tiles the edit actually touched end
    /// up dirty — that's what the diagnostics dirty-tile count (below)
    /// reports on.
    #[cfg(feature = "tiles")]
    pub fn tiles_flush(&mut self) -> bool {
        if self.layers.len() != 1 {
            return false;
        }
        if self.tile_buf.width() != self.width || self.tile_buf.height() != self.height {
            self.tile_buf
                .blit_from_flat(&self.composite_cache, self.width, self.height);
        } else {
            self.tile_buf.sync_from_flat_diffing(&self.composite_cache);
        }
        self.tile_buf.blit_to_flat(&mut self.composite_cache);
        true
    }

    /// Number of tiles currently marked dirty (written since the last
    /// `tiles_clear_dirty`). `0` whenever `tiles_flush` last returned `false`
    /// (multi-layer document — the tile mirror isn't being kept in sync).
    #[cfg(feature = "tiles")]
    pub fn tiles_dirty_tile_count(&self) -> usize {
        self.tile_buf.dirty_tiles().count()
    }

    /// Clear every tile's dirty flag — call once per displayed frame, after
    /// diagnostics has read `tiles_dirty_tile_count`.
    #[cfg(feature = "tiles")]
    pub fn tiles_clear_dirty(&mut self) {
        self.tile_buf.clear_dirty();
    }

    /// Whether the tile-engine flush path applies to the CURRENT document
    /// (single-layer scope — see `tiles_flush`). JS should feature-detect
    /// this method's existence first (absent entirely on a default,
    /// `tiles`-feature-off build) and then check its return value per
    /// document/layer-count change.
    #[cfg(feature = "tiles")]
    pub fn tiles_supported_for_document(&self) -> bool {
        self.layers.len() == 1
    }

    // ── Op-log recorder + replay undo (tiles feature — Stage 4) ───────────
    //
    // Recording is passive and always-on for single-layer documents: the log
    // lazily captures its BASE document at the first `snap()` (every
    // recordable edit snaps before mutating), pixel ops record at their
    // commit points (paint_up / effect_up / crop / translate), and
    // annotation ops are diffed at `recomposite()` — one choke point instead
    // of a hook per mutator.
    //
    // Undo/redo consult the log only when `oplog_use_for_undo` is on AND the
    // engine's composite hashes identical to the log's — ANY unrecorded edit
    // (clone stamp, filters, masks, pixelate/redact...) makes the check fail,
    // the log marks itself broken, and undo falls back to today's snapshot
    // path. No stage of this can strand the editor.

    /// Lazily start (or rebase an empty) op log — called from `snap()`, i.e.
    /// always BEFORE the mutation the snap precedes.
    #[cfg(feature = "tiles")]
    pub(crate) fn oplog_maybe_start(&mut self) {
        if self.oplog_broken {
            return;
        }
        if !self.oplog_in_scope() {
            // Out of scope. An EMPTY log left over from a transient
            // single-layer moment (e.g. mid-archive-restore, before the
            // layer stack is rebuilt) is stale and free to drop — keeping
            // it would make the first record on this multi-layer doc read
            // as "broken" when the log is simply inactive.
            if self.oplog.as_ref().is_some_and(|log| log.is_empty()) {
                self.oplog = None;
            }
            return;
        }
        // A missing log starts fresh; an EMPTY log rebases freely — this
        // absorbs unlogged setup edits (auto-compress, restores, resizes)
        // that happen before the first recorded op.
        if self.oplog.as_ref().is_none_or(|log| log.is_empty()) {
            self.oplog = Some(crate::ops::OpLog::with_base(self.oplog_doc_from_engine()));
        }
    }

    /// Rebase an EMPTY log whose base no longer matches the engine's document
    /// DIMENSIONS — called from `recomposite()`, before the annotation/canvas
    /// syncs (which must run against the right base).
    ///
    /// Why this exists: the base is captured lazily at `snap()`, which every
    /// mutator calls BEFORE mutating. A mutator that snaps but records no op
    /// (`set_artboard_border` — the app's own import path — `resize_canvas`,
    /// rotate…) therefore leaves an empty log whose base is the PRE-mutation
    /// document. "An empty log rebases freely at the next snap()" was the
    /// design answer, but with ZERO edits no next snap ever comes — and the
    /// persistence layer then wrote that pre-import base to disk as a
    /// restorable document. That is the 2026-07-14 A/B data loss: a default
    /// 220×170 import persisted (and confidently restored) as the bare
    /// 200×150 photo, Canvas destroyed. ADR-016's pre-mortem, through the
    /// lazy-base door.
    ///
    /// Scope: dims only, empty logs only, in-scope only. O(1) — two integer
    /// compares per frame, no allocation unless a rebase actually fires (once
    /// per unlogged dim-changing mutation). Same-dims pixel staleness (e.g. a
    /// compress at identical dims with an empty log) is deliberately not
    /// chased here: it cannot reach disk (zero-op logs are never persisted —
    /// oplogPersistence.ts) and the next `snap()` rebases it anyway.
    #[cfg(feature = "tiles")]
    fn oplog_rebase_stale_empty(&mut self) {
        if self.oplog_broken || !self.oplog_in_scope() {
            return;
        }
        let stale = self.oplog.as_ref().is_some_and(|log| {
            log.is_empty()
                && (log.live_document().width() != self.width
                    || log.live_document().height() != self.height)
        });
        if stale {
            self.oplog = Some(crate::ops::OpLog::with_base(self.oplog_doc_from_engine()));
        }
    }

    /// Is the current document one the op log can describe?
    ///
    /// Exactly ONE content layer, and the user is editing THAT layer. The
    /// Canvas doesn't count (ADR-016) — so the default Canvas + Photo document
    /// is in scope, while two content layers (a paste, an added layer) stay out
    /// of it, as they always have.
    ///
    /// The active-layer clause matters: the log models the content plane, so an
    /// edit aimed at the Canvas layer is an edit it cannot represent. Recording
    /// it would replay the user's brush strokes onto the photo instead of the
    /// artboard. Out of scope ⇒ unrecorded ⇒ the sync check breaks the log and
    /// snapshot undo takes over. Safe, and never silently wrong.
    #[cfg(feature = "tiles")]
    fn oplog_in_scope(&self) -> bool {
        self.content_idx() == Some(self.active)
    }

    /// Snapshot the engine's document into op-log form: the CONTENT layer's
    /// pixels + annotations, with the Canvas captured as metadata beside them
    /// (ADR-016). Reading `layers[0]` here — as this did before the Canvas had
    /// a `kind` — would snapshot the artboard fill and call it the photo.
    #[cfg(feature = "tiles")]
    fn oplog_doc_from_engine(&self) -> crate::ops::Document {
        let mut doc = crate::ops::Document::new(self.width, self.height);
        doc.canvas = self.canvas_params();
        if let Some(layer) = self.content_idx().and_then(|i| self.layers.get(i)) {
            doc.pixels
                .blit_from_flat(&layer.buf.data, layer.buf.width, layer.buf.height);
            doc.texts = layer
                .text_annotations
                .iter()
                .map(crate::ops::TextParams::from_annotation)
                .collect();
            doc.shapes = layer
                .shape_annotations
                .iter()
                .map(crate::ops::ShapeParams::from_annotation)
                .collect();
        }
        doc
    }

    /// Append a recorded op (no-op when the log is broken/absent or the
    /// document left single-CONTENT-layer scope).
    #[cfg(feature = "tiles")]
    pub(crate) fn oplog_record(&mut self, op: crate::ops::Op) {
        // A saved step rebuilt during an op-log resume is not an edit
        // (see `recomposite`).
        if self.oplog_broken || self.hist.restoring.held_live.is_some() {
            return;
        }
        if !self.oplog_in_scope() {
            // Document grew past the log's scope mid-session — a SECOND
            // content layer (paste, added layer), or the user selected the
            // Canvas to edit it. The Canvas itself never triggers this: it
            // isn't counted (ADR-016), which is what keeps the default
            // Canvas + Photo document recordable at all.
            //
            // A log with real recorded history can't follow layer-structure
            // changes yet → broken (snapshot undo takes over). A still-EMPTY
            // log is just stale (transient single-layer moment during an
            // archive restore) — drop it silently; the doc reads "inactive"
            // in diagnostics, not "broken".
            match self.oplog.as_ref() {
                Some(log) if !log.is_empty() => self.oplog_broken = true,
                Some(_) => self.oplog = None,
                None => {}
            }
            return;
        }
        if let Some(log) = self.oplog.as_mut() {
            // The one place an op enters the log, so the one place that knows
            // it is inside a gesture (ADR-088). The marker and the op go in
            // together: a log persisted between any two calls is grouped.
            if self.oplog_gesture_ops > 0 {
                log.append(crate::ops::Op::SameGesture);
            }
            log.append(op);
            self.oplog_gesture_ops = self.oplog_gesture_ops.saturating_add(1);
        }
    }

    /// Diff the engine's annotation lists against the log's and record the
    /// difference as ops. Runs at every `recomposite()` — annotation counts
    /// are tiny, so the comparison is cheap; the empty/empty fast path makes
    /// pure-paint sessions free.
    #[cfg(feature = "tiles")]
    fn oplog_sync_annotations(&mut self) {
        if self.oplog_broken || !self.oplog_in_scope() || self.oplog.is_none() {
            return;
        }
        let Some(content) = self.content_idx() else {
            return;
        };
        // The diff itself is pure — a function of the two lists and the log's
        // document — so it lives in `ops.rs` next to the variants it emits,
        // where its four skipped-field hazards are documented once beside the
        // fields that cause them.
        let pending = {
            // Guarded, not unwrapped — see oplog_sync_canvas for the rationale.
            let Some(log_ref) = self.oplog.as_ref() else {
                return;
            };
            let layer = &self.layers[content];
            crate::ops::annotation_sync_ops(
                &layer.text_annotations,
                &layer.shape_annotations,
                log_ref.live_document(),
            )
        };
        for op in pending {
            self.oplog_record(op);
        }
    }

    /// Refresh the log's Canvas metadata from the engine (ADR-016).
    ///
    /// The Canvas is metadata, so changing it — recoloring the artboard,
    /// hiding it, dropping its opacity — is NOT an op. Without this the log's
    /// composite would still carry the old fill, the sync check would find a
    /// mismatch, and a routine canvas recolour would break op-log undo for the
    /// rest of the session. With it, canvas changes are simply absorbed.
    ///
    /// O(1) and allocation-free on the flush path: `canvas_params` reads one
    /// pixel and two scalars, and the write only happens when they differ.
    #[cfg(feature = "tiles")]
    fn oplog_sync_canvas(&mut self) {
        if self.oplog_broken || self.oplog.is_none() {
            return;
        }
        let params = self.canvas_params();
        // Guarded rather than unwrapped. The `is_none()` check above makes this
        // unreachable today, but the two are far enough apart that an edit
        // between them would turn a dead unwrap into a live panic — and a panic
        // here aborts the whole WASM instance mid-edit.
        let Some(log) = self.oplog.as_mut() else {
            return;
        };
        if log.canvas() != params {
            log.set_canvas(params);
        }
    }

    /// FNV-1a over a flat byte buffer — cheap exact-sync check.
    #[cfg(feature = "tiles")]
    fn oplog_flat_hash(bytes: &[u8]) -> u64 {
        let mut h = 0xcbf2_9ce4_8422_2325u64;
        for &b in bytes {
            h ^= b as u64;
            h = h.wrapping_mul(0x0000_0100_0000_01b3);
        }
        h
    }

    /// Is the engine's user-visible composite byte-identical to the log's?
    /// The moment-of-truth check before any op-log undo/redo.
    #[cfg(feature = "tiles")]
    fn oplog_engine_in_sync(&mut self) -> bool {
        self.recomposite();
        let Some(log) = self.oplog.as_ref() else {
            return false;
        };
        log.live_document().composite_flat() == self.composite_cache
    }

    /// Op-log undo: verify sync, keep the snapshot stacks aligned, seek the
    /// cursor back ONE GESTURE (ADR-088), and restore the log's document into
    /// the engine.
    /// Returns false (leaving snapshot undo to handle it) when the log is
    /// absent/broken/at-base, a transient edit is open, or — the safety net
    /// — the sync check fails or the snapshot stack and the log disagree
    /// about where the gesture began (either one also breaks the log).
    #[cfg(feature = "tiles")]
    fn try_oplog_undo(&mut self) -> bool {
        let Some(target) = self.oplog_step_target(true) else {
            return false;
        };
        // Keep the snapshot stacks moving in lockstep (one snapshot ↔ one
        // gesture). The log is authoritative for PIXELS, so the restored
        // layers are discarded — but it records no non-pixel parameter, and
        // the snapshot is the only thing carrying one. Taking
        // `export_quality` off it here is what makes ADR-031 hold on this path
        // as well as the snapshot path.
        let current = self.make_snapshot("Current State");
        if let Some(snap) = self.hist.undo(current) {
            self.export_quality = snap.export_quality;
        }
        self.oplog_seek_to(target)
    }

    /// Op-log redo — mirror of [`try_oplog_undo`].
    #[cfg(feature = "tiles")]
    fn try_oplog_redo(&mut self) -> bool {
        let Some(target) = self.oplog_step_target(false) else {
            return false;
        };
        // Undo went past the snapshots into states only the log holds, and
        // the nearest redo snapshot is farther than this press: it stays for
        // its own (`oplog_step_target`).
        if self.redo_snapshot_is_past(target) {
            return self.oplog_seek_to(target);
        }
        // Mirror of the undo path above: pixels come from the log, non-pixel
        // parameters come from the snapshot (ADR-031).
        let current = self.make_snapshot("Current State");
        if let Some(snap) = self.hist.redo(current) {
            self.export_quality = snap.export_quality;
        }
        self.oplog_seek_to(target)
    }

    /// With history forks on: is the nearest redo snapshot's place in the log
    /// beyond `target`? Off, always false: master's lockstep as it was.
    #[cfg(feature = "tiles")]
    fn redo_snapshot_is_past(&self, target: usize) -> bool {
        self.hist.forks
            && self
                .hist
                .redo_stack
                .last()
                .and_then(|s| s.oplog_cursor)
                .is_some_and(|at| at > target)
    }

    /// Where one undo (`back`) or redo press should seek the log, or `None`
    /// to hand the press to snapshot undo.
    ///
    /// Two sources, which must agree (ADR-088):
    ///   * the snapshot about to be popped remembers the cursor it was taken
    ///     at. Exact, and the only source that knows a gesture recorded
    ///     NOTHING (its cursor is the current one: the log must not move);
    ///   * the log's `SameGesture` markers. The only source after a reload or
    ///     past the snapshot cap, when there is no snapshot to ask.
    /// A snapshot with no cursor (injected by a session restore) defers to the
    /// markers. Any other disagreement means the stacks drifted: the log is
    /// marked broken and snapshot undo takes over, as it always has.
    #[cfg(feature = "tiles")]
    fn oplog_step_target(&mut self, back: bool) -> Option<usize> {
        if self.oplog_broken || !self.oplog_in_scope() {
            return None;
        }
        if self.editing_text_id.is_some()
            || self.editing_shape_id.is_some()
            || self.move_preview.is_some()
            || self.paste_preview.is_some()
        {
            return None;
        }
        let snap_cursor = if back {
            self.hist.undo_stack.back().map(|s| s.oplog_cursor)
        } else {
            self.hist.redo_stack.last().map(|s| s.oplog_cursor)
        };
        {
            let log = self.oplog.as_ref()?;
            let at_edge = if back {
                log.cursor() == 0
            } else {
                log.cursor() >= log.len()
            };
            // Nothing to rewind in the log, and no empty step to pop either.
            if at_edge && snap_cursor != Some(Some(log.cursor())) {
                return None;
            }
        }
        // The sync check recomposites, which can record the open gesture's
        // last ops — so both sources are read AFTER it.
        if !self.oplog_engine_in_sync() {
            self.oplog_broken = true;
            return None;
        }
        let log = self.oplog.as_ref()?;
        let cursor = log.cursor();
        let marker = if back {
            log.gesture_undo_target()
        } else {
            log.gesture_redo_target()
        };
        match snap_cursor {
            // A step that recorded nothing. Empty only if the snapshot really
            // is the live document: a resize snaps and records no op, and an
            // empty log rebases onto the result, so "in sync" proves nothing
            // here. Anything else goes to snapshot undo, which is always right.
            Some(Some(t)) if t == cursor => {
                let snap = if back {
                    self.hist.undo_stack.back()
                } else {
                    self.hist.redo_stack.last()
                };
                if snap.is_some_and(|s| self.snapshot_is_live(s)) {
                    Some(t)
                } else {
                    None
                }
            }
            Some(Some(t)) if Some(t) == marker => Some(t),
            // The next redo is a state only the log holds; that snapshot is
            // for a later press (`try_oplog_redo` leaves it).
            Some(Some(_)) if !back && marker.is_some_and(|m| self.redo_snapshot_is_past(m)) => {
                marker
            }
            Some(Some(_)) => {
                self.oplog_broken = true;
                None
            }
            Some(None) | None => marker,
        }
    }

    /// Does `snap` hold exactly the live document: size, layer stack, pixels,
    /// masks and annotation counts? Only asked of a step that recorded no op,
    /// on an undo or redo press, so the full compare is affordable.
    #[cfg(feature = "tiles")]
    fn snapshot_is_live(&self, snap: &Snapshot) -> bool {
        snap.width == self.width
            && snap.height == self.height
            && snap.layers.len() == self.layers.len()
            && snap
                .layers
                .iter()
                .zip(&self.layers)
                .enumerate()
                .all(|(i, (a, b))| {
                    a.visible == b.visible
                    && a.opacity == b.opacity
                    && a.buf.width == b.buf.width
                    && a.buf.height == b.buf.height
                    // A packed step's pixels are its print (taken from them
                    // when it was packed), not a buffer.
                    && if snap.is_packed() {
                        snap.layer_prints().get(i) == Some(&crate::capture::PixelPrint::of(&b.buf))
                    } else {
                        a.buf.data == b.buf.data
                    }
                    && a.mask == b.mask
                    && a.text_annotations.len() == b.text_annotations.len()
                    && a.shape_annotations.len() == b.shape_annotations.len()
                })
    }

    /// Seek the log to `target` and bring the engine along. The press that
    /// got here ended any gesture in progress.
    #[cfg(feature = "tiles")]
    fn oplog_seek_to(&mut self, target: usize) -> bool {
        self.oplog_gesture_ops = 0;
        // Re-acquired, not unwrapped: falling back to `false` routes the
        // caller to snapshot undo instead of panicking mid-edit.
        let Some(log) = self.oplog.as_mut() else {
            return false;
        };
        if log.cursor() != target {
            log.seek(target);
            self.oplog_restore_into_engine();
        }
        true
    }

    /// Make the engine's Canvas layer agree with the document's Canvas metadata
    /// (ADR-016), sized to `w`×`h`: refill/insert it when the document has one,
    /// drop it when it doesn't, and guarantee a content layer survives to
    /// receive the pixels.
    ///
    /// This is what lets a persisted log restore the FULL visual: the persisted
    /// pixel plane is the content layer alone, so without rebuilding the fill a
    /// restored artboard would come back transparent where the user had a
    /// color.
    #[cfg(feature = "tiles")]
    fn restore_canvas_layer(&mut self, canvas: Option<crate::ops::CanvasParams>, w: u32, h: u32) {
        match canvas {
            Some(c) => {
                let idx = match self.canvas_idx() {
                    Some(i) => i,
                    None => {
                        let id = self.next_layer_id;
                        self.next_layer_id = self.next_layer_id.wrapping_add(1).max(1);
                        self.layers.insert(0, Layer::new_canvas(id, w, h));
                        self.active += 1; // every existing layer shifted up one
                        0
                    }
                };
                let layer = &mut self.layers[idx];
                layer.visible = c.visible;
                layer.opacity = c.opacity;
                layer.buf = ImageBuffer::new(w, h);
                if c.a != 0 {
                    for px in layer.buf.data.chunks_exact_mut(4) {
                        px[0] = c.r;
                        px[1] = c.g;
                        px[2] = c.b;
                        px[3] = c.a;
                    }
                }
            }
            None => {
                if let Some(i) = self.canvas_idx() {
                    self.layers.remove(i);
                    if self.active > i {
                        self.active -= 1;
                    }
                    self.active = self.active.min(self.layers.len().saturating_sub(1));
                }
            }
        }
        // A document always has a content plane to write into. (Only reachable
        // if the stack was Canvas-only — e.g. the photo layer was deleted.)
        if self.content_idx().is_none() && self.layers.iter().all(|l| l.is_canvas()) {
            let id = self.next_layer_id;
            self.next_layer_id = self.next_layer_id.wrapping_add(1).max(1);
            self.layers
                .push(Layer::new(id, "Background".to_string(), w, h));
            self.active = self.layers.len() - 1;
        }
    }

    /// Write the log's live document back into the engine: pixels into the
    /// CONTENT layer, annotation lists rebuilt through the SAME
    /// `build_text_annotation` tile builder the live mutators use, and the
    /// Canvas rebuilt from the document's metadata.
    ///
    /// The write target is `content_idx()`, never `layers[0]`: on a default
    /// document `layers[0]` is the artboard fill, and blitting the photo into
    /// it would hand the user back a document with the image painted onto the
    /// canvas and the real photo layer untouched — an undo that silently
    /// corrupts. This is the sharp edge ADR-016's pre-mortem points at.
    #[cfg(feature = "tiles")]
    fn oplog_restore_into_engine(&mut self) {
        let (w, h, flat, texts, shapes, canvas) = {
            let Some(log) = self.oplog.as_ref() else {
                return;
            };
            let doc = log.live_document();
            let (w, h) = (doc.width(), doc.height());
            let mut flat = vec![0u8; (w as usize) * (h as usize) * 4];
            doc.pixels.blit_to_flat(&mut flat);
            (
                w,
                h,
                flat,
                doc.texts.clone(),
                doc.shapes.clone(),
                doc.canvas,
            )
        };
        self.width = w;
        self.height = h;
        self.restore_canvas_layer(canvas, w, h);
        // After `restore_canvas_layer` the stack has exactly the Canvas the
        // document describes, so a content layer exists at a known index.
        let Some(content) = self.content_idx() else {
            return;
        };
        let layer = &mut self.layers[content];
        layer.buf.data = flat;
        layer.buf.width = w;
        layer.buf.height = h;
        layer.text_annotations = texts.iter().map(text_from_params).collect();
        layer.shape_annotations = shapes.iter().map(|s| s.to_annotation()).collect();
        let max_text = layer
            .text_annotations
            .iter()
            .map(|a| a.id)
            .max()
            .unwrap_or(0);
        self.next_text_id = self.next_text_id.max(max_text.wrapping_add(1).max(1));
        let max_shape = layer
            .shape_annotations
            .iter()
            .map(|s| s.id)
            .max()
            .unwrap_or(0);
        self.next_shape_id = self.next_shape_id.max(max_shape.wrapping_add(1).max(1));
        self.editing_shape_id = None;
        self.editing_text_id = None;
        self.selection = None;
        self.stamp.source_x = None;
        self.stamp.source_y = None;
    }

    // ── Op-log wasm surface (tiles builds only; JS feature-detects) ───────

    /// Runtime switch: prefer op-log replay for undo/redo. Recording is
    /// unaffected (always on for single-layer docs on a tiles build).
    #[cfg(feature = "tiles")]
    pub fn set_oplog_undo(&mut self, enabled: bool) {
        self.oplog_use_for_undo = enabled;
    }

    /// Whether a live, unbroken log exists for the current document.
    #[cfg(feature = "tiles")]
    pub fn oplog_active(&self) -> bool {
        self.oplog.is_some() && !self.oplog_broken && self.oplog_in_scope()
    }

    /// Total recorded ops (including redoable tail past the cursor).
    #[cfg(feature = "tiles")]
    pub fn oplog_op_count(&self) -> usize {
        self.oplog.as_ref().map_or(0, |l| l.len())
    }

    /// Ops currently applied (undo moves this down, redo up).
    #[cfg(feature = "tiles")]
    pub fn oplog_cursor(&self) -> usize {
        self.oplog.as_ref().map_or(0, |l| l.cursor())
    }

    /// Keyframes resident in memory (base + up to KEYFRAMES_IN_MEMORY).
    #[cfg(feature = "tiles")]
    pub fn oplog_keyframe_count(&self) -> usize {
        self.oplog.as_ref().map_or(0, |l| l.keyframe_count())
    }

    /// WHY the log is, or is not, recording — in one short phrase for the
    /// diagnostics panel.
    ///
    /// This exists because "0 ops" is ambiguous and that ambiguity has cost real
    /// hours: a log that reads zero might be dead (the feature isn't compiled in),
    /// out of scope (a second content layer, or the Canvas selected), broken (an
    /// unrecorded edit desynced it), or simply idle (nothing edited yet). Every one
    /// of those looks identical on a counter. Say which.
    #[cfg(feature = "tiles")]
    pub fn oplog_status(&self) -> String {
        if self.oplog_broken {
            return "broken — snapshot undo has taken over".into();
        }
        if !self.oplog_in_scope() {
            return if self.content_layer_count() > 1 {
                "out of scope — more than one content layer".into()
            } else {
                // The Canvas is selected. Its edits can't be represented (the log's
                // document IS the content plane), so recording one would replay it
                // onto the photo.
                "out of scope — the Canvas layer is active".into()
            };
        }
        match self.oplog.as_ref() {
            None => "idle — no recordable edit yet".into(),
            Some(log) if log.is_empty() => "armed — base captured, no ops yet".into(),
            Some(_) => "recording".into(),
        }
    }

    /// The active layer's name — so the panel can say *which* layer an edit would
    /// land on. "Canvas" here is the tell that nothing will record.
    #[cfg(feature = "tiles")]
    pub fn active_layer_name(&self) -> String {
        self.layers
            .get(self.active)
            .map(|l| l.name.clone())
            .unwrap_or_default()
    }

    /// True once an unrecorded edit desynced the log (snapshot undo only
    /// until the next image load).
    #[cfg(feature = "tiles")]
    pub fn oplog_is_broken(&self) -> bool {
        self.oplog_broken
    }

    /// Moves on every history change, recorded or not. An unrecorded edit moves
    /// this and no op counter, so persistence compares it to the revision it
    /// last verified. O(1), so the per-frame flush path can ask.
    #[cfg(feature = "tiles")]
    pub fn oplog_edit_revision(&self) -> u32 {
        (self.hist.generation as u32).wrapping_add(self.oplog_joined_steps)
    }

    /// Does the log describe the document the user has?
    ///
    /// 0 = no, an edit is missing from it. 1 = yes. 2 = can't say yet, an edit
    /// is open and its op has not been recorded.
    ///
    /// The answer comes from comparing the two documents, because counters
    /// can't give it: one gesture can record several ops, and the history cap
    /// trims undo depth, so an unrecorded edit can fit inside the gap between
    /// undo depth and the cursor. A full compare, so call it per save and never
    /// per frame.
    #[cfg(feature = "tiles")]
    pub fn oplog_coverage(&mut self) -> u8 {
        if self.oplog_broken {
            return 0;
        }
        // An empty log is rebased before its first op and is never persisted.
        if self.oplog.as_ref().is_none_or(|log| log.is_empty()) {
            return 1;
        }
        if self.rec_stroke.is_some()
            || self.rec_effect.is_some()
            || self.tonal_preview.is_some()
            || self.editing_text_id.is_some()
            || self.editing_shape_id.is_some()
            || self.move_preview.is_some()
            || self.paste_preview.is_some()
        {
            return 2;
        }
        // A save can land between `continue_step` and the snap it joins.
        // Recompositing clears the join, which would split that gesture.
        let join = self.join_next_step;
        let in_sync = self.oplog_engine_in_sync();
        self.join_next_step = join;
        u8::from(in_sync)
    }

    // ── Op-log persistence surface (night project: op log → IndexedDB) ────

    /// Persistence generation: bumps when an append drops a redo tail. The
    /// JS write path compares this to its manifest — unchanged means the
    /// persisted prefix is still valid (append the delta); changed means
    /// rewrite the photo's log.
    #[cfg(feature = "tiles")]
    pub fn oplog_generation(&self) -> u32 {
        self.oplog.as_ref().map_or(0, |l| l.generation() as u32)
    }

    /// Ops `[from, to)` framed for persistence (`[u32 LE length][frame]*`).
    /// Empty on an invalid range or no log.
    #[cfg(feature = "tiles")]
    pub fn oplog_encoded_ops(&self, from: u32, to: u32) -> Vec<u8> {
        let Some(log) = self.oplog.as_ref() else {
            return Vec::new();
        };
        let (from, to) = (from as usize, to as usize);
        if from > to || to > log.len() {
            return Vec::new();
        }
        crate::ops::encode_op_frames(&log.ops()[from..to])
    }

    /// The op-counts of keyframe documents currently resident in the log
    /// (always includes 0 — the base).
    #[cfg(feature = "tiles")]
    pub fn oplog_mem_keyframe_ops(&self) -> Vec<u32> {
        self.oplog.as_ref().map_or_else(Vec::new, |l| {
            l.keyframe_ops().iter().map(|&n| n as u32).collect()
        })
    }

    #[cfg(feature = "tiles")]
    pub fn oplog_keyframe_width(&self, at_op: u32) -> u32 {
        self.oplog
            .as_ref()
            .and_then(|l| l.keyframe_document(at_op as usize))
            .map_or(0, |d| d.width())
    }

    #[cfg(feature = "tiles")]
    pub fn oplog_keyframe_height(&self, at_op: u32) -> u32 {
        self.oplog
            .as_ref()
            .and_then(|l| l.keyframe_document(at_op as usize))
            .map_or(0, |d| d.height())
    }

    /// The keyframe document's LIVE annotation lists AND Canvas metadata,
    /// postcard-encoded — keyframe pixels alone can't restore re-editable
    /// text/shapes, nor the artboard fill (which is metadata, not pixels, and
    /// so is absent from the persisted plane entirely — ADR-016).
    /// NOTE: the keyframe RGBA above is the composite (annotations drawn
    /// in); the restore path re-renders annotations over the PIXEL plane,
    /// so it pairs this with `oplog_keyframe_pixels_rgba`.
    #[cfg(feature = "tiles")]
    pub fn oplog_keyframe_annotations(&self, at_op: u32) -> Vec<u8> {
        self.oplog
            .as_ref()
            .and_then(|l| l.keyframe_document(at_op as usize))
            .map_or_else(Vec::new, |d| {
                crate::ops::encode_annotations(&d.texts, &d.shapes, d.canvas)
            })
    }

    /// Flat RGBA of the keyframe document's PIXEL plane (no annotations) —
    /// what `oplog_restore` takes back, so live annotations don't get baked
    /// by a persist→restore round trip.
    #[cfg(feature = "tiles")]
    pub fn oplog_keyframe_pixels_rgba(&self, at_op: u32) -> Vec<u8> {
        self.oplog
            .as_ref()
            .and_then(|l| l.keyframe_document(at_op as usize))
            .map_or_else(Vec::new, |d| {
                let mut flat = vec![0u8; (d.width() as usize) * (d.height() as usize) * 4];
                d.pixels.blit_to_flat(&mut flat);
                flat
            })
    }

    /// The keyframe document's PIXEL plane as PNG bytes, encoded by the
    /// ENGINE's own codec (byte-exact round trip proven in codec.rs tests).
    /// This is the preferred persistence format: the browser-canvas PNG
    /// path (`OffscreenCanvas`/`createImageBitmap`) applies color-space and
    /// premultiplication transforms that are NOT byte-faithful — the exact
    /// corruption the 2026-07-11 real-gallery check caught. Empty when the
    /// keyframe isn't resident.
    #[cfg(feature = "tiles")]
    pub fn oplog_keyframe_png(&self, at_op: u32) -> Vec<u8> {
        self.oplog
            .as_ref()
            .and_then(|l| l.keyframe_document(at_op as usize))
            .map_or_else(Vec::new, |d| {
                let mut flat = vec![0u8; (d.width() as usize) * (d.height() as usize) * 4];
                d.pixels.blit_to_flat(&mut flat);
                crate::codec::export_png(&crate::core::ImageBuffer {
                    width: d.width(),
                    height: d.height(),
                    data: flat,
                })
            })
    }

    /// The runtime face this log's Smart strokes would replay without, or
    /// `""`: see [`crate::ops::smart_stroke_missing_face`]. Asked by the
    /// restore after its bounded font wait, before [`oplog_restore`]; a
    /// non-empty answer refuses the log, so the resume uses the working copy.
    /// Reads no engine state but the font registry. `""` on a decode error,
    /// which the restore itself refuses.
    #[cfg(feature = "tiles")]
    pub fn oplog_smart_stroke_missing_face(
        &self,
        base_annotations: &[u8],
        frames: &[u8],
    ) -> String {
        let Ok(ops) = crate::ops::decode_op_frames(frames) else {
            return String::new();
        };
        let texts = if base_annotations.is_empty() {
            Vec::new()
        } else {
            match crate::ops::decode_annotations(base_annotations) {
                Ok((texts, _, _)) => texts,
                Err(_) => return String::new(),
            }
        };
        crate::ops::smart_stroke_missing_face(&texts, &ops, crate::fonts::is_registered)
            .unwrap_or_default()
    }

    /// [`oplog_restore`] with the base as PNG bytes — decoded by the
    /// engine's own codec, so the whole persist→restore pixel path stays
    /// inside proven byte-exact code. Returns false (changing nothing) on
    /// a corrupt/undecodable PNG, exactly like the other validation
    /// failures.
    #[cfg(feature = "tiles")]
    pub fn oplog_restore_png(
        &mut self,
        base_png: &[u8],
        base_annotations: &[u8],
        frames: &[u8],
        cursor: u32,
    ) -> bool {
        let Ok((rgba, w, h)) = crate::codec::decode_png(base_png) else {
            return false;
        };
        self.oplog_restore(&rgba, w, h, base_annotations, frames, cursor)
    }

    /// Rebuild the op log from persisted parts — the resume path. `base_*`
    /// is the base document (PIXEL plane + encoded annotation lists),
    /// `frames` the full framed op stream, `cursor` the applied-op position
    /// the user last saw. Replays everything (rebuilding interior keyframes
    /// as it goes), seeks to `cursor`, restores the document into the
    /// engine, and clears stale history. Returns false — changing nothing —
    /// on any decode error or dimension mismatch.
    #[cfg(feature = "tiles")]
    pub fn oplog_restore(
        &mut self,
        base_rgba: &[u8],
        base_w: u32,
        base_h: u32,
        base_annotations: &[u8],
        frames: &[u8],
        cursor: u32,
    ) -> bool {
        if base_rgba.len() != (base_w as usize) * (base_h as usize) * 4 {
            return false;
        }
        // The log describes a ONE-content-layer document. If the engine is
        // holding more than that (a paste, an extra layer), restoring would
        // have to drop layers the log can't describe — so refuse and leave the
        // document alone. The Canvas is not a content layer and never trips
        // this (ADR-016).
        if self.content_layer_count() > 1 {
            return false;
        }
        let Ok(ops) = crate::ops::decode_op_frames(frames) else {
            return false;
        };
        let (texts, shapes, canvas) = if base_annotations.is_empty() {
            (Vec::new(), Vec::new(), None)
        } else {
            match crate::ops::decode_annotations(base_annotations) {
                Ok(lists) => lists,
                Err(_) => return false,
            }
        };
        if (cursor as usize) > ops.len() {
            return false;
        }
        let mut base = crate::ops::Document::new(base_w, base_h);
        base.pixels.blit_from_flat(base_rgba, base_w, base_h);
        base.texts = texts;
        base.shapes = shapes;
        base.canvas = canvas;
        let mut log = crate::ops::OpLog::with_base(base);
        for op in ops {
            log.append(op);
        }
        log.seek(cursor as usize);
        self.oplog = Some(log);
        self.oplog_broken = false;
        self.oplog_gesture_ops = 0;
        self.rec_stroke = None;
        self.rec_effect = None;
        self.oplog_restore_into_engine();
        self.pages.clear();
        // The restored document replaces whatever was loaded; pre-restore
        // snapshots reference the wrong state.
        self.hist.clear();
        // This is the one load path that can reuse a live `ImageHorseTool`
        // across a document swap (gallery switch) rather than constructing a
        // fresh one — see `loadImageFromPixels`'s restoreFromOplog comment.
        // A lasso session left open on the PREVIOUS document would otherwise
        // survive with a cost map sized to dimensions this document doesn't
        // have.
        self.lasso = None;
        true
    }

    /// FNV-1a of the current composite as hex — lets JS assert byte-exact
    /// persist→restore parity without copying pixels out.
    #[cfg(feature = "tiles")]
    pub fn composite_hash_hex(&mut self) -> String {
        self.recomposite();
        format!("{:016x}", Self::oplog_flat_hash(&self.composite_cache))
    }

    /// Per-channel histogram of the current composite (the authoritative RGBA
    /// buffer already blitted to the canvas). Returns a flat 1024-element array:
    /// `[0,256)` = R, `[256,512)` = G, `[512,768)` = B, `[768,1024)` = Luma.
    /// Fully-transparent pixels are skipped. Integer Rec.601-ish luma
    /// `(R*3 + G*6 + B) / 10` keeps it float- and allocation-free — this replaces
    /// the per-resample JS path (offscreen drawImage + getImageData + pixel loop).
    pub fn calculate_histogram(&self) -> Vec<u32> {
        auto_tone::histogram_bins(&self.composite_cache)
    }

    // ── Selection Marker (magic-wand) ────────────────────────────────────

    // ── Zoom ────────────────────────────────────────────────────────────

    pub fn set_zoom(&mut self, z: f64) {
        self.zoom = z.clamp(0.1, 10.0);
    }

    pub fn get_zoom(&self) -> f64 {
        self.zoom
    }

    pub fn adjust_zoom(&mut self, delta: f64) {
        let factor = if delta > 0.0 { 1.1 } else { 1.0 / 1.1 };
        self.zoom = (self.zoom * factor).clamp(0.1, 10.0);
    }

    // ── Stamp tool settings ─────────────────────────────────────────────

    pub fn set_source(&mut self, x: i32, y: i32) {
        self.stamp.set_source(x, y);
    }

    pub fn has_source(&self) -> bool {
        self.stamp.has_source()
    }

    pub fn set_brush_size(&mut self, size: u32) {
        self.stamp.set_brush_size(size);
    }

    pub fn set_hardness(&mut self, h: f64) {
        self.stamp.set_hardness(h);
    }

    pub fn set_opacity(&mut self, o: f64) {
        self.stamp.set_opacity(o);
    }

    pub fn set_spacing(&mut self, s: f64) {
        self.stamp.set_spacing(s);
    }

    // ── Stroke lifecycle ────────────────────────────────────────────────

    pub fn begin_stroke(&mut self, dest_x: f64, dest_y: f64, stab: &str) {
        let w = self.width as i32;
        let h = self.height as i32;
        let snap = self.make_snapshot(&format!("Stamp {}", self.stamp.stroke_counter + 1));
        // The stroke changes pixels now but pushes its snapshot at the END, so
        // move the generation here, where history actually changes (`History::generation`).
        self.hist.generation += 1;
        let active = self.active;
        let layer = &mut self.layers[active];
        self.stamp.begin_stroke(
            &mut layer.buf.data,
            w,
            h,
            &mut self.hist,
            dest_x,
            dest_y,
            snap,
            stab,
        );
    }

    pub fn continue_stroke(&mut self, dest_x: f64, dest_y: f64) -> bool {
        let w = self.width as i32;
        let h = self.height as i32;
        self.stamp
            .continue_stroke(&mut self.layers[self.active].buf.data, w, h, dest_x, dest_y)
    }

    pub fn end_stroke(&mut self, raw_x: f64, raw_y: f64) {
        let w = self.width as i32;
        let h = self.height as i32;
        let active = self.active;
        self.stamp.end_stroke(
            &mut self.layers[active].buf.data,
            w,
            h,
            raw_x,
            raw_y,
            &mut self.hist,
        );
    }

    /// Set the undo-history depth (clamped to 50–1000). Trims the oldest
    /// snapshots immediately if the cap is lowered. Driven by the General
    /// settings slider; persisted on the JS side and re-applied on load.
    pub fn set_max_history(&mut self, n: u32) {
        self.hist.set_max_history(n as usize);
    }

    // ── History ─────────────────────────────────────────────────────────

    pub fn undo(&mut self) -> bool {
        // Selection-only steps first: they recorded no op, so they are
        // TRANSPARENT to the op log — restore just the mask through the
        // snapshot stack and leave the log cursor alone. The op-log path
        // below therefore only ever sees op-backed snapshots on top, which
        // is what keeps its one-op-one-snapshot lockstep true. Restoring
        // only the mask (layers are identical by construction) also means
        // this must NOT go through `restore_snapshot`, whose full restore
        // would needlessly mark a live op log broken.
        if self
            .hist
            .undo_stack
            .back()
            .is_some_and(|s| s.selection_only)
        {
            let current = self.make_snapshot("Current State");
            if let Some(snap) = self.hist.undo(current) {
                self.selection = snap.selection;
                return true;
            }
            return false;
        }
        // Op-log replay path (tiles feature + runtime switch + log
        // consistent) — falls through to snapshot undo on ANY doubt.
        #[cfg(feature = "tiles")]
        if self.oplog_use_for_undo && self.try_oplog_undo() {
            return true;
        }
        let current = self.make_snapshot("Current State");
        if let Some(snap) = self.hist.undo(current) {
            self.restore_snapshot(snap);
            true
        } else {
            false
        }
    }

    pub fn redo(&mut self) -> bool {
        // Mirror of `undo`'s selection-only interception (see there).
        if self
            .hist
            .redo_stack
            .last()
            .is_some_and(|s| s.selection_only)
        {
            let current = self.make_snapshot("Current State");
            if let Some(snap) = self.hist.redo(current) {
                self.selection = snap.selection;
                return true;
            }
            return false;
        }
        #[cfg(feature = "tiles")]
        if self.oplog_use_for_undo && self.try_oplog_redo() {
            return true;
        }
        let current = self.make_snapshot("Current State");
        if let Some(snap) = self.hist.redo(current) {
            self.restore_snapshot(snap);
            true
        } else {
            false
        }
    }

    pub fn undo_count(&self) -> usize {
        // With op-log undo enabled, the log can rewind deeper than the
        // (count/byte-capped) snapshot stack — report the larger so the UI
        // doesn't disable undo while log steps remain.
        //
        // The gate mirrors `try_oplog_undo`'s own: `oplog_in_scope()`, which
        // is Canvas-aware (exactly one CONTENT layer, and it is active —
        // ADR-016). This was `layers.len() == 1` until v8.36, which counted
        // the artboard Canvas as a disqualifying layer — so after an op-log
        // RESTORE of any artboard document (`hist` deliberately cleared, the
        // log holding the real history) this reported **undo 0** while
        // `try_oplog_undo` stood ready to rewind. The F6 repro measured it:
        // restore replayed 1 op, landed at undo 0.
        #[cfg(feature = "tiles")]
        if self.oplog_use_for_undo && !self.oplog_broken && self.oplog_in_scope() {
            if let Some(log) = self.oplog.as_ref() {
                // Gestures, not ops (ADR-088): a rounded rectangle is two ops
                // and one press.
                return self.hist.undo_count().max(log.gestures_before_cursor());
            }
        }
        self.hist.undo_count()
    }

    pub fn redo_count(&self) -> usize {
        // Canvas-aware scope, mirroring `try_oplog_redo` — see `undo_count`.
        #[cfg(feature = "tiles")]
        if self.oplog_use_for_undo && !self.oplog_broken && self.oplog_in_scope() {
            if let Some(log) = self.oplog.as_ref() {
                return self.hist.redo_count().max(log.gestures_after_cursor());
            }
        }
        self.hist.redo_count()
    }

    pub fn history_labels(&self) -> String {
        // After an op-log RESTORE the snapshot stacks are empty (cleared —
        // they referenced pre-reload state) while the log holds the real
        // history. Synthesize the panel's labels from the ops so the
        // restored session's History panel matches its undo depth instead
        // of showing a stale/empty list.
        #[cfg(feature = "tiles")]
        if self.oplog_use_for_undo
            && !self.oplog_broken
            // Canvas-aware scope (see `undo_count`) — an artboard document's
            // restored History panel was empty under `layers.len() == 1`.
            && self.oplog_in_scope()
            && self.hist.undo_count() == 0
            && self.hist.redo_count() == 0
        {
            if let Some(log) = self.oplog.as_ref() {
                if !log.is_empty() {
                    // One row per gesture, so the panel matches the undo
                    // depth now that a press can span several ops (ADR-088).
                    let cursor = log.cursor();
                    let mut parts: Vec<String> = Vec::new();
                    let mut placed = false;
                    for (end, label) in log.gesture_labels() {
                        if !placed && end > cursor {
                            parts.push("current:Current State".to_string());
                            placed = true;
                        }
                        let side = if end <= cursor { "undo" } else { "redo" };
                        parts.push(format!("{side}:{label}"));
                    }
                    if !placed {
                        parts.push("current:Current State".to_string());
                    }
                    return parts.join("|");
                }
            }
        }
        // History forks on: the snapshots may hold only part of what the log
        // does (a capped record brought back beside it), so the rest is named
        // from the log. Off, the snapshots' labels as they always were.
        #[cfg(feature = "tiles")]
        if self.hist.forks {
            return self.merged_history_labels();
        }
        self.hist.labels()
    }

    /// Rows of `history_labels` before the first snapshot's: with history
    /// forks on, the steps only the op log holds. Off, none.
    fn history_rows_before_snapshots(&self) -> usize {
        #[cfg(feature = "tiles")]
        {
            self.log_only_rows()[0].len()
        }
        #[cfg(not(feature = "tiles"))]
        {
            0
        }
    }

    pub fn jump_to_history(&mut self, target_index: usize) -> bool {
        let current = self.history_rows_before_snapshots() + self.hist.undo_count();
        if target_index == current {
            return false;
        }
        if target_index < current {
            for _ in 0..(current - target_index) {
                if !self.undo() {
                    break;
                }
            }
        } else {
            for _ in 0..(target_index - current) {
                if !self.redo() {
                    break;
                }
            }
        }
        true
    }

    pub fn delete_history_entry(&mut self, index: usize) -> bool {
        // A step only the log holds is not an entry that can be removed.
        match index.checked_sub(self.history_rows_before_snapshots()) {
            Some(i) => self.hist.delete_entry(i),
            None => false,
        }
    }

    pub fn clear_history(&mut self) {
        self.hist.clear();
    }

    // ── Codec ───────────────────────────────────────────────────────────

    pub fn export_png(&self) -> Vec<u8> {
        let tmp = ImageBuffer {
            width: self.width,
            height: self.height,
            data: self.get_image_data(),
        };
        codec::export_png(&tmp)
    }

    /// The composite as PNG with EVERY live annotation drawn, including the
    /// shape or text being edited, which `export_png` leaves to the live
    /// overlay on screen. The merged picture of a layered export, so it shows
    /// what `get_layer_png_with_annotations` puts in the layers. Reads only:
    /// the editing state is left as it is.
    pub fn export_png_with_annotations(&self) -> Vec<u8> {
        let tmp = ImageBuffer {
            width: self.width,
            height: self.height,
            data: composite_layers(&self.layers, self.width, self.height, None, None),
        };
        codec::export_png(&tmp)
    }

    pub fn thumbnail_width(&self, max_px: u32) -> u32 {
        codec::thumb_dims(self.width, self.height, max_px).0
    }

    pub fn thumbnail_height(&self, max_px: u32) -> u32 {
        codec::thumb_dims(self.width, self.height, max_px).1
    }

    pub fn thumbnail_data(&self, max_px: u32) -> Vec<u8> {
        let tmp = ImageBuffer {
            width: self.width,
            height: self.height,
            data: self.get_image_data(),
        };
        codec::thumbnail_data(&tmp, max_px).0
    }

    // ── Transforms ──────────────────────────────────────────────────────

    pub fn flip_horizontal(&mut self) {
        self.snap("Flip H");
        let w = self.width as usize;
        let h = self.height as usize;
        for layer in &mut self.layers {
            transform::flip_horizontal(&mut layer.buf.data, w, h);
        }
        if let Some(sx) = self.stamp.source_x {
            self.stamp.source_x = Some(self.width as i32 - 1 - sx);
        }
    }

    pub fn flip_vertical(&mut self) {
        self.snap("Flip V");
        let w = self.width as usize;
        let h = self.height as usize;
        for layer in &mut self.layers {
            transform::flip_vertical(&mut layer.buf.data, w, h);
        }
        if let Some(sy) = self.stamp.source_y {
            self.stamp.source_y = Some(self.height as i32 - 1 - sy);
        }
    }

    pub fn rotate_90_cw(&mut self) {
        self.snap("Rotate 90° CW");
        let page = self
            .page()
            .map(|(x, y, w, h)| (self.height - y - h, x, h, w));
        let (ow, oh) = (self.width as usize, self.height as usize);
        for layer in &mut self.layers {
            let (new_data, new_w, new_h) = transform::rotate_90_cw(&layer.buf.data, ow, oh);
            layer.buf.data = new_data;
            layer.buf.width = new_w;
            layer.buf.height = new_h;
        }
        std::mem::swap(&mut self.width, &mut self.height);
        if let Some(page) = page {
            self.set_page(page);
        }
        self.stamp.source_x = None;
        self.stamp.source_y = None;
    }

    pub fn rotate_90_ccw(&mut self) {
        self.snap("Rotate 90° CCW");
        let page = self
            .page()
            .map(|(x, y, w, h)| (y, self.width - x - w, h, w));
        let (ow, oh) = (self.width as usize, self.height as usize);
        for layer in &mut self.layers {
            let (new_data, new_w, new_h) = transform::rotate_90_ccw(&layer.buf.data, ow, oh);
            layer.buf.data = new_data;
            layer.buf.width = new_w;
            layer.buf.height = new_h;
        }
        std::mem::swap(&mut self.width, &mut self.height);
        if let Some(page) = page {
            self.set_page(page);
        }
        self.stamp.source_x = None;
        self.stamp.source_y = None;
    }

    pub fn crop(&mut self, x: u32, y: u32, w: u32, h: u32) {
        self.snap("Crop");
        self.crop_in_place(x, y, w, h);
        #[cfg(feature = "tiles")]
        self.oplog_record(crate::ops::Op::Crop {
            rect: crate::ops::Rect {
                x: x as i32,
                y: y as i32,
                w,
                h,
            },
        });
    }

    pub fn copy_region(&self, x: i32, y: i32, w: u32, h: u32) -> Vec<u8> {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return vec![0; (w as usize) * (h as usize) * 4];
        };
        transform::copy_region(
            &layer.buf.data,
            self.width as i32,
            self.height as i32,
            x,
            y,
            w,
            h,
        )
    }

    /// Copy a region out of the VISIBLE COMPOSITE instead of the active layer.
    ///
    /// `copy_region` above reads `layers[active]` only, so copying a selection
    /// on a multi-layer document yielded that one layer's pixels rather than
    /// what the user could see — and it ignored the "Canvas background on
    /// export" preference that every other export/share/copy path honours.
    ///
    /// `include_background` mirrors that preference: `true` bakes the Canvas
    /// fill in, `false` composites every layer except it. Unlike
    /// `composite_excluding_background`, the result is NOT tight-cropped —
    /// the caller's rect is in full-document coordinates, so cropping first
    /// would shift the region out from under it.
    pub fn copy_region_composited(
        &self,
        x: i32,
        y: i32,
        w: u32,
        h: u32,
        include_background: bool,
    ) -> Vec<u8> {
        let (iw, ih) = (self.width, self.height);
        // Same Canvas selection rule as `composite_excluding_background`: by
        // `kind` via `canvas_idx()`, never by layer name — `load_image` names
        // the photo "Background" too (ADR-016).
        let layers: &[Layer] = if include_background {
            &self.layers[..]
        } else if self.canvas_idx() == Some(0) && self.layers.len() > 1 {
            &self.layers[1..]
        } else {
            &self.layers[..]
        };
        let composite =
            composite_layers(layers, iw, ih, self.editing_shape_id, self.editing_text_id);
        transform::copy_region(&composite, iw as i32, ih as i32, x, y, w, h)
    }

    // ── Resize ───────────────────────────────────────────────────────────

    pub fn resize(&mut self, new_w: u32, new_h: u32) {
        self.resize_with_filter(new_w, new_h, 1);
    }

    /// Resize with a selectable resampling filter.
    /// 0 = nearest, 1 = bilinear, 2 = catmull-rom, 3 = lanczos3.
    /// Unknown codes fall back to bilinear.
    ///
    /// **Everything canvas-sized is resized, not just the pixels.** A layer
    /// owns three things measured in canvas coordinates — its buffer, its
    /// optional mask, and its live text/shape overlays — and for years this
    /// resampled only the first. The overlays kept their absolute coordinates
    /// while the image shrank underneath them, so a shape centered on a 200px
    /// canvas stayed at x=90 on a 100px one: 90% across a canvas it used to be
    /// centered on. Reported as "the vector items move to the side instead of
    /// anchoring in the same spot". Masks had the quieter version of the same
    /// bug: `render_layer` skips a mask whose length no longer matches the
    /// canvas, so a resize silently switched masking off altogether.
    ///
    /// `crop` and `resize_canvas` already translated overlays with their
    /// layer; this is the sibling that never did.
    ///
    /// X and Y scale independently, because anchoring to the image content is
    /// the whole point. Quantities with a single magnitude rather than an x and
    /// a y — font size, stroke width, blur radius — scale by the geometric mean
    /// of the two, which is exact for a uniform resize and preserves the area
    /// ratio for a non-uniform one.
    pub fn resize_with_filter(&mut self, new_w: u32, new_h: u32, filter: u8) {
        if new_w == 0 || new_h == 0 || core::rgba_len(new_w, new_h).is_none() {
            return;
        }
        let (ow, oh) = (self.width, self.height);
        if ow == 0 || oh == 0 {
            return;
        }
        self.snap("Resize");
        let sx = new_w as f64 / ow as f64;
        let sy = new_h as f64 / oh as f64;
        let s_uniform = (sx * sy).sqrt();

        let resample = |data: &[u8], w: u32, h: u32, nw: u32, nh: u32| {
            resample_with_filter(data, w, h, nw, nh, filter)
        };

        for layer in &mut self.layers {
            // A layer that is ONE solid opaque rectangle floating on
            // transparency — the artboard's Photo layer, a pasted image — is
            // resampled as that rectangle alone and pasted back hard-edged.
            //
            // Resampling the whole buffer instead blends the photo's edge with
            // the transparent margin around it: every filter but nearest leaves
            // a 1–3px ring of PARTIAL alpha (wider on an upscale). Under the
            // Canvas nobody sees it, but "Photo only" excludes the Canvas and
            // crops to alpha > 0, so the ring ships — matted onto white in a
            // JPEG, see-through in a PNG/WebP. That was the thin white line
            // around every resized photo in a ZIP. Measured on an 800×600 photo
            // on a 25px grey artboard halved with Lanczos: a 405×305 export
            // with 4,192 semi-transparent pixels, against 400×300 and none.
            let resized = match opaque_rect(&layer.buf.data, ow, oh) {
                Some((x, y, rw, rh)) => {
                    let (nx0, ny0, nrw, nrh) = scale_rect((x, y, rw, rh), (ow, oh), (new_w, new_h));
                    let (rect, _, _) = transform::crop(&layer.buf.data, ow, oh, x, y, rw, rh);
                    let mut scaled = resample(&rect, rw, rh, nrw, nrh);
                    // Every source pixel was opaque, so every output pixel is:
                    // pin it rather than trust a kernel's rounding to land on 255.
                    for px in scaled.chunks_exact_mut(4) {
                        px[3] = 255;
                    }
                    let mut out = vec![0u8; (new_w as usize) * (new_h as usize) * 4];
                    let row_bytes = nrw as usize * 4;
                    for ry in 0..nrh as usize {
                        let dst = ((ny0 as usize + ry) * new_w as usize + nx0 as usize) * 4;
                        out[dst..dst + row_bytes]
                            .copy_from_slice(&scaled[ry * row_bytes..(ry + 1) * row_bytes]);
                    }
                    out
                }
                None => resample(&layer.buf.data, ow, oh, new_w, new_h),
            };
            layer.buf.data = resized;
            layer.buf.width = new_w;
            layer.buf.height = new_h;

            // The mask is one grayscale byte per canvas pixel, so it has to
            // follow. A mask that was ALREADY the wrong size is dropped rather
            // than rescaled — it was inert before this call and rescaling it
            // would silently switch masking back on with stale coverage.
            if let Some(mask) = layer.mask.take() {
                if mask.len() == (ow as usize) * (oh as usize) {
                    layer.mask = Some(resize_mask(&mask, ow, oh, new_w, new_h, filter));
                }
            }

            // Live overlays are stored in canvas coordinates and are NOT part
            // of any layer buffer, so nothing above has touched them.
            let scaled: Vec<_> = layer
                .text_annotations
                .iter()
                .map(|a| {
                    build_text_annotation(
                        a.id,
                        &a.text,
                        // The reflow width is a canvas-space measurement, so it
                        // scales with the image exactly like the font does —
                        // otherwise resizing a photo would re-break every
                        // wrapped caption at the wrong width.
                        (a.wrap_width as f64 * s_uniform) as u32,
                        // Both box axes are canvas-space measurements, so both
                        // scale with the image. Leaving the height unscaled
                        // would let a resize pull the type off-center inside
                        // its own background.
                        (a.box_height as f64 * s_uniform) as u32,
                        // NOT scaled — and that is the point of storing the
                        // quad normalized. The corners are fractions of the
                        // tile, so they mean the same shape at any size; a
                        // resize re-renders the text bigger and re-applies the
                        // identical perspective, with nothing to keep in step.
                        a.perspective,
                        // Never round a glyph out of existence.
                        ((a.font_size as f64 * s_uniform) as f32).max(1.0),
                        a.r,
                        a.g,
                        a.b,
                        a.bold,
                        (a.x as f64 * sx).round() as i32,
                        (a.y as f64 * sy).round() as i32,
                        a.rotation_deg,
                        a.background_kind,
                        a.bg_r,
                        a.bg_g,
                        a.bg_b,
                        a.bg_a,
                        (a.bg_padding as f64 * s_uniform).round() as u32,
                        (a.bg_corner_radius as f64 * s_uniform).round() as u32,
                        a.bg_tail,
                        a.shadow_box,
                        a.shadow_text,
                        a.shadow_r,
                        a.shadow_g,
                        a.shadow_b,
                        a.shadow_a,
                        (a.shadow_dx as f64 * sx).round() as i32,
                        (a.shadow_dy as f64 * sy).round() as i32,
                        (a.shadow_blur as f64 * s_uniform).round() as u32,
                        &a.font_id,
                        // A canvas-space width, like the padding: scales with
                        // the image so the outline keeps its look.
                        crate::annotations::TextStroke::new(
                            (a.stroke.width as f64 * s_uniform).round() as u32,
                            a.stroke.r,
                            a.stroke.g,
                            a.stroke.b,
                            a.stroke.a,
                        ),
                        a.align,
                        // The box border, scaled for the same reason.
                        crate::annotations::TextBorder::new(
                            (a.border.width as f64 * s_uniform).round() as u32,
                            a.border.r,
                            a.border.g,
                            a.border.b,
                            a.border.a,
                        ),
                        a.a,
                    )
                })
                .collect();
            layer.text_annotations = scaled;

            for s in &mut layer.shape_annotations {
                s.x0 *= sx;
                s.y0 *= sy;
                s.x1 *= sx;
                s.y1 *= sy;
                for p in &mut s.points {
                    p.0 *= sx;
                    p.1 *= sy;
                }
                // Keep a hairline visible rather than letting it round to zero
                // — but 0 is "no stroke" (a fill-first shape's default), and a
                // shape with none must not grow one by being resized.
                if s.stroke_width > 0.0 {
                    s.stroke_width = (s.stroke_width * s_uniform).max(0.5);
                }
                // Corner radii are canvas-space lengths, like the stroke.
                for r in &mut s.corner_radii {
                    *r = (*r as f64 * s_uniform).round().min(u16::MAX as f64) as u16;
                }
            }
        }
        // The page scales with the photo, by the same rounding as its rect.
        let page = self
            .page()
            .map(|(x, y, w, h)| scale_rect((x, y, w, h), (ow, oh), (new_w, new_h)));
        self.width = new_w;
        self.height = new_h;
        if let Some(page) = page {
            self.set_page(page);
        }
        self.stamp.source_x = None;
        self.stamp.source_y = None;
    }

    /// Photoshop-style **Canvas Size**: change the document to `new_w × new_h`
    /// WITHOUT resampling any layer's pixels. Each layer's existing buffer is
    /// re-blitted onto a fresh `new_w × new_h` buffer at the anchor offset, so
    /// content keeps its native resolution — it is cropped where the new canvas
    /// is smaller and surrounded by empty (transparent) space where it is
    /// larger. This is the backing-canvas resize the "Canvas Size" control
    /// wants, as opposed to `resize_with_filter` which resamples every layer.
    ///
    /// `anchor` is a 0..=8 Photoshop nine-grid position
    /// (`0` TL, `1` TC, `2` TR, `3` ML, `4` MC, `5` MR, `6` BL, `7` BC, `8` BR);
    /// `4` (center) is the default the UI uses. The offset is the position of
    /// the old top-left within the new canvas: each axis is flush at the start
    /// (`col/row 0`), centered (`1`), or flush at the end (`2`).
    ///
    /// The bottom **Background** layer of a multi-layer document (the solid
    /// backing canvas built by `load_image_artboard`) is rebuilt to the full
    /// new size filled with `bg_*` (`bg_a = 0` ⇒ transparent ⇒ checkerboard,
    /// matching that function's convention). A single-layer photo-only document
    /// keeps its one layer anchored on a transparent canvas — its pixels are
    /// preserved byte-for-byte, never resampled. Per-layer masks and live
    /// text/shape annotations travel with their layer by the same anchor
    /// offset. Pushes one undoable "Canvas Size" snapshot.
    pub fn resize_canvas(
        &mut self,
        new_w: u32,
        new_h: u32,
        anchor: u8,
        bg_r: u8,
        bg_g: u8,
        bg_b: u8,
        bg_a: u8,
    ) {
        // Zero dimensions are invalid. A same-size call is intentionally NOT
        // short-circuited: it re-fills the backing layer (so a backing-color
        // change with an unchanged border still repaints) while preserving the
        // content layers byte-for-byte at offset 0.
        if new_w == 0 || new_h == 0 || core::rgba_len(new_w, new_h).is_none() {
            return;
        }
        self.snap("Canvas Size");
        let same_size = (new_w, new_h) == (self.width, self.height);
        let (ow, oh) = (self.width as i32, self.height as i32);
        let (nw, nh) = (new_w as i32, new_h as i32);

        // Anchor → where the old top-left lands in the new canvas. `col`/`row`
        // pick 0 = flush start, 1 = centered, 2 = flush end on each axis.
        let col = (anchor % 3) as i32;
        let row = (anchor / 3) as i32;
        let off_x = match col {
            0 => 0,
            1 => (nw - ow) / 2,
            _ => nw - ow,
        };
        let off_y = match row {
            0 => 0,
            1 => (nh - oh) / 2,
            _ => nh - oh,
        };

        // Only the Canvas fill is refilled to the new size; every content layer
        // is anchored and preserved byte-for-byte. Keyed on `kind`, so a
        // photo-only document (whose sole layer `load_image` also names
        // "Background") can never be mistaken for a backing fill and
        // overwritten — ADR-016.
        for layer in self.layers.iter_mut() {
            let is_backing = layer.is_canvas();
            let mut nbuf = vec![0u8; (new_w as usize) * (new_h as usize) * 4];
            if is_backing {
                // Solid backing canvas: refill the whole new document (skip the
                // write when transparent — the buffer is already zero-filled).
                if bg_a != 0 {
                    for px in nbuf.chunks_exact_mut(4) {
                        px[0] = bg_r;
                        px[1] = bg_g;
                        px[2] = bg_b;
                        px[3] = bg_a;
                    }
                }
            } else {
                // Re-blit native pixels at the anchor (cropped where smaller,
                // transparent padding where larger). Pasting onto a zeroed
                // buffer preserves every source pixel exactly — no resample.
                transform::paste_region(
                    &mut nbuf,
                    nw,
                    nh,
                    &layer.buf.data,
                    layer.buf.width,
                    layer.buf.height,
                    off_x,
                    off_y,
                );
                // Live overlays travel with the layer content.
                for a in &mut layer.text_annotations {
                    a.x += off_x;
                    a.y += off_y;
                }
                for s in &mut layer.shape_annotations {
                    s.x0 += off_x as f64;
                    s.y0 += off_y as f64;
                    s.x1 += off_x as f64;
                    s.y1 += off_y as f64;
                    for p in &mut s.points {
                        p.0 += off_x as f64;
                        p.1 += off_y as f64;
                    }
                }
            }
            layer.buf.data = nbuf;
            layer.buf.width = new_w;
            layer.buf.height = new_h;

            // A mask is one grayscale byte per pixel sized to the canvas; re-blit
            // it at the same anchor (revealed in any freshly exposed area) so it
            // stays aligned with the layer it scales.
            if let Some(old_mask) = layer.mask.take() {
                if old_mask.len() == (ow as usize) * (oh as usize) {
                    let mut nmask = vec![255u8; (new_w as usize) * (new_h as usize)];
                    for sy in 0..oh {
                        let ty = sy + off_y;
                        if ty < 0 || ty >= nh {
                            continue;
                        }
                        for sx in 0..ow {
                            let tx = sx + off_x;
                            if tx < 0 || tx >= nw {
                                continue;
                            }
                            nmask[(ty * nw + tx) as usize] = old_mask[(sy * ow + sx) as usize];
                        }
                    }
                    layer.mask = Some(nmask);
                }
            }
        }

        self.width = new_w;
        self.height = new_h;
        if !same_size {
            self.forget_page();
        }
        self.stamp.source_x = None;
        self.stamp.source_y = None;
        self.editing_shape_id = None;
        self.editing_text_id = None;
        self.recomposite();
    }

    /// Normalize the current document to an **artboard**: the photo content at
    /// its native size, centered, with a uniform `pad`-px border filled with
    /// `bg_*` (`bg_a = 0` ⇒ transparent ⇒ checkerboard). This is the IDEMPOTENT,
    /// ABSOLUTE counterpart to the old delta-based live border — calling it with
    /// the same `pad` always yields exactly
    /// `photoW + 2*pad × photoH + 2*pad`, regardless of the current canvas size.
    /// A "jumbo" document therefore snaps straight back to photo + border, and
    /// repeated calls never accumulate (idempotent).
    ///
    /// The PHOTO content is the tight non-transparent bounding box of the photo
    /// layer (the first CONTENT layer; for a single-layer photo-only doc, the
    /// sole layer). The document is rebuilt to that box plus `2*pad` on every
    /// side WITHOUT resampling (the photo's pixels are re-blitted at the border
    /// offset), the bottom **Canvas** layer is refilled solid to the full new
    /// size, and the photo is placed at `(pad, pad)`. A document that has no
    /// Canvas yet grows one (so artboard-on always ends up as a Canvas + Photo
    /// pair). Per-layer masks and live text/shape annotations travel with their
    /// layer by the same offset. Pushes one undoable "Canvas Border" snapshot;
    /// recomposites.
    pub fn set_artboard_border(&mut self, pad: u32, bg_r: u8, bg_g: u8, bg_b: u8, bg_a: u8) {
        let ow = self.width;
        let oh = self.height;
        if ow == 0 || oh == 0 || self.layers.is_empty() {
            return;
        }

        // Whether a Canvas fill already sits at the bottom, and which layer
        // holds the photo. Both keyed on `kind`, not name (ADR-016): the photo
        // is the bottom-most CONTENT layer, whether it is called "Photo" (an
        // artboard import) or "Background" (a `load_image` document).
        let backing_present = self.canvas_idx() == Some(0);
        let photo_idx = self.layers.iter().position(|l| !l.is_canvas()).unwrap_or(0);

        // Tight non-transparent bounding box of the photo layer = its native
        // size and position within the current document. Shared with
        // `photo_bounds` so the number the status bar reports and the number
        // the artboard is rebuilt from cannot disagree.
        let (bx, by, pw, ph) = self.layer_content_bbox(photo_idx);

        let new_w = pw + 2 * pad;
        let new_h = ph + 2 * pad;
        // Offset that lands the photo's top-left at (pad, pad) in the new doc.
        let off_x = pad as i32 - bx as i32;
        let off_y = pad as i32 - by as i32;

        // An empty page keeps its size and moves with the border; anything drawn
        // is the page itself.
        let empty = tight_bbox(&self.layers[photo_idx].buf.data, ow, oh).is_none();
        let page = match self.page().filter(|_| empty) {
            Some((x, y, w, h)) => (
                (x as i32 + off_x).max(0) as u32,
                (y as i32 + off_y).max(0) as u32,
                w,
                h,
            ),
            None => (pad, pad, pw, ph),
        };

        self.snap("Canvas Border");

        // Ensure a Canvas exists at the bottom. A canvas-less doc (fresh
        // single-layer photo) grows one; the former content is renamed "Photo"
        // — a display name now, not an identifier: `kind` is what the engine
        // reads.
        if !backing_present {
            let id = self.next_layer_id;
            self.next_layer_id = self.next_layer_id.wrapping_add(1).max(1);
            self.layers.insert(0, Layer::new_canvas(id, ow, oh));
            self.active += 1; // every existing layer shifted up one slot
            if let Some(content) = self.layers.get_mut(1) {
                content.name = "Photo".to_string();
            }
        }

        // Reframe every layer into the new document. Layer 0 is now always the
        // Canvas (refilled, never resampled); every other layer's pixels,
        // overlays and mask travel by the border offset (no resample).
        for layer in self.layers.iter_mut() {
            let mut nbuf = vec![0u8; (new_w as usize) * (new_h as usize) * 4];
            if layer.is_canvas() {
                if bg_a != 0 {
                    for px in nbuf.chunks_exact_mut(4) {
                        px[0] = bg_r;
                        px[1] = bg_g;
                        px[2] = bg_b;
                        px[3] = bg_a;
                    }
                }
            } else {
                transform::paste_region(
                    &mut nbuf,
                    new_w as i32,
                    new_h as i32,
                    &layer.buf.data,
                    layer.buf.width,
                    layer.buf.height,
                    off_x,
                    off_y,
                );
                for a in &mut layer.text_annotations {
                    a.x += off_x;
                    a.y += off_y;
                }
                for s in &mut layer.shape_annotations {
                    s.x0 += off_x as f64;
                    s.y0 += off_y as f64;
                    s.x1 += off_x as f64;
                    s.y1 += off_y as f64;
                    for p in &mut s.points {
                        p.0 += off_x as f64;
                        p.1 += off_y as f64;
                    }
                }
            }
            layer.buf.data = nbuf;
            layer.buf.width = new_w;
            layer.buf.height = new_h;

            if let Some(old_mask) = layer.mask.take() {
                if old_mask.len() == (ow as usize) * (oh as usize) {
                    let mut nmask = vec![255u8; (new_w as usize) * (new_h as usize)];
                    for sy in 0..oh as i32 {
                        let ty = sy + off_y;
                        if ty < 0 || ty >= new_h as i32 {
                            continue;
                        }
                        for sx in 0..ow as i32 {
                            let tx = sx + off_x;
                            if tx < 0 || tx >= new_w as i32 {
                                continue;
                            }
                            nmask[(ty * new_w as i32 + tx) as usize] =
                                old_mask[(sy * ow as i32 + sx) as usize];
                        }
                    }
                    layer.mask = Some(nmask);
                }
            }
        }

        self.width = new_w;
        self.height = new_h;
        self.set_page(page);
        self.stamp.source_x = None;
        self.stamp.source_y = None;
        self.editing_shape_id = None;
        self.editing_text_id = None;
        self.recomposite();
    }

    /// Record a "Compress" entry in the history without changing pixels.
    /// Used when Apply Compression & Resize re-encodes at a new quality or
    /// format but the dimensions are unchanged — the stored file changed, so
    /// the action should appear in the History panel even though undoing it
    /// is a visual no-op.
    /// Record a quality-only Apply, capturing the quality it applied. ADR-031.
    ///
    /// Snaps FIRST so the step carries the OUTGOING quality, then sets the new
    /// one. That order is what makes undo work: `restore_snapshot` puts back
    /// the snapshot's value, so a step holding the incoming quality would
    /// "undo" to the state you just asked for.
    ///
    /// Out-of-range input is clamped rather than rejected — this crosses the
    /// wasm boundary and must not panic (rust-wasm-loop rule).
    pub fn push_compress_marker(&mut self, quality: u8) {
        self.snap("Compress");
        self.export_quality = quality.clamp(1, 100);
    }

    /// Export quality, 1..=100. Engine-owned so React reads it rather than
    /// keeping a copy — ADR-031.
    pub fn export_quality(&self) -> u8 {
        self.export_quality
    }

    /// Commit a quality change as its OWN undo step, without applying
    /// compression. ADR-031.
    ///
    /// The slider fires this on pointer-up, so one drag is one step no matter
    /// how many input events it produced. Applying compression is a separate
    /// action and records its own "Compress" step — changing the setting and
    /// re-encoding the file really are two things, and undo should walk back
    /// through both.
    ///
    /// A no-op change records NOTHING. Pointer-up fires even when the handle
    /// never moved, and a history full of steps that change nothing is the
    /// same defect ADR-031 set out to remove, just at the other end.
    pub fn commit_export_quality(&mut self, quality: u8) {
        let q = quality.clamp(1, 100);
        if q == self.export_quality {
            return;
        }
        // Snap BEFORE the set, so the step carries the OUTGOING value — see
        // `push_compress_marker` for why that order is the whole trick.
        self.snap("Quality");
        self.export_quality = q;
    }

    /// Set the export quality WITHOUT recording a history step — for the live
    /// slider drag, which must not push a step per input event.
    ///
    /// One drag is one undo step: the UI drags through this and calls
    /// `push_compress_marker` once on Apply, matching how EffectsSettings
    /// latches brightness/contrast to the slider's released position.
    pub fn set_export_quality(&mut self, quality: u8) {
        self.export_quality = quality.clamp(1, 100);
    }

    // ── Filters ─────────────────────────────────────────────────────────

    pub fn adjust_brightness(&mut self, delta: f64) {
        self.snap("Brightness");
        filters::adjust_brightness(&mut self.layers[self.active].buf.data, delta);
    }

    pub fn adjust_contrast(&mut self, factor: f64) {
        self.snap("Contrast");
        filters::adjust_contrast(&mut self.layers[self.active].buf.data, factor);
    }

    /// Saturation: 0 = grayscale, 1 = unchanged, >1 = more saturated (grayscale-
    /// lerp against the pixel's own BT.601 luminance — same technique as CSS
    /// `filter: saturate()`).
    pub fn adjust_saturation(&mut self, factor: f64) {
        self.snap("Saturation");
        filters::adjust_saturation(&mut self.layers[self.active].buf.data, factor);
    }

    /// Shadows: additive brightness shift masked to peak in dark tones.
    /// Positive `amount` lifts (brightens) shadows.
    pub fn adjust_shadows(&mut self, amount: f64) {
        self.snap("Shadows");
        filters::adjust_shadows(&mut self.layers[self.active].buf.data, amount);
    }

    /// Highlights: additive brightness shift masked to peak in bright tones.
    /// Positive `amount` RECOVERS (darkens) blown highlights.
    pub fn adjust_highlights(&mut self, amount: f64) {
        self.snap("Highlights");
        filters::adjust_highlights(&mut self.layers[self.active].buf.data, amount);
    }

    /// Unsharp-mask sharpen over the whole active layer. `amount` 0 = no
    /// sharpening; reasonable range ~0..3.
    pub fn adjust_sharpen(&mut self, amount: f64) {
        self.snap("Sharpen");
        filters::sharpen(
            &mut self.layers[self.active].buf.data,
            self.width,
            self.height,
            amount,
        );
    }

    /// Stamp raw RGBA emoji pixels onto the image buffer at (dest_x, dest_y).
    /// The JS side renders the emoji to an OffscreenCanvas, extracts the pixels,
    /// and passes them here for alpha-compositing onto the WASM buffer.
    /// This keeps compositing in Rust (fast) while JS handles text rendering
    /// (which needs browser font/emoji support).
    pub fn stamp_pixels(
        &mut self,
        pixels: &[u8],
        src_w: u32,
        src_h: u32,
        dest_x: i32,
        dest_y: i32,
    ) {
        self.snap("Emoji");
        transform::paste_region(
            &mut self.layers[self.active].buf.data,
            self.width as i32,
            self.height as i32,
            pixels,
            src_w,
            src_h,
            dest_x,
            dest_y,
        );
    }

    // ── Color picker helpers ─────────────────────────────────────────────

    /// Returns [r, g, b, a] for the pixel at (x, y), clamped to image bounds.
    pub fn get_pixel(&self, x: i32, y: i32) -> Vec<u8> {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return vec![0, 0, 0, 0];
        };
        let w = self.width as i32;
        let h = self.height as i32;
        if w == 0 || h == 0 || x < 0 || y < 0 || x >= w || y >= h {
            return vec![0, 0, 0, 255];
        }
        let idx = (y as usize * self.width as usize + x as usize) * 4;
        layer.buf.data[idx..idx + 4].to_vec()
    }

    /// Returns a flat RGBA grid of (2*radius+1)² pixels centered on (cx, cy).
    /// Out-of-bounds pixels are returned as opaque black.
    pub fn get_pixel_region(&self, cx: i32, cy: i32, radius: i32) -> Vec<u8> {
        // Mid-restore the stack is empty (see `active_layer`): answer
        // "nothing" rather than panic and poison the wasm instance.
        let Some(layer) = self.active_layer() else {
            return Vec::new();
        };
        let side = 2 * radius + 1;
        let mut out = Vec::with_capacity((side * side * 4) as usize);
        let w = self.width as i32;
        let h = self.height as i32;
        for row in 0..side {
            for col in 0..side {
                let px = cx - radius + col;
                let py = cy - radius + row;
                if w == 0 || h == 0 || px < 0 || py < 0 || px >= w || py >= h {
                    out.extend_from_slice(&[0, 0, 0, 255]);
                } else {
                    let idx = (py as usize * self.width as usize + px as usize) * 4;
                    out.extend_from_slice(&layer.buf.data[idx..idx + 4]);
                }
            }
        }
        out
    }
}

/// Stateless: composite `src` onto a copy of `target` at (dx, dy) with `opacity` (0.0..=1.0).
/// Returns the new buffer. Used by the bulk-logo feature to stamp a logo onto many photos
/// without disturbing the active canvas state.
///
/// `target` is `tw*th*4` RGBA bytes, `src` is `sw*sh*4` RGBA bytes. If lengths don't match,
/// `target` is returned unchanged.
#[wasm_bindgen]
pub fn composite_pixels(
    target: &[u8],
    tw: u32,
    th: u32,
    src: &[u8],
    sw: u32,
    sh: u32,
    dx: i32,
    dy: i32,
    opacity: f64,
) -> Vec<u8> {
    let expected_target = (tw as usize) * (th as usize) * 4;
    let expected_src = (sw as usize) * (sh as usize) * 4;
    if target.len() != expected_target {
        return target.to_vec();
    }
    let mut out = target.to_vec();
    if src.len() != expected_src {
        return out;
    }
    let op = opacity.clamp(0.0, 1.0);
    if (op - 1.0).abs() < 1e-6 {
        transform::paste_region(&mut out, tw as i32, th as i32, src, sw, sh, dx, dy);
    } else if op > 0.0 {
        // Pre-scale src alpha by opacity so paste_region's alpha-compositing applies it.
        let mut scaled = src.to_vec();
        let mut i = 3;
        while i < scaled.len() {
            scaled[i] = ((scaled[i] as f64) * op).round().clamp(0.0, 255.0) as u8;
            i += 4;
        }
        transform::paste_region(&mut out, tw as i32, th as i32, &scaled, sw, sh, dx, dy);
    }
    out
}

/// Resample a single-channel layer mask with the same filter as its layer.
///
/// The transform kernels are all RGBA, and a mask is one byte per pixel, so it
/// is widened to a gray RGBA buffer, run through the SAME tested kernel the
/// layer used, and narrowed back. Deliberately not a bespoke single-channel
/// sampler: a mask that resampled differently from the pixels it gates would
/// creep out of alignment at the edges, and that is exactly the class of bug
/// this whole change exists to remove.
fn resize_mask(mask: &[u8], ow: u32, oh: u32, nw: u32, nh: u32, filter: u8) -> Vec<u8> {
    let mut rgba = Vec::with_capacity(mask.len() * 4);
    for &m in mask {
        rgba.extend_from_slice(&[m, m, m, 255]);
    }
    let out = match filter {
        0 => transform::resize_nearest(&rgba, ow, oh, nw, nh),
        2 => transform::resize_catmull_rom(&rgba, ow, oh, nw, nh),
        3 => transform::resize_lanczos3(&rgba, ow, oh, nw, nh),
        _ => transform::resize_bilinear(&rgba, ow, oh, nw, nh),
    };
    out.chunks_exact(4).map(|p| p[0]).collect()
}

/// Describe what an RGBA image looks like, as a JSON object — the engine behind
/// Batch → AI Rename. Returns `kind`, `subject`, `tone`, `contrast`, `palette`,
/// `color`, `orientation`, `detail`, `transparent` and a ready-made `slug`.
///
/// Stateless and offline: no account, no network, no per-image cost, so batch
/// renaming works in demo mode. See `describe.rs` for what the tags mean — in
/// particular, this describes an image, it does not recognize objects in it.
#[wasm_bindgen]
pub fn describe_image(pixels: &[u8], w: u32, h: u32) -> String {
    describe::describe(pixels, w, h).to_json()
}

/// Stateless bilinear resize of an RGBA buffer. Used by the batch-logo feature
/// to scale logos to a target width without round-tripping through OffscreenCanvas.
#[wasm_bindgen]
pub fn resize_pixels(pixels: &[u8], old_w: u32, old_h: u32, new_w: u32, new_h: u32) -> Vec<u8> {
    transform::resize_bilinear(pixels, old_w, old_h, new_w, new_h)
}

/// The resample kernel `resize_with_filter` uses, by its filter code:
/// 0 = nearest, 2 = Catmull-Rom, 3 = Lanczos3, anything else = bilinear.
/// One definition, so the stateless export below cannot drift from it.
fn resample_with_filter(data: &[u8], w: u32, h: u32, nw: u32, nh: u32, filter: u8) -> Vec<u8> {
    match filter {
        0 => transform::resize_nearest(data, w, h, nw, nh),
        2 => transform::resize_catmull_rom(data, w, h, nw, nh),
        3 => transform::resize_lanczos3(data, w, h, nw, nh),
        _ => transform::resize_bilinear(data, w, h, nw, nh),
    }
}

/// Stateless: resample an RGBA buffer with the same kernel `resize_with_filter`
/// applies for `filter`. The Resize & Compress panel uses it to MEASURE what
/// Apply would write — encode the real pending pixels and count the bytes —
/// instead of projecting them from a formula that was off by 7× on detailed
/// images. A zero dimension returns an empty buffer rather than panicking.
#[wasm_bindgen]
pub fn resize_pixels_filter(
    pixels: &[u8],
    old_w: u32,
    old_h: u32,
    new_w: u32,
    new_h: u32,
    filter: u8,
) -> Vec<u8> {
    if old_w == 0
        || old_h == 0
        || new_w == 0
        || new_h == 0
        || pixels.len() < (old_w as usize) * (old_h as usize) * 4
    {
        return Vec::new();
    }
    resample_with_filter(pixels, old_w, old_h, new_w, new_h, filter)
}

/// Stateless: encode an RGBA pixel buffer as PNG bytes. Used by the batch-logo
/// feature to skip the `OffscreenCanvas` → `convertToBlob` round-trip when
/// persisting composited photos.
#[wasm_bindgen]
pub fn encode_png_pixels(pixels: &[u8], width: u32, height: u32) -> Vec<u8> {
    let tmp = crate::core::ImageBuffer {
        width,
        height,
        data: pixels.to_vec(),
    };
    codec::export_png(&tmp)
}

/// Return value of `decode_png_to_rgba`: decoded pixels + the dimensions the
/// `png` crate reported for them, out of one wasm-bindgen call.
///
/// Not a JSON string (like `get_layers`) because the payload is binary, and
/// not split into separate `_width`/`_height`/`_data` calls (like
/// `thumbnail_width`/`_height`/`_data`) because that pattern only works when
/// each piece is cheap/pure to recompute independently — here all three come
/// out of one PNG decode, which is also the one place that can fail on bad
/// input, so splitting it would mean parsing the header three times and
/// smearing one `Result` across calls that don't each naturally return one.
#[wasm_bindgen(getter_with_clone)]
pub struct DecodedPng {
    pub width: u32,
    pub height: u32,
    pub rgba: Vec<u8>,
}

/// Stateless: decode PNG bytes back into straight (non-premultiplied) RGBA8
/// pixels, normalizing any source color type to the engine's own encode
/// convention (see `codec::decode_png`) — the inverse of `encode_png_pixels`.
///
/// Used by OpenRaster import so encoding (`export_png`, Rust) and decoding a
/// layer's PNG back to pixels go through the *same* codec instead of two
/// different ones (Rust encode, browser `<canvas>` decode) round-tripping the
/// same bytes — a real correctness risk if they ever disagree on alpha
/// handling. Returns `Err` (a JS-catchable exception) rather than panicking
/// on corrupt or non-PNG input, per this engine's no-panics-across-the-
/// boundary rule.
#[wasm_bindgen]
pub fn decode_png_to_rgba(png: &[u8]) -> Result<DecodedPng, JsError> {
    let (rgba, width, height) = codec::decode_png(png)?;
    Ok(DecodedPng {
        width,
        height,
        rgba,
    })
}

/// Parse a CSS-ish color string into RGBA bytes. Accepts:
///   #rgb, #rgba, #rrggbb, #rrggbbaa
///   rgb(r, g, b)       — components 0–255 or 0–255 (no percentages)
///   rgba(r, g, b, a)   — alpha is 0.0–1.0 OR 0–255 (we sniff which)
///
/// Returns a 4-byte `Vec<u8>` `[r, g, b, a]` on success, or an empty vec on
/// any parse failure. Used by the color-swatch picker so the JS side doesn't
/// have to maintain its own regex.
#[wasm_bindgen]
pub fn parse_color(input: &str) -> Vec<u8> {
    let s = input.trim();
    if s.is_empty() {
        return Vec::new();
    }

    // ── Hex ────────────────────────────────────────────────────────────
    if let Some(hex) = s.strip_prefix('#') {
        return parse_hex(hex).map(|c| c.to_vec()).unwrap_or_default();
    }

    let lower = s.to_ascii_lowercase();
    // ── The CSS keyword the swatch grids' checkerboard swatch stores ──────
    if lower == "transparent" {
        return vec![0, 0, 0, 0];
    }

    // ── Functional notation: rgb(...) / rgba(...) ──────────────────────
    let (has_alpha, body) = if let Some(rest) = lower.strip_prefix("rgba(") {
        (true, rest)
    } else if let Some(rest) = lower.strip_prefix("rgb(") {
        (false, rest)
    } else {
        return Vec::new();
    };
    let Some(body) = body.strip_suffix(')') else {
        return Vec::new();
    };

    // Allow comma OR whitespace separators (CSS Color 4); split on either.
    let parts: Vec<&str> = body
        .split(|c: char| c == ',' || c == '/' || c.is_whitespace())
        .filter(|p| !p.is_empty())
        .collect();

    let expected = if has_alpha { 4 } else { 3 };
    if parts.len() != expected {
        return Vec::new();
    }

    let r = parse_component(parts[0]);
    let g = parse_component(parts[1]);
    let b = parse_component(parts[2]);
    let a = if has_alpha {
        parse_alpha(parts[3])
    } else {
        Some(255u8)
    };
    match (r, g, b, a) {
        (Some(r), Some(g), Some(b), Some(a)) => vec![r, g, b, a],
        _ => Vec::new(),
    }
}

/// Parse a hex string (no leading `#`). Returns `[r,g,b,a]` on success.
pub(crate) fn parse_hex(hex: &str) -> Option<[u8; 4]> {
    fn h(c: u8) -> Option<u8> {
        match c {
            b'0'..=b'9' => Some(c - b'0'),
            b'a'..=b'f' => Some(c - b'a' + 10),
            b'A'..=b'F' => Some(c - b'A' + 10),
            _ => None,
        }
    }
    let bytes = hex.as_bytes();
    match bytes.len() {
        3 => {
            let r = h(bytes[0])?;
            let g = h(bytes[1])?;
            let b = h(bytes[2])?;
            Some([r * 17, g * 17, b * 17, 255])
        }
        4 => {
            let r = h(bytes[0])?;
            let g = h(bytes[1])?;
            let b = h(bytes[2])?;
            let a = h(bytes[3])?;
            Some([r * 17, g * 17, b * 17, a * 17])
        }
        6 => {
            let r = (h(bytes[0])? << 4) | h(bytes[1])?;
            let g = (h(bytes[2])? << 4) | h(bytes[3])?;
            let b = (h(bytes[4])? << 4) | h(bytes[5])?;
            Some([r, g, b, 255])
        }
        8 => {
            let r = (h(bytes[0])? << 4) | h(bytes[1])?;
            let g = (h(bytes[2])? << 4) | h(bytes[3])?;
            let b = (h(bytes[4])? << 4) | h(bytes[5])?;
            let a = (h(bytes[6])? << 4) | h(bytes[7])?;
            Some([r, g, b, a])
        }
        _ => None,
    }
}

/// 0–255 integer, with optional trailing `%` (0–100).
fn parse_component(s: &str) -> Option<u8> {
    let s = s.trim();
    if let Some(pct) = s.strip_suffix('%') {
        let v: f32 = pct.trim().parse().ok()?;
        if !(0.0..=100.0).contains(&v) {
            return None;
        }
        Some((v * 2.55).round().clamp(0.0, 255.0) as u8)
    } else {
        let v: f32 = s.parse().ok()?;
        if !(0.0..=255.0).contains(&v) {
            return None;
        }
        Some(v.round().clamp(0.0, 255.0) as u8)
    }
}

/// Alpha: 0.0–1.0 OR 0–255 (sniffed by `>1`) OR `N%` (0–100).
fn parse_alpha(s: &str) -> Option<u8> {
    let s = s.trim();
    if let Some(pct) = s.strip_suffix('%') {
        let v: f32 = pct.trim().parse().ok()?;
        if !(0.0..=100.0).contains(&v) {
            return None;
        }
        return Some((v * 2.55).round().clamp(0.0, 255.0) as u8);
    }
    let v: f32 = s.parse().ok()?;
    if v < 0.0 {
        return None;
    }
    if v <= 1.0 {
        Some((v * 255.0).round().clamp(0.0, 255.0) as u8)
    } else if v <= 255.0 {
        Some(v.round() as u8)
    } else {
        None
    }
}

/// Snap a free drag to a locked aspect ratio. The user starts a drag at
/// (`start_x`, `start_y`) and the cursor is currently at (`end_x`, `end_y`);
/// this returns the rect that respects `ratio_w` : `ratio_h`, anchored at
/// the start corner and growing toward the cursor's quadrant. The longer
/// drag axis "leads" — the perpendicular axis is sized to match the ratio,
/// so the box always reaches at least as far as the cursor in the leading
/// direction. The result is clipped to the image bounds. Returns
/// `[x, y, w, h]` as a `Uint32Array`, or `undefined` (`None`) on invalid input
/// so callers can't silently destructure an empty array.
#[wasm_bindgen]
pub fn constrain_crop_to_ratio(
    start_x: i32,
    start_y: i32,
    end_x: i32,
    end_y: i32,
    ratio_w: u32,
    ratio_h: u32,
    image_w: u32,
    image_h: u32,
) -> Option<Vec<u32>> {
    if ratio_w == 0 || ratio_h == 0 || image_w == 0 || image_h == 0 {
        return None;
    }
    let r = ratio_w as f64 / ratio_h as f64;
    // Signed deltas tell us which quadrant the cursor's in.
    let dx = (end_x - start_x) as f64;
    let dy = (end_y - start_y) as f64;
    let sign_x = if dx < 0.0 { -1.0 } else { 1.0 };
    let sign_y = if dy < 0.0 { -1.0 } else { 1.0 };
    let adx = dx.abs();
    let ady = dy.abs();

    // Pick the leading axis: whichever produces the larger ratio-matched
    // rect. |dx|/|dy| > r → width is the binding constraint; else height.
    let (mut w, mut h) = if ady == 0.0 || (adx / ady.max(1e-9)) > r {
        (adx, adx / r)
    } else {
        (ady * r, ady)
    };
    if w < 1.0 || h < 1.0 {
        return Some(vec![start_x.max(0) as u32, start_y.max(0) as u32, 1, 1]);
    }

    // Anchor at start, extend in cursor's direction.
    let mut x0 = start_x as f64;
    let mut y0 = start_y as f64;
    if sign_x < 0.0 {
        x0 -= w;
    }
    if sign_y < 0.0 {
        y0 -= h;
    }

    // Clip to image: if the rect runs off the edge, scale uniformly so the
    // ratio is preserved instead of letting one side get cut.
    let iw = image_w as f64;
    let ih = image_h as f64;
    // Recompute fully-clipped bounds with ratio preservation.
    let max_x = if sign_x >= 0.0 { iw - x0 } else { x0 + w };
    let max_y = if sign_y >= 0.0 { ih - y0 } else { y0 + h };
    let avail_w = max_x.min(iw).max(0.0);
    let avail_h = max_y.min(ih).max(0.0);
    if w > avail_w {
        let scale = avail_w / w;
        w *= scale;
        h *= scale;
        if sign_x < 0.0 {
            x0 = start_x as f64 - w;
        }
    }
    if h > avail_h {
        let scale = avail_h / h;
        w *= scale;
        h *= scale;
        if sign_y < 0.0 {
            y0 = start_y as f64 - h;
        }
    }
    // Final hard clamp (handles negative start positions).
    let x = x0.max(0.0).min(iw - 1.0);
    let y = y0.max(0.0).min(ih - 1.0);
    let w_u = w.floor().clamp(1.0, iw - x) as u32;
    let h_u = h.floor().clamp(1.0, ih - y) as u32;
    Some(vec![x as u32, y as u32, w_u, h_u])
}

/// Compute the largest centered rectangle with the given aspect ratio that
/// fits inside an `image_w` × `image_h` image. Used by the Crop tool's
/// ratio buttons (1:1, 4:3, 16:9, …) so the JS side doesn't reinvent the
/// math. Returns `[x, y, w, h]` as a `Uint32Array`, or `undefined` (`None`)
/// on any non-positive input so callers can't silently destructure empty.
#[wasm_bindgen]
pub fn compute_aspect_crop(
    image_w: u32,
    image_h: u32,
    ratio_w: u32,
    ratio_h: u32,
) -> Option<Vec<u32>> {
    if image_w == 0 || image_h == 0 || ratio_w == 0 || ratio_h == 0 {
        return None;
    }
    let iw = image_w as f64;
    let ih = image_h as f64;
    let r = ratio_w as f64 / ratio_h as f64;
    let image_r = iw / ih;
    let (cw, ch) = if r > image_r {
        // Ratio wider than image → bounded by image width
        (iw, iw / r)
    } else {
        // Ratio taller or equal → bounded by image height
        (ih * r, ih)
    };
    let cw_u = cw.floor().clamp(1.0, iw) as u32;
    let ch_u = ch.floor().clamp(1.0, ih) as u32;
    let x = (image_w - cw_u) / 2;
    let y = (image_h - ch_u) / 2;
    Some(vec![x, y, cw_u, ch_u])
}
#[cfg(test)]
mod layer_tests {
    use super::*;

    /// A solid WxH RGBA image filled with one color.
    fn solid(w: u32, h: u32, rgba: [u8; 4]) -> Vec<u8> {
        let mut v = Vec::with_capacity((w * h * 4) as usize);
        for _ in 0..(w * h) {
            v.extend_from_slice(&rgba);
        }
        v
    }

    fn px(tool: &ImageHorseTool, x: u32, y: u32) -> [u8; 4] {
        let data = tool.get_image_data();
        let i = ((y * tool.width + x) * 4) as usize;
        [data[i], data[i + 1], data[i + 2], data[i + 3]]
    }

    #[test]
    fn starts_with_one_background_layer() {
        let t = ImageHorseTool::new(4, 4);
        assert_eq!(t.layer_count(), 1);
        assert_eq!(t.active, 0);
    }

    #[test]
    fn commit_text_kind_zero_paints_no_background() {
        // Transparent canvas, plain text with background_kind = 0 (none): a
        // point just left of the text's left edge (inside where a rect's
        // padding WOULD be) stays untouched.
        let mut t = ImageHorseTool::new(200, 100);
        let dest_x = 50i32;
        let dest_y = 30i32;
        let m = t.measure_text("Hi", 24.0, false, "");
        let raw_h = m[1];
        t.commit_text(
            "Hi", 24.0, 255, 255, 255, false, dest_x, dest_y, 0.0, 0, 0, 0, 0, 0, 5, 0, "", None,
        );
        let probe = px(&t, (dest_x - 3) as u32, dest_y as u32 + raw_h / 2);
        assert_eq!(
            probe,
            [0, 0, 0, 0],
            "no background kind paints nothing outside the glyphs"
        );
    }

    #[test]
    fn commit_text_kind_one_paints_a_padded_background_rect() {
        // Same call, background_kind = 1 (solid rect), padding 5: the same
        // probe point (inside the padding, left of the text) is now the
        // opaque background color.
        let mut t = ImageHorseTool::new(200, 100);
        let dest_x = 50i32;
        let dest_y = 30i32;
        let m = t.measure_text("Hi", 24.0, false, "");
        let raw_h = m[1];
        t.commit_text(
            "Hi", 24.0, 255, 255, 255, false, dest_x, dest_y, 0.0, 1, 10, 20, 30, 255, 5, 0, "",
            None,
        );
        let probe = px(&t, (dest_x - 3) as u32, dest_y as u32 + raw_h / 2);
        assert_eq!(
            probe,
            [10, 20, 30, 255],
            "background rect fills the padding"
        );
    }

    #[test]
    fn commit_text_background_grows_outward_without_shifting_the_text() {
        // The text's own glyph anchor (dest_x, dest_y) must be identical
        // whether or not a background is drawn — the rect grows OUTWARD from
        // the text, never displacing it. Compare the first FULLY-opaque,
        // pure-white pixel scanning rightward from dest_x on the vertical
        // center row: a fully-covered glyph pixel is backdrop-independent
        // (the `over` operator reduces to the source color at alpha=255),
        // so this is immune to the anti-aliased edge blending differently
        // against a transparent vs. a colored background.
        let text_col = |bg_on: bool| -> u32 {
            let mut t = ImageHorseTool::new(200, 100);
            let dest_x = 50i32;
            let dest_y = 30i32;
            let m = t.measure_text("Hi", 24.0, false, "");
            let raw_h = m[1];
            if bg_on {
                t.commit_text(
                    "Hi", 24.0, 255, 255, 255, false, dest_x, dest_y, 0.0, 1, 10, 20, 30, 255, 5,
                    0, "", None,
                );
            } else {
                t.commit_text(
                    "Hi", 24.0, 255, 255, 255, false, dest_x, dest_y, 0.0, 0, 0, 0, 0, 0, 5, 0, "",
                    None,
                );
            }
            let row = dest_y as u32 + raw_h / 2;
            for x in (dest_x as u32)..(dest_x as u32 + m[0] + 1) {
                if px(&t, x, row) == [255, 255, 255, 255] {
                    return x;
                }
            }
            u32::MAX
        };
        let without_bg = text_col(false);
        let with_bg = text_col(true);
        assert_ne!(
            without_bg,
            u32::MAX,
            "found solid glyph ink with no background"
        );
        assert_ne!(with_bg, u32::MAX, "found solid glyph ink with background");
        assert_eq!(
            without_bg, with_bg,
            "background must not shift the text's own pixels"
        );
    }

    #[test]
    fn artboard_load_pads_and_makes_two_layers() {
        // 4×4 red photo, 2px white canvas border → 8×8 document, two layers,
        // photo active. Corner is the white canvas; center is the red photo.
        let mut t = ImageHorseTool::new(8, 8);
        t.load_image_artboard(&solid(4, 4, [255, 0, 0, 255]), 4, 4, 2, 255, 255, 255, 255);
        assert_eq!((t.width, t.height), (8, 8));
        assert_eq!(t.layer_count(), 2);
        assert_eq!(t.active, 1, "photo layer is active");
        assert_eq!(px(&t, 0, 0), [255, 255, 255, 255], "corner = canvas");
        assert_eq!(px(&t, 4, 4), [255, 0, 0, 255], "center = photo");
    }

    #[test]
    fn resize_canvas_grows_without_resampling() {
        // 4×4 red photo on a 2px white artboard → 8×8 doc, two layers. Mark a
        // single distinctive pixel on the Photo layer, then grow the canvas to
        // 16×16 centered (no resample). The doc grows, the marked pixel survives
        // byte-for-byte at its shifted location (a resample would blend it with
        // its red neighbours), and the freshly exposed border is the bg fill.
        let mut t = ImageHorseTool::new(8, 8);
        t.load_image_artboard(&solid(4, 4, [255, 0, 0, 255]), 4, 4, 2, 255, 255, 255, 255);
        // Photo layer (index 1) doc-coord (2,2) = photo top-left → unique color.
        let i = ((2 * 8 + 2) * 4) as usize;
        t.layers[1].buf.data[i..i + 4].copy_from_slice(&[1, 2, 3, 255]);

        t.resize_canvas(16, 16, 4, 255, 255, 255, 255);

        assert_eq!((t.width, t.height), (16, 16), "doc grew");
        assert_eq!(t.layer_count(), 2, "layer count unchanged");
        // Center offset = (16-8)/2 = 4, so doc(2,2) → doc(6,6).
        assert_eq!(
            px(&t, 6, 6),
            [1, 2, 3, 255],
            "photo pixel preserved exactly (not resampled)"
        );
        // Photo center red(4,4) → doc(8,8) still pure red.
        assert_eq!(px(&t, 8, 8), [255, 0, 0, 255], "photo center preserved");
        // Freshly exposed corner is the white backing fill.
        assert_eq!(px(&t, 0, 0), [255, 255, 255, 255], "new border = bg fill");
    }

    #[test]
    fn resize_canvas_shrinks_and_crops() {
        // Shrink an 8×8 artboard to 4×4 centered: offset = (4-8)/2 = -2, so the
        // photo region (2..6) lands at (0..4) and fills the whole smaller doc.
        let mut t = ImageHorseTool::new(8, 8);
        t.load_image_artboard(&solid(4, 4, [0, 128, 0, 255]), 4, 4, 2, 0, 0, 0, 0);
        t.resize_canvas(4, 4, 4, 0, 0, 0, 0);
        assert_eq!((t.width, t.height), (4, 4), "doc shrank");
        assert_eq!(px(&t, 0, 0), [0, 128, 0, 255], "photo cropped to fill doc");
    }

    #[test]
    fn artboard_transparent_canvas_shows_through_border() {
        // bg_a = 0 → the border is transparent, the photo region opaque.
        let mut t = ImageHorseTool::new(8, 8);
        t.load_image_artboard(&solid(4, 4, [0, 128, 0, 255]), 4, 4, 2, 0, 0, 0, 0);
        assert_eq!(px(&t, 0, 0)[3], 0, "border transparent");
        assert_eq!(px(&t, 4, 4), [0, 128, 0, 255], "photo opaque");
    }

    #[test]
    fn set_artboard_border_is_absolute_and_idempotent() {
        // Simulate a "jumbo" doc: a 4×4 red photo on a 20px artboard → 44×44.
        let mut t = ImageHorseTool::new(44, 44);
        t.load_image_artboard(&solid(4, 4, [255, 0, 0, 255]), 4, 4, 20, 200, 200, 200, 255);
        assert_eq!((t.width, t.height), (44, 44), "jumbo doc");
        // Mark the photo top-left (doc 20,20) with a unique color so we can
        // prove the photo is re-blitted, not resampled.
        let i = ((20 * 44 + 20) * 4) as usize;
        t.layers[1].buf.data[i..i + 4].copy_from_slice(&[1, 2, 3, 255]);

        // Absolute apply: 10px border → the doc snaps to photo(4×4) + 2*10 = 24.
        t.set_artboard_border(10, 255, 255, 255, 255);
        assert_eq!((t.width, t.height), (24, 24), "snaps to photo + 2*pad");
        assert_eq!(t.layer_count(), 2, "still Background + Photo");
        // The marked photo pixel survives byte-for-byte at (10,10) (a resample
        // would have blended it with its red neighbours).
        assert_eq!(px(&t, 10, 10), [1, 2, 3, 255], "photo pixel preserved");
        assert_eq!(px(&t, 13, 13), [255, 0, 0, 255], "photo body preserved");
        assert_eq!(px(&t, 0, 0), [255, 255, 255, 255], "border = white backing");

        // IDEMPOTENT: calling again with the same pad changes nothing.
        t.set_artboard_border(10, 255, 255, 255, 255);
        assert_eq!((t.width, t.height), (24, 24), "size unchanged on re-apply");
        assert_eq!(t.layer_count(), 2, "layer count unchanged on re-apply");
        assert_eq!(
            px(&t, 10, 10),
            [1, 2, 3, 255],
            "photo pixel still preserved"
        );
        assert_eq!(px(&t, 0, 0), [255, 255, 255, 255], "border still white");
    }

    #[test]
    fn set_artboard_border_grows_backing_for_single_layer_doc() {
        // A plain single-layer photo (load_image) gains a Background + Photo
        // pair when bordered, with the photo centered inside the pad.
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [0, 0, 255, 255]));
        assert_eq!(t.layer_count(), 1, "starts single-layer");

        t.set_artboard_border(10, 255, 255, 255, 255);
        assert_eq!((t.width, t.height), (24, 24), "photo + 2*pad");
        assert_eq!(t.layer_count(), 2, "grew a Background layer");
        assert_eq!(px(&t, 0, 0), [255, 255, 255, 255], "corner = backing");
        assert_eq!(px(&t, 11, 11), [0, 0, 255, 255], "photo centered (10,10)");

        // Idempotent on the now-two-layer doc too.
        t.set_artboard_border(10, 255, 255, 255, 255);
        assert_eq!((t.width, t.height), (24, 24), "size stable");
        assert_eq!(t.layer_count(), 2, "no extra Background layers accrue");
    }

    #[test]
    fn add_layer_inserts_above_and_activates() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [255, 0, 0, 255]));
        let id = t.add_layer("Layer 2");
        assert_eq!(t.layer_count(), 2);
        assert_eq!(t.active_layer_id(), id);
        assert_eq!(t.active, 1);
        // New layer is transparent → composite still shows the red background.
        assert_eq!(px(&t, 0, 0), [255, 0, 0, 255]);
    }

    #[test]
    fn upper_opaque_layer_covers_lower() {
        let mut t = ImageHorseTool::new(2, 2);
        t.load_image(&solid(2, 2, [255, 0, 0, 255]));
        t.add_layer("top");
        // Paint the top (active) layer solid blue.
        let top = t.active;
        t.layers[top].buf.data = solid(2, 2, [0, 0, 255, 255]);
        assert_eq!(px(&t, 0, 0), [0, 0, 255, 255]);
    }

    #[test]
    fn shape_solid_fill_paints_interior() {
        let mut t = ImageHorseTool::new(20, 20);
        t.load_image(&solid(20, 20, [255, 255, 255, 255]));
        // Rect (4,4)-(16,16), solid blue fill (kind 1), thin black stroke.
        t.add_shape_annotation(
            0, 4.0, 4.0, 16.0, 16.0, "#000000", 1.0, 0, 1, "#0000ff", "#000000", 0, 0, 0,
        );
        let p = px(&t, 10, 10); // interior center
        assert_eq!(
            [p[0], p[1], p[2]],
            [0, 0, 255],
            "interior should be blue fill, got {p:?}"
        );
    }

    #[test]
    fn shape_no_fill_leaves_interior_untouched() {
        let mut t = ImageHorseTool::new(20, 20);
        t.load_image(&solid(20, 20, [255, 255, 255, 255]));
        // fill_kind 0 = none → interior stays white.
        t.add_shape_annotation(
            0, 4.0, 4.0, 16.0, 16.0, "#000000", 1.0, 0, 0, "#000000", "#000000", 0, 0, 0,
        );
        assert_eq!(px(&t, 10, 10), [255, 255, 255, 255]);
    }

    #[test]
    fn shape_gradient_fill_varies_across_axis() {
        let mut t = ImageHorseTool::new(40, 40);
        t.load_image(&solid(40, 40, [255, 255, 255, 255]));
        // Horizontal (angle 0) gradient red→green across a wide rect; no stroke
        // bleed in the center band we sample.
        t.add_shape_annotation(
            0, 2.0, 2.0, 38.0, 38.0, "#000000", 1.0, 0, 2, "#ff0000", "#00ff00", 0, 0, 0,
        );
        let left = px(&t, 6, 20);
        let right = px(&t, 34, 20);
        assert!(left[0] > left[1], "left end should be redder, got {left:?}");
        assert!(
            right[1] > right[0],
            "right end should be greener, got {right:?}"
        );
    }

    /// A cubic control sequence approximating a circle of radius `r` about
    /// (cx,cy). The final anchor is offset by `gap` px from the first — the
    /// hand-drawn "full circle" case, where the user's last click lands NEAR
    /// the start, never exactly on it.
    fn circle_path(cx: f64, cy: f64, r: f64, gap: f64) -> Vec<f64> {
        let k = 0.552_284_75 * r; // cubic circle-approximation handle length
        vec![
            cx + r,
            cy, // a0  (E)
            cx + r,
            cy + k, // out0
            cx + k,
            cy + r, // in1
            cx,
            cy + r, // a1  (S)
            cx - k,
            cy + r, // out1
            cx - r,
            cy + k, // in2
            cx - r,
            cy, // a2  (W)
            cx - r,
            cy - k, // out2
            cx - k,
            cy - r, // in3
            cx,
            cy - r, // a3  (N)
            cx + k,
            cy - r, // out3
            cx + r,
            cy - k, // in0'
            cx + r,
            cy + gap, // a0' — near the first anchor, NOT on it
        ]
    }

    /// The headline pen bug: a hand-drawn closed circle must FILL even though
    /// its last anchor misses the first by a couple of px. `fill_polygon`
    /// wraps the contour (`(i + 1) % n`), so closure must not be exact.
    #[test]
    fn bezier_near_closed_circle_fills_interior() {
        let mut t = ImageHorseTool::new(40, 40);
        t.load_image(&solid(40, 40, [255, 255, 255, 255]));
        // 2px short of closure — a realistic hand-drawn loop.
        let pts = circle_path(20.0, 20.0, 12.0, 2.0);
        t.add_bezier_annotation(&pts, "#000000", 1.0, 1, "#0000ff");

        let centre = px(&t, 20, 20);
        assert_eq!(
            [centre[0], centre[1], centre[2]],
            [0, 0, 255],
            "interior of a near-closed circle should be blue fill, got {centre:?}"
        );
        // Well inside, off-center, still filled.
        let inner = px(&t, 20, 14);
        assert_eq!(
            [inner[0], inner[1], inner[2]],
            [0, 0, 255],
            "interior should fill to the edges, got {inner:?}"
        );
        // Outside the contour: untouched white.
        assert_eq!(
            px(&t, 1, 1),
            [255, 255, 255, 255],
            "outside the path must stay unfilled"
        );
        assert_eq!(
            px(&t, 38, 38),
            [255, 255, 255, 255],
            "outside the path must stay unfilled"
        );
    }

    /// fill_kind 0 on the same geometry leaves the interior alone — proving the
    /// fill above came from the fill instruction, not from the stroke.
    #[test]
    fn bezier_no_fill_leaves_interior_untouched() {
        let mut t = ImageHorseTool::new(40, 40);
        t.load_image(&solid(40, 40, [255, 255, 255, 255]));
        let pts = circle_path(20.0, 20.0, 12.0, 2.0);
        t.add_bezier_annotation(&pts, "#000000", 1.0, 0, "#0000ff");
        assert_eq!(
            px(&t, 20, 20),
            [255, 255, 255, 255],
            "fill_kind 0 → interior stays white"
        );
    }

    #[test]
    fn redact_region_paints_opaque_color() {
        let mut t = ImageHorseTool::new(20, 20);
        t.load_image(&solid(20, 20, [255, 255, 255, 255]));
        t.begin_redact_stroke();
        t.redact_region(10.0, 10.0, 5.0, 0, 0, 0);
        assert_eq!(
            px(&t, 10, 10),
            [0, 0, 0, 255],
            "brush center redacted to black"
        );
        assert_eq!(
            px(&t, 0, 0),
            [255, 255, 255, 255],
            "corner outside brush untouched"
        );
    }

    #[test]
    fn pixelate_region_keeps_solid_color() {
        let mut t = ImageHorseTool::new(32, 32);
        t.load_image(&solid(32, 32, [40, 80, 120, 255]));
        t.begin_pixelate_stroke();
        t.pixelate_region(16.0, 16.0, 16.0, 8);
        // Averaging a uniform region leaves the color unchanged.
        assert_eq!(px(&t, 16, 16), [40, 80, 120, 255]);
    }

    #[test]
    fn shape_pixelate_fill_quantizes_into_blocks() {
        let mut t = ImageHorseTool::new(16, 16);
        // Horizontal gray ramp so neighbouring columns differ before pixelating.
        let mut data = Vec::with_capacity(16 * 16 * 4);
        for _y in 0..16 {
            for x in 0..16u32 {
                let v = (x * 17) as u8;
                data.extend_from_slice(&[v, v, v, 255]);
            }
        }
        t.load_image(&data);
        // Whole-image rect, pixelate fill (kind 3), one 16px block → one cell.
        t.add_shape_annotation(
            0, 0.0, 0.0, 15.0, 15.0, "#000000", 0.0, 0, 3, "#000000", "#000000", 0, 16, 0,
        );
        let a = px(&t, 2, 8);
        let b = px(&t, 13, 8);
        assert_eq!(
            a, b,
            "a single mosaic block must be uniform, {a:?} vs {b:?}"
        );
    }

    #[test]
    fn shape_json_includes_fill_block() {
        let mut t = ImageHorseTool::new(16, 16);
        t.load_image(&solid(16, 16, [0, 0, 0, 255]));
        t.add_shape_annotation(
            0, 1.0, 1.0, 10.0, 10.0, "#000000", 1.0, 0, 3, "#000000", "#000000", 0, 24, 0,
        );
        let json = t.get_layer_shape_annotations(0);
        assert!(json.contains("\"fill_block\":24"), "got {json}");
    }

    #[test]
    fn visibility_toggle_hides_layer() {
        let mut t = ImageHorseTool::new(2, 2);
        t.load_image(&solid(2, 2, [255, 0, 0, 255]));
        let top = t.add_layer("top");
        let ti = t.active;
        t.layers[ti].buf.data = solid(2, 2, [0, 0, 255, 255]);
        assert_eq!(px(&t, 0, 0), [0, 0, 255, 255]);
        t.set_layer_visible(top, false);
        assert_eq!(px(&t, 0, 0), [255, 0, 0, 255]);
    }

    #[test]
    fn opacity_blends_50_percent() {
        let mut t = ImageHorseTool::new(2, 2);
        t.load_image(&solid(2, 2, [0, 0, 0, 255]));
        let top = t.add_layer("top");
        let ti = t.active;
        t.layers[ti].buf.data = solid(2, 2, [255, 255, 255, 255]);
        t.set_layer_opacity(top, 0.5);
        let p = px(&t, 0, 0);
        // ~50% white over black ≈ 128 on each channel.
        assert!((p[0] as i32 - 128).abs() <= 2, "got {:?}", p);
        assert_eq!(p[3], 255);
    }

    #[test]
    fn undo_removes_added_layer() {
        let mut t = ImageHorseTool::new(2, 2);
        t.load_image(&solid(2, 2, [9, 9, 9, 255]));
        assert_eq!(t.layer_count(), 1);
        t.add_layer("temp");
        assert_eq!(t.layer_count(), 2);
        assert!(t.undo());
        assert_eq!(t.layer_count(), 1);
        assert!(t.redo());
        assert_eq!(t.layer_count(), 2);
    }

    #[test]
    fn cannot_remove_last_layer() {
        let mut t = ImageHorseTool::new(2, 2);
        assert!(!t.remove_layer(t.active_layer_id()));
        assert_eq!(t.layer_count(), 1);
    }

    #[test]
    fn remove_backing_layer_shrinks_canvas_to_content() {
        // A 4×4 photo on a 10px artboard border → 24×24 doc, Background + Photo.
        let mut t = ImageHorseTool::new(24, 24);
        t.load_image_artboard(&solid(4, 4, [0, 128, 0, 255]), 4, 4, 10, 200, 200, 200, 255);
        assert_eq!((t.width, t.height), (24, 24), "jumbo doc with backing");
        assert_eq!(t.layer_count(), 2, "Background + Photo");

        let bg_id = t.layers[0].id;
        assert!(t.remove_layer(bg_id));

        assert_eq!(t.layer_count(), 1, "Background removed");
        assert_eq!(
            (t.width, t.height),
            (4, 4),
            "canvas shrinks back to the photo's tight content — the border must not \
             linger (and reappear in every export) once its fill is gone"
        );
        assert_eq!(px(&t, 0, 0), [0, 128, 0, 255], "photo content preserved");
    }

    #[test]
    fn remove_non_backing_layer_leaves_canvas_size_untouched() {
        // Deleting an ordinary (non-backing) layer must NOT trigger a resize —
        // only removing the bottom "Background" layer of a multi-layer doc does.
        let mut t = ImageHorseTool::new(24, 24);
        t.load_image_artboard(&solid(4, 4, [0, 128, 0, 255]), 4, 4, 10, 200, 200, 200, 255);
        let photo_id = t.layers[1].id;

        assert!(t.remove_layer(photo_id));

        assert_eq!(t.layer_count(), 1, "Photo removed, Background remains");
        assert_eq!((t.width, t.height), (24, 24), "canvas size untouched");
    }

    #[test]
    fn get_image_data_excluding_background_crops_to_the_photo() {
        // A 4×4 photo on a 2px artboard border → 8×8 doc, Background + Photo.
        let mut t = ImageHorseTool::new(8, 8);
        t.load_image_artboard(&solid(4, 4, [0, 128, 0, 255]), 4, 4, 2, 200, 200, 200, 255);

        // The full composite still includes the padded backing fill.
        let full = t.get_image_data();
        assert_eq!(
            &full[0..4],
            &[200, 200, 200, 255][..],
            "full composite includes backing"
        );

        // Excluding the backing crops down to just the 4×4 photo — not the
        // full 8×8 canvas with the fill zeroed out (which would still export
        // at the padded size, a black border baked in on formats without
        // alpha like JPEG).
        assert_eq!(t.export_width_excluding_background(), 4);
        assert_eq!(t.export_height_excluding_background(), 4);
        let excl = t.get_image_data_excluding_background();
        assert_eq!(excl.len(), 4 * 4 * 4, "cropped to the photo's own size");
        for px in excl.chunks_exact(4) {
            assert_eq!(px, [0, 128, 0, 255], "every pixel is the photo, no border");
        }
    }

    /// A clear `w`×`h` canvas with the import path's border around it.
    fn blank_canvas(w: u32, h: u32, pad: u32) -> ImageHorseTool {
        let mut t = ImageHorseTool::new(w, h);
        t.load_image(&vec![0u8; (w * h * 4) as usize]);
        t.set_artboard_border(pad, 0, 0, 0, 0);
        t.clear_history();
        t
    }

    fn exported(t: &ImageHorseTool) -> (u32, u32) {
        let cap = t.capture_composite_excluding_background();
        let dims = t.export_dims_excluding_background();
        assert_eq!((dims.width, dims.height), (cap.width, cap.height));
        assert_eq!(cap.rgba.len(), (cap.width * cap.height * 4) as usize);
        (cap.width, cap.height)
    }

    #[test]
    fn an_empty_canvas_exports_at_its_own_size_not_the_borders() {
        let mut t = blank_canvas(50, 40, 10);
        assert_eq!((t.width, t.height), (70, 60));
        assert_eq!(exported(&t), (50, 40));
        assert_eq!(t.export_bounds(), vec![10, 10, 50, 40]);
        // Changing the border moves the page; it does not grow it.
        t.set_artboard_border(20, 0, 0, 0, 0);
        assert_eq!(exported(&t), (50, 40));
        t.undo();
        assert_eq!(exported(&t), (50, 40), "undo finds the old page again");
    }

    #[test]
    fn an_empty_canvas_keeps_its_own_size_through_drawing_undo_resize_and_rotate() {
        let mut t = blank_canvas(50, 40, 10);
        t.add_shape_annotation(
            0, 20.0, 20.0, 40.0, 30.0, "#ff0000", 2.0, 0, 0, "#ff0000", "#ff0000", 0, 8, 0,
        );
        assert_ne!(
            exported(&t),
            (50, 40),
            "something drawn: its own box, as before"
        );
        t.undo();
        assert_eq!(exported(&t), (50, 40));
        t.resize_with_filter(140, 120, 3);
        assert_eq!(exported(&t), (100, 80));
        t.undo();
        assert_eq!(exported(&t), (50, 40));
        t.rotate_90_cw();
        assert_eq!(exported(&t), (40, 50));
    }

    #[test]
    fn a_new_document_forgets_the_last_ones_page() {
        let mut t = blank_canvas(50, 40, 10);
        t.load_image(&vec![0u8; 70 * 60 * 4]);
        assert_eq!(exported(&t), (70, 60));
    }

    #[test]
    fn get_image_data_excluding_background_is_a_noop_without_a_backing_layer() {
        // Single-layer (photo-only) doc: excluding "the backing" has nothing
        // to exclude, so both composites must match exactly.
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [10, 20, 30, 255]));
        assert_eq!(t.get_image_data(), t.get_image_data_excluding_background());
    }

    #[test]
    fn merge_down_combines_layers() {
        let mut t = ImageHorseTool::new(2, 2);
        t.load_image(&solid(2, 2, [255, 0, 0, 255]));
        let top = t.add_layer("top");
        let ti = t.active;
        t.layers[ti].buf.data = solid(2, 2, [0, 0, 255, 255]);
        assert!(t.merge_down(top));
        assert_eq!(t.layer_count(), 1);
        assert_eq!(px(&t, 0, 0), [0, 0, 255, 255]);
    }

    #[test]
    fn flatten_all_collapses_stack() {
        let mut t = ImageHorseTool::new(2, 2);
        t.load_image(&solid(2, 2, [255, 0, 0, 255]));
        t.add_layer("a");
        t.add_layer("b");
        assert_eq!(t.layer_count(), 3);
        t.flatten_all();
        assert_eq!(t.layer_count(), 1);
        assert_eq!(px(&t, 0, 0), [255, 0, 0, 255]);
    }

    #[test]
    fn move_layer_reorders() {
        let mut t = ImageHorseTool::new(2, 2);
        t.load_image(&solid(2, 2, [255, 0, 0, 255])); // bottom red
        let top = t.add_layer("top");
        let ti = t.active;
        t.layers[ti].buf.data = solid(2, 2, [0, 255, 0, 255]); // green on top
        assert_eq!(px(&t, 0, 0), [0, 255, 0, 255]);
        // Move green to the bottom → red now on top.
        t.move_layer(top, 0);
        assert_eq!(px(&t, 0, 0), [255, 0, 0, 255]);
    }
}

#[cfg(test)]
mod layer_persistence_tests {
    use super::*;

    fn solid(w: u32, h: u32, rgba: [u8; 4]) -> Vec<u8> {
        let mut v = Vec::with_capacity((w * h * 4) as usize);
        for _ in 0..(w * h) {
            v.extend_from_slice(&rgba);
        }
        v
    }

    fn px(tool: &ImageHorseTool, x: u32, y: u32) -> [u8; 4] {
        let data = tool.get_image_data();
        let i = ((y * tool.width + x) * 4) as usize;
        [data[i], data[i + 1], data[i + 2], data[i + 3]]
    }

    #[test]
    fn restore_rebuilds_stack_and_active() {
        let mut t = ImageHorseTool::new(2, 2);
        t.begin_layer_restore();
        let id0 = t.push_restored_layer(
            solid(2, 2, [10, 20, 30, 255]),
            2,
            2,
            "Background",
            true,
            1.0,
        );
        let id1 = t.push_restored_layer(solid(2, 2, [0, 0, 0, 0]), 2, 2, "Top", true, 0.5);
        t.finish_layer_restore(1);
        assert_eq!(t.layer_count(), 2);
        assert_eq!(t.active, 1);
        assert_ne!(id0, id1);
        // Top layer transparent → bottom color shows through.
        assert_eq!(px(&t, 0, 0), [10, 20, 30, 255]);
        // Per-layer PNG serialization is non-empty.
        assert!(!t.get_layer_png(0).is_empty());
        assert!(!t.get_layer_png(1).is_empty());
    }

    #[test]
    fn per_layer_annotation_serialization_is_isolated() {
        let mut t = ImageHorseTool::new(16, 16);
        t.load_image(&solid(16, 16, [0, 0, 0, 255]));
        // Shape on the base layer (active = 0).
        t.add_shape_annotation(
            0, 1.0, 1.0, 5.0, 5.0, "#ff0000", 2.0, 0, 0, "#000000", "#000000", 0, 0, 0,
        );
        // New empty top layer.
        t.add_layer("top");
        let s0 = t.get_layer_shape_annotations(0);
        let s1 = t.get_layer_shape_annotations(1);
        assert!(
            s0.contains("\"kind\":0"),
            "base layer should carry the shape: {s0}"
        );
        assert_eq!(s1, "[]", "top layer should have no shapes");
    }

    /// A layer mask is one byte per CANVAS pixel, so a resample has to carry it
    /// too. `render_layer` skips a mask whose length no longer matches the
    /// canvas, so before this was fixed a resize silently switched masking off
    /// — no crash, no warning, the layer just stopped being masked.
    #[test]
    fn resize_resamples_the_layer_mask_to_the_new_canvas() {
        let mut t = ImageHorseTool::new(20, 20);
        t.load_image(&solid(20, 20, [255, 255, 255, 255]));
        let id = t.layers[t.active].id;
        assert!(t.add_layer_mask(id));
        // Make the mask non-uniform so a real resample is observable.
        if let Some(m) = t.layers[t.active].mask.as_mut() {
            for (i, v) in m.iter_mut().enumerate() {
                *v = if i % 20 < 10 { 0 } else { 255 };
            }
        }

        t.resize_with_filter(10, 10, 1);

        let mask = t.layers[t.active]
            .mask
            .as_ref()
            .expect("mask must survive the resize"); // allow: rust-panic — test assertion, panicking IS the failure mode
        assert_eq!(
            mask.len(),
            10 * 10,
            "mask must match the new canvas or render_layer silently drops it"
        );
        // The left half was hidden and the right revealed; that must still hold.
        assert!(mask[0] < 64, "left edge still hidden, got {}", mask[0]);
        assert!(mask[9] > 192, "right edge still revealed, got {}", mask[9]);
    }

    /// Pen/polyline paths keep their vertices in `points`, which is a separate
    /// list from the bbox — scaling only the bbox would leave the drawn path
    /// behind.
    #[test]
    fn resize_scales_pen_path_points_not_just_the_bbox() {
        let mut t = ImageHorseTool::new(200, 200);
        t.load_image(&solid(200, 200, [255, 255, 255, 255]));
        t.add_shape_annotation(
            6, 20.0, 40.0, 60.0, 80.0, "#000000", 2.0, 0, 0, "#000000", "#000000", 0, 0, 0,
        );
        t.layers[t.active].shape_annotations[0].points = vec![(20.0, 40.0), (60.0, 80.0)];

        t.resize_with_filter(100, 100, 1);

        let pts = &t.layers[t.active].shape_annotations[0].points;
        assert_eq!(pts[0], (10.0, 20.0), "first vertex");
        assert_eq!(pts[1], (30.0, 40.0), "second vertex");
    }

    #[test]
    fn translate_active_layer_shifts_pixels_and_records_one_step() {
        let mut t = ImageHorseTool::new(4, 4);
        // Paint a single opaque red pixel at (1,1) on the background layer.
        {
            let buf = &mut t.layers[t.active].buf.data;
            let i = ((4 + 1) * 4) as usize;
            buf[i] = 255;
            buf[i + 3] = 255;
        }
        let undo_before = t.undo_count();
        t.translate_active_layer(1, 2); // → should land at (2,3)
        let buf = &t.layers[t.active].buf.data;
        let src = ((4 + 1) * 4) as usize;
        let dst = ((3 * 4 + 2) * 4) as usize;
        assert_eq!(buf[src + 3], 0, "original pixel cleared (now transparent)");
        assert_eq!(buf[dst], 255, "red moved to the shifted position");
        assert_eq!(buf[dst + 3], 255, "alpha moved with it");
        assert_eq!(
            t.undo_count(),
            undo_before + 1,
            "one Move Layer history step"
        );
    }

    #[test]
    fn crop_offsets_text_and_shape_annotations() {
        let mut t = ImageHorseTool::new(20, 20);
        t.load_image(&solid(20, 20, [10, 20, 30, 255]));
        t.add_text_annotation(
            "hi", 12.0, 255, 255, 255, false, 15, 12, 0.0, 0, 0, 0, 0, 0, 0, 0, 0, "",
        );
        t.add_shape_annotation(
            1, 5.0, 5.0, 8.0, 8.0, "#ff0000", 2.0, 0, 0, "#000000", "#000000", 0, 0, 0,
        );
        // Crop a 10x10 rect starting at (5,5) — annotations must shift by
        // (-5,-5) to stay anchored to the same photo content, matching the
        // Move tool / resize_canvas offset pattern.
        t.crop(5, 5, 10, 10);
        let layer = &t.layers[t.active];
        assert_eq!(
            layer.text_annotations[0].x, 10,
            "text.x follows the crop origin"
        );
        assert_eq!(
            layer.text_annotations[0].y, 7,
            "text.y follows the crop origin"
        );
        let shape = &layer.shape_annotations[0];
        assert_eq!(
            (shape.x0, shape.y0, shape.x1, shape.y1),
            (0.0, 0.0, 3.0, 3.0)
        );
    }

    #[test]
    fn translate_active_layer_zero_delta_is_a_noop() {
        let mut t = ImageHorseTool::new(4, 4);
        let undo_before = t.undo_count();
        t.set_move_preview(3, 3);
        t.translate_active_layer(0, 0); // clears preview, records nothing
        assert_eq!(t.undo_count(), undo_before, "zero move adds no history");
        assert!(t.move_preview.is_none(), "preview cleared");
    }

    #[test]
    fn paste_preview_renders_live_without_touching_the_layer_buffer() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [0, 0, 0, 255]));
        t.begin_paste_preview(&solid(2, 2, [255, 255, 255, 255]), 2, 2, 0, 0, 2, 2);
        // The stored layer buffer is untouched — get_image_data() recomposites
        // straight from `layers`, bypassing the preview entirely.
        assert_eq!(px(&t, 0, 0), [0, 0, 0, 255], "layer buffer not baked yet");
        // recomposite() is what JS calls before each blit — it overlays the
        // live preview onto composite_cache without touching `layers`.
        t.recomposite();
        let i = 0usize; // (0,0) in the flattened composite
        assert_eq!(
            &t.composite_cache[i..i + 4],
            &[255u8, 255, 255, 255][..],
            "recomposite() renders the pending placement"
        );
        assert_eq!(
            t.layers[t.active].buf.data[0..4],
            [0, 0, 0, 255],
            "layer buffer still untouched after recomposite"
        );
    }

    #[test]
    fn commit_paste_preview_bakes_active_layer_and_records_one_step() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [0, 0, 0, 255]));
        // Placement preview doesn't touch the layer buffer yet.
        t.begin_paste_preview(&solid(2, 2, [255, 255, 255, 255]), 2, 2, 0, 0, 2, 2);
        assert_eq!(
            px(&t, 0, 0),
            [0, 0, 0, 255],
            "preview is render-only, not baked"
        );
        let undo_before = t.undo_count();
        // Resize the placement to 4x4 (upscaling the 2x2 source) before commit.
        t.set_paste_preview_rect(0, 0, 4, 4);
        t.commit_paste_preview(0); // nearest, so the corners stay pure white
        assert_eq!(
            px(&t, 0, 0),
            [255, 255, 255, 255],
            "baked at the resized rect"
        );
        assert_eq!(px(&t, 3, 3), [255, 255, 255, 255]);
        assert_eq!(t.undo_count(), undo_before + 1, "one Paste history step");
        assert!(t.paste_preview.is_none(), "preview cleared after commit");
    }

    #[test]
    fn rotated_paste_preview_bakes_rotated_with_rotate_history_step() {
        let mut t = ImageHorseTool::new(30, 30);
        t.load_image(&solid(30, 30, [0, 0, 0, 255]));
        // A 16×10 white bar centered on the canvas (10 = PASTE_MIN_SIZE).
        t.begin_paste_preview(&solid(16, 10, [255, 255, 255, 255]), 16, 10, 7, 10, 16, 10);
        t.set_paste_preview_rotation(std::f32::consts::FRAC_PI_2);
        t.recomposite();
        let undo_before = t.undo_count();
        // Nearest: crisp edges.
        t.commit_paste_preview(0);
        // Rotated 90° about (15,15) the bar spans x 10..20, y 7..23.
        assert_eq!(
            px(&t, 15, 8),
            [255, 255, 255, 255],
            "vertical span after rotate"
        );
        assert_eq!(px(&t, 15, 21), [255, 255, 255, 255]);
        assert_eq!(px(&t, 8, 15), [0, 0, 0, 255], "old horizontal ends gone");
        assert_eq!(px(&t, 21, 15), [0, 0, 0, 255]);
        assert_eq!(t.undo_count(), undo_before + 2, "Paste + Rotate Layer");
    }

    #[test]
    fn full_turn_rotation_snaps_back_to_axis_aligned() {
        let mut t = ImageHorseTool::new(4, 4);
        t.begin_paste_preview(&solid(2, 2, [255, 255, 255, 255]), 2, 2, 0, 0, 2, 2);
        t.set_paste_preview_rotation(std::f32::consts::TAU);
        assert_eq!(t.paste_preview.as_ref().map(|p| p.rotation), Some(0.0));
        t.set_paste_preview_rotation(f32::NAN);
        assert_eq!(
            t.paste_preview.as_ref().map(|p| p.rotation),
            Some(0.0),
            "NaN ignored"
        );
    }

    #[test]
    fn cancel_paste_preview_discards_without_history() {
        let mut t = ImageHorseTool::new(4, 4);
        t.load_image(&solid(4, 4, [0, 0, 0, 255]));
        t.begin_paste_preview(&solid(2, 2, [255, 255, 255, 255]), 2, 2, 0, 0, 2, 2);
        let undo_before = t.undo_count();
        t.cancel_paste_preview();
        assert!(t.paste_preview.is_none());
        assert_eq!(t.undo_count(), undo_before, "cancel adds no history");
        assert_eq!(px(&t, 0, 0), [0, 0, 0, 255], "layer buffer untouched");
    }

    // 20x20 so a shrunk dest rect (10x10) stays above `PASTE_MIN_SIZE` (10)
    // while still leaving pixels outside it to prove the original isn't
    // doubled/left stale there.
    #[test]
    fn layer_resize_preview_hides_original_without_touching_the_buffer() {
        let mut t = ImageHorseTool::new(20, 20);
        t.load_image(&solid(20, 20, [10, 20, 30, 255]));
        t.begin_layer_resize_preview();
        assert_eq!(
            px(&t, 0, 0),
            [10, 20, 30, 255],
            "layer buffer untouched before recomposite"
        );
        t.set_paste_preview_rect(0, 0, 10, 10);
        t.recomposite();
        // Check `composite_cache` directly (what `recomposite` actually
        // renders) — `get_image_data()`/`px()` recomposite straight from
        // `layers`, bypassing `paste_preview` entirely, so they'd show the
        // stored (untouched) buffer either way and couldn't catch a doubling
        // bug here.
        assert_eq!(
            &t.composite_cache[0..4],
            &[10u8, 20, 30, 255][..],
            "preview itself renders inside the shrunk rect"
        );
        let corner = ((19 * 20 + 19) * 4) as usize;
        assert_eq!(
            &t.composite_cache[corner..corner + 4],
            &[0u8, 0, 0, 0][..],
            "original hidden (not doubled) outside the shrunk preview rect"
        );
        assert_eq!(
            t.layers[t.active].buf.data[0..4],
            [10, 20, 30, 255],
            "layer buffer still untouched after recomposite"
        );
    }

    #[test]
    fn commit_layer_resize_preview_replaces_buffer_and_records_one_step() {
        let mut t = ImageHorseTool::new(20, 20);
        t.load_image(&solid(20, 20, [10, 20, 30, 255]));
        t.begin_layer_resize_preview();
        let undo_before = t.undo_count();
        // Shrink the layer's own content down to the top-left 10x10 quadrant.
        t.set_paste_preview_rect(0, 0, 10, 10);
        t.commit_paste_preview(0); // nearest
        assert_eq!(
            px(&t, 0, 0),
            [10, 20, 30, 255],
            "content kept in the shrunk rect"
        );
        assert_eq!(
            px(&t, 19, 19),
            [0, 0, 0, 0],
            "rest of the layer is now transparent, not the stale original"
        );
        assert_eq!(
            t.undo_count(),
            undo_before + 1,
            "one Resize Layer history step"
        );
        assert!(t.paste_preview.is_none(), "preview cleared after commit");
    }

    #[test]
    fn cancel_layer_resize_preview_leaves_original_content_intact() {
        let mut t = ImageHorseTool::new(20, 20);
        t.load_image(&solid(20, 20, [10, 20, 30, 255]));
        t.begin_layer_resize_preview();
        t.set_paste_preview_rect(0, 0, 10, 10);
        t.cancel_paste_preview();
        assert!(t.paste_preview.is_none());
        assert_eq!(
            px(&t, 19, 19),
            [10, 20, 30, 255],
            "cancel restores the original full-size content (buffer was never touched)"
        );
    }

    #[test]
    fn set_paste_preview_rect_is_noop_without_begin() {
        let mut t = ImageHorseTool::new(4, 4);
        assert!(!t.has_paste_preview());
        t.set_paste_preview_rect(1, 1, 3, 3); // no preview to update — safe no-op
        assert!(!t.has_paste_preview());
    }

    // v8.37 — the box must hug the CONTENT, and the caller must be told where
    // that is. The old seeding gave three different answers at open (engine:
    // full canvas; JS overlay: 8%-inset cosmetic rect; content: neither), and
    // a 2 px handle nudge snapped the layer 26 px inward per edge on a
    // 420×320 doc because the first set_paste_preview_rect was the first time
    // the engine heard the overlay's rect.
    #[test]
    fn layer_resize_preview_seeds_at_content_bounds_and_returns_them() {
        let mut t = ImageHorseTool::new(20, 20);
        // Transparent buffer with an opaque 6×4 block at (3, 5).
        let mut px_data = solid(20, 20, [0, 0, 0, 0]);
        for y in 5..9 {
            for x in 3..9 {
                let o = (y * 20 + x) * 4;
                px_data[o..o + 4].copy_from_slice(&[200, 100, 50, 255]);
            }
        }
        t.load_image(&px_data);
        let rect = t.begin_layer_resize_preview();
        assert_eq!(rect, vec![3, 5, 6, 4], "returned rect = content bounds");
        let p = t.paste_preview.as_ref().unwrap(); // allow: rust-panic
        assert_eq!(
            (p.dest_x, p.dest_y, p.dest_w, p.dest_h),
            (3, 5, 6, 4),
            "engine preview rect = the SAME rect the caller was told"
        );
        assert_eq!(
            (p.src_w, p.src_h),
            (6, 4),
            "snapshot is the cropped content, not the padded buffer"
        );
        assert_eq!(
            &p.pixels[0..4],
            &[200, 100, 50, 255],
            "snapshot starts at the content's own top-left pixel"
        );
        // Commit at a moved rect: content lands there, everywhere else clear.
        t.set_paste_preview_rect(10, 10, 6, 4);
        t.commit_paste_preview(0);
        assert_eq!(px(&t, 10, 10), [200, 100, 50, 255], "content at new rect");
        assert_eq!(px(&t, 3, 5), [0, 0, 0, 0], "old location cleared");
    }

    #[test]
    fn active_layer_content_bounds_is_the_pixel_box_or_empty() {
        let mut t = ImageHorseTool::new(20, 20);
        let mut px_data = solid(20, 20, [0, 0, 0, 0]);
        for y in 5..9 {
            for x in 3..9 {
                let o = (y * 20 + x) * 4;
                px_data[o..o + 4].copy_from_slice(&[200, 100, 50, 255]);
            }
        }
        t.load_image(&px_data);
        assert_eq!(t.active_layer_content_bounds(), vec![3, 5, 6, 4]);
        // A clear layer has no pixel box: empty, NOT the whole document —
        // the Perspective tool must not warp transparency on a text layer.
        t.load_image(&solid(20, 20, [0, 0, 0, 0]));
        assert_eq!(t.active_layer_content_bounds(), Vec::<u32>::new());
    }

    #[test]
    fn layer_resize_preview_noops_on_a_fully_transparent_layer() {
        let mut t = ImageHorseTool::new(8, 8);
        t.load_image(&solid(8, 8, [0, 0, 0, 0]));
        assert_eq!(t.begin_layer_resize_preview(), Vec::<i32>::new());
        assert!(!t.has_paste_preview(), "nothing to resize — no preview");
    }

    #[test]
    fn a_text_restored_into_a_history_snapshot_keeps_its_box() {
        // 33a: snapshot re-injection used to take only 19 fields and drop the
        // box, the quad, the shadow and the outline, so the first undo after
        // an archive resume put a wrapped text back on one line.
        let mut t = ImageHorseTool::new(400, 200);
        t.load_image(&vec![255u8; 400 * 200 * 4]);
        t.add_layer("b");
        t.set_text_restore_target(1, 0);
        let quad = [0.0, 0.0, 1.0, 0.05, 0.95, 1.0, 0.02, 0.97];
        let id = t.restore_text_annotation(
            "One two three four five six",
            20.0,
            0,
            0,
            0,
            false,
            10,
            10,
            0.0,
            0,
            255,
            255,
            255,
            255,
            8,
            8,
            0,
            true,
            false,
            0,
            0,
            0,
            128,
            2,
            2,
            3,
            "",
            120,
            90,
            &quad,
            2,
            255,
            0,
            0,
            255,
            0,
            0,
            0,
            0,
            0,
            0, // no box border (v17)
            None,
        );
        assert_ne!(id, 0);
        let snap = &t.hist.undo_stack[0];
        let a = &snap.layers[snap.active].text_annotations[0];
        assert_eq!((a.wrap_width, a.box_height), (120, 90));
        assert!(!crate::perspective::is_identity(&a.perspective));
        assert!(a.shadow_box && a.stroke.is_on());
        // A snapshot that doesn't exist takes nothing.
        t.set_text_restore_target(2, 5);
        assert_eq!(
            t.restore_text_annotation(
                "x",
                20.0,
                0,
                0,
                0,
                false,
                0,
                0,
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
                0,
                0,
                &[],
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0, // no box border (v17)
                None,
            ),
            0
        );
    }

    #[test]
    fn restore_text_annotation_attaches_to_active_layer() {
        let mut t = ImageHorseTool::new(32, 32);
        t.begin_layer_restore();
        t.push_restored_layer(solid(32, 32, [255, 255, 255, 255]), 32, 32, "bg", true, 1.0);
        t.restore_text_annotation(
            "hi",
            16.0,
            0,
            0,
            0,
            false,
            2,
            2,
            0.0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            // shadow params (box, text, r, g, b, a, dx, dy, blur)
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
            // font_id, then the box axes and the quad (ADR-060). An empty
            // slice is the "no quad recorded" case every pre-v8.81 archive
            // hits.
            0,
            0,
            &[],
            // No outline: the stroke width, then its RGBA.
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0, // no box border (v17)
            None,
        );
        t.finish_layer_restore(0);
        let json = t.get_layer_text_annotations(0);
        assert!(json.contains("\"text\":\"hi\""), "got {json}");
        // No history pushed by the restore path.
        assert_eq!(t.undo_count(), 0);
    }

    // ── ADR-031: export quality rides the Snapshot ──────────────────────────
    //
    // The bug these pin: a quality-only Apply pushed a "Compress" step, but
    // snap() captures pixels and a quality-only apply changes none, so undo
    // consumed a step and reversed nothing.

    #[test]
    fn export_quality_defaults_to_the_ui_default() {
        // Two defaults that disagree would show one value and hold another.
        let t = ImageHorseTool::new(8, 8);
        assert_eq!(
            t.export_quality(),
            75,
            "must match useToolStore quality: 75"
        );
    }

    #[test]
    fn undo_restores_the_previous_export_quality() {
        let mut t = ImageHorseTool::new(8, 8);
        assert_eq!(t.export_quality(), 75);

        t.push_compress_marker(40);
        assert_eq!(t.export_quality(), 40, "apply takes effect");

        t.undo();
        assert_eq!(t.export_quality(), 75, "undo returns the OUTGOING quality");
    }

    #[test]
    fn redo_restores_the_applied_export_quality() {
        let mut t = ImageHorseTool::new(8, 8);
        t.push_compress_marker(40);
        t.undo();
        assert_eq!(t.export_quality(), 75);

        t.redo();
        assert_eq!(t.export_quality(), 40, "redo puts the applied value back");
    }

    #[test]
    fn a_quality_only_apply_is_exactly_one_history_step() {
        // Not zero (the change would be unundoable) and not two (one Apply is
        // one step the user can reason about).
        let mut t = ImageHorseTool::new(8, 8);
        let before = t.undo_count();
        t.push_compress_marker(40);
        assert_eq!(t.undo_count(), before + 1);
    }

    #[test]
    fn dragging_the_slider_records_no_history() {
        // The live drag goes through set_export_quality; only Apply records.
        // Otherwise one drag would be dozens of undo steps.
        let mut t = ImageHorseTool::new(8, 8);
        let before = t.undo_count();
        for q in [10u8, 20, 30, 40, 50] {
            t.set_export_quality(q);
        }
        assert_eq!(t.export_quality(), 50, "the drag still takes effect");
        assert_eq!(t.undo_count(), before, "but records nothing");
    }

    #[test]
    fn out_of_range_quality_is_clamped_not_panicking() {
        // This crosses the wasm boundary; a panic there is unrecoverable.
        let mut t = ImageHorseTool::new(8, 8);
        t.set_export_quality(0);
        assert_eq!(t.export_quality(), 1);
        t.set_export_quality(255);
        assert_eq!(t.export_quality(), 100);
        t.push_compress_marker(0);
        assert_eq!(t.export_quality(), 1);
    }

    #[test]
    fn a_pixel_edit_also_carries_the_quality_live_at_the_time() {
        // Every snapshot captures it, not just compress ones — so undoing a
        // brush stroke restores the quality that was live when it was made.
        let mut t = ImageHorseTool::new(8, 8);
        t.push_compress_marker(30);
        assert_eq!(t.export_quality(), 30);

        t.adjust_brightness(0.1); // any snapping pixel edit
        t.set_export_quality(90); // a later drag, never applied
        t.undo(); // undoes the brightness step
        assert_eq!(
            t.export_quality(),
            30,
            "the snapshot's quality wins over an unapplied drag"
        );
    }

    #[test]
    fn committing_quality_without_applying_is_one_undoable_step() {
        // The slider's pointer-up path: a quality change is undoable on its
        // own, without applying compression.
        let mut t = ImageHorseTool::new(8, 8);
        let before = t.undo_count();
        t.commit_export_quality(40);
        assert_eq!(t.undo_count(), before + 1, "exactly one step");
        assert_eq!(t.export_quality(), 40);
        t.undo();
        assert_eq!(t.export_quality(), 75, "undo returns the outgoing value");
        t.redo();
        assert_eq!(t.export_quality(), 40);
    }

    #[test]
    fn a_commit_that_changes_nothing_records_nothing() {
        // Pointer-up fires even when the handle never moved. A history full of
        // steps that change nothing is the same defect ADR-031 removed, at the
        // other end.
        let mut t = ImageHorseTool::new(8, 8);
        let before = t.undo_count();
        t.commit_export_quality(75); // already 75
        assert_eq!(t.undo_count(), before, "no-op records no step");
        t.commit_export_quality(40);
        t.commit_export_quality(40); // same again
        assert_eq!(t.undo_count(), before + 1, "still just the one real change");
    }

    #[test]
    fn each_slider_release_is_its_own_step() {
        // Three drags, three steps, walking back one at a time.
        let mut t = ImageHorseTool::new(8, 8);
        t.commit_export_quality(60);
        t.commit_export_quality(45);
        t.commit_export_quality(30);
        assert_eq!(t.export_quality(), 30);
        t.undo();
        assert_eq!(t.export_quality(), 45);
        t.undo();
        assert_eq!(t.export_quality(), 60);
        t.undo();
        assert_eq!(t.export_quality(), 75);
    }
}

#[cfg(test)]
mod web_perf_tests {
    use super::*;

    /// `web_perf_metrics` with no pending change, so `projected_bytes ==
    /// cur_bytes` and the score is purely "current bytes against the budget for
    /// new_w × new_h".
    fn budget_used(cur_w: u32, cur_h: u32, cur_bytes: f64) -> f64 {
        let out = web_perf_metrics(cur_w, cur_h, cur_bytes, cur_bytes, cur_w, cur_h, 100, 1, 1);
        out[0]
    }

    #[test]
    fn budget_is_pixels_over_six() {
        // 2000×1333 → 2,666,000 px / 6 = 444,333 B. At exactly that size the
        // score is 100 — at budget, which clears the audit.
        assert!((web_image_budget(2000, 1333) - 444_333.0).abs() < 1.0);
        let used = budget_used(2000, 1333, 444_333.0);
        assert!((used - 100.0).abs() < 0.01, "at budget is 100%, got {used}");
    }

    #[test]
    fn small_clean_photo_is_well_under_budget() {
        // The measured q60 JPEG from the Auto Compress bug: 1600×1200 at
        // 32,950 B is 0.017 B/px against a 1/6 budget — 14% used. The old
        // fabricated curve called this ~90 on a 0–100 scale, which read as
        // "nearly perfect" and said nothing about whether it passes.
        let used = budget_used(1600, 1200, 32_950.0);
        assert!(
            used < 20.0,
            "a q60 1600×1200 should be a small fraction of budget, got {used}"
        );
    }

    #[test]
    fn large_heavy_photo_is_over_budget_and_says_by_how_much() {
        // 24 MP at 10 MB is 0.417 B/px. This is the case the old model scored
        // ~50 — middling, indistinguishable from "fine". It should read as
        // clearly failed, with a number attached.
        let used = budget_used(6000, 4000, 10_000_000.0);
        assert!(
            used > 200.0,
            "10 MB at 24 MP is over twice the budget, got {used}"
        );
        // And the number is the real ratio, not a curve output: budget is 4 MB,
        // so 10 MB is 2.5×.
        assert!(
            (used - 250.0).abs() < 0.01,
            "expected 250% of budget, got {used}"
        );
    }

    #[test]
    fn unknown_size_scores_zero_rather_than_a_good_number() {
        // A photo whose byte size is not known yet must not read as optimized.
        assert_eq!(budget_used(1600, 1200, 0.0), 0.0);
    }

    #[test]
    fn budget_clamps_but_never_below_the_minimum_savings_threshold() {
        // Lighthouse does not list an image saving fewer bytes than 4096.
        assert!(web_image_budget(1, 1) >= 4096.0);
        assert!(web_image_budget(64, 64) >= 4096.0);
        // And the top is bounded so a huge image cannot run the loop for minutes.
        assert_eq!(web_image_budget(40_000, 30_000), 1024.0 * 1024.0);
    }

    #[test]
    fn a_downscale_alone_does_not_improve_the_ratio() {
        // Quartering the pixels quarters the projected bytes AND quarters the
        // budget, so the ratio is unchanged — 62.5% either way.
        //
        // This is the most useful thing the real rule says, and it is the
        // opposite of what the panel taught. "Resize it smaller" does NOT fix a
        // photo that is simply too dense for its dimensions: it moves the
        // target and the file by the same factor. What fixes it is lowering the
        // quality or moving to a next-gen format, because those change the BYTES
        // without changing the budget.
        let half = web_perf_metrics(1600, 1200, 200_000.0, 400_000.0, 800, 600, 100, 1, 1)[0];
        let full = web_perf_metrics(1600, 1200, 200_000.0, 400_000.0, 1600, 1200, 100, 1, 1)[0];
        assert!((half - full).abs() < 0.01, "{half} vs {full}");
        assert!((full - 62.5).abs() < 0.01, "expected 62.5%, got {full}");
    }

    #[test]
    fn lowering_quality_improves_the_ratio() {
        // The lever that actually works: same pixels, q100 → q50. `quality`
        // is RELATIVE to the source quality here, so passing 50 against a file
        // already at 100 halves the projected bytes and halves the budget used.
        let high = web_perf_metrics(1600, 1200, 200_000.0, 400_000.0, 1600, 1200, 100, 1, 1)[0];
        let low = web_perf_metrics(1600, 1200, 200_000.0, 400_000.0, 1600, 1200, 50, 1, 1)[0];
        assert!(low < high, "q50 should beat q100: {low} vs {high}");
        assert!((low - 31.25).abs() < 0.01, "expected 31.25%, got {low}");
    }

    #[test]
    fn a_next_gen_format_lowers_the_projection() {
        // Same pixels, JPEG → WebP at the same quality. `format_weight` is
        // 1.0 for JPEG and 0.8 for WebP, so the projection drops 20%.
        let jpeg = web_perf_metrics(2000, 1333, 500_000.0, 900_000.0, 2000, 1333, 100, 1, 1)[0];
        let webp = web_perf_metrics(2000, 1333, 500_000.0, 900_000.0, 2000, 1333, 100, 1, 2)[0];
        assert!(webp < jpeg, "WebP should project smaller: {webp} vs {jpeg}");
        assert!((jpeg - webp - jpeg * 0.2).abs() < 0.01);
    }
}

#[cfg(test)]
mod web_perf_score_legacy_tests {
    // The old model is back only as the Beta fallback (ih_web_budget off).
    // It had no tests on master; these pin what the app relies on: a 0..100
    // score that falls as the file gets heavier.
    use super::web_perf_metrics_score;

    fn score(bytes: f64) -> f64 {
        web_perf_metrics_score(1600, 1200, bytes, bytes, 1600, 1200, 100, 1, 1)[0]
    }

    #[test]
    fn a_heavier_file_scores_lower() {
        assert!(score(30_000.0) > score(500_000.0));
        assert!(score(500_000.0) > score(5_000_000.0));
    }

    #[test]
    fn the_score_stays_in_range() {
        for b in [1_000.0, 100_000.0, 10_000_000.0] {
            let s = score(b);
            assert!((0.0..=100.0).contains(&s), "{b} B scored {s}");
        }
    }
}

#[cfg(test)]
mod resize_pixels_filter_tests {
    use super::*;

    fn gradient(w: u32, h: u32) -> Vec<u8> {
        let mut v = Vec::with_capacity((w * h * 4) as usize);
        for y in 0..h {
            for x in 0..w {
                v.extend_from_slice(&[
                    (x * 7 % 256) as u8,
                    (y * 13 % 256) as u8,
                    ((x ^ y) % 256) as u8,
                    255,
                ]);
            }
        }
        v
    }

    /// The stateless export must produce exactly the pixels the document
    /// resize produces for an opaque, borderless image — that equality is
    /// what makes the panel's measured size the size Apply writes.
    #[test]
    fn matches_resize_with_filter_for_every_kernel() {
        let (w, h, nw, nh) = (64u32, 48u32, 37u32, 29u32);
        let src = gradient(w, h);
        for filter in [0u8, 1, 2, 3] {
            let mut t = ImageHorseTool::new(w, h);
            t.load_image(&src);
            t.resize_with_filter(nw, nh, filter);
            let doc = t.get_image_data();
            let stateless = resize_pixels_filter(&src, w, h, nw, nh, filter);
            assert_eq!(
                stateless.len(),
                (nw * nh * 4) as usize,
                "filter {filter}: length"
            );
            assert_eq!(
                stateless, doc,
                "filter {filter}: pixels differ from resize_with_filter"
            );
        }
    }

    #[test]
    fn degenerate_input_is_empty_not_a_panic() {
        assert!(resize_pixels_filter(&[], 0, 0, 10, 10, 3).is_empty());
        assert!(resize_pixels_filter(&[0; 16], 2, 2, 0, 5, 3).is_empty());
        assert!(
            resize_pixels_filter(&[0; 8], 2, 2, 4, 4, 3).is_empty(),
            "short buffer"
        );
    }
}

/// The engine text an op-log `TextParams` describes, id included. The one
/// conversion: the op-log resume (`oplog_restore_into_engine`) and the undo
/// steps `capture_state` rebuilds from the log (ADR-112) both use it, so the
/// two can't disagree about a field.
#[cfg(feature = "tiles")]
pub(crate) fn text_from_params(t: &crate::ops::TextParams) -> crate::annotations::TextAnnotation {
    build_text_annotation(
        t.id,
        &t.text,
        t.wrap_width,
        t.box_height,
        t.perspective,
        t.font_size,
        t.r,
        t.g,
        t.b,
        t.bold,
        t.x,
        t.y,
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
    )
}
