//! PatchMatch inpainting — the kernel behind Remove and the Magic Eraser
//! (ADR-018; the pyramid and the rest of this rewrite are in
//! docs/24-Remove-Fill-Plan.md).
//!
//! [`inpaint`] fills a hole from the rest of the image, coarse to fine
//! (Wexler et al.-style, with Barnes et al.'s PatchMatch for the search):
//!
//! 1. **Crop.** Work in a box around the hole, not the whole photo: what a
//!    fill borrows is almost always nearby, and memory and time follow the
//!    box.
//! 2. **Sources.** Every pixel is HOLE (to fill), KNOWN (source material) or
//!    OFF (neither). When the hole sits in an opaque photo, transparent pixels
//!    are OFF: a photo opens on a 10 px transparent margin, and averaging that
//!    margin into the fill is what made it see-through. When the hole's
//!    surroundings are mostly transparent (a cut-out on its own layer), every
//!    pixel outside the hole is a source, as before.
//! 3. **Pyramid.** Halve image and hole until the hole is only a few pixels
//!    deep, or until a level would have fewer source patches than half its
//!    hole pixels. A coarse pixel is HOLE if any pixel under it is; its color
//!    is the average of the KNOWN pixels under it.
//! 4. **Coarsest level.** Fill the hole inward from its edge, ring by ring
//!    ([`onion_fill`]), so every hole pixel starts with a real color.
//! 5. **Match and vote, each level.** For every hole pixel, and every known
//!    pixel within a patch of the hole, find the 7 × 7 source patch most like
//!    the patch around it, comparing against the CURRENT ESTIMATE inside the
//!    hole. Then every hole pixel becomes the weighted vote of every patch
//!    that covers it: good matches count more. Repeat a few times.
//! 6. **Next level up.** Scale the matches up and vote with them, so the
//!    level starts from its own full-detail pixels, then match again with a
//!    short search. After each vote the fill's tone (its average over a few
//!    pixels) is pulled back to the coarser level's, which matching sees
//!    without the noise ([`keep_tone`]).
//!
//! The old single-level kernel compared a hole patch only on its KNOWN pixels.
//! More than 3 px inside the hole there are none, so every candidate scored a
//! perfect 0.0 and nothing could beat the random starting match: the fill was
//! an average of random picks, which is the static. Here a patch is never
//! scored on nothing; a candidate with no comparable pixel scores infinity.
//!
//! Randomness is seeded and deterministic (no `rand` dependency — see the
//! `patchmatch` feature in Cargo.toml): every draw is derived from
//! `(seed, x, y, stream)` via [`splitmix64`], so the same seed gives the same
//! pixels. Sequential on purpose: ADR-018 measured rayon 8–31× slower here.

/// Patch half-width: patches are `(2*PATCH_RADIUS+1)²` = 7×7.
pub const PATCH_RADIUS: usize = 3;
/// Pixels in a full patch.
const PATCH_AREA: u32 = ((2 * PATCH_RADIUS + 1) * (2 * PATCH_RADIUS + 1)) as u32;
/// [`compute_nnf`]'s propagation + random-search passes (single level).
const NUM_ITERATIONS: usize = 5;
/// Random-search radius decay per step (halves each time, per Barnes et al.).
const ALPHA: f64 = 0.5;
/// RNG stream id for the initial random pick, distinct from the search
/// streams. Not a cryptographic value: it only keeps the random draws apart.
const INIT_STREAM: u32 = 0;

/// Pixel roles. See the module doc, step 2.
const HOLE: u8 = 0;
const KNOWN: u8 = 1;
const OFF: u8 = 2;

/// Stop shrinking once no hole pixel is more than this far from a source.
const COARSE_DEPTH: u32 = 3;
/// A level smaller than this on either side has no room for patches.
const MIN_LEVEL_SIDE: usize = 4 * PATCH_RADIUS + 2;
/// A level with fewer full source patches than this, or than half its hole
/// pixels, is too coarse to match on. The second rule matters most: halving
/// shrinks a thin strip of photo beside the hole to nothing, and a coarsest
/// level with only far-off sources sets the whole fill's tone wrong (the card
/// test's phone came out 7 levels too dark next to the photo's corner).
const MIN_SOURCE_PATCHES: usize = 16;
/// Match-and-vote rounds at the coarsest level, the levels between, and the
/// full-size level. Coarse levels are cheap and set the structure; the full
/// size only needs to settle detail.
const COARSE_ROUNDS: usize = 6;
const MID_ROUNDS: usize = 3;
const FINE_ROUNDS: usize = 2;
/// Random-search radius on every level but the coarsest, where the scaled-up
/// matches are already close.
const SHORT_SEARCH: f64 = 12.0;
/// The box [`keep_tone`] measures tone over, in pixels of the level it runs on.
const TONE_RADIUS: usize = 8;
/// The crop's margin around the hole: half the hole's longer side, within
/// these bounds.
const CROP_MIN_MARGIN: usize = 32;
const CROP_MAX_MARGIN: usize = 256;
/// How far out from the hole to look when deciding whether it sits in an
/// opaque photo.
const RING: usize = 3;

// ── Deterministic, dependency-free PRNG ─────────────────────────────────────

/// SplitMix64 mixing function. Not cryptographic — good enough for patch
/// search — and callable independently per `(seed, x, y, stream)`.
#[inline]
fn splitmix64(mut x: u64) -> u64 {
    x = x.wrapping_add(0x9E37_79B9_7F4A_7C15);
    let mut z = x;
    z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
    z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
    z ^ (z >> 31)
}

/// A short-lived RNG stream derived from `(seed, x, y, stream)`. The same four
/// inputs always give the same draws, whatever order pixels are visited in.
struct PixelRng(u64);

impl PixelRng {
    fn new(seed: u64, x: u32, y: u32, stream: u32) -> Self {
        let mixed = splitmix64(seed)
            ^ splitmix64(x as u64)
            ^ splitmix64((y as u64) << 32)
            ^ splitmix64(stream as u64);
        PixelRng(splitmix64(mixed))
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = splitmix64(self.0);
        self.0
    }

    /// Integer in `[0, bound)`; modulo bias is irrelevant at image sizes.
    fn next_below(&mut self, bound: u32) -> u32 {
        if bound == 0 {
            return 0;
        }
        (self.next_u64() % bound as u64) as u32
    }

    /// Uniform float in `[0, 1)`.
    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 * (1.0 / (1u64 << 53) as f64)
    }
}

// ── Source geometry ─────────────────────────────────────────────────────────

/// Which pixels are valid SOURCE patch centers for a hole `mask`: every pixel
/// of their `(2*radius+1)²` footprint is in bounds and unmasked.
pub fn valid_source_centers(mask: &[bool], w: usize, h: usize, radius: usize) -> Vec<bool> {
    if mask.len() != w * h {
        return vec![false; w * h];
    }
    valid_centers(&states_from_mask(mask), w, h, radius)
}

fn states_from_mask(mask: &[bool]) -> Vec<u8> {
    mask.iter().map(|&m| if m { HOLE } else { KNOWN }).collect()
}

/// Centers whose whole footprint is in bounds and KNOWN.
fn valid_centers(state: &[u8], w: usize, h: usize, radius: usize) -> Vec<bool> {
    footprint_all(state, w, h, radius, |s| s == KNOWN)
}

/// Pixels whose whole patch is in bounds and free of OFF pixels: as a target
/// they take [`patch_distance`]'s fast path.
fn clean_targets(state: &[u8], w: usize, h: usize) -> Vec<bool> {
    footprint_all(state, w, h, PATCH_RADIUS, |s| s != OFF)
}

/// Centers whose whole `(2*radius+1)²` footprint is in bounds and passes
/// `ok`. One summed-area table, so the cost does not grow with the patch.
fn footprint_all(
    state: &[u8],
    w: usize,
    h: usize,
    radius: usize,
    ok: impl Fn(u8) -> bool,
) -> Vec<bool> {
    let mut out = vec![false; w * h];
    if w == 0 || h == 0 || state.len() != w * h || w < 2 * radius + 1 || h < 2 * radius + 1 {
        return out;
    }
    let iw = w + 1;
    let mut sat = vec![0u32; iw * (h + 1)];
    for y in 0..h {
        let mut row = 0u32;
        for x in 0..w {
            row += !ok(state[y * w + x]) as u32;
            sat[(y + 1) * iw + x + 1] = sat[y * iw + x + 1] + row;
        }
    }
    for y in radius..h - radius {
        let (y0, y1) = (y - radius, y + radius + 1);
        for x in radius..w - radius {
            let (x0, x1) = (x - radius, x + radius + 1);
            let bad =
                (sat[y1 * iw + x1] + sat[y0 * iw + x0]) - (sat[y0 * iw + x1] + sat[y1 * iw + x0]);
            out[y * w + x] = bad == 0;
        }
    }
    out
}

/// The valid centers as a list, for O(1) uniform random picks.
fn center_list(valid: &[bool], w: usize) -> Vec<(u32, u32)> {
    valid
        .iter()
        .enumerate()
        .filter(|(_, &v)| v)
        .map(|(i, _)| ((i % w) as u32, (i / w) as u32))
        .collect()
}

/// Full-footprint centers, or — when none exist (a tiny image, or a hole that
/// eats nearly everything) — every KNOWN pixel, so there is still something to
/// point at whenever any source exists.
/// The flag is true for full-footprint centers (the usual case).
fn source_centers(state: &[u8], w: usize, h: usize) -> (Vec<bool>, bool) {
    let valid = valid_centers(state, w, h, PATCH_RADIUS);
    if valid.iter().any(|&v| v) {
        (valid, true)
    } else {
        (valid_centers(state, w, h, 0), false)
    }
}

/// Each HOLE pixel's 4-connected distance to the nearest non-HOLE pixel; the
/// largest is how deep the hole is. `u32::MAX` when nothing but hole exists.
fn hole_depth(state: &[u8], w: usize, h: usize) -> u32 {
    let mut dist = vec![u32::MAX; w * h];
    let mut queue: std::collections::VecDeque<usize> = std::collections::VecDeque::new();
    for (i, &s) in state.iter().enumerate() {
        if s != HOLE {
            dist[i] = 0;
            queue.push_back(i);
        }
    }
    let mut deepest = 0;
    while let Some(i) = queue.pop_front() {
        let (x, y) = (i % w, i / w);
        let d = dist[i] + 1;
        let mut visit = |j: usize| {
            if dist[j] == u32::MAX {
                dist[j] = d;
                deepest = deepest.max(d);
                queue.push_back(j);
            }
        };
        if x > 0 {
            visit(i - 1);
        }
        if x + 1 < w {
            visit(i + 1);
        }
        if y > 0 {
            visit(i - w);
        }
        if y + 1 < h {
            visit(i + w);
        }
    }
    if state.iter().any(|&s| s != HOLE) {
        deepest
    } else {
        u32::MAX
    }
}

// ── Color helpers ───────────────────────────────────────────────────────────

/// Accumulates RGBA with color weighted by alpha, so a half-transparent
/// pixel's color counts half and a clear pixel's (meaningless) color not at
/// all.
#[derive(Default, Clone, Copy)]
struct Acc {
    rgb: [f32; 3],
    rgb_w: f32,
    a: f32,
    w: f32,
}

impl Acc {
    #[inline]
    fn add(&mut self, px: &[u8], weight: f32) {
        let a = px[3] as f32 / 255.0;
        let wa = weight * a;
        for (acc, &v) in self.rgb.iter_mut().zip(px) {
            *acc += wa * v as f32;
        }
        self.rgb_w += wa;
        self.a += weight * px[3] as f32;
        self.w += weight;
    }

    fn get(&self) -> Option<[u8; 4]> {
        if self.w <= 0.0 {
            return None;
        }
        let mut out = [0u8; 4];
        for (o, &v) in out.iter_mut().zip(&self.rgb) {
            *o = if self.rgb_w > 0.0 {
                (v / self.rgb_w).round().clamp(0.0, 255.0) as u8
            } else {
                0
            };
        }
        out[3] = (self.a / self.w).round().clamp(0.0, 255.0) as u8;
        Some(out)
    }
}

/// Give every HOLE pixel a starting color by filling inward from the hole's
/// edge, one ring at a time: each pixel takes the average of its 8 neighbors
/// that are KNOWN or were filled by an earlier ring. A hole no source touches
/// keeps its input colors.
fn onion_fill(rgba: &mut [u8], state: &[u8], w: usize, h: usize) {
    let mut done: Vec<bool> = state.iter().map(|&s| s == KNOWN).collect();
    let mut queued = vec![false; w * h];
    let neighbors = |i: usize| {
        let (x, y) = ((i % w) as isize, (i / w) as isize);
        (-1isize..=1)
            .flat_map(move |dy| (-1isize..=1).map(move |dx| (dx, dy)))
            .filter(|&(dx, dy)| dx != 0 || dy != 0)
            .map(move |(dx, dy)| (x + dx, y + dy))
            .filter(move |&(nx, ny)| nx >= 0 && ny >= 0 && nx < w as isize && ny < h as isize)
            .map(move |(nx, ny)| ny as usize * w + nx as usize)
    };
    let mut ring: Vec<usize> = Vec::new();
    for i in 0..w * h {
        if state[i] == HOLE && neighbors(i).any(|j| done[j]) {
            queued[i] = true;
            ring.push(i);
        }
    }
    while !ring.is_empty() {
        let colors: Vec<Option<[u8; 4]>> = ring
            .iter()
            .map(|&i| {
                let mut acc = Acc::default();
                for j in neighbors(i).filter(|&j| done[j]) {
                    acc.add(&rgba[j * 4..j * 4 + 4], 1.0);
                }
                acc.get()
            })
            .collect();
        for (&i, c) in ring.iter().zip(&colors) {
            if let Some(c) = c {
                rgba[i * 4..i * 4 + 4].copy_from_slice(c);
            }
            done[i] = true;
        }
        let mut next = Vec::new();
        for &i in &ring {
            for j in neighbors(i) {
                if state[j] == HOLE && !queued[j] {
                    queued[j] = true;
                    next.push(j);
                }
            }
        }
        ring = next;
    }
}

// ── One level of the pyramid ────────────────────────────────────────────────

struct Level {
    w: usize,
    h: usize,
    /// KNOWN pixels hold the image; HOLE pixels hold the current estimate.
    rgba: Vec<u8>,
    state: Vec<u8>,
    /// See [`Field::voter`].
    voter: Vec<bool>,
    /// See [`clean_targets`].
    clean: Vec<bool>,
}

impl Level {
    /// The voters are the hole and every KNOWN pixel within a patch of it:
    /// patches centered just outside the hole overlap it too, and their
    /// matches, scored mostly on real pixels, tie the fill to its
    /// surroundings so its edge doesn't show (Wexler et al. vote with every
    /// patch that overlaps the hole).
    fn new(w: usize, h: usize, rgba: Vec<u8>, state: Vec<u8>) -> Level {
        let hole: Vec<bool> = state.iter().map(|&s| s == HOLE).collect();
        let near = dilate(&hole, w, h, PATCH_RADIUS);
        let voter = (0..w * h)
            .map(|i| hole[i] || (near[i] && state[i] == KNOWN))
            .collect();
        let clean = clean_targets(&state, w, h);
        Level {
            w,
            h,
            rgba,
            state,
            voter,
            clean,
        }
    }

    /// Half the size. A coarse pixel is HOLE if any pixel under it is, else
    /// KNOWN if any is (and its color is the average of the KNOWN ones), else
    /// OFF.
    fn halve(&self) -> Level {
        let (cw, ch) = (self.w.div_ceil(2), self.h.div_ceil(2));
        let mut rgba = vec![0u8; cw * ch * 4];
        let mut state = vec![OFF; cw * ch];
        for cy in 0..ch {
            for cx in 0..cw {
                let mut acc = Acc::default();
                let mut hole = false;
                for (dx, dy) in [(0, 0), (1, 0), (0, 1), (1, 1)] {
                    let (x, y) = (2 * cx + dx, 2 * cy + dy);
                    if x >= self.w || y >= self.h {
                        continue;
                    }
                    let i = y * self.w + x;
                    match self.state[i] {
                        HOLE => hole = true,
                        KNOWN => acc.add(&self.rgba[i * 4..i * 4 + 4], 1.0),
                        _ => {}
                    }
                }
                let ci = cy * cw + cx;
                if let Some(c) = acc.get() {
                    rgba[ci * 4..ci * 4 + 4].copy_from_slice(&c);
                }
                state[ci] = if hole {
                    HOLE
                } else if acc.w > 0.0 {
                    KNOWN
                } else {
                    OFF
                };
            }
        }
        Level::new(cw, ch, rgba, state)
    }
}

/// Read-only context for matching on one level.
struct Field<'a> {
    rgba: &'a [u8],
    state: &'a [u8],
    /// Pixels with a match of their own, whose patches vote: the hole, plus
    /// (in [`inpaint`]) the KNOWN band within a patch of it.
    voter: &'a [bool],
    valid: &'a [bool],
    /// See [`clean_targets`].
    clean: &'a [bool],
    /// Every valid center has its whole footprint KNOWN (not the fallback
    /// tier), so a clean target can take the fast path.
    full: bool,
    w: usize,
    h: usize,
    seed: u64,
    /// Kept apart per level so two levels never share a random stream.
    stream: u32,
}

/// Mean squared RGBA difference between the patch around `p` (hole estimate
/// included; OFF pixels skipped) and the source patch around `q` (KNOWN
/// pixels only). Infinity when nothing can be compared, never a free 0.0 —
/// that free score is what froze the old kernel on its random start. Gives up
/// early, returning infinity, once the patch cannot beat `best`.
fn patch_distance(f: &Field, p: (usize, usize), q: (usize, usize), best: f32) -> f32 {
    // mean = sum / count >= sum / PATCH_AREA, so past this the patch has lost.
    let limit = best * PATCH_AREA as f32;
    if f.full && f.clean[p.1 * f.w + p.0] {
        // Both patches whole, in bounds, every pixel comparable: each row is
        // one contiguous run of bytes on each side.
        let (r, run) = (PATCH_RADIUS, (2 * PATCH_RADIUS + 1) * 4);
        let mut sum = 0u32;
        for dy in 0..2 * r + 1 {
            let t0 = ((p.1 + dy - r) * f.w + p.0 - r) * 4;
            let s0 = ((q.1 + dy - r) * f.w + q.0 - r) * 4;
            sum += f.rgba[t0..t0 + run]
                .iter()
                .zip(&f.rgba[s0..s0 + run])
                .map(|(&a, &b)| {
                    let d = a as i32 - b as i32;
                    (d * d) as u32
                })
                .sum::<u32>();
            if sum as f32 > limit {
                return f32::INFINITY;
            }
        }
        return sum as f32 / PATCH_AREA as f32;
    }
    let r = PATCH_RADIUS as isize;
    let (px, py, qx, qy) = (p.0 as isize, p.1 as isize, q.0 as isize, q.1 as isize);
    let (w, h) = (f.w as isize, f.h as isize);
    let lo_x = (-r).max(-px).max(-qx);
    let hi_x = r.min(w - 1 - px).min(w - 1 - qx);
    let lo_y = (-r).max(-py).max(-qy);
    let hi_y = r.min(h - 1 - py).min(h - 1 - qy);
    let mut sum = 0u32;
    let mut count = 0u32;
    for dy in lo_y..=hi_y {
        let trow = ((py + dy) * w) as usize;
        let srow = ((qy + dy) * w) as usize;
        for dx in lo_x..=hi_x {
            let ti = trow + (px + dx) as usize;
            let si = srow + (qx + dx) as usize;
            if f.state[ti] == OFF || f.state[si] != KNOWN {
                continue;
            }
            let (a, b) = (&f.rgba[ti * 4..ti * 4 + 4], &f.rgba[si * 4..si * 4 + 4]);
            let mut d = 0u32;
            for c in 0..4 {
                let diff = a[c] as i32 - b[c] as i32;
                d += (diff * diff) as u32;
            }
            sum += d;
            count += 1;
        }
        if sum as f32 > limit {
            return f32::INFINITY;
        }
    }
    if count == 0 {
        f32::INFINITY
    } else {
        sum as f32 / count as f32
    }
}

/// A random valid source center for hole pixel `(x, y)`.
fn random_center(f: &Field, list: &[(u32, u32)], x: usize, y: usize, stream: u32) -> (u32, u32) {
    let mut rng = PixelRng::new(f.seed, x as u32, y as u32, f.stream.wrapping_add(stream));
    list[rng.next_below(list.len() as u32) as usize]
}

/// Propagation from the two neighbors this scan has already visited, then
/// random search around the best so far at a halving radius. Updates the
/// pixel's match and distance in place; never makes them worse.
#[allow(clippy::too_many_arguments)]
fn improve(
    f: &Field,
    nnf: &mut [(u32, u32)],
    nnd: &mut [f32],
    x: usize,
    y: usize,
    reverse: bool,
    round: u32,
    search: f64,
) {
    let i = y * f.w + x;
    let (mut best, mut best_d) = (nnf[i], nnd[i]);
    let step: isize = if reverse { 1 } else { -1 };
    for (ox, oy) in [(step, 0), (0, step)] {
        let (nx, ny) = (x as isize + ox, y as isize + oy);
        if nx < 0 || ny < 0 || nx >= f.w as isize || ny >= f.h as isize {
            continue;
        }
        let n = ny as usize * f.w + nx as usize;
        if !f.voter[n] {
            continue;
        }
        let (cx, cy) = (nnf[n].0 as isize - ox, nnf[n].1 as isize - oy);
        if cx < 0 || cy < 0 || cx >= f.w as isize || cy >= f.h as isize {
            continue;
        }
        let c = (cx as u32, cy as u32);
        if c == best || !f.valid[cy as usize * f.w + cx as usize] {
            continue;
        }
        let d = patch_distance(f, (x, y), (cx as usize, cy as usize), best_d);
        if d < best_d {
            best_d = d;
            best = c;
        }
    }
    let mut radius = search;
    let mut k = 0u32;
    while radius >= 1.0 {
        let stream = f.stream.wrapping_add(1000 + round * 100 + k);
        let mut rng = PixelRng::new(f.seed, x as u32, y as u32, stream);
        let cx = best.0 as i64 + (((rng.next_f64() * 2.0) - 1.0) * radius).round() as i64;
        let cy = best.1 as i64 + (((rng.next_f64() * 2.0) - 1.0) * radius).round() as i64;
        if cx >= 0 && cy >= 0 && (cx as usize) < f.w && (cy as usize) < f.h {
            let c = (cx as u32, cy as u32);
            if c != best && f.valid[cy as usize * f.w + cx as usize] {
                let d = patch_distance(f, (x, y), (cx as usize, cy as usize), best_d);
                if d < best_d {
                    best_d = d;
                    best = c;
                }
            }
        }
        radius *= ALPHA;
        k += 1;
    }
    nnf[i] = best;
    nnd[i] = best_d;
}

/// One PatchMatch pass over every HOLE pixel, forward or in reverse.
fn pass(
    f: &Field,
    nnf: &mut [(u32, u32)],
    nnd: &mut [f32],
    reverse: bool,
    round: u32,
    search: f64,
) {
    for s in 0..f.h {
        let y = if reverse { f.h - 1 - s } else { s };
        for t in 0..f.w {
            let x = if reverse { f.w - 1 - t } else { t };
            if f.voter[y * f.w + x] {
                improve(f, nnf, nnd, x, y, reverse, round, search);
            }
        }
    }
}

/// Rescore every HOLE pixel's current match against the current estimate.
fn rescore(f: &Field, nnf: &[(u32, u32)], nnd: &mut [f32]) {
    for i in 0..f.w * f.h {
        if f.voter[i] {
            let (x, y) = (i % f.w, i / f.w);
            nnd[i] = patch_distance(
                f,
                (x, y),
                (nnf[i].0 as usize, nnf[i].1 as usize),
                f32::INFINITY,
            );
        }
    }
}

/// The new estimate for every HOLE pixel: the weighted vote of every hole
/// patch that covers it, each voting what its own match has at that spot.
/// Weights fall off with match distance (`exp(-d / 2σ²)`, σ² the 75th
/// percentile of this level's distances), so poor matches count less.
fn vote(f: &Field, nnf: &[(u32, u32)], nnd: &[f32], uniform: bool) -> Vec<u8> {
    let mut out = f.rgba.to_vec();
    let mut ds: Vec<f32> = (0..f.w * f.h)
        .filter(|&i| f.voter[i] && nnd[i].is_finite())
        .map(|i| nnd[i])
        .collect();
    let sigma2 = if ds.is_empty() {
        1.0
    } else {
        let k = (ds.len() * 3 / 4).min(ds.len() - 1);
        *ds.select_nth_unstable_by(k, |a, b| a.total_cmp(b)).1
    }
    .max(1.0);
    let weight: Vec<f32> = nnd
        .iter()
        .zip(f.voter)
        .map(|(&d, &v)| match (v, uniform) {
            (false, _) => 0.0,
            (true, true) => 1.0,
            (true, false) if d.is_finite() => (-d / (2.0 * sigma2)).exp(),
            _ => 0.0,
        })
        .collect();
    let r = PATCH_RADIUS as isize;
    let (w, h) = (f.w as isize, f.h as isize);
    for y in 0..h {
        for x in 0..w {
            let i = (y * w + x) as usize;
            if f.state[i] != HOLE {
                continue;
            }
            let mut acc = Acc::default();
            for dy in -r..=r {
                for dx in -r..=r {
                    let (cx, cy) = (x - dx, y - dy);
                    if cx < 0 || cy < 0 || cx >= w || cy >= h {
                        continue;
                    }
                    let ci = (cy * w + cx) as usize;
                    if weight[ci] <= 0.0 {
                        continue;
                    }
                    let (sx, sy) = (nnf[ci].0 as isize + dx, nnf[ci].1 as isize + dy);
                    if sx < 0 || sy < 0 || sx >= w || sy >= h {
                        continue;
                    }
                    let si = (sy * w + sx) as usize;
                    if f.state[si] != KNOWN {
                        continue;
                    }
                    acc.add(&f.rgba[si * 4..si * 4 + 4], weight[ci]);
                }
            }
            if let Some(c) = acc.get() {
                out[i * 4..i * 4 + 4].copy_from_slice(&c);
            }
        }
    }
    out
}

/// Run `rounds` of match-and-vote on `level`, starting from `nnf`. With
/// `vote_first` (every level but the coarsest) the scaled-up matches vote
/// first, so the level starts from its own full-detail pixels rather than a
/// blurred enlargement of the coarser estimate.
#[allow(clippy::too_many_arguments)]
fn refine_level(
    level: &mut Level,
    valid: &[bool],
    full: bool,
    nnf: &mut [(u32, u32)],
    rounds: usize,
    search: f64,
    seed: u64,
    stream: u32,
    vote_first: bool,
) {
    let mut nnd = vec![f32::INFINITY; level.w * level.h];
    // The scaled-up coarse estimate: right in tone, short on detail.
    let guide = vote_first.then(|| level.rgba.clone());
    if vote_first {
        let f = Field {
            rgba: &level.rgba,
            state: &level.state,
            voter: &level.voter,
            valid,
            clean: &level.clean,
            full,
            w: level.w,
            h: level.h,
            seed,
            stream,
        };
        let next = vote(&f, nnf, &nnd, true);
        level.rgba = next;
        if let Some(g) = &guide {
            keep_tone(
                &mut level.rgba,
                g,
                &level.state,
                level.w,
                level.h,
                TONE_RADIUS,
            );
        }
    }
    for round in 0..rounds {
        let next = {
            let f = Field {
                rgba: &level.rgba,
                state: &level.state,
                voter: &level.voter,
                valid,
                clean: &level.clean,
                full,
                w: level.w,
                h: level.h,
                seed,
                stream,
            };
            rescore(&f, nnf, &mut nnd);
            pass(&f, nnf, &mut nnd, false, 2 * round as u32, search);
            pass(&f, nnf, &mut nnd, true, 2 * round as u32 + 1, search);
            vote(&f, nnf, &nnd, false)
        };
        level.rgba = next;
        if let Some(g) = &guide {
            keep_tone(
                &mut level.rgba,
                g,
                &level.state,
                level.w,
                level.h,
                TONE_RADIUS,
            );
        }
    }
}

/// Pull the low frequencies of the HOLE estimate in `est` back to `guide`'s:
/// each hole pixel moves by the average `guide - est` of the hole pixels
/// within `r` (a box, hole pixels only, so the edge of the hole is not
/// diluted by the zeros outside it). Detail finer than the box stays as the
/// vote made it; the tone comes from the coarser level, where matching sees
/// it instead of noise. Color channels only.
fn keep_tone(est: &mut [u8], guide: &[u8], state: &[u8], w: usize, h: usize, r: usize) {
    const CH: usize = 4; // r, g, b, and the hole weight
    let mut diff = vec![0f32; w * h * CH];
    for i in 0..w * h {
        if state[i] == HOLE {
            for c in 0..3 {
                diff[i * CH + c] = guide[i * 4 + c] as f32 - est[i * 4 + c] as f32;
            }
            diff[i * CH + 3] = 1.0;
        }
    }
    // Separable box sums: rows, then columns.
    let mut rows = vec![0f32; w * h * CH];
    for y in 0..h {
        let mut acc = [0f32; CH];
        for x in 0..w + r {
            if x < w {
                for c in 0..CH {
                    acc[c] += diff[(y * w + x) * CH + c];
                }
            }
            if x > 2 * r {
                for c in 0..CH {
                    acc[c] -= diff[(y * w + x - 2 * r - 1) * CH + c];
                }
            }
            if x >= r {
                rows[(y * w + x - r) * CH..(y * w + x - r) * CH + CH].copy_from_slice(&acc);
            }
        }
    }
    let mut sums = vec![0f32; w * h * CH];
    for x in 0..w {
        let mut acc = [0f32; CH];
        for y in 0..h + r {
            if y < h {
                for c in 0..CH {
                    acc[c] += rows[(y * w + x) * CH + c];
                }
            }
            if y > 2 * r {
                for c in 0..CH {
                    acc[c] -= rows[((y - 2 * r - 1) * w + x) * CH + c];
                }
            }
            if y >= r {
                sums[((y - r) * w + x) * CH..((y - r) * w + x) * CH + CH].copy_from_slice(&acc);
            }
        }
    }
    for i in 0..w * h {
        let n = sums[i * CH + 3];
        if state[i] != HOLE || n <= 0.0 {
            continue;
        }
        for c in 0..3 {
            let v = est[i * 4 + c] as f32 + sums[i * CH + c] / n;
            est[i * 4 + c] = v.round().clamp(0.0, 255.0) as u8;
        }
    }
}

/// Scale a coarse level's matches and estimate up to `fine`: each fine voter
/// starts on its coarse match, doubled and offset to the same corner (or a
/// random source when that doesn't fit), and each fine hole pixel with the
/// coarse estimate sampled bilinearly (OFF pixels skipped).
fn upsample(
    coarse: &Level,
    coarse_nnf: &[(u32, u32)],
    fine: &mut Level,
    valid: &[bool],
    list: &[(u32, u32)],
    seed: u64,
    stream: u32,
) -> Vec<(u32, u32)> {
    let (w, h) = (fine.w, fine.h);
    let mut nnf: Vec<(u32, u32)> = (0..w * h)
        .map(|i| ((i % w) as u32, (i / w) as u32))
        .collect();
    let f = Field {
        rgba: &[],
        state: &fine.state,
        voter: &fine.voter,
        valid,
        clean: &fine.clean,
        full: false,
        w,
        h,
        seed,
        stream,
    };
    for y in 0..h {
        for x in 0..w {
            let i = y * w + x;
            if !fine.voter[i] {
                continue;
            }
            let ci = (y / 2).min(coarse.h - 1) * coarse.w + (x / 2).min(coarse.w - 1);
            let (cx, cy) = coarse_nnf[ci];
            let pick = [
                (2 * cx as usize + x % 2, 2 * cy as usize + y % 2),
                (2 * cx as usize, 2 * cy as usize),
            ]
            .into_iter()
            .find(|&(sx, sy)| coarse.voter[ci] && sx < w && sy < h && valid[sy * w + sx]);
            nnf[i] = match pick {
                Some((sx, sy)) => (sx as u32, sy as u32),
                None => random_center(&f, list, x, y, INIT_STREAM),
            };
            if fine.state[i] != HOLE {
                continue;
            }
            // Bilinear sample of the coarse level at this pixel's center.
            let fx = ((x as f32 + 0.5) / 2.0 - 0.5).max(0.0);
            let fy = ((y as f32 + 0.5) / 2.0 - 0.5).max(0.0);
            let (x0, y0) = (
                (fx as usize).min(coarse.w - 1),
                (fy as usize).min(coarse.h - 1),
            );
            let (x1, y1) = ((x0 + 1).min(coarse.w - 1), (y0 + 1).min(coarse.h - 1));
            let (tx, ty) = (fx - x0 as f32, fy - y0 as f32);
            let mut acc = Acc::default();
            for (sx, sy, wt) in [
                (x0, y0, (1.0 - tx) * (1.0 - ty)),
                (x1, y0, tx * (1.0 - ty)),
                (x0, y1, (1.0 - tx) * ty),
                (x1, y1, tx * ty),
            ] {
                let ci = sy * coarse.w + sx;
                if coarse.state[ci] != OFF && wt > 0.0 {
                    acc.add(&coarse.rgba[ci * 4..ci * 4 + 4], wt);
                }
            }
            if let Some(c) = acc.get() {
                fine.rgba[i * 4..i * 4 + 4].copy_from_slice(&c);
            }
        }
    }
    nnf
}

/// Fill every HOLE pixel of `level0`, coarse to fine. Needs at least one
/// KNOWN pixel.
fn fill_pyramid(level0: Level, seed: u64) -> Level {
    let mut levels = vec![level0];
    let (valid0, full0) = source_centers(&levels[0].state, levels[0].w, levels[0].h);
    let mut valids = vec![valid0];
    loop {
        let last = &levels[levels.len() - 1];
        if hole_depth(&last.state, last.w, last.h) <= COARSE_DEPTH {
            break;
        }
        let next = last.halve();
        if next.w < MIN_LEVEL_SIDE || next.h < MIN_LEVEL_SIDE {
            break;
        }
        let valid = valid_centers(&next.state, next.w, next.h, PATCH_RADIUS);
        let sources = valid.iter().filter(|&&v| v).count();
        let holes = next.state.iter().filter(|&&s| s == HOLE).count();
        if sources < MIN_SOURCE_PATCHES.max(holes / 2) {
            break;
        }
        levels.push(next);
        valids.push(valid);
    }

    let top = levels.len() - 1;
    let mut nnf: Vec<(u32, u32)> = Vec::new();
    for l in (0..=top).rev() {
        let stream = (l as u32 + 1) << 20;
        let list = center_list(&valids[l], levels[l].w);
        if list.is_empty() {
            return levels.swap_remove(0);
        }
        if l == top {
            let lv = &mut levels[l];
            onion_fill(&mut lv.rgba, &lv.state, lv.w, lv.h);
            let f = Field {
                rgba: &[],
                state: &lv.state,
                voter: &lv.voter,
                valid: &valids[l],
                clean: &lv.clean,
                full: false,
                w: lv.w,
                h: lv.h,
                seed,
                stream,
            };
            nnf = (0..lv.w * lv.h)
                .map(|i| {
                    let (x, y) = (i % lv.w, i / lv.w);
                    if lv.voter[i] {
                        random_center(&f, &list, x, y, INIT_STREAM)
                    } else {
                        (x as u32, y as u32)
                    }
                })
                .collect();
        } else {
            let (lo, hi) = levels.split_at_mut(l + 1);
            nnf = upsample(&hi[0], &nnf, &mut lo[l], &valids[l], &list, seed, stream);
        }
        let rounds = if l == top {
            COARSE_ROUNDS
        } else if l == 0 {
            FINE_ROUNDS
        } else {
            MID_ROUNDS
        };
        let search = if l == top {
            levels[l].w.max(levels[l].h) as f64
        } else {
            SHORT_SEARCH
        };
        refine_level(
            &mut levels[l],
            &valids[l],
            // Only level 0 can be on the fallback tier: coarser levels are
            // added only with full-footprint sources.
            l > 0 || full0,
            &mut nnf,
            rounds,
            search,
            seed,
            stream,
            l != top,
        );
    }
    levels.swap_remove(0)
}

// ── Public entry points ─────────────────────────────────────────────────────

/// Single-level nearest-neighbor field for `mask` over `image` (`w*h*4` RGBA):
/// `nnf[y*w+x]` is the center of the source patch that best matches the patch
/// around a masked pixel, scored against an inward-filled estimate of the
/// hole; unmasked pixels hold an identity self-pointer. Matches never point
/// into the hole, except when no unmasked pixel exists at all (every pixel
/// then falls back to itself). Empty on malformed input; never panics.
pub fn compute_nnf(image: &[u8], w: usize, h: usize, mask: &[bool], seed: u64) -> Vec<(u32, u32)> {
    if w == 0 || h == 0 || mask.len() != w * h || image.len() != w * h * 4 {
        return Vec::new();
    }
    let state = states_from_mask(mask);
    let (valid, full) = source_centers(&state, w, h);
    let clean = clean_targets(&state, w, h);
    let list = center_list(&valid, w);
    let identity = |i: usize| ((i % w) as u32, (i / w) as u32);
    if list.is_empty() {
        return (0..w * h).map(identity).collect();
    }
    let mut est = image.to_vec();
    onion_fill(&mut est, &state, w, h);
    let f = Field {
        rgba: &est,
        state: &state,
        voter: mask,
        valid: &valid,
        clean: &clean,
        full,
        w,
        h,
        seed,
        stream: 0,
    };
    let mut nnf: Vec<(u32, u32)> = (0..w * h)
        .map(|i| {
            if mask[i] {
                random_center(&f, &list, i % w, i / w, INIT_STREAM)
            } else {
                identity(i)
            }
        })
        .collect();
    let mut nnd = vec![f32::INFINITY; w * h];
    rescore(&f, &nnf, &mut nnd);
    for iter in 0..NUM_ITERATIONS {
        pass(
            &f,
            &mut nnf,
            &mut nnd,
            iter % 2 == 1,
            iter as u32,
            w.max(h) as f64,
        );
    }
    nnf
}

/// Reconstruct the masked region of `image` from `nnf` by uniform patch
/// voting: every masked pixel is the average, over every masked patch center
/// within `PATCH_RADIUS`, of what that center's match has at the same offset.
/// Pixels with no vote, unmasked pixels and malformed input come back
/// unchanged. ([`inpaint`] votes with weights; this is the plain form.)
pub fn fill_from_nnf(
    image: &[u8],
    w: usize,
    h: usize,
    mask: &[bool],
    nnf: &[(u32, u32)],
) -> Vec<u8> {
    let mut out = image.to_vec();
    if w == 0 || h == 0 || mask.len() != w * h || image.len() != w * h * 4 || nnf.len() != w * h {
        return out;
    }
    let r = PATCH_RADIUS as i64;
    for y in 0..h {
        for x in 0..w {
            let i = y * w + x;
            if !mask[i] {
                continue;
            }
            let (px, py) = (x as i64, y as i64);
            let mut sum = [0.0f64; 4];
            let mut count = 0u32;
            for dy in -r..=r {
                for dx in -r..=r {
                    let (pcx, pcy) = (px - dx, py - dy);
                    if pcx < 0 || pcy < 0 || pcx >= w as i64 || pcy >= h as i64 {
                        continue;
                    }
                    let pci = pcy as usize * w + pcx as usize;
                    if !mask[pci] {
                        continue;
                    }
                    let (mx, my) = nnf[pci];
                    let (sx, sy) = (mx as i64 + dx, my as i64 + dy);
                    if sx < 0 || sy < 0 || sx >= w as i64 || sy >= h as i64 {
                        continue;
                    }
                    let si = sy as usize * w + sx as usize;
                    if mask[si] {
                        continue;
                    }
                    for (c, acc) in sum.iter_mut().enumerate() {
                        *acc += image[si * 4 + c] as f64;
                    }
                    count += 1;
                }
            }
            if count > 0 {
                for c in 0..4 {
                    out[i * 4 + c] = (sum[c] / count as f64).round().clamp(0.0, 255.0) as u8;
                }
            }
        }
    }
    out
}

/// Box-dilate `mask` by `r` pixels (Chebyshev), separably.
fn dilate(mask: &[bool], w: usize, h: usize, r: usize) -> Vec<bool> {
    let run = |get: &dyn Fn(usize) -> bool, n: usize| -> Vec<bool> {
        let mut out = vec![false; n];
        let mut last: Option<usize> = None;
        for (i, o) in out.iter_mut().enumerate() {
            if get(i) {
                last = Some(i);
            }
            *o = last.is_some_and(|l| i - l <= r);
        }
        let mut next: Option<usize> = None;
        for i in (0..n).rev() {
            if get(i) {
                next = Some(i);
            }
            if next.is_some_and(|l| l - i <= r) {
                out[i] = true;
            }
        }
        out
    };
    let mut rows = vec![false; w * h];
    for y in 0..h {
        let line = run(&|x| mask[y * w + x], w);
        rows[y * w..y * w + w].copy_from_slice(&line);
    }
    let mut out = vec![false; w * h];
    for x in 0..w {
        let col = run(&|y| rows[y * w + x], h);
        for (y, v) in col.into_iter().enumerate() {
            out[y * w + x] = v;
        }
    }
    out
}

/// Fill the masked region of `image` (`w*h*4` RGBA) from the rest of it —
/// see the module doc for how. Returns a new buffer: unmasked pixels are
/// copied through unchanged, and so is everything when no source pixel
/// exists or the input is malformed. When the hole sits in an opaque photo
/// the fill is fully opaque.
pub fn inpaint(image: &[u8], w: usize, h: usize, mask: &[bool], seed: u64) -> Vec<u8> {
    let mut out = image.to_vec();
    if w == 0 || h == 0 || mask.len() != w * h || image.len() != w * h * 4 {
        return out;
    }
    // The hole's bounding box, then the crop around it.
    let (mut x0, mut y0, mut x1, mut y1) = (usize::MAX, usize::MAX, 0, 0);
    for (i, _) in mask.iter().enumerate().filter(|(_, &m)| m) {
        let (x, y) = (i % w, i / w);
        x0 = x0.min(x);
        y0 = y0.min(y);
        x1 = x1.max(x + 1);
        y1 = y1.max(y + 1);
    }
    if x0 == usize::MAX {
        return out;
    }
    let margin = ((x1 - x0).max(y1 - y0) / 2).clamp(CROP_MIN_MARGIN, CROP_MAX_MARGIN);
    let (cx0, cy0) = (x0.saturating_sub(margin), y0.saturating_sub(margin));
    let (cx1, cy1) = ((x1 + margin).min(w), (y1 + margin).min(h));
    let (cw, ch) = (cx1 - cx0, cy1 - cy0);
    let mut rgba = Vec::with_capacity(cw * ch * 4);
    let mut hole = Vec::with_capacity(cw * ch);
    for y in cy0..cy1 {
        rgba.extend_from_slice(&image[(y * w + cx0) * 4..(y * w + cx1) * 4]);
        hole.extend_from_slice(&mask[y * w + cx0..y * w + cx1]);
    }

    // Opaque photo or cut-out? Look at the pixels just outside the hole.
    let near = dilate(&hole, cw, ch, RING);
    let (mut ring, mut solid) = (0usize, 0usize);
    for i in 0..cw * ch {
        if near[i] && !hole[i] {
            ring += 1;
            solid += (rgba[i * 4 + 3] == 255) as usize;
        }
    }
    let opaque = ring > 0 && solid * 2 >= ring;
    let states = |skip_clear: bool| -> Vec<u8> {
        (0..cw * ch)
            .map(|i| {
                if hole[i] {
                    HOLE
                } else if skip_clear && rgba[i * 4 + 3] < 255 {
                    OFF
                } else {
                    KNOWN
                }
            })
            .collect()
    };
    let mut state = states(opaque);
    if !state.contains(&KNOWN) {
        state = states(false);
        if !state.contains(&KNOWN) {
            return out;
        }
    }

    let filled = fill_pyramid(Level::new(cw, ch, rgba, state), seed);
    for y in 0..ch {
        for x in 0..cw {
            let ci = y * cw + x;
            if !hole[ci] {
                continue;
            }
            let oi = ((y + cy0) * w + x + cx0) * 4;
            out[oi..oi + 4].copy_from_slice(&filled.rgba[ci * 4..ci * 4 + 4]);
            if opaque {
                out[oi + 3] = 255;
            }
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Flat-fill an RGBA buffer, pixel by pixel, from a coordinate function —
    /// same fixture idiom as `edges.rs`'s test module.
    fn rgba(w: usize, h: usize, f: impl Fn(usize, usize) -> [u8; 4]) -> Vec<u8> {
        let mut v = vec![0u8; w * h * 4];
        for y in 0..h {
            for x in 0..w {
                v[(y * w + x) * 4..(y * w + x) * 4 + 4].copy_from_slice(&f(x, y));
            }
        }
        v
    }

    /// A rectangular hole `[x0,x1) x [y0,y1)` as a `w*h` selection mask.
    fn rect_mask(w: usize, h: usize, x0: usize, y0: usize, x1: usize, y1: usize) -> Vec<bool> {
        let mut m = vec![false; w * h];
        for y in y0..y1 {
            for x in x0..x1 {
                m[y * w + x] = true;
            }
        }
        m
    }

    #[test]
    fn nnf_never_points_into_the_hole() {
        // 20x20 image, a 6x6 hole well clear of the border — plenty of
        // source region left, so every masked pixel has real candidates.
        let (w, h) = (20, 20);
        let image = rgba(w, h, |x, y| {
            [(x * 7 % 256) as u8, (y * 11 % 256) as u8, 90, 255]
        });
        let mask = rect_mask(w, h, 7, 7, 13, 13);
        let nnf = compute_nnf(&image, w, h, &mask, 42);
        assert_eq!(nnf.len(), w * h);
        for y in 0..h {
            for x in 0..w {
                let i = y * w + x;
                if !mask[i] {
                    continue;
                }
                let (mx, my) = nnf[i];
                assert!(
                    (mx as usize) < w && (my as usize) < h,
                    "match must stay in bounds"
                );
                let mi = my as usize * w + mx as usize;
                assert!(
                    !mask[mi],
                    "masked pixel ({x},{y}) matched into the hole at ({mx},{my})"
                );
            }
        }
    }

    #[test]
    fn deterministic_with_a_fixed_seed() {
        let (w, h) = (16, 16);
        let image = rgba(w, h, |x, y| [(x * 13) as u8, (y * 17) as u8, 200, 255]);
        let mask = rect_mask(w, h, 5, 5, 10, 10);
        let a = compute_nnf(&image, w, h, &mask, 7);
        let b = compute_nnf(&image, w, h, &mask, 7);
        assert_eq!(
            a, b,
            "same input + same seed must give a byte-identical NNF"
        );
    }

    #[test]
    fn different_seeds_are_free_to_differ() {
        // Not a hard requirement, but a sanity check that the seed is
        // actually threaded through and not silently ignored.
        let (w, h) = (24, 24);
        let image = rgba(w, h, |x, y| {
            [(x * 5) as u8, (y * 3) as u8, (x ^ y) as u8, 255]
        });
        let mask = rect_mask(w, h, 6, 6, 18, 18);
        let a = compute_nnf(&image, w, h, &mask, 1);
        let b = compute_nnf(&image, w, h, &mask, 2);
        assert_ne!(
            a, b,
            "different seeds should (almost certainly) diverge somewhere \
             — a suspicious pass here would mean the seed isn't wired in"
        );
    }

    #[test]
    fn flat_color_source_converges_to_that_color() {
        // The whole image is flat blue, EXCEPT the hole itself is filled with
        // a garbage color standing in for "the object being removed" — its
        // value must never leak into the match (the hole is compared on its
        // inward-filled estimate, never on the pixels being removed). If the
        // NNF is correct, every masked pixel's match lands on blue.
        const BLUE: [u8; 4] = [10, 20, 200, 255];
        const GARBAGE: [u8; 4] = [255, 0, 255, 255];
        let (w, h) = (24, 24);
        let mask = rect_mask(w, h, 8, 8, 16, 16);
        let image = rgba(w, h, |x, y| if mask[y * w + x] { GARBAGE } else { BLUE });
        let nnf = compute_nnf(&image, w, h, &mask, 99);
        for y in 0..h {
            for x in 0..w {
                let i = y * w + x;
                if !mask[i] {
                    continue;
                }
                let (mx, my) = nnf[i];
                let mi = my as usize * w + mx as usize;
                let px = &image[mi * 4..mi * 4 + 4];
                assert_eq!(
                    px, &BLUE,
                    "masked pixel ({x},{y}) should converge on the flat blue \
                     source, not the garbage hole colour"
                );
            }
        }
    }

    #[test]
    fn one_pixel_mask_does_not_panic_and_matches_outside_itself() {
        let (w, h) = (10, 10);
        let image = rgba(w, h, |x, y| [(x * 20) as u8, (y * 20) as u8, 128, 255]);
        let mut mask = vec![false; w * h];
        mask[5 * w + 5] = true;
        let nnf = compute_nnf(&image, w, h, &mask, 3);
        assert_eq!(nnf.len(), w * h);
        let (mx, my) = nnf[5 * w + 5];
        assert!(
            !mask[my as usize * w + mx as usize],
            "must not match itself"
        );
    }

    #[test]
    fn mask_touching_the_image_edge_does_not_panic() {
        let (w, h) = (12, 12);
        let image = rgba(w, h, |x, y| [(x * 9) as u8, (y * 9) as u8, 60, 255]);
        // Hole hugs the top-left corner, including the literal border.
        let mask = rect_mask(w, h, 0, 0, 4, 4);
        let nnf = compute_nnf(&image, w, h, &mask, 5);
        assert_eq!(nnf.len(), w * h);
        for y in 0..h {
            for x in 0..w {
                let i = y * w + x;
                if !mask[i] {
                    continue;
                }
                let (mx, my) = nnf[i];
                assert!((mx as usize) < w && (my as usize) < h);
                assert!(!mask[my as usize * w + mx as usize]);
            }
        }
    }

    #[test]
    fn whole_image_masked_is_a_safe_no_op_not_a_panic() {
        // No source pixel exists anywhere — the one documented exception to
        // "never points into the hole" (see `compute_nnf`'s doc comment).
        let (w, h) = (6, 6);
        let image = rgba(w, h, |_, _| [1, 2, 3, 255]);
        let mask = vec![true; w * h];
        let nnf = compute_nnf(&image, w, h, &mask, 11);
        assert_eq!(nnf.len(), w * h);
        for (i, &(mx, my)) in nnf.iter().enumerate() {
            assert_eq!(
                (mx as usize, my as usize),
                (i % w, i / w),
                "with no source anywhere, every pixel must fall back to its own identity"
            );
        }
    }

    #[test]
    fn degenerate_empty_image_does_not_panic() {
        assert_eq!(compute_nnf(&[], 0, 0, &[], 1).len(), 0);
        assert_eq!(compute_nnf(&[1, 2, 3, 4], 1, 1, &[false], 1).len(), 1);
    }

    #[test]
    fn mismatched_buffer_lengths_return_empty_instead_of_panicking() {
        // Mask length disagrees with w*h — a caller bug, not something the
        // kernel should ever panic across the wasm boundary over.
        assert_eq!(compute_nnf(&[0; 400], 10, 10, &[false; 5], 1).len(), 0);
        assert_eq!(compute_nnf(&[0; 4], 10, 10, &[false; 100], 1).len(), 0);
    }

    #[test]
    fn valid_source_centers_excludes_any_footprint_touching_the_mask() {
        let (w, h) = (20, 20);
        let mask = rect_mask(w, h, 4, 4, 6, 6); // a 2x2 hole
        let valid = valid_source_centers(&mask, w, h, PATCH_RADIUS);
        assert!(!valid[4 * w + 4], "the hole itself is never a valid center");
        assert!(
            !valid[6 * w + 6],
            "in bounds, but its 7x7 footprint still reaches into the hole"
        );
        assert!(
            valid[14 * w + 14],
            "far from the hole, with room for the full footprint, is valid"
        );
    }

    // ── Fill ─────────────────────────────────────────────────────────────

    #[test]
    fn filled_region_contains_zero_original_hole_pixels() {
        // Every masked pixel starts as an obvious garbage color; after
        // inpainting, NONE of them may still hold that exact color — every
        // one must have actually changed.
        const GARBAGE: [u8; 4] = [255, 0, 255, 255];
        let (w, h) = (24, 24);
        let mask = rect_mask(w, h, 8, 8, 16, 16);
        let image = rgba(w, h, |x, y| {
            if mask[y * w + x] {
                GARBAGE
            } else {
                [10, 20, 200, 255]
            }
        });
        let out = inpaint(&image, w, h, &mask, 21);
        for y in 0..h {
            for x in 0..w {
                let i = y * w + x;
                if !mask[i] {
                    continue;
                }
                let px = &out[i * 4..i * 4 + 4];
                assert_ne!(
                    px, &GARBAGE,
                    "masked pixel ({x},{y}) still holds its original garbage color"
                );
            }
        }
    }

    #[test]
    fn output_dimensions_are_unchanged() {
        let (w, h) = (17, 13); // deliberately non-square, no patch-radius alignment
        let mask = rect_mask(w, h, 3, 3, 9, 9);
        let image = rgba(w, h, |x, y| [(x * 7) as u8, (y * 5) as u8, 30, 255]);
        let out = inpaint(&image, w, h, &mask, 4);
        assert_eq!(out.len(), image.len());
        assert_eq!(out.len(), w * h * 4);
    }

    #[test]
    fn deterministic_fill_same_seed_is_byte_identical() {
        let (w, h) = (20, 20);
        let mask = rect_mask(w, h, 6, 6, 14, 14);
        let image = rgba(w, h, |x, y| {
            [(x * 11) as u8, (y * 13) as u8, (x ^ y) as u8, 255]
        });
        let a = inpaint(&image, w, h, &mask, 55);
        let b = inpaint(&image, w, h, &mask, 55);
        assert_eq!(
            a, b,
            "same input + same seed must give a byte-identical fill"
        );
    }

    #[test]
    fn unmasked_pixels_pass_through_byte_identical() {
        let (w, h) = (18, 18);
        let mask = rect_mask(w, h, 5, 5, 11, 11);
        let image = rgba(w, h, |x, y| [(x * 3) as u8, (y * 9) as u8, 77, 255]);
        let out = inpaint(&image, w, h, &mask, 8);
        for y in 0..h {
            for x in 0..w {
                let i = y * w + x;
                if mask[i] {
                    continue;
                }
                assert_eq!(
                    &out[i * 4..i * 4 + 4],
                    &image[i * 4..i * 4 + 4],
                    "unmasked pixel ({x},{y}) must be untouched"
                );
            }
        }
    }

    #[test]
    fn flat_color_source_fills_exactly_that_color() {
        const BLUE: [u8; 4] = [10, 20, 200, 255];
        const GARBAGE: [u8; 4] = [255, 0, 255, 255];
        let (w, h) = (24, 24);
        let mask = rect_mask(w, h, 8, 8, 16, 16);
        let image = rgba(w, h, |x, y| if mask[y * w + x] { GARBAGE } else { BLUE });
        let out = inpaint(&image, w, h, &mask, 3);
        for y in 0..h {
            for x in 0..w {
                let i = y * w + x;
                if !mask[i] {
                    continue;
                }
                assert_eq!(
                    &out[i * 4..i * 4 + 4],
                    &BLUE,
                    "masked pixel ({x},{y}) should fill to EXACTLY the flat blue \
                     — every contributing vote agrees, so no rounding drift either"
                );
            }
        }
    }

    #[test]
    fn whole_image_masked_is_a_safe_no_op_fill() {
        // No source pixel exists anywhere — `compute_nnf`'s one documented
        // exception. `fill_from_nnf` must leave every pixel exactly as it
        // was rather than fabricate a color from nothing.
        let (w, h) = (6, 6);
        let image = rgba(w, h, |x, y| [(x * 40) as u8, (y * 40) as u8, 5, 255]);
        let mask = vec![true; w * h];
        let out = inpaint(&image, w, h, &mask, 12);
        assert_eq!(out, image, "no source anywhere ⇒ untouched, not fabricated");
    }

    #[test]
    fn degenerate_inputs_do_not_panic() {
        assert_eq!(inpaint(&[], 0, 0, &[], 1).len(), 0);
        // Mismatched mask/image lengths — an internal-API caller bug, not
        // something that should ever panic across the eventual wasm
        // boundary.
        assert_eq!(
            fill_from_nnf(&[0; 400], 10, 10, &[false; 5], &[(0, 0); 100]).len(),
            400
        );
        assert_eq!(
            fill_from_nnf(&[0; 4], 10, 10, &[false; 100], &[(0, 0); 100]).len(),
            4
        );
        // A 1px mask and a mask touching the image edge, end to end.
        let (w, h) = (10, 10);
        let image = rgba(w, h, |x, y| [(x * 20) as u8, (y * 20) as u8, 128, 255]);
        let mut one_px = vec![false; w * h];
        one_px[5 * w + 5] = true;
        assert_eq!(inpaint(&image, w, h, &one_px, 2).len(), image.len());
        let edge_mask = rect_mask(w, h, 0, 0, 3, 3);
        assert_eq!(inpaint(&image, w, h, &edge_mask, 2).len(), image.len());
    }

    #[test]
    fn fill_from_nnf_matches_exactly_for_a_single_isolated_hole_pixel() {
        // Only ONE pixel is masked, so the only patch that "covers" it is
        // its own (dx=dy=0) — no neighbouring masked pixel exists to also
        // vote. The expected output is therefore EXACTLY the color at its
        // own nnf match, not an average of several contributions — a
        // maximally precise check of the voting arithmetic, decoupled from
        // `compute_nnf`'s randomness (this test hand-builds the NNF).
        let (w, h) = (10, 10);
        let mut image = rgba(w, h, |x, y| [(x * 10) as u8, (y * 10) as u8, 50, 255]);
        let hole_i = 5 * w + 5;
        image[hole_i * 4..hole_i * 4 + 4].copy_from_slice(&[9, 9, 9, 9]);
        let mut mask = vec![false; w * h];
        mask[hole_i] = true;
        let mut nnf = vec![(0u32, 0u32); w * h];
        for y in 0..h {
            for x in 0..w {
                nnf[y * w + x] = (x as u32, y as u32);
            }
        }
        let source = (1u32, 1u32);
        nnf[hole_i] = source;
        let out = fill_from_nnf(&image, w, h, &mask, &nnf);
        let source_i = source.1 as usize * w + source.0 as usize;
        assert_eq!(
            &out[hole_i * 4..hole_i * 4 + 4],
            &image[source_i * 4..source_i * 4 + 4]
        );
    }

    #[test]
    fn fill_from_nnf_blends_multiple_covering_patches() {
        let (w, h) = (10, 10);
        // R is a simple x-ramp so every candidate's expected contribution is
        // easy to predict by hand; G/B/A stay flat so only R needs checking.
        let image = rgba(w, h, |x, _| [(x * 10) as u8, 100, 100, 255]);
        let (p0, p1) = ((5usize, 5usize), (6usize, 5usize)); // adjacent hole pixels
        let mut mask = vec![false; w * h];
        mask[p0.1 * w + p0.0] = true;
        mask[p1.1 * w + p1.0] = true;
        let mut nnf = vec![(0u32, 0u32); w * h];
        for y in 0..h {
            for x in 0..w {
                nnf[y * w + x] = (x as u32, y as u32);
            }
        }
        nnf[p0.1 * w + p0.0] = (1, 1); // R = 10
        nnf[p1.1 * w + p1.0] = (3, 1); // R = 30
        let out = fill_from_nnf(&image, w, h, &mask, &nnf);
        // p0 blends two votes: its own match ((1,1), R=10, offset (0,0)) and
        // p1's match shifted by the offset from p1 to p0 ((3,1) + (-1,0) =
        // (2,1), R=20). Average of 10 and 20 is 15 — exact, no rounding.
        let out_r0 = out[(p0.1 * w + p0.0) * 4];
        assert_eq!(
            out_r0, 15,
            "average of R=10 (own match) and R=20 (neighbour's shifted match)"
        );
    }

    // ── The pyramid fill (docs/24-Remove-Fill-Plan.md) ─────────────────

    /// Mean step between horizontal neighbors inside the mask, on RGB.
    fn noise_in(out: &[u8], w: usize, mask: &[bool]) -> f64 {
        let (mut sum, mut n) = (0.0, 0.0);
        for i in 1..mask.len() {
            if mask[i] && mask[i - 1] && i % w != 0 {
                for c in 0..3 {
                    sum += out[i * 4 + c].abs_diff(out[(i - 1) * 4 + c]) as f64 / 3.0;
                }
                n += 1.0;
            }
        }
        sum / n
    }

    #[test]
    fn a_patch_with_nothing_to_compare_never_scores_a_free_zero() {
        // The old kernel's bug: a patch deep in the hole compared only its
        // known pixels, had none, and scored a perfect 0.0 that no real match
        // could beat. Here an all-OFF target patch compares nothing.
        let (w, h) = (16, 16);
        let rgba = vec![128u8; w * h * 4];
        let mut state = vec![KNOWN; w * h];
        for y in 0..8 {
            for x in 0..8 {
                state[y * w + x] = OFF;
            }
        }
        let valid = valid_centers(&state, w, h, PATCH_RADIUS);
        let voter = vec![false; w * h];
        let f = Field {
            rgba: &rgba,
            state: &state,
            voter: &voter,
            valid: &valid,
            clean: &clean_targets(&state, w, h),
            full: true,
            w,
            h,
            seed: 1,
            stream: 0,
        };
        assert_eq!(
            patch_distance(&f, (3, 3), (11, 11), f32::INFINITY),
            f32::INFINITY
        );
        assert_eq!(patch_distance(&f, (11, 4), (11, 11), f32::INFINITY), 0.0);
    }

    #[test]
    fn a_large_hole_in_a_gradient_fills_smoothly() {
        // 40 x 40 hole in a 120 x 100 diagonal gradient: 20 px deep, far past
        // what the single-level kernel could reach. One direction, like the
        // card's: a fill copies patches, so the hole's colors must exist
        // outside it (along the same diagonal).
        let (w, h) = (120, 100);
        let image = rgba(w, h, |x, y| {
            let t = (x + y) as f64 / 220.0;
            [
                (230.0 - 90.0 * t) as u8,
                (240.0 - 60.0 * t) as u8,
                (250.0 - 30.0 * t) as u8,
                255,
            ]
        });
        let mask = rect_mask(w, h, 40, 30, 80, 70);
        let out = inpaint(&image, w, h, &mask, 9);
        let n = noise_in(&out, w, &mask);
        assert!(n < 1.5, "static: mean neighbor step {n:.2}");
        // And the tone is the gradient's, not some other part of the image.
        let i = (50 * w + 60) * 4;
        for c in 0..3 {
            let d = out[i + c].abs_diff(image[i + c]);
            assert!(
                d <= 4,
                "channel {c} is {d} off the gradient at the hole's center"
            );
        }
    }

    #[test]
    fn a_transparent_margin_around_an_opaque_photo_is_not_source_material() {
        // A 10 px clear margin around an opaque photo; the hole is near the
        // photo's corner, so the margin is inside the crop.
        let (w, h) = (80, 60);
        let image = rgba(w, h, |x, y| {
            if x < 10 || y < 10 || x >= 70 || y >= 50 {
                [0, 0, 0, 0]
            } else {
                [200, 150, 100, 255]
            }
        });
        let mask = rect_mask(w, h, 14, 14, 34, 30);
        let out = inpaint(&image, w, h, &mask, 4);
        for i in (0..w * h).filter(|&i| mask[i]) {
            assert_eq!(&out[i * 4..i * 4 + 4], &[200, 150, 100, 255], "pixel {i}");
        }
    }

    #[test]
    fn a_hole_in_a_cut_out_keeps_its_transparency() {
        // A hole whose surroundings are mostly clear (a cut-out on its own
        // layer) still draws on clear pixels, and the fill is not forced
        // opaque.
        let (w, h) = (60, 60);
        let image = rgba(w, h, |x, _| {
            if x < 8 {
                [255, 0, 0, 255]
            } else {
                [0, 0, 0, 0]
            }
        });
        let mask = rect_mask(w, h, 25, 25, 35, 35);
        let out = inpaint(&image, w, h, &mask, 5);
        for i in (0..w * h).filter(|&i| mask[i]) {
            assert_eq!(out[i * 4 + 3], 0, "pixel {i} should stay clear");
        }
    }

    #[test]
    fn a_textured_fill_keeps_its_texture() {
        // A fine checker texture: the fill must stay textured, not average it
        // to flat gray (what a blur-up of the coarse levels would give).
        let (w, h) = (90, 90);
        let image = rgba(w, h, |x, y| {
            let v = if (x / 2 + y / 2) % 2 == 0 { 40 } else { 210 };
            [v, v, v, 255]
        });
        let mask = rect_mask(w, h, 30, 30, 60, 60);
        let out = inpaint(&image, w, h, &mask, 6);
        let n = noise_in(&out, w, &mask);
        assert!(
            n > 40.0,
            "the texture was smoothed away: mean neighbor step {n:.2}"
        );
    }

    #[test]
    fn inpaint_is_deterministic_for_a_large_hole() {
        let (w, h) = (100, 80);
        let image = rgba(w, h, |x, y| {
            [(x * 2) as u8, (y * 3) as u8, (x ^ y) as u8, 255]
        });
        let mask = rect_mask(w, h, 30, 20, 70, 60);
        assert_eq!(
            inpaint(&image, w, h, &mask, 77),
            inpaint(&image, w, h, &mask, 77)
        );
    }

    #[test]
    fn onion_fill_reaches_every_hole_pixel_from_the_edge_inward() {
        let (w, h) = (20, 20);
        let mut buf = rgba(w, h, |x, y| {
            if (5..15).contains(&x) && (5..15).contains(&y) {
                [0, 0, 0, 0]
            } else {
                [90, 90, 90, 255]
            }
        });
        let state: Vec<u8> = (0..w * h)
            .map(|i| {
                if (5..15).contains(&(i % w)) && (5..15).contains(&(i / w)) {
                    HOLE
                } else {
                    KNOWN
                }
            })
            .collect();
        onion_fill(&mut buf, &state, w, h);
        assert!(buf.chunks_exact(4).all(|p| p == [90, 90, 90, 255]));
    }
}
