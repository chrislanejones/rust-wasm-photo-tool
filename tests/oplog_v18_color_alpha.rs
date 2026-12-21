//! Op log v18 (ADR-114): real opacity for a text's color and a shape's stroke.
//!
//! * `v18-color-alpha` — a half-transparent bold red word committed as one
//!   step (the add, then its joined alpha); a rectangle with a 60% blue stroke;
//!   a double arrow at 50% green; then the rectangle's stroke down to 25% as a
//!   step of its own, which records only its alpha.
//!   Generator: `fixtures/oplog/capture-color-alpha.rs.txt`.
//! * The older side: the v17 and v16 fixtures open under v18 with every text
//!   opaque (a skipped alpha decodes to 255, never 0), and the v7/v8 shape
//!   fixtures with every stroke opaque, replaying to the pixels their own
//!   engines drew (their own tests assert those hashes).

use stamp_tool::ImageHorseTool;

const BASE_PNG: &[u8] = include_bytes!("fixtures/oplog/base-keyframe-320x200.png");
const FRAMES: &[u8] = include_bytes!("fixtures/oplog/v18-color-alpha.frames.bin");
const ANNOTATIONS: &[u8] = include_bytes!("fixtures/oplog/v18-color-alpha.annotations.bin");
const OPS: u32 = 10;
/// FNV-1a of the engine's own composite when it wrote the log.
const COMPOSITE: u64 = 0x95b7_a670_acd7_b718;
const V17_FRAMES: &[u8] = include_bytes!("fixtures/oplog/v17-text-border.frames.bin");
const V17_ANNOTATIONS: &[u8] = include_bytes!("fixtures/oplog/v17-text-border.annotations.bin");
const V17_OPS: u32 = 7;
const V17_COMPOSITE: u64 = 0x75ba_0896_b2c2_c6f4;
const V16_FRAMES: &[u8] = include_bytes!("fixtures/oplog/v16-text-align.frames.bin");
const V16_ANNOTATIONS: &[u8] = include_bytes!("fixtures/oplog/v16-text-align.annotations.bin");
const V16_OPS: u32 = 6;

fn fnv(bytes: &[u8]) -> u64 {
    bytes.iter().fold(0xcbf2_9ce4_8422_2325u64, |h, &b| {
        (h ^ b as u64).wrapping_mul(0x0000_0100_0000_01b3)
    })
}

/// The same frames with each frame's version byte set to the current one.
///
/// Re-encoding a log writes the CURRENT version byte. v19 (ADR-116) moved it
/// on and changed no v18 payload, so a v18 log re-encodes to these bytes:
/// every frame identical after its version byte (the v17 test's helper).
fn as_current_version(frames: &[u8]) -> Vec<u8> {
    let mut out = frames.to_vec();
    let mut at = 0;
    while at + 4 < out.len() {
        let len = u32::from_le_bytes([out[at], out[at + 1], out[at + 2], out[at + 3]]) as usize;
        out[at + 4] = stamp_tool::ops::OP_FORMAT_VERSION;
        at += 4 + len;
    }
    assert_eq!(at, out.len(), "the frames parse end to end");
    out
}

fn resume(annotations: &[u8], frames: &[u8], cursor: u32) -> ImageHorseTool {
    let mut t = ImageHorseTool::new(320, 200);
    assert!(
        t.oplog_restore_png(BASE_PNG, annotations, frames, cursor),
        "the log restores at cursor {cursor}"
    );
    t
}

/// Every `"a":N` in an annotations JSON, in order.
fn alphas(json: &str) -> Vec<u64> {
    json.match_indices("\"a\":")
        .map(|(i, m)| {
            json[i + m.len()..]
                .chars()
                .take_while(|c| c.is_ascii_digit())
                .collect::<String>()
                .parse()
                .unwrap() // allow: rust-panic
        })
        .collect()
}

#[test]
fn the_fixture_carries_the_version_bytes_it_claims() {
    // Frame layout: [u32 LE length][version u8] postcard(op).
    assert_eq!(FRAMES[4], 18, "v18 frames");
    assert_eq!(ANNOTATIONS[0], 18, "v18 base annotations");
}

#[test]
fn a_v18_log_round_trips_the_alphas_and_their_pixels() {
    let mut t = resume(ANNOTATIONS, FRAMES, OPS);
    assert_eq!(alphas(&t.get_text_annotations()), vec![128], "the word");
    assert_eq!(
        alphas(&t.get_shape_annotations()),
        vec![0x40, 0x80],
        "the rect at 25%, the arrow at 50%"
    );
    assert!(!t.oplog_is_broken());
    assert_eq!(t.oplog_coverage(), 1);
    assert_eq!(
        fnv(&t.get_image_data()),
        COMPOSITE,
        "the pixels it was written with"
    );
    assert_eq!(
        t.oplog_encoded_ops(0, OPS),
        as_current_version(FRAMES),
        "re-encodes to the same payloads"
    );

    // Back one op: the rect's stroke is at 60% again; nothing else moves.
    let t = resume(ANNOTATIONS, FRAMES, OPS - 1);
    assert_eq!(alphas(&t.get_shape_annotations()), vec![0x99, 0x80]);
    assert_eq!(alphas(&t.get_text_annotations()), vec![128]);
}

#[test]
fn a_v17_log_opens_opaque_and_replays_its_own_pixels() {
    let t = resume(V17_ANNOTATIONS, V17_FRAMES, V17_OPS);
    assert_eq!(
        alphas(&t.get_text_annotations()),
        vec![255, 255],
        "a v17 text was opaque, not invisible"
    );
    assert!(!t.oplog_is_broken());
    assert_eq!(
        fnv(&t.get_image_data()),
        V17_COMPOSITE,
        "the pixels the v17 engine drew"
    );
}

#[test]
fn a_v16_log_opens_opaque() {
    let t = resume(V16_ANNOTATIONS, V16_FRAMES, V16_OPS);
    assert_eq!(alphas(&t.get_text_annotations()), vec![255, 255]);
    assert!(!t.oplog_is_broken());
}
