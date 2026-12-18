//! Remove must never leave static. The card is drawn here: a pale gradient,
//! a dark phone and four text bars, on the default 10 px transparent artboard.
#![cfg(feature = "patchmatch")]

use stamp_tool::{decode_png_to_rgba, ImageHorseTool};

const W: usize = 799;
const H: usize = 450;
const PAD: usize = 10;

fn card() -> Vec<u8> {
    let mut v = Vec::with_capacity(W * H * 4);
    for y in 0..H {
        for x in 0..W {
            let t = 0.6 * x as f64 / W as f64 + 0.4 * y as f64 / H as f64;
            let mix = |a: f64, b: f64| (a + (b - a) * t).round() as u8;
            let within = |x0, y0, x1, y1| x >= x0 && x < x1 && y >= y0 && y < y1;
            let px = if within(80, 50, 260, 395) {
                [70, 140, 195, 255]
            } else if within(70, 40, 270, 405) {
                [20, 22, 26, 255]
            } else if within(320, 130, 690, 170)
                || within(320, 190, 720, 230)
                || within(320, 265, 640, 283)
                || within(320, 303, 720, 321)
            {
                [20, 60, 110, 255]
            } else {
                [mix(245., 200.), mix(248., 220.), mix(252., 236.), 255]
            };
            v.extend_from_slice(&px);
        }
    }
    v
}

fn open() -> ImageHorseTool {
    let mut t = ImageHorseTool::new((W + 2 * PAD) as u32, (H + 2 * PAD) as u32);
    t.load_image_artboard(&card(), W as u32, H as u32, PAD as u32, 0, 0, 0, 0);
    t.recomposite();
    t
}

fn pixels(t: &ImageHorseTool) -> Vec<u8> {
    decode_png_to_rgba(&t.export_png()).expect("own PNG").rgba
}

/// The photo pixel (x, y) in the padded document.
fn at(px: &[u8], x: usize, y: usize) -> [u8; 4] {
    let i = ((y + PAD) * (W + 2 * PAD) + x + PAD) * 4;
    px[i..i + 4].try_into().unwrap()
}

#[test]
fn removing_the_background_leaves_white() {
    for edge_aware in [false, true] {
        let mut t = open();
        if edge_aware {
            t.magic_wand_select_edges(410.0, 50.0, 45, 90);
        } else {
            t.magic_wand_select(410.0, 50.0, 45);
        }
        assert!(t.remove_object());
        let px = pixels(&t);
        for (x, y) in [(400, 40), (30, 225), (760, 400), (300, 100)] {
            assert_eq!(at(&px, x, y), [255; 4], "({x},{y}) edge_aware={edge_aware}");
        }
        assert_eq!(at(&px, 170, 200), [70, 140, 195, 255], "the phone stays");
    }
}

#[test]
fn removing_the_background_is_one_undo_step() {
    let mut t = open();
    let before = pixels(&t);
    t.magic_wand_select(410.0, 50.0, 45);
    assert!(t.remove_object());
    assert!(t.history_labels().contains("Remove Background"));
    assert!(t.undo(), "one undo");
    assert_eq!(pixels(&t), before, "one undo brings the photo back");
    assert!(t.has_selection(), "and the selection with it");
}

#[test]
fn white_stays_inside_the_photo() {
    let mut t = open();
    t.select_all();
    assert!(t.remove_object());
    let px = pixels(&t);
    let dw = W + 2 * PAD;
    for (x, y) in [(0, 0), (5, 200), (dw - 1, H + 2 * PAD - 1), (400, 3)] {
        let i = (y * dw + x) * 4;
        assert_eq!(&px[i..i + 4], &[0, 0, 0, 0], "margin ({x},{y}) stays clear");
    }
    assert_eq!(at(&px, 170, 200), [255; 4], "select-all is a background");
}
