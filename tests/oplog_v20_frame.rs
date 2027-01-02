//! Op log v20 (ADR-127): `Op::Frame`, where the opened file sits.
//!
//! * The older side: `v19-crop` (real bytes master a0ea033c, v10.16, wrote)
//!   replays to the pixels its own engine drew, with no frame, so it exports
//!   and undoes at the sizes it always did.
//! * The newer side: the op is variant 31, written once in front of the log's
//!   first op and joined to it, so it is no undo step.
//! * `tests/file_frame.rs` has the engine's behavior, reload included.
use stamp_tool::ImageHorseTool;

const BASE: &[u8] = include_bytes!("fixtures/oplog/v19-crop.base.png");
const FRAMES: &[u8] = include_bytes!("fixtures/oplog/v19-crop.frames.bin");
const ANNOTATIONS: &[u8] = include_bytes!("fixtures/oplog/v19-crop.annotations.bin");
/// FNV-1a of the composite v10.16 drew, live and after each undo, and the size
/// it exported (from the capture's meta.txt).
const DREW: [(u64, [u32; 2]); 4] = [
    (0x7ba5_9421_aa7c_ebd1, [18, 22]),
    (0x6a91_c7c7_a5da_c5b6, [18, 22]),
    (0x70e7_0e44_1891_547a, [24, 36]),
    (0x026b_589e_dc16_7305, [24, 36]),
];

fn fnv(bytes: &[u8]) -> u64 {
    bytes.iter().fold(0xcbf2_9ce4_8422_2325u64, |h, &b| {
        (h ^ b as u64).wrapping_mul(0x0000_0100_0000_01b3)
    })
}

/// (version byte, variant index) of each framed op; every index is one byte.
fn heads(frames: &[u8]) -> Vec<(u8, u8)> {
    let mut out = Vec::new();
    let mut at = 0;
    while at < frames.len() {
        let len = u32::from_le_bytes(frames[at..at + 4].try_into().unwrap()) as usize; // allow: rust-panic
        out.push((frames[at + 4], frames[at + 5]));
        at += 4 + len;
    }
    out
}

#[test]
fn the_v19_fixture_carries_the_bytes_it_claims() {
    assert!(heads(FRAMES).iter().all(|h| h.0 == 19));
    assert_eq!(heads(FRAMES).len(), 3);
    assert_eq!(ANNOTATIONS[0], 19);
}

#[test]
fn a_v19_log_replays_and_undoes_as_v10_16_did() {
    let mut t = ImageHorseTool::new(1, 1);
    t.set_oplog_undo(true);
    assert!(t.oplog_restore_png(BASE, ANNOTATIONS, FRAMES, 3));
    for (i, (drew, size)) in DREW.into_iter().enumerate() {
        t.recomposite();
        assert!(t.get_frame().is_empty(), "no box in a v19 log, {i} undone");
        assert_eq!(fnv(&t.get_image_data()), drew, "pixels, {i} undone");
        assert_eq!(t.export_bounds()[2..], size, "export, {i} undone");
        assert!(!t.oplog_is_broken());
        assert_eq!(t.undo(), i < 3);
    }
}

#[test]
fn the_frame_op_is_variant_31_joined_to_the_first_step() {
    let mut t = ImageHorseTool::new(40, 30);
    t.load_image(&[9, 9, 9, 255].repeat(40 * 30));
    t.set_frame(1, 0, 0, 40, 30);
    t.set_artboard_border(5, 0, 0, 0, 0);
    t.clear_history();
    t.set_oplog_undo(true);
    t.recomposite();
    for x in [10.0, 20.0] {
        t.paint_down(x, 15.0, 6.0, "#ef4444", 1.0, 1.0, "off");
        t.paint_up();
    }
    let frames = t.oplog_encoded_ops(0, t.oplog_op_count() as u32);
    assert_eq!(
        heads(&frames),
        vec![(20, 31), (20, 22), (20, 0), (20, 0)],
        "Frame, SameGesture, then the strokes"
    );
    // kind, x, y, w, h: one varint each.
    assert_eq!(&frames[4..11], &[20, 31, 1, 5, 5, 40, 30]);
    assert_eq!(t.undo_count(), 2);
}
