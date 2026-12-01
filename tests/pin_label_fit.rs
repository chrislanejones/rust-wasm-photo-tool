//! A pin's label stays inside its disc, whatever the label kind (review of
//! #555): the character-count guess and the 9 px floor used to let a long
//! label ("LXXXVIII", "MMMDCCCLXXXVIII", or "1000") run past a small pin.
use stamp_tool::ImageHorseTool;

const W: u32 = 120;
const H: u32 = 120;

/// Every pixel the pin draws (on a fully transparent canvas) lies within its
/// disc — the label's ink included — give or take the anti-aliased rim.
fn assert_inside(number: u32, kind: u8, radius: f64) {
    let mut t = ImageHorseTool::new(W, H);
    t.load_image(&vec![0u8; (W * H * 4) as usize]);
    let (cx, cy) = (60.0, 60.0);
    t.add_pin_annotation(
        cx - radius,
        cy - radius,
        cx + radius,
        cy + radius,
        number,
        "#1d4ed8",
        kind,
    );
    t.recomposite();
    let px = t.get_image_data();
    let mut drawn = 0;
    for y in 0..H {
        for x in 0..W {
            let a = px[((y * W + x) * 4 + 3) as usize];
            if a == 0 {
                continue;
            }
            drawn += 1;
            let d = ((x as f64 + 0.5 - cx).powi(2) + (y as f64 + 0.5 - cy).powi(2)).sqrt();
            assert!(
                d <= radius + 1.5,
                "pin {number} (kind {kind}, r {radius}): ink at ({x},{y}) is {d:.1} px out, past the disc"
            );
        }
    }
    assert!(drawn > 0, "the pin drew something");
}

#[test]
fn long_labels_stay_inside_small_discs() {
    for radius in [9.0, 12.0, 16.0, 24.0] {
        assert_inside(88, 2, radius); // LXXXVIII
        assert_inside(3888, 2, radius); // MMMDCCCLXXXVIII
        assert_inside(1000, 0, radius); // four digits
        assert_inside(702, 1, radius); // ZZ
        assert_inside(7, 0, radius);
    }
}
