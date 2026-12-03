//! Sloppiness reaches the fill (12-03-2026). The fill used to clip to the
//! CLEAN outline whatever the slider said, so on the fill-first default — a
//! shape with no stroke — Sloppiness changed nothing at all, and on a stroked
//! shape the fill sat firm under a roaming outline, poking out past it on one
//! side and leaving a gap on the other.
//!
//! Now `fill_shape` clips a sketchy shape to the hand-drawn outline its stroke
//! wobbles along (`drawing::sloppy_fill_outline`):
//!
//!   1. a strokeless fill-first shape at sloppiness > 0 is NOT its firm self
//!      — some of the fill lands outside the clean shape's box, or some of the
//!      box goes unfilled — for every fill-first kind and the diagram shapes;
//!   2. the hand-drawn fill is deterministic (same shape, same pixels);
//!   3. a stroked sketchy shape's fill stays inside its stroke.
//!
//! Sloppiness 0 is the firm fill byte for byte: the pinned hashes in
//! `shape_rotation.rs` and `color_alpha.rs` hold that.
//!
//! Featureless, like `shape_no_stroke.rs`.

use stamp_tool::ImageHorseTool;

const W: u32 = 160;
const H: u32 = 140;
const BOX: (f64, f64, f64, f64) = (30.0, 25.0, 130.0, 115.0);

const WHITE: [u8; 4] = [255, 255, 255, 255];
const FILL: [u8; 4] = [0x20, 0x40, 0xe0, 255];
const STROKE: [u8; 4] = [0xe0, 0x20, 0x20, 255];

/// rect, circle, diamond, star, triangle, oval, and a few diagram shapes
/// (straight-edged and curved).
const KINDS: [u8; 9] = [0, 1, 8, 9, 10, 41, 11, 14, 20];

fn render(kind: u8, width: f64, sloppiness: u8, radii: &[u16]) -> Vec<u8> {
    let mut t = ImageHorseTool::new(W, H);
    t.load_image(&vec![255u8; (W * H * 4) as usize]);
    let (x0, y0, x1, y1) = BOX;
    t.add_shape_annotation_full(
        kind, x0, y0, x1, y1, "#e02020", width, 0, 1, "#2040e0", "#2040e0", 0, 8, sloppiness, 0,
        0.0, radii,
    );
    t.recomposite();
    t.get_image_data()
}

fn px(buf: &[u8], x: u32, y: u32) -> [u8; 4] {
    let i = ((y * W + x) * 4) as usize;
    [buf[i], buf[i + 1], buf[i + 2], buf[i + 3]]
}

#[test]
fn a_strokeless_sketchy_fill_is_not_the_firm_fill() {
    for kind in KINDS {
        let firm = render(kind, 0.0, 0, &[]);
        for s in [25u8, 60, 100] {
            let sketchy = render(kind, 0.0, s, &[]);
            assert_ne!(
                firm, sketchy,
                "kind {kind} at sloppiness {s}: the fill ignored sloppiness"
            );
            // Nothing but the page and the fill: a strokeless shape has no
            // outline to show, and the sketch adds none.
            assert!(
                sketchy.chunks_exact(4).all(|p| *p == WHITE || *p == FILL),
                "kind {kind} at sloppiness {s}: a stray color in a strokeless fill"
            );
        }
    }
}

#[test]
fn rounded_corners_take_the_sketch_too() {
    let firm = render(0, 0.0, 0, &[16, 16, 16, 16]);
    let sketchy = render(0, 0.0, 60, &[16, 16, 16, 16]);
    assert_ne!(firm, sketchy);
}

#[test]
fn the_sketchy_fill_is_deterministic() {
    for kind in KINDS {
        assert_eq!(
            render(kind, 0.0, 70, &[]),
            render(kind, 0.0, 70, &[]),
            "kind {kind}"
        );
    }
}

/// Every fill pixel of a stroked sketchy shape is enclosed by the stroke along
/// its row: there is stroke ink on both sides of it. The clean fill under a
/// wobbly stroke broke this wherever the outline bowed inward. Cornered
/// shapes only: the sketchy circle's pen leaves a gap where its ends miss,
/// and the fill is meant to show through it (the ring is closed across it).
#[test]
fn a_stroked_sketchy_fill_stays_inside_its_stroke() {
    for kind in [0u8, 8, 10, 11, 14] {
        let buf = render(kind, 4.0, 80, &[]);
        for y in 0..H {
            let row: Vec<[u8; 4]> = (0..W).map(|x| px(&buf, x, y)).collect();
            let first_ink = row.iter().position(|p| *p == STROKE);
            let last_ink = row.iter().rposition(|p| *p == STROKE);
            for (x, p) in row.iter().enumerate() {
                if *p != FILL {
                    continue;
                }
                let (Some(a), Some(b)) = (first_ink, last_ink) else {
                    panic!("kind {kind}: fill on row {y} with no stroke on it");
                };
                assert!(
                    a < x && x < b,
                    "kind {kind}: fill at ({x}, {y}) outside its stroke"
                );
            }
        }
    }
}
