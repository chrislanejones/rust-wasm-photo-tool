//! Small shared leaf helpers (JSON escaping, point math, label/ink helpers).
//! Pure functions with no `ImageHorseTool` dependency; pulled out of `lib.rs`
//! so the hot paths that use them live next to the engine, not the god object.

/// A layer opacity from an untrusted source, made safe to put in JSON.
///
/// **`f64::clamp` is not enough, and that is the whole point of this function.**
/// It is specified to return NaN when self is NaN, so `opacity.clamp(0.0, 1.0)`
/// passes a NaN straight through. `get_layers()` then formats it as the bare
/// token `NaN`, which is not JSON — `JSON.parse` throws, `useEngineCore`
/// catches, and the layer array becomes `[]`. The user sees an empty layer
/// panel and a document that looks like it lost every layer (#79).
///
/// Infinity was never the problem — `f64::INFINITY.clamp(0.0, 1.0)` is 1.0 —
/// which is exactly why the NaN case looked guarded and was not. Both go
/// through here so there is one rule instead of two behaviors.
///
/// Reachable from a `.ora` import, not just from the slider: `stackXml.ts`
/// reads `opacity` off the file with `parseFloat`, and `parseFloat("abc")` is
/// NaN. #79 was filed as "unreachable" on slider reasoning alone.
///
/// Falls back to 1.0 (fully visible): a layer you can see beats one you cannot,
/// and a file with a broken opacity attribute has told us nothing about intent.
pub(crate) fn sane_opacity(v: f64) -> f64 {
    if v.is_finite() {
        v.clamp(0.0, 1.0)
    } else {
        1.0
    }
}

/// Escape a string as a JSON string body (without surrounding quotes).
pub(crate) fn json_escape(s: &str) -> String {
    let mut out = String::with_capacity(s.len() + 2);
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            '\u{08}' => out.push_str("\\b"),
            '\u{0c}' => out.push_str("\\f"),
            c if (c as u32) < 0x20 => {
                out.push_str(&format!("\\u{:04x}", c as u32));
            }
            c => out.push(c),
        }
    }
    out
}
/// Flat [x0,y0,x1,y1,…] → Vec<(x,y)>.
pub(crate) fn flat_to_points(flat: &[f64]) -> Vec<(f64, f64)> {
    flat.chunks_exact(2).map(|c| (c[0], c[1])).collect()
}
/// Axis-aligned bounding box of a point list as (minx,miny,maxx,maxy).
pub(crate) fn points_bbox(pts: &[(f64, f64)]) -> (f64, f64, f64, f64) {
    if pts.is_empty() {
        return (0.0, 0.0, 0.0, 0.0);
    }
    let (mut minx, mut miny) = pts[0];
    let (mut maxx, mut maxy) = pts[0];
    for &(x, y) in pts {
        minx = minx.min(x);
        maxx = maxx.max(x);
        miny = miny.min(y);
        maxy = maxy.max(y);
    }
    (minx, miny, maxx, maxy)
}
/// Euclidean distance from point (px,py) to the segment (ax,ay)-(bx,by).
/// Used for hit-testing line/arrow annotations.
pub(crate) fn point_segment_distance(px: f64, py: f64, ax: f64, ay: f64, bx: f64, by: f64) -> f64 {
    let dx = bx - ax;
    let dy = by - ay;
    let len_sq = dx * dx + dy * dy;
    if len_sq < 1e-6 {
        return ((px - ax).powi(2) + (py - ay).powi(2)).sqrt();
    }
    let t = (((px - ax) * dx + (py - ay) * dy) / len_sq).clamp(0.0, 1.0);
    let cx = ax + t * dx;
    let cy = ay + t * dy;
    ((px - cx).powi(2) + (py - cy).powi(2)).sqrt()
}
/// Upper-case Roman numerals, 1–3999; outside that range (0, or a sequence
/// past MMMCMXCIX) the plain digits, as a label must always read as something.
pub(crate) fn roman(number: u32) -> String {
    if number == 0 || number > 3999 {
        return number.to_string();
    }
    const TABLE: [(u32, &str); 13] = [
        (1000, "M"),
        (900, "CM"),
        (500, "D"),
        (400, "CD"),
        (100, "C"),
        (90, "XC"),
        (50, "L"),
        (40, "XL"),
        (10, "X"),
        (9, "IX"),
        (5, "V"),
        (4, "IV"),
        (1, "I"),
    ];
    let mut n = number;
    let mut out = String::new();
    for (value, glyphs) in TABLE {
        while n >= value {
            out.push_str(glyphs);
            n -= value;
        }
    }
    out
}

/// A pin's drawn label: `number` as a digit string (kind 0), as a
/// spreadsheet-style letter sequence (kind 1): 1→A … 26→Z, 27→AA, 28→AB…,
/// or as Roman numerals (kind 2).
pub(crate) fn pin_label(number: u32, label_kind: u8) -> String {
    // 2: Roman numerals (Chris, 12-01-2026). Same stored byte as 0/1, so no
    // format change; an older build draws a 2 as digits.
    if label_kind == 2 {
        return roman(number);
    }
    if label_kind != 1 {
        return number.to_string();
    }
    if number == 0 {
        return "?".to_string();
    }
    let mut n = number;
    let mut chars = Vec::new();
    while n > 0 {
        n -= 1;
        chars.push((b'A' + (n % 26) as u8) as char);
        n /= 26;
    }
    chars.iter().rev().collect()
}
/// Tight ink bounding box (min_x, min_y, max_x, max_y inclusive) of a rendered
/// RGBA tile — the extent of pixels with non-trivial alpha. Used to center a
/// glyph by its *visual* mass rather than its padded line box, so a single
/// digit or letter lands dead-center on the pin disc.
pub(crate) fn ink_bounds(pixels: &[u8], w: u32, h: u32) -> Option<(u32, u32, u32, u32)> {
    let (mut min_x, mut min_y, mut max_x, mut max_y) = (w, h, 0u32, 0u32);
    let mut found = false;
    for y in 0..h {
        for x in 0..w {
            let a = pixels[((y * w + x) * 4 + 3) as usize];
            if a > 16 {
                found = true;
                if x < min_x {
                    min_x = x;
                }
                if y < min_y {
                    min_y = y;
                }
                if x > max_x {
                    max_x = x;
                }
                if y > max_y {
                    max_y = y;
                }
            }
        }
    }
    if found {
        Some((min_x, min_y, max_x, max_y))
    } else {
        None
    }
}

#[cfg(test)]
mod pin_label_tests {
    use super::{pin_label, roman};

    #[test]
    fn roman_numerals_cover_the_usual_and_the_subtractive_forms() {
        let cases = [
            (1, "I"),
            (3, "III"),
            (4, "IV"),
            (9, "IX"),
            (14, "XIV"),
            (40, "XL"),
            (90, "XC"),
            (400, "CD"),
            (1994, "MCMXCIV"),
            (3999, "MMMCMXCIX"),
        ];
        for (n, want) in cases {
            assert_eq!(roman(n), want, "{n}");
        }
    }

    #[test]
    fn roman_falls_back_to_digits_outside_its_range() {
        assert_eq!(roman(0), "0");
        assert_eq!(roman(4000), "4000");
    }

    #[test]
    fn label_kinds_zero_one_two() {
        assert_eq!(pin_label(12, 0), "12");
        assert_eq!(pin_label(28, 1), "AB");
        assert_eq!(pin_label(12, 2), "XII");
        // An unknown kind still reads as digits, never blank.
        assert_eq!(pin_label(12, 9), "12");
    }
}
