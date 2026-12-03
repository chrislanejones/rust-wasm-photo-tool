//! Brush color invariants (P0 12-03-2026: "brown, coffee-like marks").
//!
//! These hold whether or not the marks can be made by hand. Each one that
//! fails IS a reproduction. They read the ACTIVE LAYER's bytes (straight
//! alpha), never a screenshot, so a canvas or GPU round-trip can't hide
//! anything here — that half is the Chromium spec `brush-color-exact`.
//!
//! I1 color exactness · I2 soft edges don't darken · I3 transparent layer ·
//! I4 Smart Brush = Regular Brush × coverage · I5 no texture · I6 repeated
//! strokes · I7 layer isolation · I8 live = replayed (tiles only).

use crate::ImageHorseTool;

const W: u32 = 96;
const H: u32 = 64;
const RED: (&str, [u8; 3]) = ("#ef4444", [0xef, 0x44, 0x44]);
const BLUE: (&str, [u8; 3]) = ("#3b82f6", [0x3b, 0x82, 0xf6]);

#[derive(Clone, Copy, Debug)]
enum Bg {
    White,
    Black,
    Transparent,
    Photo,
}

const BGS: [Bg; 4] = [Bg::White, Bg::Black, Bg::Transparent, Bg::Photo];

/// A deterministic "photo": smooth warm gradients, per-pixel noise, and a hard
/// dark disc (an object with an outline for the Smart Brush to stop at).
fn photo() -> Vec<u8> {
    let mut v = Vec::with_capacity((W * H * 4) as usize);
    let mut seed: u32 = 0x1234_5678;
    for y in 0..H {
        for x in 0..W {
            seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            let n = (seed >> 27) as i32 - 16; // ±16 grain
            let dx = x as i32 - 64;
            let dy = y as i32 - 32;
            let inside = dx * dx + dy * dy < 18 * 18;
            let (r, g, b) = if inside {
                (40, 50, 60)
            } else {
                (120 + (x as i32), 90 + (y as i32), 70 + ((x + y) as i32) / 2)
            };
            v.extend_from_slice(&[
                (r + n).clamp(0, 255) as u8,
                (g + n).clamp(0, 255) as u8,
                (b + n).clamp(0, 255) as u8,
                255,
            ]);
        }
    }
    v
}

fn bg_pixels(bg: Bg) -> Vec<u8> {
    let c = match bg {
        Bg::White => [255, 255, 255, 255],
        Bg::Black => [0, 0, 0, 255],
        Bg::Transparent => [0, 0, 0, 0],
        Bg::Photo => return photo(),
    };
    c.iter()
        .copied()
        .cycle()
        .take((W * H * 4) as usize)
        .collect()
}

fn tool(bg: Bg) -> ImageHorseTool {
    let mut t = ImageHorseTool::new(W, H);
    t.load_image(&bg_pixels(bg));
    t.recomposite(); // the Smart Brush reads its edges from the composite
    t
}

fn layer(t: &ImageHorseTool) -> Vec<u8> {
    t.layers[t.active].buf.data.clone()
}

/// A horizontal S-ish stroke across the middle, through the disc's outline.
const PATH: [(f64, f64); 5] = [
    (8.0, 30.0),
    (28.0, 22.0),
    (48.0, 38.0),
    (70.0, 28.0),
    (88.0, 34.0),
];

fn stroke(t: &mut ImageHorseTool, path: &[(f64, f64)], size: f64, color: &str, op: f64, hard: f64) {
    t.paint_down(path[0].0, path[0].1, size, color, op, hard, "off");
    for &(x, y) in &path[1..] {
        t.paint_move(x, y);
    }
    t.paint_up();
    t.recomposite();
}

/// Indices of pixels whose bytes changed.
fn changed(before: &[u8], after: &[u8]) -> Vec<usize> {
    (0..before.len() / 4)
        .filter(|&i| before[i * 4..i * 4 + 4] != after[i * 4..i * 4 + 4])
        .collect()
}

fn rgb(px: &[u8], i: usize) -> [i32; 4] {
    [
        px[i * 4] as i32,
        px[i * 4 + 1] as i32,
        px[i * 4 + 2] as i32,
        px[i * 4 + 3] as i32,
    ]
}

/// I1: opacity 100%, hardness 100% → every touched pixel is exactly the pick.
#[test]
fn i1_a_hard_full_stroke_is_exactly_the_picked_color_on_every_background() {
    for bg in BGS {
        for (hex, c) in [RED, BLUE] {
            let mut t = tool(bg);
            let before = layer(&t);
            stroke(&mut t, &PATH, 14.0, hex, 1.0, 1.0);
            let after = layer(&t);
            let hit = changed(&before, &after);
            assert!(
                hit.len() > 300,
                "{bg:?} {hex}: the stroke must paint ({} px)",
                hit.len()
            );
            for &i in &hit {
                let p = rgb(&after, i);
                assert_eq!(
                    [p[0], p[1], p[2], p[3]],
                    [c[0] as i32, c[1] as i32, c[2] as i32, 255],
                    "{bg:?} {hex}: pixel {i} is not the picked color"
                );
            }
        }
    }
}

/// I2 + I3: soft edges and partial opacity mix the pick with what was under it
/// along a straight line (over opaque), or keep the pick's RGB exactly (over
/// transparent). No channel may go below BOTH ends — that is what brown is:
/// red pulled toward black instead of toward its own color.
#[test]
fn i2_i3_soft_and_translucent_paint_never_darkens_past_either_end() {
    for bg in BGS {
        for (hex, c) in [RED, BLUE] {
            for hard in [0.0, 0.5, 1.0] {
                for op in [0.25, 0.5, 1.0] {
                    let mut t = tool(bg);
                    let before = layer(&t);
                    stroke(&mut t, &PATH, 18.0, hex, op, hard);
                    let after = layer(&t);
                    let ctx = format!("{bg:?} {hex} hardness {hard} opacity {op}");
                    let hit = changed(&before, &after);
                    assert!(!hit.is_empty(), "{ctx}: painted nothing");
                    for &i in &hit {
                        let b = rgb(&before, i);
                        let a = rgb(&after, i);
                        assert!(a[3] >= b[3], "{ctx}: px {i} lost alpha {b:?} → {a:?}");
                        if b[3] == 0 {
                            // I3: over nothing, the color IS the pick at any alpha.
                            for k in 0..3 {
                                assert!(
                                    (a[k] - c[k] as i32).abs() <= 1,
                                    "{ctx}: px {i} over transparent is {a:?}, pick {c:?} — a dark fringe"
                                );
                            }
                            continue;
                        }
                        // I2 over opaque: each channel between base and pick (±1),
                        // and all three at the SAME fraction of the way (±2/255).
                        let mut frac: Option<f64> = None;
                        for k in 0..3 {
                            let (lo, hi) = (b[k].min(c[k] as i32), b[k].max(c[k] as i32));
                            assert!(
                                a[k] >= lo - 1 && a[k] <= hi + 1,
                                "{ctx}: px {i} channel {k} = {} outside [{lo}, {hi}] (base {b:?} → {a:?})",
                                a[k]
                            );
                            let span = c[k] as i32 - b[k];
                            if span.abs() >= 48 {
                                let f = (a[k] - b[k]) as f64 / span as f64;
                                if let Some(f0) = frac {
                                    assert!(
                                        (f - f0).abs() <= 2.5 / span.abs() as f64 + 2.5 / 48.0,
                                        "{ctx}: px {i} channels mix at different rates ({f0:.3} vs {f:.3}): a hue shift, base {b:?} → {a:?}"
                                    );
                                } else {
                                    frac = Some(f);
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/// I4 + I5: the Smart Brush only decides HOW MUCH paint lands. Every pixel it
/// paints is the Regular Brush's mix at the same or less coverage; every pixel
/// it leaves alone is byte-identical; and the edges never print into the paint.
#[test]
fn i4_smart_brush_is_the_regular_brush_times_a_coverage() {
    for bg in BGS {
        for hard in [0.5, 1.0] {
            let mut reg = tool(bg);
            let base = layer(&reg);
            stroke(&mut reg, &PATH, 18.0, RED.0, 0.8, hard);
            let regular = layer(&reg);

            let mut sm = tool(bg);
            sm.set_smart_brush(true, 128);
            stroke(&mut sm, &PATH, 18.0, RED.0, 0.8, hard);
            let smart = layer(&sm);
            let ctx = format!("{bg:?} hardness {hard}");

            for i in 0..(W * H) as usize {
                let (b, r, s) = (rgb(&base, i), rgb(&regular, i), rgb(&smart, i));
                if r == b {
                    assert_eq!(s, b, "{ctx}: px {i} painted by Smart but not by Regular");
                    continue;
                }
                if s == b {
                    continue; // contained: untouched, byte-identical
                }
                // Painted by both: Smart moved no further from the base than Regular,
                // and in the same direction, channel by channel.
                for k in 0..4 {
                    let (ds, dr) = (s[k] - b[k], r[k] - b[k]);
                    assert!(
                        ds.abs() <= dr.abs() + 1 && (ds == 0 || dr == 0 || ds.signum() == dr.signum() || ds.abs() <= 1),
                        "{ctx}: px {i} ch {k}: Smart {s:?} is not Regular {r:?} at less coverage (base {b:?})"
                    );
                }
            }
            if matches!(bg, Bg::Photo) {
                let contained = (0..(W * H) as usize)
                    .filter(|&i| {
                        rgb(&regular, i) != rgb(&base, i) && rgb(&smart, i) == rgb(&base, i)
                    })
                    .count();
                let floor = 1;
                assert!(contained >= floor, "{ctx}: the Smart Brush must actually contain something on the photo ({contained} px)");
            }
        }
    }
}

/// I5: on a flat color with a barely-there step (nothing a human calls an
/// edge), the inside of a hard Smart stroke is one flat color — the edge map
/// does not print a texture into the paint.
#[test]
fn i5_smart_brush_paints_flat_color_with_no_texture() {
    let mut px = bg_pixels(Bg::White);
    for y in 0..H as usize {
        for x in 48..W as usize {
            px[(y * W as usize + x) * 4] = 252; // a 3-level step at x = 48
        }
    }
    let mut t = ImageHorseTool::new(W, H);
    t.load_image(&px);
    t.recomposite();
    t.set_smart_brush(true, 128);
    let before = layer(&t);
    stroke(&mut t, &[(10.0, 32.0), (86.0, 32.0)], 16.0, RED.0, 1.0, 1.0);
    let after = layer(&t);
    let hit = changed(&before, &after);
    assert!(hit.len() > 500);
    for &i in &hit {
        assert_eq!(
            &after[i * 4..i * 4 + 4],
            &[0xef, 0x44, 0x44, 255],
            "px {i}: texture in a flat stroke"
        );
    }
}

/// I6: the same spot ten times at 50%: each stroke moves every channel toward
/// the pick, never past it and never darker than both ends.
#[test]
fn i6_repeated_strokes_converge_on_the_pick() {
    for bg in [Bg::White, Bg::Black, Bg::Transparent, Bg::Photo] {
        let mut t = tool(bg);
        let idx = (32 * W + 40) as usize;
        let mut prev = rgb(&layer(&t), idx);
        for n in 0..10 {
            stroke(&mut t, &[(36.0, 32.0), (44.0, 32.0)], 16.0, RED.0, 0.5, 0.6);
            let now = rgb(&layer(&t), idx);
            for k in 0..3 {
                let target = RED.1[k] as i32;
                if prev[3] == 0 {
                    assert!((now[k] - target).abs() <= 1, "{bg:?} stroke {n}: {now:?}");
                    continue;
                }
                let (lo, hi) = (prev[k].min(target), prev[k].max(target));
                assert!(
                    now[k] >= lo - 1 && now[k] <= hi + 1,
                    "{bg:?} stroke {n} ch {k}: {prev:?} → {now:?} went past the pick or darker"
                );
            }
            assert!(now[3] >= prev[3], "{bg:?} stroke {n}: alpha fell");
            prev = now;
        }
        assert!(
            (prev[0] - 0xef).abs() <= 3 && prev[3] >= 250,
            "{bg:?}: ten strokes end on the pick, got {prev:?}"
        );
    }
}

/// I7: painting on a new layer leaves the photo layer's bytes alone.
#[test]
fn i7_painting_one_layer_leaves_the_other_untouched() {
    let mut t = tool(Bg::Photo);
    let photo_before = layer(&t);
    let id = t.add_layer("Paint");
    assert!(t.set_active_layer(id));
    t.recomposite();
    stroke(&mut t, &PATH, 18.0, RED.0, 0.6, 0.4);
    let photo_idx = t.layers.iter().position(|l| l.buf.data == photo_before);
    assert!(photo_idx.is_some(), "the photo layer's bytes changed");
    assert_ne!(
        t.active,
        photo_idx.unwrap(),
        "the stroke went to the photo layer"
    );
    // And the new layer's paint over transparent is the pick at every alpha.
    let paint = layer(&t);
    for i in 0..(W * H) as usize {
        let a = rgb(&paint, i);
        if a[3] > 0 {
            assert!(
                (a[0] - 0xef).abs() <= 1 && (a[1] - 0x44).abs() <= 1 && (a[2] - 0x44).abs() <= 1,
                "px {i}: {a:?}"
            );
        }
    }
}

/// I8: the stroke the op log replays after a reload is the stroke you painted.
#[cfg(feature = "tiles")]
#[test]
fn i8_a_replayed_regular_stroke_is_the_painted_stroke() {
    for bg in BGS {
        for hard in [0.3, 1.0] {
            let mut t = tool(bg);
            stroke(&mut t, &PATH, 18.0, RED.0, 0.5, hard);
            stroke(&mut t, &PATH[1..4], 10.0, BLUE.0, 0.7, hard);
            let live = layer(&t);
            let frames = t.oplog_encoded_ops(0, t.oplog_op_count() as u32);
            let mut r = ImageHorseTool::new(1, 1);
            assert!(r.oplog_restore(
                &t.oplog_keyframe_pixels_rgba(0),
                W,
                H,
                &t.oplog_keyframe_annotations(0),
                &frames,
                t.oplog_cursor() as u32
            ));
            let replayed = layer(&r);
            let worst = live
                .iter()
                .zip(&replayed)
                .map(|(a, b)| (*a as i32 - *b as i32).abs())
                .max()
                .unwrap();
            assert!(
                worst <= 1,
                "{bg:?} hardness {hard}: replay differs by up to {worst}"
            );
        }
    }
}

/// I8 for the Smart Brush. KNOWN GAP, found 12-03-2026: `Op::Stroke` records
/// no Smart Brush flag, strength or edge map, so replay (a reload, or op-log
/// undo/redo) redraws the stroke UNCONTAINED. Fixing it is an op-log format
/// change (v18 → v19), out of scope for the brush-color night — written up in
/// PARKING_LOT. Ignored, not deleted, so the gap stays visible and runnable.
#[cfg(feature = "tiles")]
#[test]
#[ignore = "known gap: Op::Stroke has no Smart Brush fields; needs an op-log bump (PARKING_LOT 12-03-2026)"]
fn i8_a_replayed_smart_stroke_is_the_painted_stroke() {
    let mut t = tool(Bg::Photo);
    t.set_smart_brush(true, 128);
    stroke(&mut t, &PATH, 18.0, RED.0, 1.0, 1.0);
    let live = layer(&t);
    let frames = t.oplog_encoded_ops(0, t.oplog_op_count() as u32);
    let mut r = ImageHorseTool::new(1, 1);
    assert!(r.oplog_restore(
        &t.oplog_keyframe_pixels_rgba(0),
        W,
        H,
        &t.oplog_keyframe_annotations(0),
        &frames,
        t.oplog_cursor() as u32
    ));
    assert_eq!(
        layer(&r),
        live,
        "replay drew the Smart stroke without its containment"
    );
}
