//! A Smart stroke's log is refused when a text it would replay against is in
//! a face that isn't registered (PARKING_LOT 12-19-2026, CodeRabbit on #659).
//!
//! `Op::SmartStroke` rebuilds its edges from the composite, text included. A
//! text whose face missed the restore's 4 s wait is drawn in the embedded
//! Sans, so the stroke could replay with other pixels than were painted, and
//! the composite check cannot see it. `oplog_smart_stroke_missing_face` names
//! that face; the restore (`oplogPersistence.restoreOplog`) refuses the log
//! and the resume uses the working copy.
//!
//! The font registry is per thread and tests may share one, so the face that
//! is "missing" here (Liberation Mono) is never registered in this file.

use stamp_tool::ImageHorseTool;

const W: u32 = 96;
const H: u32 = 64;

/// A light field with a hard dark block on the right, for the brush to stop at.
fn photo() -> Vec<u8> {
    let mut v = Vec::with_capacity((W * H * 4) as usize);
    for _y in 0..H {
        for x in 0..W {
            v.extend_from_slice(if x < 60 {
                &[210, 205, 195, 255]
            } else {
                &[35, 40, 50, 255]
            });
        }
    }
    v
}

fn doc() -> ImageHorseTool {
    let mut t = ImageHorseTool::new(W, H);
    t.load_image(&photo());
    t.set_oplog_undo(true);
    t.recomposite();
    t
}

fn text(t: &mut ImageHorseTool, face: &str) {
    t.add_text_annotation(
        "Wim", 18.0, 0, 0, 0, false, 30, 20, 0.0, 0, 0, 0, 0, 0, 0, 0, 0, face,
    );
    t.recomposite();
}

/// Along the text and up to the dark block.
fn stroke(t: &mut ImageHorseTool, smart: bool) {
    t.set_smart_brush(smart, 128);
    let path = [(20.0, 30.0), (45.0, 32.0), (70.0, 30.0)];
    t.paint_down(path[0].0, path[0].1, 14.0, "#ef4444", 1.0, 1.0, "off");
    for &(x, y) in &path[1..] {
        t.paint_move(x, y);
    }
    t.paint_up();
    t.recomposite();
}

fn ask(t: &ImageHorseTool) -> String {
    let frames = t.oplog_encoded_ops(0, t.oplog_op_count() as u32);
    t.oplog_smart_stroke_missing_face(&t.oplog_keyframe_annotations(0), &frames)
}

fn reload(t: &ImageHorseTool) -> ImageHorseTool {
    let frames = t.oplog_encoded_ops(0, t.oplog_op_count() as u32);
    let mut r = ImageHorseTool::new(1, 1);
    r.set_oplog_undo(true);
    assert!(r.oplog_restore_png(
        &t.oplog_keyframe_png(0),
        &t.oplog_keyframe_annotations(0),
        &frames,
        t.oplog_cursor() as u32,
    ));
    r
}

#[test]
fn a_smart_stroke_near_text_in_a_face_that_is_not_registered_names_it() {
    let mut t = doc();
    text(&mut t, "liberation-mono");
    stroke(&mut t, true);
    assert_eq!(
        t.oplog_coverage(),
        1,
        "setup: the log describes the document"
    );
    assert_eq!(ask(&t), "liberation-mono");
}

#[test]
fn with_the_face_registered_it_replays_byte_for_byte() {
    let Ok(bytes) = std::fs::read("app/public/fonts/LiberationSerif-Regular.ttf") else {
        eprintln!("skip: app/public/fonts/LiberationSerif-Regular.ttf absent");
        return;
    };
    let mut t = doc();
    t.register_font("liberation-serif", false, &bytes).unwrap(); // allow: rust-panic
    text(&mut t, "liberation-serif");
    stroke(&mut t, true);
    assert_eq!(ask(&t), "", "every face is in: nothing to refuse");
    let live = t.get_image_data();
    assert_eq!(
        reload(&t).get_image_data(),
        live,
        "the replay is the painted layer"
    );
}

#[test]
fn a_regular_stroke_near_the_same_text_is_never_refused() {
    let mut t = doc();
    text(&mut t, "liberation-mono");
    stroke(&mut t, false);
    assert_eq!(ask(&t), "", "no Smart stroke: replays as today");
}

#[test]
fn a_smart_stroke_with_text_in_the_embedded_face_is_never_refused() {
    let mut t = doc();
    text(&mut t, "");
    stroke(&mut t, true);
    assert_eq!(ask(&t), "");
}
