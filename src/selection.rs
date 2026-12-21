//! Selection tool: magic-wand flood fill, select-all, and the marching-ants
//! overlay. Split out of `lib.rs`; behavior is unchanged.

use crate::ImageHorseTool;
use wasm_bindgen::prelude::*;

/// Build a canvas-sized RGBA overlay from a selection mask — the selection
/// *marker*. Rather than a flat translucent fill (which buried the pixels under
/// it), this traces a crisp marching-ants–style outline around the selection
/// boundary and leaves only a faint interior tint, so you can still see what
/// you've selected. The whole marker is generated here in Rust; the JS overlay
/// just blits this RGBA and CSS-scales it onto the canvas.
///
/// Boundary = a selected pixel that touches a non-selected 4-neighbour (or the
/// image edge). Boundary pixels alternate black/white in a short diagonal dash
/// so the ants stay legible over any image, light or dark.
pub(crate) fn selection_overlay_rgba(mask: &[bool], w: usize, h: usize) -> Vec<u8> {
    const FILL: [u8; 4] = [64, 140, 255, 38]; // faint translucent-blue interior
    const DASH_PX: usize = 4; // dash period (image px) for the ant pattern
    let mut out = vec![0u8; w * h * 4];
    if w == 0 || h == 0 {
        return out;
    }
    let sel = |x: usize, y: usize| mask[y * w + x];
    for y in 0..h {
        for x in 0..w {
            let i = y * w + x;
            if !mask[i] {
                continue;
            }
            let boundary = x == 0
                || y == 0
                || x + 1 == w
                || y + 1 == h
                || !sel(x - 1, y)
                || !sel(x + 1, y)
                || !sel(x, y - 1)
                || !sel(x, y + 1);
            let px = if boundary {
                if ((x + y) / DASH_PX).is_multiple_of(2) {
                    [255, 255, 255, 255]
                } else {
                    [0, 0, 0, 255]
                }
            } else {
                FILL
            };
            out[i * 4..i * 4 + 4].copy_from_slice(&px);
        }
    }
    out
}

/// Tinted "possible future region" overlay for the hover preview — a filled
/// translucent zone (NOT marching ants), so it reads as a soft highlight of
/// where a click would land rather than a committed selection. `tint`:
/// 1 = add (green), 2 = subtract (red), anything else = neutral (blue).
/// Boundary pixels get a stronger alpha so the zone keeps a legible edge over
/// any image. Same boundary rule as `selection_overlay_rgba`.
pub(crate) fn preview_overlay_rgba(mask: &[bool], w: usize, h: usize, tint: u8) -> Vec<u8> {
    let [r, g, b] = match tint {
        1 => [34u8, 197, 94], // green — add
        2 => [239, 68, 68],   // red — subtract
        _ => [64, 140, 255],  // blue — neutral (plain replace)
    };
    const FILL_A: u8 = 70;
    const EDGE_A: u8 = 210;
    let mut out = vec![0u8; w * h * 4];
    if w == 0 || h == 0 {
        return out;
    }
    let sel = |x: usize, y: usize| mask[y * w + x];
    for y in 0..h {
        for x in 0..w {
            let i = y * w + x;
            if !mask[i] {
                continue;
            }
            let boundary = x == 0
                || y == 0
                || x + 1 == w
                || y + 1 == h
                || !sel(x - 1, y)
                || !sel(x + 1, y)
                || !sel(x, y - 1)
                || !sel(x, y + 1);
            let a = if boundary { EDGE_A } else { FILL_A };
            out[i * 4..i * 4 + 4].copy_from_slice(&[r, g, b, a]);
        }
    }
    out
}
/// 4-connected flood fill from `start` over `buf`, taking every pixel within
/// `tol` (per channel) of the seed color. When `edges` is `Some((map, wall))`
/// the fill also refuses to cross a pixel whose edge strength exceeds `wall` —
/// the seed itself is exempt, so clicking directly on an outline still selects
/// something instead of nothing.
///
/// ONE implementation for both wands. They differ by a single `Option`, and a
/// copy-pasted second flood fill is both ~8 KB of duplicated wasm and the kind
/// of thing that gets fixed in one place and not the other.
fn flood_select(
    buf: &[u8],
    w: usize,
    h: usize,
    start: usize,
    tol: i32,
    edges: Option<(&[u8], u8)>,
) -> Vec<bool> {
    let t = [
        buf[start * 4],
        buf[start * 4 + 1],
        buf[start * 4 + 2],
        buf[start * 4 + 3],
    ];
    let mut mask = vec![false; w * h];
    let mut stack = vec![start];
    while let Some(i) = stack.pop() {
        if mask[i] {
            continue;
        }
        if let Some((map, wall)) = edges {
            if i != start && map[i] > wall {
                continue;
            }
        }
        let c = &buf[i * 4..i * 4 + 4];
        if (c[0] as i32 - t[0] as i32).abs() > tol
            || (c[1] as i32 - t[1] as i32).abs() > tol
            || (c[2] as i32 - t[2] as i32).abs() > tol
            || (c[3] as i32 - t[3] as i32).abs() > tol
        {
            continue;
        }
        mask[i] = true;
        let (cx, cy) = (i % w, i / w);
        if cx > 0 {
            stack.push(i - 1);
        }
        if cx + 1 < w {
            stack.push(i + 1);
        }
        if cy > 0 {
            stack.push(i - w);
        }
        if cy + 1 < h {
            stack.push(i + w);
        }
    }
    mask
}

/// 4-connected flood from `seeds`, bounded to `bounds`, spreading through any
/// pixel `open()` accepts. Writes reachability into `reach` (a full `w*h`
/// plane the caller owns) and reuses the caller's `stack` — so a per-dab caller
/// on the brush's hot path allocates **nothing** after the first stroke.
///
/// Deliberately NOT folded into `flood_select` above. That one is color-keyed
/// (seed color + tolerance over RGBA); both new consumers need "flood the
/// complement of a boundary set", which has no color term at all. It *can* be
/// faked — pass `tol = 255` and the boundary as the edge map — but that routes
/// the shipped wands' fill through a path it never actually runs, to save
/// twenty lines. This shares the pattern, not the punning. Used by the lasso's
/// interior fill (loop as barrier, flood from the border, invert) and by the
/// Smart Brush's containment (strong edges as barrier, flood from the dab
/// center).
///
/// `bounds` is inclusive `(x0, y0, x1, y1)`. The caller must have cleared
/// `reach` over that region first — clearing only the bounded window is the
/// point, since zeroing a full-image plane per dab would cost more than the
/// fill itself.
pub(crate) fn flood_barrier_into(
    reach: &mut [bool],
    w: usize,
    seeds: &[usize],
    bounds: (usize, usize, usize, usize),
    stack: &mut Vec<usize>,
    open: impl Fn(usize) -> bool,
) {
    let (x0, y0, x1, y1) = bounds;
    stack.clear();
    for &s in seeds {
        if s < reach.len() && !reach[s] && open(s) {
            reach[s] = true;
            stack.push(s);
        }
    }
    while let Some(i) = stack.pop() {
        let (cx, cy) = (i % w, i / w);
        let visit = |n: usize, reach: &mut [bool], stack: &mut Vec<usize>| {
            if !reach[n] && open(n) {
                reach[n] = true;
                stack.push(n);
            }
        };
        if cx > x0 {
            visit(i - 1, reach, stack);
        }
        if cx < x1 {
            visit(i + 1, reach, stack);
        }
        if cy > y0 {
            visit(i - w, reach, stack);
        }
        if cy < y1 {
            visit(i + w, reach, stack);
        }
    }
}

/// Normalise a marquee drag rect (any corner order, f64 canvas px) into
/// pixel bounds `[x0,x1) × [y0,y1)` snapped outward (floor/ceil) and clamped
/// to the canvas. A degenerate or fully off-canvas drag comes back as an
/// empty range — safe to iterate, selects nothing.
fn clamp_drag_rect(
    x0: f64,
    y0: f64,
    x1: f64,
    y1: f64,
    w: usize,
    h: usize,
) -> (usize, usize, usize, usize) {
    let clamp = |lo: f64, hi: f64, max: usize| {
        let a = lo.min(hi).floor().max(0.0) as usize;
        let b = (lo.max(hi).ceil().max(0.0) as usize).min(max);
        (a.min(max), b)
    };
    let (rx0, rx1) = clamp(x0, x1, w);
    let (ry0, ry1) = clamp(y0, y1, h);
    (rx0, ry0, rx1, ry1)
}

/// Everything a click-once selection needs to be re-run with a new tolerance:
/// the seed, the kind, the combine mode it was made with, and the history
/// generation it is valid for.
///
/// The re-run must NOT behave like a second click. A second click would push
/// a second undo step per slider tick, and in Add/Subtract/Intersect mode it
/// would combine with the PREVIOUS RUN'S result rather than with the selection
/// that existed before the click. So the base is kept: when the click pushed a
/// step, the base is that step's snapshot (the top of the undo stack); when the
/// click was a no-op, the base is the live selection, and the first re-run that
/// changes anything pushes the one step the click did not.
///
/// `generation` is `History::generation` after the click (or the last re-run
/// that pushed). Any undo, redo or other edit moves it, and a stale record is
/// refused rather than re-run against a history it no longer describes.
pub(crate) struct SelectionRetune {
    kind: u8,
    x: f64,
    y: f64,
    mode: u8,
    label: &'static str,
    /// Whether the undo-stack top is this selection's own step.
    snapped: bool,
    generation: u64,
}

/// Selected pixels and total pixels in a mask. Returned together because the
/// only honest percentage is one computed from a single read.
pub(crate) fn mask_coverage(mask: Option<&[bool]>, w: u32, h: u32) -> (u32, u32) {
    let total = w.saturating_mul(h);
    let selected = mask.map_or(0, |m| m.iter().filter(|&&b| b).count() as u32);
    (selected, total)
}

/// How far from an edge position a selected pixel may sit and still count as
/// covering it. The wand can stop a pixel or two short of the photo's edge
/// and leave a thin unselected rim; a rim must not hide a background.
#[cfg(feature = "patchmatch")]
const EDGE_REACH: usize = 4;

/// At or above this share of the photo's edge, Remove treats the selection as
/// the background and turns it white instead of filling it from the rest of
/// the photo (docs/24-Remove-Fill-Plan.md). Measured selections sit at 100%
/// (wand or edge-aware wand on a card's background) and 0% (an object).
#[cfg(feature = "patchmatch")]
const BACKGROUND_EDGE_SHARE: f64 = 0.6;

/// The share of the photo's edge, `0.0..=1.0`, that `mask` covers. `bounds`
/// is `[x, y, w, h]`, the photo inside the document (`photo_bounds`), never
/// the document: an artboard's transparent margin is not the photo's edge.
/// An edge position counts as covered when any selected pixel inside the
/// photo lies within `EDGE_REACH` of it (Chebyshev distance). Each perimeter
/// pixel is counted once; `0.0` for an empty photo or a malformed mask.
#[cfg(feature = "patchmatch")]
pub(crate) fn photo_edge_coverage(mask: &[bool], w: usize, h: usize, bounds: [usize; 4]) -> f64 {
    let [bx, by, bw, bh] = bounds;
    if mask.len() != w * h || bw == 0 || bh == 0 || bx + bw > w || by + bh > h {
        return 0.0;
    }
    let covered = |ex: usize, ey: usize| {
        let (x0, x1) = (
            ex.saturating_sub(EDGE_REACH).max(bx),
            (ex + EDGE_REACH).min(bx + bw - 1),
        );
        let (y0, y1) = (
            ey.saturating_sub(EDGE_REACH).max(by),
            (ey + EDGE_REACH).min(by + bh - 1),
        );
        (y0..=y1).any(|y| mask[y * w + x0..=y * w + x1].iter().any(|&b| b))
    };
    let mut edge: Vec<(usize, usize)> = Vec::with_capacity(2 * (bw + bh));
    for x in bx..bx + bw {
        edge.push((x, by));
        if bh > 1 {
            edge.push((x, by + bh - 1));
        }
    }
    for y in by + 1..(by + bh).saturating_sub(1) {
        edge.push((bx, y));
        if bw > 1 {
            edge.push((bx + bw - 1, y));
        }
    }
    let hits = edge.iter().filter(|&&(x, y)| covered(x, y)).count();
    hits as f64 / edge.len() as f64
}

impl ImageHorseTool {
    /// Validate a canvas click and turn it into a composite-buffer pixel index.
    /// `None` when the image is empty, the click is out of bounds, or the
    /// composite cache is short — the three guards every selection entry point
    /// needs before it can trust `buf[i * 4]`.
    fn seed_index(&self, x: f64, y: f64) -> Option<usize> {
        let (w, h) = (self.width as usize, self.height as usize);
        if w == 0 || h == 0 || self.composite_cache.len() < w * h * 4 {
            return None;
        }
        let (fx, fy) = (x.round(), y.round());
        if fx < 0.0 || fy < 0.0 || fx >= w as f64 || fy >= h as f64 {
            return None;
        }
        Some(fy as usize * w + fx as usize)
    }

    /// The raw boolean mask a click-once selection KIND would produce from the
    /// pixel at `(x, y)` — the shared core behind both the committing
    /// producers (`magic_wand_select` &c.) and the non-committing hover
    /// preview (`selection_preview`), so the two can never disagree about what
    /// a click would grab. `kind`: 0 = wand (flood within tolerance),
    /// 1 = edge-aware (same flood, walled by the Sobel map at `edge_threshold`),
    /// 2 = color range (every pixel within tolerance, anywhere). `None` when
    /// the click is out of bounds / the image is empty — callers preserve
    /// their no-op-on-OOB behavior by short-circuiting on it.
    fn selection_mask_for(
        &self,
        kind: u8,
        x: f64,
        y: f64,
        tolerance: u32,
        edge_threshold: u32,
    ) -> Option<Vec<bool>> {
        let (w, h) = (self.width as usize, self.height as usize);
        let start = self.seed_index(x, y)?;
        let tol = tolerance as i32;
        Some(match kind {
            1 => {
                let edges = crate::edges::sobel_magnitude(&self.composite_cache, w, h);
                flood_select(
                    &self.composite_cache,
                    w,
                    h,
                    start,
                    tol,
                    Some((&edges, edge_threshold.min(255) as u8)),
                )
            }
            2 => {
                let buf = &self.composite_cache;
                let t = [
                    buf[start * 4] as i32,
                    buf[start * 4 + 1] as i32,
                    buf[start * 4 + 2] as i32,
                    buf[start * 4 + 3] as i32,
                ];
                let mut mask = vec![false; w * h];
                for (i, m) in mask.iter_mut().enumerate() {
                    let c = &buf[i * 4..i * 4 + 4];
                    *m = (c[0] as i32 - t[0]).abs() <= tol
                        && (c[1] as i32 - t[1]).abs() <= tol
                        && (c[2] as i32 - t[2]).abs() <= tol
                        && (c[3] as i32 - t[3]).abs() <= tol;
                }
                mask
            }
            _ => flood_select(&self.composite_cache, w, h, start, tol, None),
        })
    }

    // ── Boolean-selection combine core (private; not wasm-exported) ─────────
    // One PURE implementation over `&[bool]` slices; the wasm exports
    // (`selection_union`/`selection_subtract`) convert their `&[u8]` argument
    // and route through it, and `apply_produced_selection` calls it with the
    // bool mask a producer already built. Pure so callers can compare the
    // would-be result against the current selection FIRST — a no-op change
    // must not push a history step.

    /// The selection that results from combining `cur` with `mask` under
    /// `mode` (0 replace, 1 union, 2 subtract, 3 intersect). An all-false
    /// result collapses to `None` (the canonical "no selection"). `mask` must
    /// be canvas-sized.
    fn combined_selection(cur: Option<&Vec<bool>>, mask: &[bool], mode: u8) -> Option<Vec<bool>> {
        let next: Vec<bool> = match (mode, cur) {
            (1, Some(c)) => c.iter().zip(mask).map(|(&a, &b)| a || b).collect(),
            (2, Some(c)) => c.iter().zip(mask).map(|(&a, &b)| a && !b).collect(),
            (3, Some(c)) => c.iter().zip(mask).map(|(&a, &b)| a && b).collect(),
            // Subtracting from, or intersecting with, nothing is nothing.
            (2 | 3, None) => return None,
            // Replace — or union onto an empty selection, which is the mask.
            _ => mask.to_vec(),
        };
        if next.iter().any(|&b| b) {
            Some(next)
        } else {
            None
        }
    }

    /// Store a freshly-produced tool mask per the current combine mode and
    /// return the resulting selection overlay RGBA (the SAME shape every
    /// producer returns). Replace (0) is the historical behavior; add (1) /
    /// subtract (2) compose, and the combine mode also picks the history
    /// label over the producer's `label`. Every ACTUAL change is one undo
    /// step (`snap_selection`); a click that reproduces the current selection
    /// exactly pushes nothing. `mask` is already canvas-sized.
    fn apply_produced_selection(&mut self, mask: Vec<bool>, label: &str) -> Vec<u8> {
        // Any producer supersedes the last click's retune record; the three
        // click-once kinds set a fresh one after this returns.
        self.selection_retune = None;
        self.store_produced_selection(mask, label);
        self.selection_overlay()
    }

    /// The storing half of `apply_produced_selection`, without the overlay.
    /// Returns whether a history step was pushed.
    fn store_produced_selection(&mut self, mask: Vec<bool>, label: &str) -> bool {
        let mode = self.selection_combine;
        let next = Self::combined_selection(self.selection.as_ref(), &mask, mode);
        if next == self.selection {
            return false;
        }
        self.snap_selection(Self::combine_label(mode, label));
        self.selection = next;
        true
    }

    /// The history label for a selection step: the combine mode names it when
    /// it is not a plain replace.
    fn combine_label(mode: u8, label: &str) -> &str {
        match mode {
            1 => "Add Selection",
            2 => "Subtract Selection",
            3 => "Intersect Selection",
            _ => label,
        }
    }

    /// Run one click-once kind from `(x, y)` and remember it for
    /// `selection_retune`. The shared body of the three click exports.
    fn click_select(
        &mut self,
        kind: u8,
        x: f64,
        y: f64,
        tolerance: u32,
        edge_threshold: u32,
        label: &'static str,
    ) -> Vec<u8> {
        self.selection_retune = None;
        let Some(mask) = self.selection_mask_for(kind, x, y, tolerance, edge_threshold) else {
            return Vec::new();
        };
        let snapped = self.store_produced_selection(mask, label);
        self.selection_retune = Some(SelectionRetune {
            kind,
            x,
            y,
            mode: self.selection_combine,
            label,
            snapped,
            generation: self.hist.generation,
        });
        self.selection_overlay()
    }

    /// The retune record, only if it still describes the live history.
    fn live_retune(&self) -> Option<&SelectionRetune> {
        let r = self.selection_retune.as_ref()?;
        let top_ok = !r.snapped || !self.hist.undo_stack.is_empty();
        (r.generation == self.hist.generation && top_ok).then_some(r)
    }
}

#[wasm_bindgen]
impl ImageHorseTool {
    /// Magic-wand select: 4-connected flood fill from (x,y) over the composite,
    /// taking every pixel whose color is within `tolerance` (per channel) of the
    /// clicked pixel. Stores the mask; returns a canvas-sized RGBA overlay for the
    /// JS selection layer to draw. Empty Vec if the click is out of bounds.
    pub fn magic_wand_select(&mut self, x: f64, y: f64, tolerance: u32) -> Vec<u8> {
        self.click_select(0, x, y, tolerance, 0, "Magic Wand")
    }

    /// Edge-aware magic wand. Same 4-connected flood fill as `magic_wand_select`,
    /// but it also refuses to cross a pixel whose Sobel edge strength exceeds
    /// `edge_threshold` (0..=255) — so a fill started inside an object stops at
    /// the object's outline instead of leaking through a soft gradient into the
    /// background, which is exactly where the plain tolerance wand fails.
    ///
    /// Lower threshold = more walls = tighter selection. The edge map comes from
    /// the shared core in `edges.rs` — the same one the magnetic lasso and Smart
    /// Brush will walk, so "what counts as an edge" stays one definition.
    ///
    /// The seed pixel itself is exempt: clicking directly on an outline should
    /// still select *something* rather than silently returning nothing.
    pub fn magic_wand_select_edges(
        &mut self,
        x: f64,
        y: f64,
        tolerance: u32,
        edge_threshold: u32,
    ) -> Vec<u8> {
        self.click_select(1, x, y, tolerance, edge_threshold, "Edge Select")
    }

    /// Color-range select (Photoshop's Select → Color Range). Takes EVERY pixel
    /// within `tolerance` of the clicked color, anywhere in the image — not
    /// just the connected blob the wand would reach. That's the whole point:
    /// one click grabs all the sky, or every instance of a logo color, without
    /// shift-clicking each island.
    pub fn color_range_select(&mut self, x: f64, y: f64, tolerance: u32) -> Vec<u8> {
        self.click_select(2, x, y, tolerance, 0, "Color Range")
    }

    /// Whether `selection_retune` would re-run anything: a click-once
    /// selection was made and nothing has touched the history since.
    pub fn selection_can_retune(&self) -> bool {
        self.live_retune().is_some()
    }

    /// Re-run the last click-once selection from the same seed with a new
    /// `tolerance` (and edge threshold, for the edge-aware kind) — the live
    /// Tolerance slider. Replaces that click's result in place: it combines
    /// with the selection from BEFORE the click, and pushes no history step of
    /// its own (except once, when the click itself was a no-op and this run
    /// is the first to change anything). Returns the overlay RGBA, like every
    /// producer — empty when the result selects nothing. Also empty when there
    /// is nothing to re-run (`selection_can_retune` is false), in which case
    /// the selection is untouched; a caller that must tell the two apart
    /// re-reads `selection_overlay`.
    pub fn selection_retune(&mut self, tolerance: u32, edge_threshold: u32) -> Vec<u8> {
        let Some(r) = self.live_retune() else {
            self.selection_retune = None;
            return Vec::new();
        };
        let (kind, x, y, mode, label, snapped) = (r.kind, r.x, r.y, r.mode, r.label, r.snapped);
        let Some(mask) = self.selection_mask_for(kind, x, y, tolerance, edge_threshold) else {
            return Vec::new();
        };
        let base = if snapped {
            self.hist
                .undo_stack
                .back()
                .and_then(|s| s.selection.as_ref())
        } else {
            self.selection.as_ref()
        };
        let next = Self::combined_selection(base, &mask, mode);
        if next != self.selection {
            if !snapped {
                self.snap_selection(Self::combine_label(mode, label));
            }
            self.selection = next;
        }
        if let Some(r) = self.selection_retune.as_mut() {
            r.snapped = snapped || r.generation != self.hist.generation;
            r.generation = self.hist.generation;
        }
        self.selection_overlay()
    }

    /// Non-committing preview of the region a click-once selection would grab
    /// from `(x, y)` — the hover "possible future region". Computes the SAME
    /// mask the committing producer would (`selection_mask_for`), then returns
    /// a tinted FILLED overlay (`tint`: 1 = add/green, 2 = subtract/red, else
    /// neutral/blue). Takes `&self` and touches neither the stored selection
    /// nor history — it is purely a perception aid. Empty Vec when out of
    /// bounds or the region is empty (nothing to preview). `kind`: 0 = wand,
    /// 1 = edge-aware, 2 = color range (the lasso is anchor-based — no hover
    /// preview — and the marquee is a drag, previewed JS-side).
    pub fn selection_preview(
        &self,
        x: f64,
        y: f64,
        kind: u8,
        tolerance: u32,
        edge_threshold: u32,
        tint: u8,
    ) -> Vec<u8> {
        let Some(mask) = self.selection_mask_for(kind, x, y, tolerance, edge_threshold) else {
            return Vec::new();
        };
        if !mask.iter().any(|&b| b) {
            return Vec::new();
        }
        preview_overlay_rgba(&mask, self.width as usize, self.height as usize, tint)
    }

    /// Rectangular marquee select over the drag rect `(x0,y0)-(x1,y1)` in
    /// canvas px (any corner order). The rect is normalized, snapped outward
    /// (floor/ceil — a sub-pixel drag still lands one full pixel), and clamped
    /// to the canvas. Rides the same combine pipeline as every producer, so
    /// Shift/Alt add/subtract compose. A degenerate or fully off-canvas rect
    /// produces an all-false mask: replace mode then reads as "deselect"
    /// (Photoshop's empty-marquee behavior); add/subtract no-op.
    pub fn rect_select(&mut self, x0: f64, y0: f64, x1: f64, y1: f64) -> Vec<u8> {
        let (w, h) = (self.width as usize, self.height as usize);
        let (rx0, ry0, rx1, ry1) = clamp_drag_rect(x0, y0, x1, y1, w, h);
        let mut mask = vec![false; w * h];
        for y in ry0..ry1 {
            mask[y * w + rx0..y * w + rx1].fill(true);
        }
        self.apply_produced_selection(mask, "Marquee")
    }

    /// Elliptical marquee: the ellipse inscribed in the drag rect
    /// `(x0,y0)-(x1,y1)` — same gesture as `rect_select`, same normalise/
    /// clamp/combine behavior. A pixel is in when its CENTER satisfies
    /// `(dx/rx)² + (dy/ry)² <= 1`, so a full-canvas drag touches the edge
    /// pixels and a 1×1 drag still selects its pixel.
    pub fn ellipse_select(&mut self, x0: f64, y0: f64, x1: f64, y1: f64) -> Vec<u8> {
        let (w, h) = (self.width as usize, self.height as usize);
        // Radii come from the UNCLAMPED drag so an ellipse dragged past the
        // canvas edge keeps its shape and gets cropped, not squashed.
        let (cx, cy) = ((x0 + x1) / 2.0, (y0 + y1) / 2.0);
        let (rx, ry) = ((x1 - x0).abs() / 2.0, (y1 - y0).abs() / 2.0);
        let (bx0, by0, bx1, by1) = clamp_drag_rect(x0, y0, x1, y1, w, h);
        let mut mask = vec![false; w * h];
        if rx > 0.0 && ry > 0.0 {
            for y in by0..by1 {
                let dy = (y as f64 + 0.5 - cy) / ry;
                let row = y * w;
                for (x, m) in mask[row + bx0..row + bx1].iter_mut().enumerate() {
                    let dx = ((bx0 + x) as f64 + 0.5 - cx) / rx;
                    *m = dx * dx + dy * dy <= 1.0;
                }
            }
        }
        self.apply_produced_selection(mask, "Ellipse Marquee")
    }

    /// Select the whole canvas (Alt+A). Returns the overlay RGBA.
    pub fn select_all(&mut self) -> Vec<u8> {
        let (w, h) = (self.width as usize, self.height as usize);
        let mask = vec![true; w * h];
        let overlay = selection_overlay_rgba(&mask, w, h);
        // One undo step — unless everything is already selected (no-op).
        if self.selection.as_ref() != Some(&mask) {
            self.snap_selection("Select All");
            self.selection = Some(mask);
        }
        overlay
    }

    /// The current selection as an RGBA overlay (empty if nothing is selected) —
    /// lets JS re-draw the overlay (e.g. after an undo) without re-selecting.
    pub fn selection_overlay(&self) -> Vec<u8> {
        match &self.selection {
            Some(m) => selection_overlay_rgba(m, self.width as usize, self.height as usize),
            None => Vec::new(),
        }
    }

    pub fn has_selection(&self) -> bool {
        self.selection
            .as_ref()
            .is_some_and(|m| m.iter().any(|&b| b))
    }

    /// `[selected, total]` pixels — the "Selected 18.4% · 2.1 MP" readout.
    /// One count over the byte plane; `[0, w*h]` with nothing selected.
    pub fn selection_coverage(&self) -> Vec<u32> {
        let (sel, total) = mask_coverage(self.selection.as_deref(), self.width, self.height);
        vec![sel, total]
    }

    /// Deselect (Alt+D). One undo step when something was selected.
    pub fn clear_selection(&mut self) {
        // One undo step (Photoshop's Deselect is undoable); no-op when
        // nothing is selected.
        if self.selection.is_some() {
            self.snap_selection("Deselect");
            self.selection = None;
        }
    }

    /// Set how the NEXT tool-produced selection combines with the current one:
    /// 0 = replace (default), 1 = add (union), 2 = subtract, 3 = intersect.
    /// Clamped to 0..=3. JS sets this from the panel's Combine group, or from
    /// the Shift/Alt modifier held during the gesture.
    pub fn set_selection_combine(&mut self, mode: u8) {
        self.selection_combine = mode.min(3);
    }

    /// OR `mask` into the current selection (boolean add). With no current
    /// selection, the mask BECOMES the selection. An all-false result is
    /// normalized to `None` ("no selection"). No-ops (returns the current
    /// state, no panic across the wasm boundary) when `mask` isn't
    /// canvas-sized. Returns whether anything is selected afterwards.
    ///
    /// The mask is `&[u8]` (non-zero = selected), not `&[bool]` — wasm-bindgen
    /// has no ABI for a `bool` slice, and JS passes a `Uint8Array` anyway.
    pub fn selection_union(&mut self, mask: &[u8]) -> bool {
        if mask.len() != (self.width * self.height) as usize {
            return self.has_selection();
        }
        let bools: Vec<bool> = mask.iter().map(|&m| m != 0).collect();
        let next = Self::combined_selection(self.selection.as_ref(), &bools, 1);
        if next != self.selection {
            self.snap_selection("Add Selection");
            self.selection = next;
        }
        self.has_selection()
    }

    /// Clear (deselect) every pixel of the current selection that `mask`
    /// covers. When nothing remains selected the selection becomes `None` —
    /// so it reads as "no selection" (what `delete_selection`,
    /// `remove_object`, `selection_to_new_layer` and `has_selection` all
    /// expect), NOT a `Some(all-false)` zero-area selection. No-ops on a
    /// length mismatch. Returns whether anything remains selected.
    ///
    /// `mask` is `&[u8]` (non-zero = covered) — see `selection_union`.
    pub fn selection_subtract(&mut self, mask: &[u8]) -> bool {
        if mask.len() != (self.width * self.height) as usize {
            return self.has_selection();
        }
        let bools: Vec<bool> = mask.iter().map(|&m| m != 0).collect();
        let next = Self::combined_selection(self.selection.as_ref(), &bools, 2);
        if next != self.selection {
            self.snap_selection("Subtract Selection");
            self.selection = next;
        }
        self.has_selection()
    }

    /// Delete the selected pixels (make them transparent) on the active layer,
    /// then deselect. Snaps history. Returns true if something was selected.
    pub fn delete_selection(&mut self) -> bool {
        // Guard, then snap, THEN take — the snapshot carries the selection
        // now, so it must be captured while the mask is still in place or
        // undo would bring the pixels back without what was selected.
        match &self.selection {
            Some(m) if m.iter().any(|&b| b) => {}
            _ => return false,
        }
        self.snap("Delete Selection");
        let Some(mask) = self.selection.take() else {
            return false; // unreachable — the match above proved Some
        };
        let data = &mut self.layers[self.active].buf.data;
        for (i, &sel) in mask.iter().enumerate() {
            let p = i * 4;
            if sel && p + 3 < data.len() {
                data[p] = 0;
                data[p + 1] = 0;
                data[p + 2] = 0;
                data[p + 3] = 0;
            }
        }
        self.recomposite();
        true
    }

    /// Place the selected pixels on a NEW layer directly above the active one
    /// (Photoshop's Layer Via Copy / Layer Via Cut — Ctrl+J / Ctrl+Shift+J).
    /// Source pixels come from the ACTIVE layer only, matching the "edits
    /// always land on the active layer" rule `delete_selection` follows.
    ///
    /// `cut = false`: the source layer is left intact. `cut = true`: the
    /// selected pixels are additionally cleared (made transparent) on the
    /// source layer, exactly as `delete_selection` would clear them.
    ///
    /// One history step for the whole operation — the layer insertion reuses
    /// `add_layer`'s id/insert-above-active core via the snap-free
    /// `insert_layer_above_active`, so there is no second "Add Layer" entry.
    /// Deselects after (like `delete_selection`) so no stale mask hangs over
    /// the moved pixels. Returns the new layer id, or 0 when nothing is
    /// selected / the mask is all-false (no history, no mutation).
    pub fn selection_to_new_layer(&mut self, cut: bool) -> u32 {
        // Guard without mutating: `delete_selection`'s take-first shape would
        // drop an all-false selection on the way out; this must be a pure
        // no-op when it returns 0.
        match &self.selection {
            Some(m) if m.iter().any(|&b| b) => {}
            _ => return 0,
        }
        // Snap BEFORE taking — the snapshot carries the selection (undo of a
        // Cut restores the mask along with the pixels).
        self.snap(if cut {
            "Selection to Layer (Cut)"
        } else {
            "Selection to Layer"
        });
        let Some(mask) = self.selection.take() else {
            return 0; // unreachable — the match above proved Some
        };
        let src_idx = self.active;

        // Bulk-copy the whole source layer, then keep only the selection.
        // A temp Vec sidesteps holding &mut to two layers at once.
        let mut new_data = self.layers[src_idx].buf.data.clone();
        crate::simd::color::mask_clear_rgba(&mut new_data, &mask, false);

        if cut {
            crate::simd::color::mask_clear_rgba(&mut self.layers[src_idx].buf.data, &mask, true);
        }

        let id = self.insert_layer_above_active("");
        self.layers[self.active].buf.data = new_data;
        self.recomposite();
        id
    }

    /// Remove Object (PatchMatch, feature `patchmatch`): reconstructs the
    /// selected region from the surrounding image and writes the result into
    /// the active layer, then deselects.
    ///
    /// A selection covering 60% or more of the PHOTO's edge
    /// (`photo_edge_coverage`) is the background: it turns opaque white
    /// instead, inside the photo only, as one "Remove Background" step. No
    /// fill can be right there, since the subject is all that is left to copy. Snaps history like every other
    /// selection action, but deliberately does NOT record an op-log entry —
    /// this kernel's random init/search makes it effectively nondeterministic
    /// in real use (a fresh seed every call — see `patchmatch_seed_counter`),
    /// so recording it as a replayable `Op` would sign up for a replay-parity
    /// contract it can't honestly keep. Same pattern as `rotate_90_cw` /
    /// `resize_canvas` / `set_artboard_border`: the op-log's own sync check
    /// (`oplog_engine_in_sync`) catches the resulting mismatch on the next
    /// op-log undo/redo attempt and falls back to snapshot undo, safely and
    /// silently — never a wrong replay.
    ///
    /// Source patches are matched against the full visible composite (so a
    /// removal can draw on context from every layer), but the reconstructed
    /// pixels are written into the ACTIVE layer only — the same "edits always
    /// land on the active layer" rule `delete_selection` follows just above.
    ///
    /// Returns false (no history pushed, nothing mutated) when nothing is
    /// selected or the image is empty — the same guard shape `seed_index` uses
    /// for every other selection entry point.
    ///
    /// A cold composite cache is NOT one of those cases. It used to be: the
    /// guard lumped "cache shorter than the image" in with "nothing selected"
    /// and returned the same `false`, so a caller that removed before the first
    /// composite got a silent no-op it could not tell from an empty selection.
    /// In the browser JS calls `recomposite()` before every blit, so the cache
    /// is always warm by the time a user can brush anything and the path never
    /// fired — but headless callers and tests hit it every time, and it cost a
    /// diagnostic session. The cache is derived state; rebuild it and continue.
    #[cfg(feature = "patchmatch")]
    pub fn remove_object(&mut self) -> bool {
        // Guard WITHOUT mutating (a refused call must leave the selection
        // in place), then snap while the mask is still live, then take.
        match &self.selection {
            Some(m) if m.iter().any(|&b| b) => {}
            _ => return false,
        }
        let (w, h) = (self.width as usize, self.height as usize);
        if w == 0 || h == 0 {
            return false;
        }
        if self.composite_cache.len() < w * h * 4 {
            self.recomposite();
        }
        // Still short means the layer stack itself cannot fill the frame — a
        // genuinely broken document, not a cold cache. Refuse rather than
        // index past the end below.
        if self.composite_cache.len() < w * h * 4 {
            return false;
        }
        // A selection that runs along most of the photo's edge is the
        // background. No fill can be right there: the only source left is the
        // subject, so even a perfect fill paints the background with bits of
        // it. The background turns white instead (docs/24-Remove-Fill-Plan.md);
        // Delete is still the way to make it see-through.
        let pb = self.photo_bounds();
        let bounds = [pb[0], pb[1], pb[2], pb[3]].map(|v| v as usize);
        let is_background = self
            .selection
            .as_deref()
            .is_some_and(|m| photo_edge_coverage(m, w, h, bounds) >= BACKGROUND_EDGE_SHARE);
        if is_background {
            self.snap("Remove Background");
            let Some(mask) = self.selection.take() else {
                return false; // unreachable — the match above proved Some
            };
            let [bx, by, bw, bh] = bounds;
            let data = &mut self.layers[self.active].buf.data;
            // Inside the photo only: white must not spill into the artboard's
            // transparent margin.
            for y in by..(by + bh).min(h) {
                for x in bx..(bx + bw).min(w) {
                    let i = y * w + x;
                    if mask[i] && i * 4 + 3 < data.len() {
                        data[i * 4..i * 4 + 4].copy_from_slice(&[255; 4]);
                    }
                }
            }
            self.recomposite();
            return true;
        }
        self.snap("Remove Object");
        let Some(mask) = self.selection.take() else {
            return false; // unreachable — the match above proved Some
        };
        let seed = self.patchmatch_seed_counter;
        self.patchmatch_seed_counter = self.patchmatch_seed_counter.wrapping_add(1);
        let filled = crate::patchmatch::inpaint(&self.composite_cache, w, h, &mask, seed);
        let data = &mut self.layers[self.active].buf.data;
        for (i, &sel) in mask.iter().enumerate() {
            let p = i * 4;
            if sel && p + 3 < data.len() && p + 3 < filled.len() {
                data[p] = filled[p];
                data[p + 1] = filled[p + 1];
                data[p + 2] = filled[p + 2];
                data[p + 3] = filled[p + 3];
            }
        }
        self.recomposite();
        true
    }

    // ── Magnetic lasso (live-wire) ──────────────────────────────────────────
    // The stub shipped in v7.23 said "the path-finding kernel is the remaining
    // piece". This is that piece, wired up. The kernels are in `livewire.rs`;
    // everything here is session bookkeeping, and it ends exactly where the
    // wands end — `self.selection = Some(Vec<bool>)` plus the same overlay RGBA.
    // Nothing downstream (Delete, Deselect, the overlay blit) learns that a
    // lasso produced this mask.

    /// Start a lasso session at the first anchor. Computes the edge cost map
    /// ONCE for the whole session (a Sobel pass per mouse-move would be
    /// unusable, and a fixed map means the ground doesn't shift under the wire
    /// while you draw). Returns false if the click is out of bounds or the
    /// image is empty — no panic across the boundary.
    pub fn lasso_begin(&mut self, x: f64, y: f64) -> bool {
        let (w, h) = (self.width as usize, self.height as usize);
        if self.seed_index(x, y).is_none() {
            return false;
        }
        let anchor = (x.round() as u32, y.round() as u32);
        let mag = crate::edges::sobel_magnitude(&self.composite_cache, w, h);
        self.lasso = Some(crate::livewire::LassoState {
            cost: crate::edges::edge_cost_map(&mag),
            w,
            h,
            anchors: vec![anchor],
            path: vec![anchor],
        });
        true
    }

    /// The live wire: the minimum-cost path from the last anchor to the cursor,
    /// as flat `[x0, y0, x1, y1, …]` pairs for the JS overlay to draw. Does not
    /// mutate the session — this is a *preview*, called on every mouse-move.
    /// Empty when no lasso is running.
    pub fn lasso_path_to(&self, x: f64, y: f64) -> Vec<i32> {
        let Some(l) = &self.lasso else {
            return Vec::new();
        };
        let Some(&from) = l.anchors.last() else {
            return Vec::new();
        };
        let to = Self::clamp_to_image(x, y, l.w, l.h);
        crate::livewire::flatten(&crate::livewire::min_cost_path(&l.cost, l.w, l.h, from, to))
    }

    /// Commit the live wire: freeze the path from the last anchor to (x,y) into
    /// the committed polyline and drop a new anchor there. Returns the new
    /// anchor count (0 = no session).
    pub fn lasso_commit(&mut self, x: f64, y: f64) -> u32 {
        let Some(l) = &mut self.lasso else {
            return 0;
        };
        let Some(&from) = l.anchors.last() else {
            return 0;
        };
        let to = Self::clamp_to_image(x, y, l.w, l.h);
        let seg = crate::livewire::min_cost_path(&l.cost, l.w, l.h, from, to);
        // `seg[0]` is the previous anchor, already the tail of `path`.
        l.path.extend_from_slice(&seg[1..]);
        l.anchors.push(to);
        l.anchors.len() as u32
    }

    /// The committed path so far, as flat `[x, y, …]` pairs — lets JS redraw
    /// the frozen part of the lasso (after a re-render) without re-walking it.
    pub fn lasso_committed_path(&self) -> Vec<i32> {
        match &self.lasso {
            Some(l) => crate::livewire::flatten(&l.path),
            None => Vec::new(),
        }
    }

    /// Is a lasso session in progress?
    pub fn lasso_active(&self) -> bool {
        self.lasso.is_some()
    }

    /// Close the loop: live-wire from the last anchor back to the first, fill
    /// the enclosed region, and store it as THE selection. Returns the same
    /// canvas-sized overlay RGBA every other selection tool returns (empty if
    /// there's no session, or fewer than 3 anchors — two anchors enclose no
    /// area, and silently selecting nothing is worse than selecting nothing
    /// loudly).
    pub fn lasso_close(&mut self) -> Vec<u8> {
        let Some(l) = self.lasso.take() else {
            return Vec::new();
        };
        // Destructured rather than indexed: three anchors or it isn't a loop,
        // and this way the endpoints come out of the pattern match instead of
        // an `unwrap` that a future edit could turn into a panic across the
        // wasm boundary.
        let ([first, ..], [.., last]) = (&l.anchors[..], &l.anchors[..]) else {
            return Vec::new();
        };
        if l.anchors.len() < 3 {
            return Vec::new();
        }
        let (first, last) = (*first, *last);
        let (w, h) = (l.w, l.h);
        // The closing segment: last anchor → first anchor, wired like any other.
        let mut loop_px = l.path;
        let closing = crate::livewire::min_cost_path(&l.cost, w, h, last, first);
        // Drop both shared endpoints: `loop_px` already ends at the last anchor,
        // and the loop's start IS the first anchor.
        if closing.len() > 2 {
            loop_px.extend_from_slice(&closing[1..closing.len() - 1]);
        }

        let mask = crate::livewire::mask_from_loop(&loop_px, w, h);
        self.apply_produced_selection(mask, "Magnetic Lasso")
    }

    /// Abandon the lasso session (Esc). Drops the cost map; leaves any existing
    /// selection alone.
    pub fn lasso_cancel(&mut self) {
        self.lasso = None;
    }
}

impl ImageHorseTool {
    /// Clamp a canvas coord into the image. The lasso tracks the cursor
    /// continuously, and a cursor that leaves the canvas must pin to the border
    /// rather than return nothing (which would freeze the wire) or index out of
    /// bounds (which would panic across the wasm boundary).
    fn clamp_to_image(x: f64, y: f64, w: usize, h: usize) -> (u32, u32) {
        let cx = x.round().clamp(0.0, w.saturating_sub(1) as f64);
        let cy = y.round().clamp(0.0, h.saturating_sub(1) as f64);
        (cx as u32, cy as u32)
    }
}
// Session-level coverage for the `#[wasm_bindgen]` lasso methods above. The
// kernel (`livewire.rs`) has its own thorough unit tests, but nothing
// previously drove `lasso_begin`/`lasso_path_to`/`lasso_commit`/`lasso_close`/
// `lasso_cancel` as the JS click handler actually calls them — the session
// bookkeeping in THIS file was untested. These are that coverage.
#[cfg(test)]
mod lasso_session_tests {
    use crate::ImageHorseTool;

    const CX: f64 = 40.0;
    const CY: f64 = 40.0;
    const R: f64 = 25.0;

    fn disc(w: u32, h: u32) -> Vec<u8> {
        let mut v = vec![0u8; (w * h * 4) as usize];
        for y in 0..h {
            for x in 0..w {
                let dx = x as f64 - CX;
                let dy = y as f64 - CY;
                let inside = (dx * dx + dy * dy).sqrt() <= R;
                let c: [u8; 4] = if inside {
                    [20, 20, 20, 255]
                } else {
                    [230, 230, 230, 255]
                };
                let i = ((y * w + x) * 4) as usize;
                v[i..i + 4].copy_from_slice(&c);
            }
        }
        v
    }

    fn solid(w: u32, h: u32, c: [u8; 4]) -> Vec<u8> {
        let mut v = vec![0u8; (w * h * 4) as usize];
        for px in v.chunks_exact_mut(4) {
            px.copy_from_slice(&c);
        }
        v
    }

    /// The exact sequence `handleSelectionClick`/`handleLassoMove`/
    /// `handleLassoClose` drive: begin, a move-preview, three more committed
    /// anchors, then a double-click close (which — because a real double-click
    /// fires TWO `click` events before `dblclick` — commits one real anchor at
    /// the close point plus one duplicate before closing). Ends by feeding the
    /// resulting selection into `delete_selection`, the very next thing a real
    /// session does.
    #[test]
    fn full_session_click_sequence_selects_the_disc() {
        let (w, h) = (80u32, 80u32);
        let mut t = ImageHorseTool::new(w, h);
        t.load_image(&disc(w, h));
        t.recomposite();

        assert!(!t.lasso_active(), "no session before begin");

        // Click 1: begin, loose anchor above the disc.
        assert!(t.lasso_begin(40.0, 12.0));
        assert!(t.lasso_active());

        // Mouse-move preview toward the next anchor — must not mutate state.
        let preview = t.lasso_path_to(68.0, 40.0);
        assert!(!preview.is_empty(), "preview wire must draw something");

        // Click 2, 3, 4: commit three more loose anchors around the disc.
        assert_eq!(t.lasso_commit(68.0, 40.0), 2);
        assert_eq!(t.lasso_commit(40.0, 68.0), 3);
        assert_eq!(t.lasso_commit(12.0, 40.0), 4);

        let committed = t.lasso_committed_path();
        assert!(!committed.is_empty(), "committed path must be non-empty");

        // Double-click to close: browsers fire click(anchor5) + click(anchor5
        // dup) + dblclick, so simulate that exactly like the JS handler does.
        assert_eq!(t.lasso_commit(40.0, 12.0), 5); // closing click #1 (real)
        assert_eq!(t.lasso_commit(40.0, 12.0), 6); // closing click #2 (dup)
        let overlay = t.lasso_close();

        assert!(!t.lasso_active(), "session must end on close");
        assert!(
            !overlay.is_empty(),
            "lasso_close must return a real overlay"
        );
        assert_eq!(overlay.len(), (w * h * 4) as usize);

        // The overlay marks alpha>0 wherever selected. Disc center selected,
        // background corner not.
        let alpha_at = |x: u32, y: u32| overlay[((y * w + x) * 4 + 3) as usize];
        assert!(alpha_at(40, 40) > 0, "disc center must be selected");
        assert_eq!(alpha_at(2, 2), 0, "background corner must not be selected");
        assert_eq!(
            alpha_at(77, 77),
            0,
            "background corner must not be selected"
        );

        // And delete_selection (the very next thing a real session feeds into)
        // must actually erase the selected disc, not silently no-op.
        assert!(t.delete_selection());
        let data = t.get_image_data();
        let center_alpha = data[((40 * w + 40) * 4 + 3) as usize];
        assert_eq!(
            center_alpha, 0,
            "deleting the lasso selection must erase the disc center"
        );
    }

    #[test]
    fn cancel_drops_the_session_without_touching_any_existing_selection() {
        let (w, h) = (80u32, 80u32);
        let mut t = ImageHorseTool::new(w, h);
        t.load_image(&disc(w, h));
        t.recomposite();

        // An existing plain selection from the wand.
        let wand_mask = t.magic_wand_select(40.0, 40.0, 20);
        assert!(!wand_mask.is_empty());

        t.lasso_begin(10.0, 10.0);
        t.lasso_commit(20.0, 10.0);
        assert!(t.lasso_active());
        t.lasso_cancel();
        assert!(!t.lasso_active(), "Esc must end the session");

        // The wand selection from before the lasso session must be untouched.
        assert!(
            t.delete_selection(),
            "the pre-existing wand selection must survive an Esc-canceled lasso"
        );
    }

    /// Degenerate close: begin, then immediately double-click. `anchors` ends
    /// up `[begin, dblclick-real, dblclick-dup]` — length 3, which clears the
    /// `< 3` gate in `lasso_close` even though there are really only two
    /// distinct positions. It must not panic and must not return a
    /// mis-sized/garbage overlay; a thin-to-empty selection is the honest
    /// result of two points enclosing no real area.
    #[test]
    fn a_two_point_close_degrades_safely_instead_of_selecting_garbage() {
        let (w, h) = (80u32, 80u32);
        let mut t = ImageHorseTool::new(w, h);
        t.load_image(&disc(w, h));
        t.recomposite();

        t.lasso_begin(10.0, 10.0);
        t.lasso_commit(60.0, 60.0); // closing click #1 (real)
        t.lasso_commit(60.0, 60.0); // closing click #2 (dup, same pixel)
        let overlay = t.lasso_close();

        assert_eq!(
            overlay.len(),
            (w * h * 4) as usize,
            "overlay stays canvas-sized"
        );
        let selected: u32 = overlay.chunks_exact(4).map(|p| (p[3] > 0) as u32).sum();
        let disc_area = (std::f64::consts::PI * R * R) as u32;
        assert!(
            selected < disc_area / 4,
            "two real points enclose no real area — {selected}px is not a sane disc selection"
        );
    }

    /// Regression: a lasso session left open mid-loop used to survive
    /// `load_image`/`load_image_artboard` — the cost map and anchors kept
    /// referencing the OLD document's dimensions, so `lasso_active()` still
    /// read true on the new one and a later commit/close would read past
    /// the new document's actual size.
    #[test]
    fn load_image_clears_any_lasso_session_left_open_from_the_previous_document() {
        let mut t = ImageHorseTool::new(80, 80);
        t.load_image(&solid(80, 80, [10, 10, 10, 255]));
        t.recomposite();

        t.lasso_begin(10.0, 10.0);
        t.lasso_commit(60.0, 10.0);
        assert!(t.lasso_active(), "session open on document #1");

        // Same-size reload — isolates "does load_image reset session state"
        // from the separate `Layer::load` dimension-matching precondition.
        t.load_image(&solid(80, 80, [200, 200, 200, 255]));
        assert!(
            !t.lasso_active(),
            "a fresh load_image must not inherit the previous document's lasso session"
        );
    }

    #[test]
    fn load_image_artboard_clears_any_lasso_session_left_open_from_the_previous_document() {
        let mut t = ImageHorseTool::new(80, 80);
        t.load_image(&solid(80, 80, [10, 10, 10, 255]));
        t.recomposite();

        t.lasso_begin(10.0, 10.0);
        t.lasso_commit(60.0, 10.0);
        assert!(t.lasso_active());

        t.load_image_artboard(
            &solid(40, 40, [200, 200, 200, 255]),
            40,
            40,
            4,
            255,
            255,
            255,
            255,
        );
        assert!(
            !t.lasso_active(),
            "load_image_artboard must not inherit the previous document's lasso session"
        );
    }
}

/// Regression coverage for the `oplog_restore` path specifically: it is the
/// ONE load path that can reuse a live `ImageHorseTool` across a document
/// swap (a gallery switch reuses the engine; `oplog_restore` replaces the
/// document wholesale) rather than constructing a fresh tool — see
/// `useCloneStamp.ts`'s `restoreFromOplog`. Gated on `tiles` like the rest of
/// the op-log surface (ADR-017): it does not exist in a bare `cargo test`.
#[cfg(all(test, feature = "tiles"))]
mod lasso_oplog_restore_tests {
    use crate::ImageHorseTool;

    fn solid(w: u32, h: u32, c: [u8; 4]) -> Vec<u8> {
        let mut v = vec![0u8; (w * h * 4) as usize];
        for px in v.chunks_exact_mut(4) {
            px.copy_from_slice(&c);
        }
        v
    }

    #[test]
    fn oplog_restore_clears_any_lasso_session_left_open_from_the_previous_document() {
        let mut t = ImageHorseTool::new(80, 80);
        t.load_image(&solid(80, 80, [10, 10, 10, 255]));
        t.recomposite();

        t.lasso_begin(10.0, 10.0);
        t.lasso_commit(60.0, 10.0);
        assert!(
            t.lasso_active(),
            "session open on the document being replaced"
        );

        // A differently-sized document restored into the SAME live tool, the
        // way a gallery switch reuses the engine.
        let restored = t.oplog_restore(&solid(40, 40, [50, 50, 50, 255]), 40, 40, &[], &[], 0);
        assert!(
            restored,
            "restore itself must succeed for this test to mean anything"
        );
        assert!(
            !t.lasso_active(),
            "oplog_restore must not inherit the previous document's lasso session"
        );
    }
}

#[cfg(all(test, feature = "patchmatch"))]
mod photo_edge_coverage_tests {
    use super::photo_edge_coverage;

    fn mask(w: usize, h: usize, f: impl Fn(usize, usize) -> bool) -> Vec<bool> {
        (0..w * h).map(|i| f(i % w, i / w)).collect()
    }

    #[test]
    fn an_object_in_the_middle_touches_no_edge() {
        let m = mask(40, 30, |x, y| {
            (15..25).contains(&x) && (10..20).contains(&y)
        });
        assert_eq!(photo_edge_coverage(&m, 40, 30, [0, 0, 40, 30]), 0.0);
    }

    #[test]
    fn a_background_with_a_thin_unselected_rim_still_covers_every_edge() {
        // Everything but the subject and a 2 px rim the wand stopped short of.
        let m = mask(40, 30, |x, y| {
            let rim = x < 2 || y < 2 || x >= 38 || y >= 28;
            let subject = (15..25).contains(&x) && (10..20).contains(&y);
            !rim && !subject
        });
        assert_eq!(photo_edge_coverage(&m, 40, 30, [0, 0, 40, 30]), 1.0);
    }

    #[test]
    fn the_photo_edge_is_measured_not_the_document_edge() {
        // A 10 px margin around a 20 x 10 photo; the photo's own edge is
        // selected, the margin is not.
        let (w, h) = (40, 30);
        let m = mask(w, h, |x, y| (10..30).contains(&x) && (10..20).contains(&y));
        assert_eq!(photo_edge_coverage(&m, w, h, [10, 10, 20, 10]), 1.0);
        assert_eq!(photo_edge_coverage(&m, w, h, [0, 0, w, h]), 0.0);
    }

    #[test]
    fn a_strip_along_one_side_is_about_a_quarter() {
        let m = mask(40, 40, |x, _| x < 3);
        let c = photo_edge_coverage(&m, 40, 40, [0, 0, 40, 40]);
        assert!((0.25..0.4).contains(&c), "{c}");
    }

    #[test]
    fn malformed_input_is_zero_not_a_panic() {
        assert_eq!(photo_edge_coverage(&[true; 4], 3, 3, [0, 0, 3, 3]), 0.0);
        assert_eq!(photo_edge_coverage(&[true; 9], 3, 3, [2, 2, 3, 3]), 0.0);
        assert_eq!(photo_edge_coverage(&[true; 9], 3, 3, [0, 0, 0, 3]), 0.0);
        assert_eq!(photo_edge_coverage(&[true; 1], 1, 1, [0, 0, 1, 1]), 1.0);
    }
}
