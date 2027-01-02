//! Op log v19 (ADR-116): a Smart Brush stroke is recorded as its own op,
//! `Op::SmartStroke`, so replay contains it the same way the live brush did.
//!
//! Before v19 a Smart Brush stroke was recorded as a plain `Op::Stroke`, and
//! replay (undo past it, or a reload) redrew it as a Regular Brush stroke that
//! spilled past the edges it had stopped at (PARKING_LOT 12-03-2026).
//!
//! * Live = replayed, byte for byte, for the Brush and the Eraser, on the
//!   default Canvas + Photo document, across a hard edge.
//! * The edges are RECOMPUTED on replay from the document as it stood before
//!   the stroke, so a Canvas recolor afterwards must not move them: the op
//!   carries the Canvas it was painted over (the log treats the Canvas as
//!   unversioned metadata, ADR-016).
//! * Undo and redo across a restored Smart stroke stay on the op log.
//! * The older side: `v18-strokes` (real bytes master 4f1ae868 wrote) still
//!   replays to the pixels its own engine drew; a Regular Brush stroke still
//!   records `Op::Stroke` (variant 0).

use stamp_tool::ImageHorseTool;

const W: u32 = 96;
const H: u32 = 64;
const PAD: u32 = 10;

/// Smooth warm gradients, grain, and a hard dark disc for the brush to stop at
/// (the same photo `paint_color_tests` uses).
fn photo() -> Vec<u8> {
    let mut v = Vec::with_capacity((W * H * 4) as usize);
    let mut seed: u32 = 0x1234_5678;
    for y in 0..H {
        for x in 0..W {
            seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            let n = (seed >> 27) as i32 - 16;
            let dx = x as i32 - 64;
            let dy = y as i32 - 32;
            let (r, g, b) = if dx * dx + dy * dy < 18 * 18 {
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

/// The default document: a white Canvas with the photo on it, op-log undo on.
fn doc() -> ImageHorseTool {
    let mut t = ImageHorseTool::new(W, H);
    t.load_image_artboard(&photo(), W, H, PAD, 255, 255, 255, 255);
    t.set_oplog_undo(true);
    t.recomposite();
    t
}

/// Along the top of the disc (center (74, 42), radius 18, in document
/// coordinates), outside it, close enough that a 20 px brush overlaps it.
const ALONG: [(f64, f64); 3] = [(50.0, 19.0), (74.0, 18.0), (98.0, 19.0)];
/// Across the disc's left edge and out again: dabs on both sides of it.
const ACROSS: [(f64, f64); 4] = [(30.0, 42.0), (60.0, 38.0), (80.0, 46.0), (100.0, 40.0)];
/// Just inside the photo's top border (y = 10): a 14 px brush reaches over the
/// Canvas margin, and the photo/Canvas edge is what keeps it off.
const BORDER: [(f64, f64); 3] = [(20.0, 14.0), (60.0, 13.0), (100.0, 14.0)];

fn paint(t: &mut ImageHorseTool, path: &[(f64, f64)], size: f64, color: &str) {
    t.paint_down(path[0].0, path[0].1, size, color, 1.0, 1.0, "off");
    for &(x, y) in &path[1..] {
        t.paint_move(x, y);
    }
    t.paint_up();
    t.recomposite();
}

fn erase(t: &mut ImageHorseTool, path: &[(f64, f64)], size: f64) {
    t.erase_down(path[0].0, path[0].1, size, 1.0, 1.0, "off");
    for &(x, y) in &path[1..] {
        t.erase_move(x, y);
    }
    t.erase_up();
    t.recomposite();
}

/// A fresh engine holding only what persistence keeps: the base keyframe and
/// the framed ops, restored at the live cursor.
fn reload(t: &ImageHorseTool) -> ImageHorseTool {
    let frames = t.oplog_encoded_ops(0, t.oplog_op_count() as u32);
    let mut r = ImageHorseTool::new(1, 1);
    r.set_oplog_undo(true);
    assert!(
        r.oplog_restore_png(
            &t.oplog_keyframe_png(0),
            &t.oplog_keyframe_annotations(0),
            &frames,
            t.oplog_cursor() as u32,
        ),
        "the log restores"
    );
    r
}

/// The variant index of each framed op (postcard: a varint after the version
/// byte; every index here is below 128, so one byte).
fn variants(frames: &[u8]) -> Vec<(u8, u8)> {
    let mut out = Vec::new();
    let mut at = 0;
    while at < frames.len() {
        let len = u32::from_le_bytes(frames[at..at + 4].try_into().unwrap()) as usize; // allow: rust-panic
        out.push((frames[at + 4], frames[at + 5]));
        at += 4 + len;
    }
    out
}

fn changed(a: &[u8], b: &[u8]) -> usize {
    a.chunks_exact(4)
        .zip(b.chunks_exact(4))
        .filter(|(x, y)| x != y)
        .count()
}

#[test]
fn a_smart_stroke_is_contained_live() {
    // The premise: across this edge the Smart Brush paints something the
    // Regular Brush does not, or the replay tests below prove nothing.
    let mut regular = doc();
    paint(&mut regular, &ALONG, 20.0, "#ef4444");
    let mut smart = doc();
    smart.set_smart_brush(true, 128);
    paint(&mut smart, &ALONG, 20.0, "#ef4444");
    let d = changed(&regular.get_image_data(), &smart.get_image_data());
    assert!(
        d > 50,
        "the edge contained the Smart stroke ({d} pixels differ)"
    );
}

#[test]
fn a_replayed_smart_stroke_is_the_painted_stroke() {
    let mut t = doc();
    t.set_smart_brush(true, 128);
    paint(&mut t, &ALONG, 20.0, "#ef4444");
    paint(&mut t, &ACROSS, 16.0, "#22c55e");
    let live = t.get_image_data();
    assert_eq!(t.oplog_coverage(), 1, "the log agrees with the engine");
    let r = reload(&t);
    assert_eq!(
        changed(&r.get_image_data(), &live),
        0,
        "replay drew the Smart stroke without its containment"
    );
}

#[test]
fn a_replayed_smart_eraser_stroke_is_the_erased_stroke() {
    let mut t = doc();
    t.set_smart_brush(true, 128);
    erase(&mut t, &ALONG, 20.0);
    let live = t.get_image_data();
    assert_eq!(t.oplog_coverage(), 1, "the log agrees with the engine");
    assert_eq!(changed(&reload(&t).get_image_data(), &live), 0);
}

#[test]
fn smart_strokes_record_smart_stroke_and_regular_ones_stroke() {
    let mut t = doc();
    paint(&mut t, &ACROSS, 12.0, "#3b82f6");
    t.set_smart_brush(true, 200);
    paint(&mut t, &ACROSS, 12.0, "#ef4444");
    erase(&mut t, &BORDER, 8.0);
    t.set_smart_brush(false, 200);
    erase(&mut t, &BORDER, 8.0);
    let frames = t.oplog_encoded_ops(0, t.oplog_op_count() as u32);
    assert_eq!(
        variants(&frames),
        // Frame and the join (v20, ADR-127) are in front of the first stroke.
        vec![(20, 31), (20, 22), (20, 0), (20, 30), (20, 30), (20, 0)],
        "Brush → Stroke (0), Smart Brush → SmartStroke (30), Smart Eraser → SmartStroke, Eraser → Stroke"
    );
    let live = t.get_image_data();
    assert_eq!(changed(&reload(&t).get_image_data(), &live), 0);
}

#[test]
fn a_canvas_recolor_after_a_smart_stroke_does_not_move_its_edges() {
    let mut t = doc();
    t.set_smart_brush(true, 64);
    paint(&mut t, &BORDER, 14.0, "#ef4444");
    // The photo layer, Canvas left out: the stroke as it was painted.
    let painted = t.get_image_data_excluding_background();
    // A Canvas the color of the photo's top rows now: the photo/Canvas edge
    // all but disappears, so edges read over TODAY's Canvas would let the
    // stroke onto the margin. (Same
    // pad, and the stroke stayed on the photo, so this recolors and does not
    // re-fit the artboard.)
    let size = (t.width(), t.height());
    t.set_artboard_border(PAD, 170, 92, 95, 255);
    t.recomposite();
    assert_eq!((t.width(), t.height()), size, "a recolor, not a resize");
    assert!(!t.oplog_is_broken(), "a recolor is metadata, not an edit");
    assert_eq!(t.get_image_data_excluding_background(), painted);
    let r = reload(&t);
    assert_eq!(
        changed(&r.get_image_data_excluding_background(), &painted),
        0,
        "replay read its edges over today's Canvas, not the one it was painted over"
    );
    assert_eq!(changed(&r.get_image_data(), &t.get_image_data()), 0);
}

#[test]
fn a_canvas_recolor_during_a_smart_stroke_records_the_canvas_it_began_over() {
    // The stroke's edges are built once, at `paint_begin`, over the Canvas
    // the document had then. A recolor that lands mid-drag (another tab
    // changing the backing color) must not change the Canvas the op records,
    // or replay reads its edges over a Canvas the live brush never saw.
    let mut t = doc();
    // An earlier stroke, away from the border, so the log is not empty: an
    // empty log rebases at the recolor's snapshot instead, which is another
    // path than the one this pins.
    paint(&mut t, &[(20.0, 58.0), (40.0, 60.0)], 6.0, "#3b82f6");
    t.set_smart_brush(true, 64);
    t.paint_down(BORDER[0].0, BORDER[0].1, 14.0, "#ef4444", 1.0, 1.0, "off");
    t.paint_move(BORDER[1].0, BORDER[1].1);
    let size = (t.width(), t.height());
    t.set_artboard_border(PAD, 170, 92, 95, 255);
    assert_eq!((t.width(), t.height()), size, "a recolor, not a resize");
    t.paint_move(BORDER[2].0, BORDER[2].1);
    t.paint_up();
    t.recomposite();
    assert!(!t.oplog_is_broken(), "a recolor is metadata, not an edit");
    let painted = t.get_image_data_excluding_background();
    let r = reload(&t);
    assert_eq!(
        changed(&r.get_image_data_excluding_background(), &painted),
        0,
        "the op recorded the Canvas at stroke END, not the one its edges were built over"
    );
    assert_eq!(changed(&r.get_image_data(), &t.get_image_data()), 0);
}

#[test]
fn undo_and_redo_across_a_restored_smart_stroke_stay_on_the_log() {
    let mut t = doc();
    let bare = t.get_image_data();
    t.set_smart_brush(true, 128);
    paint(&mut t, &ALONG, 20.0, "#ef4444");
    let smart = t.get_image_data();
    t.set_smart_brush(false, 128);
    paint(&mut t, &BORDER, 10.0, "#3b82f6");
    let both = t.get_image_data();

    let mut r = reload(&t);
    assert!(r.undo(), "undo the blue stroke");
    r.recomposite();
    assert_eq!(
        changed(&r.get_image_data(), &smart),
        0,
        "back to the Smart stroke"
    );
    assert!(!r.oplog_is_broken(), "the sync check held");
    assert!(r.undo(), "undo the Smart stroke");
    r.recomposite();
    assert_eq!(changed(&r.get_image_data(), &bare), 0);
    assert!(r.redo());
    r.recomposite();
    assert_eq!(
        changed(&r.get_image_data(), &smart),
        0,
        "redo replays it contained"
    );
    assert!(r.redo());
    r.recomposite();
    assert_eq!(changed(&r.get_image_data(), &both), 0);
    assert!(!r.oplog_is_broken());
    assert_eq!(r.oplog_coverage(), 1);
}

#[test]
fn replay_is_deterministic() {
    let mut t = doc();
    t.set_smart_brush(true, 128);
    paint(&mut t, &ALONG, 20.0, "#ef4444");
    erase(&mut t, &BORDER, 12.0);
    let a = reload(&t).get_image_data();
    let b = reload(&t).get_image_data();
    assert_eq!(a, b);
}

// ── The older side: real v18 bytes ──────────────────────────────────────────

const V18_BASE: &[u8] = include_bytes!("fixtures/oplog/base-keyframe-strokes-160x120.png");
const V18_FRAMES: &[u8] = include_bytes!("fixtures/oplog/v18-strokes.frames.bin");
const V18_ANNOTATIONS: &[u8] = include_bytes!("fixtures/oplog/v18-strokes.annotations.bin");
/// FNV-1a of the composite master's engine drew when it wrote the log.
const V18_COMPOSITE: u64 = 0x2448_1bd2_a197_8422;

fn fnv(bytes: &[u8]) -> u64 {
    bytes.iter().fold(0xcbf2_9ce4_8422_2325u64, |h, &b| {
        (h ^ b as u64).wrapping_mul(0x0000_0100_0000_01b3)
    })
}

#[test]
fn the_v18_fixture_carries_the_bytes_it_claims() {
    assert_eq!(
        variants(V18_FRAMES),
        vec![(18, 0), (18, 0), (18, 0)],
        "three v18 Op::Stroke frames"
    );
    assert_eq!(V18_ANNOTATIONS[0], 18);
}

#[test]
fn a_v18_stroke_log_replays_to_the_pixels_its_writer_drew() {
    let mut t = ImageHorseTool::new(160, 120);
    t.set_oplog_undo(true);
    assert!(t.oplog_restore_png(V18_BASE, V18_ANNOTATIONS, V18_FRAMES, 3));
    assert_eq!(fnv(&t.get_image_data()), V18_COMPOSITE);
    assert!(!t.oplog_is_broken());
    assert_eq!(t.oplog_coverage(), 1);
    // Append-only: `Op::Stroke` re-encodes to v18's payload byte for byte;
    // only each frame's version byte moves on.
    let mut restamped = V18_FRAMES.to_vec();
    let mut at = 0;
    while at < restamped.len() {
        let len = u32::from_le_bytes(restamped[at..at + 4].try_into().unwrap()) as usize; // allow: rust-panic
        restamped[at + 4] = stamp_tool::ops::OP_FORMAT_VERSION;
        at += 4 + len;
    }
    assert_eq!(t.oplog_encoded_ops(0, 3), restamped);
    // And it keeps going: undo through it on the log.
    assert!(t.undo());
    assert!(!t.oplog_is_broken());
}
