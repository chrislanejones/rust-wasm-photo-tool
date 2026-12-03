// src/filters.rs

// Brightness / contrast are SIMD128-accelerated (with a bit-/visually-identical
// scalar fallback) in `simd_color`; these are thin delegators so existing call
// sites (`filters::adjust_brightness` / `adjust_contrast`) are unchanged.
pub fn adjust_brightness(data: &mut [u8], delta: f64) {
    crate::simd::color::adjust_brightness(data, delta);
}

pub fn adjust_contrast(data: &mut [u8], factor: f64) {
    crate::simd::color::adjust_contrast(data, factor);
}

pub fn adjust_saturation(data: &mut [u8], factor: f64) {
    crate::simd::color::adjust_saturation(data, factor);
}

pub fn adjust_shadows(data: &mut [u8], amount: f64) {
    crate::simd::color::adjust_shadows(data, amount);
}

pub fn adjust_highlights(data: &mut [u8], amount: f64) {
    crate::simd::color::adjust_highlights(data, amount);
}

/// Unsharp-mask sharpen over the WHOLE buffer (not a brush region): blur a
/// copy with a small fixed-radius Gaussian (reusing the existing separable
/// `simd::blur` passes — no second blur implementation), then combine
/// `orig + amount * (orig - blurred)` per RGB channel (alpha untouched).
/// `amount` 0 = identity; the caller clamps to a sane UI range.
///
/// One-shot (slider-commit) call, not a per-frame hot path: the two
/// full-buffer scratch `Vec`s are unavoidable here (`blur_horizontal`/
/// `blur_vertical` need input/output buffers distinct from `data`, same as
/// `gaussian_blur_region`'s scratch buffers) but are allocated once per call,
/// not per pixel.
pub fn sharpen(data: &mut [u8], width: u32, height: u32, amount: f64) {
    const RADIUS: u32 = 2;
    let len = data.len();
    if len == 0 {
        return;
    }
    let kernel = build_gaussian_kernel(RADIUS);
    let kr = RADIUS as i32;
    let w = width as usize;
    let h = height as usize;

    let mut h_pass = vec![0u8; len];
    let mut blurred = vec![0u8; len];
    crate::simd::blur::blur_horizontal(data, &mut h_pass, w, h, kr, &kernel);
    crate::simd::blur::blur_vertical(&h_pass, &mut blurred, w, h, kr, &kernel);
    crate::simd::color::unsharp_combine(data, &blurred, amount);
}

/// The engine's Gaussian kernel for `radius`, handed to JS so a checker does not
/// have to PORT it — which turns out to be impossible to do exactly.
///
/// ⚠️ THIS EXISTS BECAUSE A PORT CANNOT BE BIT-EXACT. `build_gaussian_kernel`
/// computes `f32::exp`, and JavaScript has no f32 arithmetic at all: the closest
/// it can do is `Math.fround(Math.exp(x))`, which is the CORRECTLY-ROUNDED f64
/// result, while `f32::exp` is a different function with its own error bound.
/// They agree on most inputs and not on all — measured 2026-09-09 against the
/// live engine, a fround-emulated port matched at radius 1 and drifted by 1 LSB
/// on 4 bytes per megapixel at radius 30, growing with the kernel length.
///
/// The kernel is an INPUT to the blur, not the thing under test. Sharing it
/// removes an unrelated source of divergence and leaves `blurReference.ts` and
/// the WGSL shader comparing the arithmetic they actually implement — which
/// `Math.fround` CAN emulate exactly, because add and multiply are correctly
/// rounded in both languages.
///
/// Read-only and allocation-light (61 f32s at the radius-30 ceiling).
#[wasm_bindgen::prelude::wasm_bindgen]
pub fn gaussian_kernel(radius: u32) -> Vec<f32> {
    build_gaussian_kernel(radius.clamp(1, 30))
}

/// Build a 1D Gaussian kernel of the given radius.
/// Kernel size = 2*radius + 1.
pub fn build_gaussian_kernel(radius: u32) -> Vec<f32> {
    let r = radius as i32;
    let sigma = (radius as f32).max(1.0) / 2.0;
    let two_sigma_sq = 2.0 * sigma * sigma;
    let mut kernel = Vec::with_capacity((2 * r + 1) as usize);
    let mut sum = 0.0_f32;

    for i in -r..=r {
        let val = (-(i * i) as f32 / two_sigma_sq).exp();
        kernel.push(val);
        sum += val;
    }

    // Normalize
    for v in kernel.iter_mut() {
        *v /= sum;
    }

    kernel
}

/// Apply a Gaussian blur to a circular region of the image buffer.
/// `cx`, `cy`: center of the blur brush in pixel coords
/// `brush_radius`: radius of the circular area to blur
/// `intensity`: blur kernel radius (higher = more blurry, 1..20)
///
/// Two-pass separable Gaussian: horizontal then vertical.
/// Only processes pixels within the circular brush area for performance.
pub fn gaussian_blur_region(
    data: &mut [u8],
    width: u32,
    height: u32,
    cx: f64,
    cy: f64,
    brush_radius: f64,
    intensity: u32,
    scratch_a: &mut Vec<u8>,
    scratch_b: &mut Vec<u8>,
    kernel: &[f32],
) {
    let w = width as i32;
    let h = height as i32;
    let kr = intensity.clamp(1, 30) as i32;

    // Bounding box of the brush circle
    let min_x = ((cx - brush_radius).floor() as i32).max(0);
    let max_x = ((cx + brush_radius).ceil() as i32).min(w - 1);
    let min_y = ((cy - brush_radius).floor() as i32).max(0);
    let max_y = ((cy + brush_radius).ceil() as i32).min(h - 1);

    // Wholly off the canvas: checked while these can still be negative.
    if min_x > max_x || min_y > max_y {
        return;
    }
    let bw = (max_x - min_x + 1) as usize;
    let bh = (max_y - min_y + 1) as usize;

    // Reuse caller-supplied scratch buffers — grow if needed, never reallocate on shrink.
    let needed = bw * bh * 4;
    scratch_a.resize(needed, 0);
    scratch_b.resize(needed, 0);
    let region = &mut scratch_a[..needed];
    for ry in 0..bh {
        let sy = min_y + ry as i32;
        for rx in 0..bw {
            let sx = min_x + rx as i32;
            let si = ((sy * w + sx) * 4) as usize;
            let di = (ry * bw + rx) * 4;
            region[di..di + 4].copy_from_slice(&data[si..si + 4]);
        }
    }

    // Any transparency under the dab (a photo's 10 px margin, paint on its own
    // layer, a cut-out) → blur in PREMULTIPLIED alpha. Blurring straight RGBA
    // averages a transparent pixel's (0,0,0) in as black and leaves a dark
    // brown fringe (P0 12-03-2026). An all-opaque region — nearly every dab on
    // a photo — keeps the SIMD path below, byte for byte.
    if region.chunks_exact(4).any(|px| px[3] != 255) {
        blur_premultiplied(region, bw, bh, kr, kernel);
    } else {
        // Pass 1: Horizontal blur region → h_pass. Pass 2: vertical h_pass → region.
        // Both passes are SIMD128-accelerated on wasm (one f32x4 multiply-add per RGBA
        // pixel) with a bit-identical scalar fallback on other targets. See simd_blur.
        let h_pass = &mut scratch_b[..needed];
        crate::simd::blur::blur_horizontal(region, h_pass, bw, bh, kr, kernel);
        crate::simd::blur::blur_vertical(h_pass, region, bw, bh, kr, kernel);
    }

    // Write back only pixels inside the circular brush
    let br_sq = brush_radius * brush_radius;
    for ry in 0..bh {
        let py = min_y + ry as i32;
        for rx in 0..bw {
            let px = min_x + rx as i32;
            let dx = px as f64 - cx;
            let dy = py as f64 - cy;
            if dx * dx + dy * dy > br_sq {
                continue;
            }
            let si = (ry * bw + rx) * 4;
            let di = ((py * w + px) * 4) as usize;
            data[di..di + 4].copy_from_slice(&region[si..si + 4]);
        }
    }
}

/// The two-pass Gaussian of [`gaussian_blur_region`], in premultiplied alpha:
/// color is weighted by alpha before it is summed and divided back out after,
/// so a transparent neighbor adds no color, only lowers alpha. Same kernel,
/// same clamp-to-region edge rule as the SIMD passes. Kept in f32 between the
/// passes so low-alpha pixels don't lose their color to rounding. Runs only
/// for dabs that reach transparency, so its two buffers are per dab there and
/// never on the all-opaque path.
fn blur_premultiplied(region: &mut [u8], bw: usize, bh: usize, kr: i32, kernel: &[f32]) {
    let n = bw * bh;
    let mut pre = vec![[0.0f32; 4]; n];
    for (p, px) in pre.iter_mut().zip(region.chunks_exact(4)) {
        let a = px[3] as f32 / 255.0;
        *p = [
            px[0] as f32 * a,
            px[1] as f32 * a,
            px[2] as f32 * a,
            px[3] as f32,
        ];
    }
    let mut h = vec![[0.0f32; 4]; n];
    for ry in 0..bh {
        for rx in 0..bw {
            let mut s = [0.0f32; 4];
            for ki in -kr..=kr {
                let sx = (rx as i32 + ki).clamp(0, bw as i32 - 1) as usize;
                let w = kernel[(ki + kr) as usize];
                let p = pre[ry * bw + sx];
                for k in 0..4 {
                    s[k] += p[k] * w;
                }
            }
            h[ry * bw + rx] = s;
        }
    }
    for ry in 0..bh {
        for rx in 0..bw {
            let mut s = [0.0f32; 4];
            for ki in -kr..=kr {
                let sy = (ry as i32 + ki).clamp(0, bh as i32 - 1) as usize;
                let w = kernel[(ki + kr) as usize];
                let p = h[sy * bw + rx];
                for k in 0..4 {
                    s[k] += p[k] * w;
                }
            }
            let di = (ry * bw + rx) * 4;
            let a = s[3].round().clamp(0.0, 255.0);
            region[di + 3] = a as u8;
            if a < 0.5 {
                region[di..di + 3].fill(0);
                continue;
            }
            // Un-premultiply by the UNROUNDED alpha the color was weighted with.
            let inv = 255.0 / s[3].max(1e-3);
            for k in 0..3 {
                region[di + k] = (s[k] * inv).round().clamp(0.0, 255.0) as u8;
            }
        }
    }
}

/// The alpha-weighted mean color of one cell: Σ(c·a) / Σa per channel, so a
/// transparent pixel adds no color at all. `[0, 0, 0]` for a fully
/// transparent cell. Scalar on purpose: only cells that straddle transparency
/// get here, so the SIMD sum stays the hot path for photos.
fn alpha_weighted_cell_rgb(data: &[u8], w: usize, cell: (i32, i32, i32, i32)) -> [u8; 3] {
    let (x0, y0, x1, y1) = cell;
    let mut acc = [0u64; 3];
    let mut wsum = 0u64;
    for y in y0 as usize..=y1 as usize {
        for x in x0 as usize..=x1 as usize {
            let i = (y * w + x) * 4;
            let a = data[i + 3] as u64;
            for (k, s) in acc.iter_mut().enumerate() {
                *s += data[i + k] as u64 * a;
            }
            wsum += a;
        }
    }
    if wsum == 0 {
        return [0, 0, 0];
    }
    acc.map(|s| ((s + wsum / 2) / wsum).min(255) as u8)
}

/// Pixelate (mosaic) a circular brush region. Cells are snapped to a global
/// `block`×`block` grid so repeated dabs land on the same squares; each cell is
/// averaged over the part that lies within the image, then written back to the
/// cell pixels that fall inside the brush circle. `block_size` is clamped to
/// 2..=128.
pub fn pixelate_region(
    data: &mut [u8],
    width: u32,
    height: u32,
    cx: f64,
    cy: f64,
    brush_radius: f64,
    block_size: u32,
) {
    let w = width as i32;
    let h = height as i32;
    let block = block_size.clamp(2, 128) as i32;
    let br_sq = brush_radius * brush_radius;

    let min_x = ((cx - brush_radius).floor() as i32).max(0);
    let max_x = ((cx + brush_radius).ceil() as i32).min(w - 1);
    let min_y = ((cy - brush_radius).floor() as i32).max(0);
    let max_y = ((cy + brush_radius).ceil() as i32).min(h - 1);
    if min_x > max_x || min_y > max_y {
        return;
    }

    // Walk grid-aligned cells covering the brush bbox.
    let mut by = (min_y / block) * block;
    while by <= max_y {
        let mut bx = (min_x / block) * block;
        while bx <= max_x {
            let cx0 = bx.max(0);
            let cy0 = by.max(0);
            let cx1 = (bx + block - 1).min(w - 1);
            let cy1 = (by + block - 1).min(h - 1);

            // SIMD-accelerated per-cell channel accumulation (bit-identical
            // scalar fallback in simd_color); the average + circle writeback stay
            // here.
            let (sums, n) = crate::simd::color::cell_channel_sums(
                data,
                w as usize,
                cx0 as usize,
                cy0 as usize,
                cx1 as usize,
                cy1 as usize,
            );
            // checked_div folds the `n != 0` guard into the division
            // (clippy::manual_checked_ops); empty cells are skipped.
            if let (Some(r), Some(g), Some(b), Some(a)) = (
                sums[0].checked_div(n),
                sums[1].checked_div(n),
                sums[2].checked_div(n),
                sums[3].checked_div(n),
            ) {
                // A cell that reaches transparency averages its color WEIGHTED
                // BY ALPHA. A plain average counts a transparent pixel's
                // (0,0,0) as black and turns the cell dark brown (P0
                // 12-03-2026: red paint on its own layer came out maroon). An
                // all-opaque cell keeps the plain average, byte for byte.
                let avg = if sums[3] == 255 * n {
                    [r as u8, g as u8, b as u8, a as u8]
                } else {
                    let rgb = alpha_weighted_cell_rgb(data, w as usize, (cx0, cy0, cx1, cy1));
                    [rgb[0], rgb[1], rgb[2], a as u8]
                };
                for yy in cy0..=cy1 {
                    for xx in cx0..=cx1 {
                        let dx = xx as f64 - cx;
                        let dy = yy as f64 - cy;
                        if dx * dx + dy * dy > br_sq {
                            continue;
                        }
                        let i = ((yy * w + xx) * 4) as usize;
                        data[i..i + 4].copy_from_slice(&avg);
                    }
                }
            }
            bx += block;
        }
        by += block;
    }
}

/// Paint an opaque solid color over a circular brush region (redaction).
pub fn redact_region(
    data: &mut [u8],
    width: u32,
    height: u32,
    cx: f64,
    cy: f64,
    brush_radius: f64,
    r: u8,
    g: u8,
    b: u8,
) {
    let w = width as i32;
    let h = height as i32;
    let br_sq = brush_radius * brush_radius;
    let min_x = ((cx - brush_radius).floor() as i32).max(0);
    let max_x = ((cx + brush_radius).ceil() as i32).min(w - 1);
    let min_y = ((cy - brush_radius).floor() as i32).max(0);
    let max_y = ((cy + brush_radius).ceil() as i32).min(h - 1);
    let fill = [r, g, b, 255];
    for yy in min_y..=max_y {
        for xx in min_x..=max_x {
            let dx = xx as f64 - cx;
            let dy = yy as f64 - cy;
            if dx * dx + dy * dy > br_sq {
                continue;
            }
            let i = ((yy * w + xx) * 4) as usize;
            data[i..i + 4].copy_from_slice(&fill);
        }
    }
}

#[cfg(test)]
#[path = "engine_bounds_tests.rs"]
mod engine_bounds_tests;

#[cfg(test)]
mod sharpen_tests {
    use super::*;

    fn solid(w: u32, h: u32, rgba: [u8; 4]) -> Vec<u8> {
        let mut v = Vec::with_capacity((w * h * 4) as usize);
        for _ in 0..(w * h) {
            v.extend_from_slice(&rgba);
        }
        v
    }

    #[test]
    fn sharpen_amount_zero_is_identity() {
        let mut data = solid(4, 4, [10, 20, 30, 255]);
        let before = data.clone();
        sharpen(&mut data, 4, 4, 0.0);
        assert_eq!(data, before);
    }

    #[test]
    fn sharpen_flat_image_is_unchanged() {
        // A uniform-color image blurs to itself (every kernel tap samples the
        // same value, edge-clamped or not), so `orig - blurred == 0`
        // everywhere and the unsharp-mask combine is a no-op regardless of
        // `amount`.
        let mut data = solid(6, 6, [80, 120, 200, 255]);
        let before = data.clone();
        sharpen(&mut data, 6, 6, 1.5);
        assert_eq!(data, before);
    }

    #[test]
    fn sharpen_empty_buffer_does_not_panic() {
        let mut data: Vec<u8> = Vec::new();
        sharpen(&mut data, 0, 0, 1.0);
        assert!(data.is_empty());
    }
}
