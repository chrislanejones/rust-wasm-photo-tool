//! An opened file keeps its own size; a pasted picture is still trimmed
//! (ADR-127). One field, `frame`, says where the opened file sits. Every place
//! that changes the document's size moves it or drops it, and each is driven
//! here: a box left behind exports a clear band and nothing else fails.
use stamp_tool::ImageHorseTool;

const PAD: u32 = 10;

fn solid(w: u32, h: u32) -> Vec<u8> {
    [120, 90, 60, 255].repeat((w * h) as usize)
}

/// A `w`×`h` file, clear but for a `dw`×`dh` picture at (`dx`, `dy`).
fn file_with_margins(w: u32, h: u32, (dx, dy, dw, dh): (u32, u32, u32, u32)) -> Vec<u8> {
    let mut px = vec![0u8; (w * h * 4) as usize];
    for y in dy..dy + dh {
        for x in dx..dx + dw {
            let i = ((y * w + x) * 4) as usize;
            px[i..i + 4].copy_from_slice(&[120, 90, 60, 255]);
        }
    }
    px
}

/// What the app does to open a file (`kind` 1) or a New Canvas (2).
fn open(px: &[u8], w: u32, h: u32, kind: u8, pad: Option<u32>) -> ImageHorseTool {
    let mut t = ImageHorseTool::new(w, h);
    t.load_image(px);
    t.set_frame(kind, 0, 0, w, h);
    if let Some(pad) = pad {
        t.set_artboard_border(pad, 0, 0, 0, 0);
        t.clear_history();
    }
    t.set_oplog_undo(true);
    t.recomposite();
    t
}

/// The ADR's file: 80×60 with a 24×36 picture at (30, 10).
fn opened() -> ImageHorseTool {
    let px = file_with_margins(80, 60, (30, 10, 24, 36));
    open(&px, 80, 60, 1, Some(PAD))
}

fn size(t: &ImageHorseTool) -> (u32, u32) {
    (t.width(), t.height())
}

/// The exported size, and that the box, the crop and the dimensions agree.
fn exported(t: &ImageHorseTool) -> (u32, u32) {
    let b = t.export_bounds();
    let cap = t.capture_composite_excluding_background();
    let dims = t.export_dims_excluding_background();
    assert_eq!((b[2], b[3]), (cap.width, cap.height), "box and pixels");
    assert_eq!((b[2], b[3]), (dims.width, dims.height), "box and size");
    (b[2], b[3])
}

fn paste(t: &mut ImageHorseTool, w: u32, h: u32, x: i32, y: i32) {
    t.add_layer("Pasted");
    t.begin_paste_preview(&solid(w, h), w, h, x, y, w, h);
    t.commit_paste_preview(0);
}

fn paint(t: &mut ImageHorseTool, x: f64, y: f64) {
    t.paint_down(x, y, 6.0, "#ff0000", 1.0, 1.0, "off");
    t.paint_up();
    t.recomposite();
}

/// A fresh engine from what the op log saves.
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

#[test]
fn a_file_with_clear_margins_opens_and_exports_whole() {
    let t = opened();
    assert_eq!(size(&t), (100, 80), "the file and its border");
    assert_eq!(exported(&t), (80, 60));
    let cap = t.capture_composite_excluding_background();
    assert_eq!(cap.rgba[3], 0, "the corner is still clear");
    assert_eq!(
        cap.rgba.chunks_exact(4).filter(|p| p[3] == 255).count(),
        24 * 36,
        "every drawn pixel is in it"
    );
    assert_eq!(t.photo_bounds(), vec![10, 10, 80, 60]);
}

#[test]
fn without_an_artboard_too() {
    let t = open(
        &file_with_margins(80, 60, (30, 10, 24, 36)),
        80,
        60,
        1,
        None,
    );
    assert_eq!(size(&t), (80, 60));
    assert_eq!(exported(&t), (80, 60));
}

#[test]
fn a_file_without_margins_is_what_it_was() {
    let t = open(&solid(80, 60), 80, 60, 1, Some(PAD));
    assert_eq!(size(&t), (100, 80));
    assert_eq!(t.export_bounds(), vec![10, 10, 80, 60]);
    assert_eq!(t.photo_bounds(), vec![10, 10, 80, 60]);
}

#[test]
fn a_photo_saved_before_the_field_is_still_trimmed() {
    let mut t = ImageHorseTool::new(80, 60);
    t.load_image(&file_with_margins(80, 60, (30, 10, 24, 36)));
    t.set_artboard_border(PAD, 0, 0, 0, 0);
    assert_eq!(size(&t), (44, 56));
    assert_eq!(exported(&t), (24, 36));
}

#[test]
fn a_picture_added_to_an_open_file_never_shrinks_it_and_can_grow_it() {
    let mut t = opened();
    let frame = t.get_frame();
    paste(&mut t, 20, 20, 40, 30);
    assert_eq!(exported(&t), (80, 60), "inside the file");
    paste(&mut t, 20, 20, 78, 30);
    assert_eq!(exported(&t), (88, 60), "over its right edge");
    assert_eq!(t.get_frame(), frame, "adding a picture never sets the box");
}

#[test]
fn a_picture_pasted_on_a_new_canvas_is_the_picture() {
    let mut t = open(&vec![0; 50 * 50 * 4], 50, 50, 2, Some(PAD));
    assert_eq!(exported(&t), (50, 50), "empty: the page, not its border");
    paste(&mut t, 31, 45, 12, 12);
    assert_eq!(exported(&t), (31, 45));
}

#[test]
fn turns_flips_and_resizes_carry_the_box() {
    let mut t = opened();
    t.crop(0, 0, 100, 80); // the whole document: not a crop
    assert_eq!(exported(&t), (80, 60));
    // Off center, so a box that didn't move is caught.
    let mut t = opened();
    paste(&mut t, 20, 20, 78, 30); // to x = 98, over the right edge only
    t.set_artboard_border(PAD, 0, 0, 0, 0);
    assert_eq!(t.get_frame(), vec![1, 10, 10, 80, 60]);
    assert_eq!(size(&t), (108, 80));
    let whole = exported(&t);
    assert_eq!(whole, (88, 60));

    t.flip_horizontal();
    assert_eq!(t.get_frame(), vec![1, 18, 10, 80, 60]);
    assert_eq!(exported(&t), whole);
    t.rotate_90_cw();
    assert_eq!(t.get_frame(), vec![1, 10, 18, 60, 80]);
    assert_eq!(exported(&t), (60, 88));
    t.flip_vertical();
    assert_eq!(t.get_frame(), vec![1, 10, 10, 60, 80]);
    t.rotate_90_ccw();
    assert_eq!(t.get_frame(), vec![1, 10, 10, 80, 60]);
    assert_eq!(exported(&t), whole);
    t.resize_with_filter(216, 160, 1);
    assert_eq!(t.get_frame(), vec![1, 20, 20, 160, 120]);

    for back in [
        vec![1, 10, 10, 80, 60],
        vec![1, 10, 10, 60, 80],
        vec![1, 10, 18, 60, 80],
        vec![1, 18, 10, 80, 60],
        vec![1, 10, 10, 80, 60],
    ] {
        assert!(t.undo());
        assert_eq!(t.get_frame(), back, "undo brings back the step's box");
    }
    assert!(t.redo());
    assert_eq!(t.get_frame(), vec![1, 18, 10, 80, 60], "and redo its own");
}

#[test]
fn a_crop_or_a_canvas_size_is_the_new_size() {
    let mut t = opened();
    t.crop(40, 20, 24, 30);
    assert_eq!(exported(&t), (24, 30));
    assert!(t.get_frame().is_empty(), "the crop drops the box");
    assert!(t.undo());
    assert_eq!(exported(&t), (80, 60), "undo brings it back");
    assert!(t.redo());
    assert!(t.get_frame().is_empty(), "redo drops it again");

    let mut t = opened();
    t.resize_canvas(200, 200, 4, 0, 0, 0, 0);
    assert!(t.get_frame().is_empty());
    assert_eq!(exported(&t), (24, 36), "trimmed, as before the field");
    assert!(t.undo());
    assert_eq!(exported(&t), (80, 60));
}

#[test]
fn the_border_setting_never_changes_the_file() {
    let mut t = opened();
    for (pad, doc) in [
        (0, (80, 60)),
        (25, (130, 110)),
        (25, (130, 110)),
        (10, (100, 80)),
    ] {
        t.set_artboard_border(pad, 9, 9, 9, 255);
        assert_eq!(size(&t), doc, "border {pad}");
        assert_eq!(exported(&t), (80, 60), "border {pad}");
    }
    // The Canvas layer deleted: the border goes, the file's margins stay.
    let canvas: u32 = t.get_layers().split("\"id\":").nth(1).unwrap()[..1] // allow: rust-panic
        .parse()
        .unwrap(); // allow: rust-panic
    assert!(t.remove_layer(canvas));
    assert_eq!(size(&t), (80, 60));
    assert_eq!(exported(&t), (80, 60));
}

#[test]
fn a_box_outside_the_document_counts_as_none() {
    let mut t = opened();
    for (x, y, w, h) in [
        (30, 0, 80, 60),
        (0, 30, 80, 60),
        (0, 0, 0, 60),
        (u32::MAX, 0, 2, 2),
    ] {
        t.set_frame(1, x, y, w, h);
        assert!(t.get_frame().is_empty(), "{x},{y} {w}×{h}");
        assert_eq!(exported(&t), (24, 36), "today's trim");
    }
    t.set_frame(7, 0, 0, 80, 60);
    assert!(t.get_frame().is_empty(), "a kind from a later version");
}

#[test]
fn the_op_log_carries_the_box_through_a_reload_and_undo() {
    let mut t = opened();
    paint(&mut t, 50.0, 40.0);
    assert_eq!(t.undo_count(), 1, "the box adds no undo step");
    assert_eq!(t.oplog_coverage(), 1, "the log agrees with the engine");
    t.crop(40, 20, 24, 30);
    assert_eq!(t.oplog_coverage(), 1);

    let mut r = reload(&t);
    assert_eq!(r.undo_count(), 2);
    assert!(r.history_labels().contains("undo:Paint"));
    assert!(r.get_frame().is_empty(), "cropped");
    assert_eq!(r.get_image_data(), t.get_image_data());
    assert!(r.undo());
    assert_eq!(exported(&r), (80, 60), "before the crop");
    assert!(r.undo());
    assert_eq!(
        exported(&r),
        (80, 60),
        "all the way back to the opened file"
    );
    assert!(!r.undo(), "and no empty step before it");
    // A new edit from the very start writes the box again.
    paint(&mut r, 20.0, 20.0);
    let again = reload(&r);
    assert_eq!(exported(&again), (80, 60));
    assert_eq!(again.undo_count(), 1);
}

#[test]
fn an_emptied_canvas_is_its_page_after_a_reload() {
    let mut t = open(&vec![0; 50 * 40 * 4], 50, 40, 2, Some(PAD));
    paint(&mut t, 30.0, 30.0);
    assert_ne!(exported(&t), (50, 40), "drawn on: trimmed to the drawing");
    t.erase_down(30.0, 30.0, 40.0, 1.0, 1.0, "off");
    t.erase_up();
    t.recomposite();
    assert_eq!(exported(&t), (50, 40));
    assert_eq!(exported(&reload(&t)), (50, 40), "#746's last edge");
}

#[test]
fn a_log_without_the_op_has_no_box() {
    let mut t = ImageHorseTool::new(80, 60);
    t.load_image(&file_with_margins(80, 60, (30, 10, 24, 36)));
    t.set_oplog_undo(true);
    t.recomposite();
    paint(&mut t, 40.0, 30.0);
    assert_eq!(t.oplog_op_count(), 1, "nothing to say, nothing written");
    let r = reload(&t);
    assert!(r.get_frame().is_empty());
    assert_eq!(exported(&r), (24, 36));
}

/// The ids of the document's layers, bottom first.
fn layer_ids(t: &ImageHorseTool) -> Vec<u32> {
    t.get_layers()
        .split("\"id\":")
        .skip(1)
        .map(|s| s.split(|c: char| !c.is_ascii_digit()).next().unwrap()) // allow: rust-panic
        .map(|n| n.parse().unwrap()) // allow: rust-panic
        .collect()
}

/// Review of #803: the border is rebuilt around what is SHOWN, so paint past
/// the file's edge was cut for good while its layer was hidden.
#[test]
fn a_new_border_keeps_what_a_hidden_layer_drew_past_the_file() {
    let red = |t: &ImageHorseTool| {
        let cap = t.capture_composite_excluding_background();
        cap.rgba
            .chunks_exact(4)
            .filter(|p| p[0] == 255 && p[1] == 0 && p[3] == 255)
            .count()
    };
    // On the photo itself, then on a layer above it.
    for above in [false, true] {
        let mut t = opened();
        if above {
            t.add_layer("Above");
        }
        paint(&mut t, 95.0, 30.0); // in the border, right of the file
        let (drawn, whole) = (red(&t), exported(&t));
        assert!(drawn > 0 && whole.0 > 80, "painted past the file");
        let id = t.active_layer_id();
        t.set_layer_visible(id, false);
        for pad in [0, 25, 10] {
            t.set_artboard_border(pad, 9, 9, 9, 255);
        }
        t.set_layer_visible(id, true);
        t.recomposite();
        assert_eq!(red(&t), drawn, "every painted pixel, above: {above}");
        assert_eq!(exported(&t), whole, "above: {above}");
    }
}

/// Review of #803: with a second Canvas left, a New Canvas's page is still
/// there when the document shrinks to a drawing INSIDE it, and moving the page
/// by the drawing's offset went below zero.
#[test]
fn deleting_one_of_two_canvases_shrinks_to_the_drawing() {
    // An empty New Canvas, drawn on well inside its edges.
    let mut t = open(&[0; 80 * 60 * 4], 80, 60, 2, Some(PAD));
    assert_eq!(size(&t), (100, 80));
    paint(&mut t, 50.0, 40.0);
    let drawn = exported(&t);
    assert!(drawn.0 < 20 && drawn.1 < 20, "only the drawing");
    let canvas = layer_ids(&t)[0];
    assert!(t.duplicate_layer(canvas) > 0);
    assert!(t.remove_layer(canvas));
    assert_eq!(size(&t), drawn);
    assert_eq!(exported(&t), drawn);
}
