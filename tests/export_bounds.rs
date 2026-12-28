//! `export_bounds` — the box a save or an export writes, for every reader that
//! names the picture's size (12-18-2026).
//!
//! The case that found it: a clear 500×500 canvas, a 311×452 picture pasted on
//! top. `photo_bounds` measures the bottom content layer, which is empty, and
//! falls back to the whole 520×520 document; the file is 311×452.
use stamp_tool::ImageHorseTool;

fn solid(w: u32, h: u32, a: u8) -> Vec<u8> {
    [120, 120, 120, a].repeat((w * h) as usize)
}

/// Every case ends here: the box IS the crop the pixels get.
fn assert_matches_the_file(t: &ImageHorseTool, what: &str) -> Vec<u32> {
    let b = t.export_bounds();
    let cap = t.capture_composite_excluding_background();
    assert_eq!((b[2], b[3]), (cap.width, cap.height), "{what}");
    b
}

fn artboard(w: u32, h: u32, alpha: u8) -> ImageHorseTool {
    let mut t = ImageHorseTool::new(w + 20, h + 20);
    t.load_image_artboard(&solid(w, h, alpha), w, h, 10, 0, 0, 0, 0);
    t
}

fn paste(t: &mut ImageHorseTool, w: u32, h: u32, x: i32, y: i32) -> u32 {
    let id = t.add_layer("Pasted");
    t.begin_paste_preview(&solid(w, h, 255), w, h, x, y, w, h);
    t.commit_paste_preview(0);
    id
}

#[test]
fn a_picture_on_a_clear_canvas_is_the_picture() {
    let mut t = artboard(500, 500, 0);
    paste(&mut t, 311, 452, 100, 30);
    assert_eq!(
        assert_matches_the_file(&t, "pasted"),
        vec![100, 30, 311, 452]
    );
    assert_eq!(
        t.photo_bounds(),
        vec![0, 0, 520, 520],
        "photo_bounds keeps its own meaning: the bottom layer, or the document"
    );
}

#[test]
fn an_ordinary_photo_is_the_photo() {
    let t = artboard(300, 200, 255);
    assert_eq!(assert_matches_the_file(&t, "photo"), vec![10, 10, 300, 200]);
    assert_eq!(t.export_bounds(), t.photo_bounds());
}

#[test]
fn a_paste_past_the_photos_edge_counts() {
    let mut t = artboard(200, 100, 255);
    paste(&mut t, 40, 40, 180, 20);
    assert_eq!(
        assert_matches_the_file(&t, "overhang"),
        vec![10, 10, 210, 100]
    );
}

#[test]
fn hidden_layers_and_objects_follow_the_file() {
    let mut t = artboard(200, 100, 255);
    let id = paste(&mut t, 40, 40, 180, 20);
    t.set_layer_visible(id, false);
    assert_eq!(
        assert_matches_the_file(&t, "hidden"),
        vec![10, 10, 200, 100]
    );

    // A shape over the edge: the one-layer shortcut must not skip it.
    let mut t = artboard(200, 100, 255);
    t.add_shape_annotation(
        0, 150.0, 20.0, 218.0, 60.0, "#00ff00", 2.0, 0, 1, "#00ff00", "#00ff00", 0, 0, 0,
    );
    let b = assert_matches_the_file(&t, "shape over the edge");
    assert!(b[2] > 200, "the shape widens the file: {b:?}");
}

#[test]
fn an_empty_canvas_is_its_page_without_the_border() {
    let t = artboard(50, 40, 0);
    assert_eq!(assert_matches_the_file(&t, "empty"), vec![10, 10, 50, 40]);
}
