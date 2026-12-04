//! Op log v18 (ADR-114): an OPAQUE color draws exactly the bytes it drew
//! before alpha existed. The translucent paths (a stroke composited once from
//! a tile, a text fill scaled once) are new code; the opaque paths must not
//! have moved by a single byte.
//!
//! The constants below were captured from the engine BEFORE v18 (commit
//! aa499375, `feat/color-row-everywhere`) with this same file: the same
//! public calls, a 6-digit hex everywhere, no alpha anywhere.

use stamp_tool::ImageHorseTool;

fn fnv(bytes: &[u8]) -> u64 {
    bytes.iter().fold(0xcbf2_9ce4_8422_2325u64, |h, &b| {
        (h ^ b as u64).wrapping_mul(0x0000_0100_0000_01b3)
    })
}

fn patterned(w: u32, h: u32) -> ImageHorseTool {
    let px: Vec<u8> = (0..w * h)
        .flat_map(|i| {
            let (x, y) = (i % w, i / w);
            [
                (x * 3 % 256) as u8,
                (y * 5 % 256) as u8,
                ((x ^ y) % 256) as u8,
                255,
            ]
        })
        .collect();
    let mut t = ImageHorseTool::new(w, h);
    t.load_image(&px);
    t
}

#[allow(clippy::too_many_arguments)]
fn shape(
    t: &mut ImageHorseTool,
    kind: u8,
    (x0, y0, x1, y1): (f64, f64, f64, f64),
    color: &str,
    width: f64,
    arrow: u8,
    fill: (u8, &str),
    sloppiness: u8,
    star: u8,
    rot: f64,
    radii: &[u16],
) -> u32 {
    t.add_shape_annotation_full(
        kind,
        x0,
        y0,
        x1,
        y1,
        color,
        width,
        arrow,
        fill.0,
        fill.1,
        "#00000000",
        45,
        16,
        sloppiness,
        star,
        rot,
        radii,
    )
}

/// Every stroke route the engine has, opaque, composited over a pattern.
fn shapes_battery() -> Vec<u8> {
    let mut t = patterned(360, 260);
    let none = (0u8, "#000000");
    shape(
        &mut t,
        0,
        (20.0, 20.0, 120.0, 90.0),
        "#e11d48",
        6.0,
        0,
        (1, "#3b82f680"),
        40,
        0,
        20.0,
        &[],
    );
    shape(
        &mut t,
        1,
        (140.0, 20.0, 210.0, 90.0),
        "#16a34a",
        5.0,
        0,
        none,
        0,
        0,
        0.0,
        &[],
    );
    shape(
        &mut t,
        2,
        (230.0, 20.0, 340.0, 80.0),
        "#0f172a",
        8.0,
        0,
        none,
        0,
        0,
        30.0,
        &[],
    );
    shape(
        &mut t,
        4,
        (20.0, 120.0, 130.0, 200.0),
        "#7c3aed",
        7.0,
        1,
        none,
        0,
        0,
        0.0,
        &[],
    );
    shape(
        &mut t,
        9,
        (150.0, 110.0, 230.0, 190.0),
        "#f59e0b",
        4.0,
        0,
        none,
        25,
        7,
        0.0,
        &[6],
    );
    shape(
        &mut t,
        15,
        (250.0, 110.0, 340.0, 170.0),
        "#0891b2",
        3.0,
        0,
        (1, "#ffffff"),
        0,
        0,
        -15.0,
        &[],
    );
    shape(
        &mut t,
        41,
        (250.0, 180.0, 340.0, 250.0),
        "#be123c",
        4.0,
        0,
        none,
        60,
        0,
        0.0,
        &[],
    );
    shape(
        &mut t,
        0,
        (150.0, 200.0, 230.0, 250.0),
        "#334155",
        3.0,
        0,
        none,
        0,
        0,
        0.0,
        &[10, 0, 4, 0],
    );
    let warped = shape(
        &mut t,
        0,
        (60.0, 210.0, 130.0, 250.0),
        "#22c55e",
        5.0,
        0,
        none,
        0,
        0,
        0.0,
        &[],
    );
    t.set_shape_perspective(warped, &[0.2, 0.0, 0.8, 0.0, 1.0, 1.0, 0.0, 1.0]);
    t.add_bezier_annotation(
        &[
            10.0, 250.0, 40.0, 200.0, 90.0, 260.0, 120.0, 230.0, 150.0, 200.0, 170.0, 250.0, 200.0,
            240.0,
        ],
        "#1d4ed8",
        9.0,
        1,
        "#fde047",
    );
    t.add_pin_annotation(300.0, 90.0, 330.0, 120.0, 7, "#dc2626", 0);
    t.recomposite();
    t.get_image_data()
}

/// Text: plain rotated, outlined with a shadow, and a bordered bubble.
fn texts_battery() -> Vec<u8> {
    let mut t = patterned(360, 260);
    let a = t.add_text_annotation(
        "Plain text",
        26.0,
        20,
        30,
        200,
        false,
        20,
        20,
        12.0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        "",
    );
    let b = t.add_text_annotation(
        "Outlined", 34.0, 250, 250, 250, true, 20, 90, 0.0, 0, 0, 0, 0, 0, 0, 0, 0, "",
    );
    t.set_text_stroke(b, 3, "#111827", 255);
    t.set_text_shadow(b, false, true, "#000000", 160, 4, 4, 3);
    let c = t.add_text_annotation(
        "Bubble", 24.0, 20, 20, 20, false, 180, 150, 0.0, 2, 255, 255, 255, 230, 10, 12, 135, "",
    );
    t.set_text_border(c, 2, "#dc2626", 255);
    t.set_text_shadow(c, true, false, "#000000", 120, 3, 3, 4);
    let _ = a;
    t.recomposite();
    t.get_image_data()
}

/// FNV-1a of `shapes_battery()` / `texts_battery()` on the pre-v18 engine.
///
/// The shapes hash moved once since, on purpose: its first shape is a
/// filled, sketchy, rotated rect, and the fill now follows the hand-drawn
/// outline (`drawing::sloppy_fill_outline`), wobbling with the same seed
/// as the preview. Every other shape's bytes are untouched.
const SHAPES_BEFORE_V18: u64 = 0x7e38_23cc_9fcc_aa3f;
const TEXTS_BEFORE_V18: u64 = 0x99be_dc58_69aa_45b3;

#[test]
fn opaque_strokes_draw_the_bytes_they_drew_before_alpha() {
    assert_eq!(fnv(&shapes_battery()), SHAPES_BEFORE_V18);
}

#[test]
fn opaque_text_draws_the_bytes_it_drew_before_alpha() {
    assert_eq!(fnv(&texts_battery()), TEXTS_BEFORE_V18);
}

/// The alpha channel of one shape drawn alone on a transparent canvas.
fn stroke_alpha(kind: u8, hex: &str, width: f64, arrow: u8, sloppiness: u8, rot: f64) -> Vec<u8> {
    stroke_alpha_at(
        kind,
        hex,
        width,
        arrow,
        sloppiness,
        rot,
        (220, 160),
        (30.0, 30.0, 190.0, 130.0),
    )
}

/// [`stroke_alpha`] at any canvas size and bbox. A shape far from the corner
/// is drawn into a tile at an OFFSET, which is where a wobble seeded from the
/// tile's local coordinates would differ (review of #556).
#[allow(clippy::too_many_arguments)]
fn stroke_alpha_at(
    kind: u8,
    hex: &str,
    width: f64,
    arrow: u8,
    sloppiness: u8,
    rot: f64,
    (w, h): (u32, u32),
    bbox: (f64, f64, f64, f64),
) -> Vec<u8> {
    let mut t = ImageHorseTool::new(w, h);
    t.load_image(&vec![0u8; (w * h * 4) as usize]);
    shape(
        &mut t,
        kind,
        bbox,
        hex,
        width,
        arrow,
        (0, "#000000"),
        sloppiness,
        0,
        rot,
        &[],
    );
    t.recomposite();
    t.get_image_data().chunks_exact(4).map(|p| p[3]).collect()
}

/// A pen line with hairpin turns, alone on a transparent canvas.
fn pen_alpha(hex: &str) -> Vec<u8> {
    let (w, h) = (220u32, 160u32);
    let mut t = ImageHorseTool::new(w, h);
    t.load_image(&vec![0u8; (w * h * 4) as usize]);
    // Corner anchors (handles on the anchor), doubling back on itself, so the
    // line overlaps its own earlier segments as well as every join.
    let mut ctrl = Vec::new();
    let pts = [
        (20.0, 20.0),
        (200.0, 60.0),
        (20.0, 100.0),
        (200.0, 140.0),
        (110.0, 10.0),
    ];
    for (i, &(x, y)) in pts.iter().enumerate() {
        if i > 0 {
            ctrl.extend_from_slice(&[x, y]);
        }
        ctrl.extend_from_slice(&[x, y]);
        if i + 1 < pts.len() {
            ctrl.extend_from_slice(&[x, y]);
        }
    }
    t.add_bezier_annotation(&ctrl, hex, 12.0, 0, "#000000");
    t.recomposite();
    t.get_image_data().chunks_exact(4).map(|p| p[3]).collect()
}

/// The proof that a translucent stroke is composited ONCE: at every pixel it
/// covers, its alpha is the opaque stroke's coverage times its own alpha. A
/// stroke blended piece by piece would come out darker wherever two pieces
/// overlap: every join, every cap, the arrowhead on the shaft, a pen line
/// crossing itself. Fully covered pixels must all read the same alpha.
fn assert_composited_once(opaque: &[u8], half: &[u8], what: &str) {
    let mut full = 0;
    for (i, (&o, &t)) in opaque.iter().zip(half).enumerate() {
        let want = ((o as u32 * 128 + 127) / 255) as i32;
        assert!(
            (t as i32 - want).abs() <= 1,
            "{what}: pixel {i} has alpha {t}, the opaque stroke's coverage {o} at 50% is {want}"
        );
        if o == 255 {
            full += 1;
            assert_eq!(t, 128, "{what}: a fully covered pixel ({i}) is exactly 50%");
        }
    }
    assert!(
        full > 200,
        "{what}: the stroke covered something ({full} px)"
    );
}

#[test]
fn a_half_alpha_stroke_is_uniform_across_its_joins_caps_and_arrowheads() {
    // (kind, width, arrow style, sloppiness, rotation)
    for (kind, width, arrow, slop, rot, what) in [
        (0u8, 9.0, 0u8, 0u8, 0.0, "rect"),
        (0, 9.0, 0, 60, 25.0, "sketchy rotated rect"),
        (1, 7.0, 0, 0, 0.0, "circle"),
        (2, 14.0, 0, 0, 30.0, "line"),
        (4, 10.0, 0, 0, 0.0, "arrow"),
        (4, 10.0, 1, 0, 0.0, "double arrow"),
        (9, 6.0, 0, 0, 0.0, "star"),
        (41, 5.0, 0, 40, 0.0, "sketchy oval"),
        (8, 6.0, 0, 0, 10.0, "rotated diamond"),
        (10, 7.0, 0, 0, 0.0, "triangle"),
        (15, 5.0, 0, 0, 0.0, "diagram shape 15"),
        (27, 4.0, 0, 35, 0.0, "sketchy diagram shape 27"),
    ] {
        let opaque = stroke_alpha(kind, "#2563eb", width, arrow, slop, rot);
        let half = stroke_alpha(kind, "#2563eb80", width, arrow, slop, rot);
        assert_composited_once(&opaque, &half, what);
    }
    assert_composited_once(&pen_alpha("#e11d48"), &pen_alpha("#e11d4880"), "pen path");
}

#[test]
fn a_half_alpha_sketchy_ring_far_from_the_corner_wobbles_where_the_opaque_one_does() {
    // Review of #556: the sketchy circle, the sketchy oval and the legacy hand
    // circle used to seed their wobble from the TILE's coordinates, so at 50%
    // their gap and tail jumped elsewhere on the ring.
    for (kind, slop, what) in [
        (1u8, 100u8, "sketchy circle"),
        (41, 100, "sketchy oval"),
        (3, 0, "legacy hand circle"),
    ] {
        let at = |hex: &str| {
            stroke_alpha_at(
                kind,
                hex,
                10.0,
                0,
                slop,
                0.0,
                (420, 320),
                (100.0, 100.0, 300.0, 250.0),
            )
        };
        assert_composited_once(&at("#2563eb"), &at("#2563eb80"), what);
    }
}

#[test]
fn a_half_alpha_pin_is_one_translucent_disc_and_label() {
    let pin = |hex: &str| {
        let mut t = ImageHorseTool::new(80, 80);
        t.load_image(&vec![0u8; 80 * 80 * 4]);
        t.add_pin_annotation(10.0, 10.0, 70.0, 70.0, 3, hex, 0);
        t.recomposite();
        t.get_image_data()
            .chunks_exact(4)
            .map(|p| p[3])
            .collect::<Vec<u8>>()
    };
    assert_composited_once(&pin("#dc2626"), &pin("#dc262680"), "pin");
}

#[test]
fn a_zero_alpha_stroke_draws_nothing_and_its_fill_still_draws() {
    let mut t = ImageHorseTool::new(60, 60);
    t.load_image(&vec![0u8; 60 * 60 * 4]);
    shape(
        &mut t,
        0,
        (10.0, 10.0, 50.0, 50.0),
        "#ff000000",
        6.0,
        0,
        (1, "#00ff00"),
        0,
        0,
        0.0,
        &[],
    );
    t.recomposite();
    let px = t.get_image_data();
    let at = |x: usize, y: usize| &px[(y * 60 + x) * 4..(y * 60 + x) * 4 + 4];
    assert_eq!(at(30, 30), &[0, 255, 0, 255], "the fill");
    assert_eq!(
        at(10, 30)[0],
        0,
        "no red on the edge: the stroke is invisible"
    );
}

#[test]
fn half_alpha_text_is_see_through_and_its_glyphs_never_darken() {
    let alphas = |a: u8, outline: bool| {
        let mut t = ImageHorseTool::new(260, 80);
        t.load_image(&vec![0u8; 260 * 80 * 4]);
        let id = t.add_text_annotation(
            "WAVY", 48.0, 30, 30, 30, true, 10, 10, 0.0, 0, 0, 0, 0, 0, 0, 0, 0, "",
        );
        if outline {
            t.set_text_stroke(id, 3, "#ffffff", 255);
        }
        assert!(t.set_text_color_alpha(id, a));
        t.recomposite();
        t.get_image_data()
    };
    let (opaque, half) = (alphas(255, false), alphas(128, false));
    let (mut full, mut max) = (0, 0u8);
    for (o, h) in opaque.chunks_exact(4).zip(half.chunks_exact(4)) {
        let want = ((o[3] as u32 * 128 + 127) / 255) as i32;
        assert!(
            (h[3] as i32 - want).abs() <= 1,
            "coverage × 50%: {} vs {want}",
            h[3]
        );
        max = max.max(h[3]);
        if o[3] == 255 {
            full += 1;
        }
    }
    assert!(
        full > 100 && max == 128,
        "the letters' insides are exactly 50% ({max})"
    );
    // With an outline, the letters stay see-through: the outline is knocked
    // out under them, so their insides are the fill's color at 50%, not the
    // outline's color showing through.
    let outlined = alphas(128, true);
    let inside = outlined
        .chunks_exact(4)
        .zip(opaque.chunks_exact(4))
        .filter(|(_, o)| o[3] == 255)
        .map(|(p, _)| p)
        .collect::<Vec<_>>();
    assert!(
        inside.iter().all(|p| p[3] == 128 && p[0] == 30),
        "inside a letter: the fill at 50%"
    );
}

#[test]
fn a_half_alpha_thin_hand_circle_keeps_all_its_wobble() {
    // CodeRabbit on #556: `draw_hand_circle` wobbles up to 6.5 px plus a 3%
    // squeeze at sloppiness 0, past the tile a translucent stroke draws into,
    // so a thin 50% ring lost the ink beyond it.
    for (bbox, what) in [
        ((60.0, 60.0, 360.0, 260.0), "wide hand circle"),
        ((100.0, 40.0, 300.0, 280.0), "tall hand circle"),
    ] {
        let at = |hex: &str| stroke_alpha_at(3, hex, 2.0, 0, 0, 0.0, (420, 320), bbox);
        assert_composited_once(&at("#2563eb"), &at("#2563eb80"), what);
    }
}

#[test]
fn an_invisible_stroke_on_a_rotated_mosaic_shows_no_band_of_the_photo() {
    // CodeRabbit on #556: the rotated mosaic lifts the photo into a tile and
    // keeps what the shape covers. An alpha-0 stroke counted as covering its
    // band, so a ring of the photo, turned with the shape, showed past the
    // fill. Outside the fill, the photo must be untouched.
    let (w, h) = (240u32, 200u32);
    let mut t = patterned(w, h);
    let (x0, y0, x1, y1) = (60.0, 50.0, 180.0, 150.0);
    shape(
        &mut t,
        0,
        (x0, y0, x1, y1),
        "#ff000000",
        16.0,
        0,
        (3, "#000000"),
        0,
        0,
        25.0,
        &[],
    );
    t.recomposite();
    let px = t.get_image_data();
    let (cx, cy) = ((x0 + x1) * 0.5, (y0 + y1) * 0.5);
    // Distance outside the rect in its own (unrotated) frame, either way round.
    let outside = |x: f64, y: f64, deg: f64| {
        let (s, c) = deg.to_radians().sin_cos();
        let (dx, dy) = (x - cx, y - cy);
        let (u, v) = (dx * c + dy * s, -dx * s + dy * c);
        let ex = (u.abs() - (x1 - x0) * 0.5).max(0.0);
        let ey = (v.abs() - (y1 - y0) * 0.5).max(0.0);
        ex.max(ey)
    };
    let mut band = 0;
    for y in 0..h {
        for x in 0..w {
            let (fx, fy) = (x as f64 + 0.5, y as f64 + 0.5);
            let d = outside(fx, fy, 25.0).min(outside(fx, fy, -25.0));
            if !(3.0..=7.0).contains(&d) {
                continue;
            }
            band += 1;
            let i = ((y * w + x) * 4) as usize;
            let photo = [
                (x * 3 % 256) as u8,
                (y * 5 % 256) as u8,
                ((x ^ y) % 256) as u8,
                255,
            ];
            assert_eq!(
                &px[i..i + 4],
                &photo,
                "({x}, {y}), {d:.1} px outside the fill, is not the photo"
            );
        }
    }
    assert!(band > 500, "the band was checked ({band} px)");
}
