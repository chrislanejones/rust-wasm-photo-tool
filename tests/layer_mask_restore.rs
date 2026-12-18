//! `get_layer_mask` / `restore_layer_mask` — the two calls the `.ihorse`
//! project file (ADR-117) needs to carry a layer mask out of the engine and put
//! it back. The session archive does not carry masks, so these are the only
//! way a mask survives being saved.
//!
//! What matters: the bytes come back exactly, the composite looks the same
//! after a full restore as before it, and putting a mask back is a restore,
//! not an edit — no undo step.
use stamp_tool::ImageHorseTool;

const W: u32 = 6;
const H: u32 = 4;
const PX: usize = (W * H) as usize;

fn red() -> Vec<u8> {
    [200u8, 30, 30, 255].repeat(PX)
}

/// A two-layer document whose top layer has a painted (not all-white) mask.
fn masked_document() -> (ImageHorseTool, u32) {
    let mut t = ImageHorseTool::new(W, H);
    t.load_image(&[90u8; PX * 4]);
    let top = t.add_layer("Masked");
    t.set_active_layer(top);
    t.mask_paint_down(1.0, 1.0, 3.0, 0, 1.0, 1.0, "off");
    t.mask_paint_up();
    (t, top)
}

#[test]
fn no_mask_reads_as_empty() {
    let mut t = ImageHorseTool::new(W, H);
    t.load_image(&[90u8; PX * 4]);
    assert!(t.get_layer_mask(0).is_empty());
    assert!(
        t.get_layer_mask(99).is_empty(),
        "out of range is empty, not a panic"
    );
}

#[test]
fn a_mask_survives_a_full_restore_byte_for_byte() {
    let (mut t, _top) = masked_document();
    let n = t.layer_count();
    let top_index = n - 1;
    let mask = t.get_layer_mask(top_index);
    assert_eq!(mask.len(), PX);
    assert!(mask.iter().any(|&m| m < 255), "the brush hid something");
    let before = t.get_image_data();

    // Read every layer the way the project writer does, then rebuild.
    let pixels: Vec<Vec<u8>> = (0..n).map(|i| layer_rgba(&t, i)).collect();
    t.begin_layer_restore();
    for (i, px) in pixels.iter().enumerate() {
        t.push_restored_layer(px.clone(), W, H, &format!("L{i}"), true, 1.0);
    }
    t.finish_layer_restore(top_index);
    assert!(t.restore_layer_mask(top_index, &mask));

    assert_eq!(t.get_layer_mask(top_index), mask);
    assert_eq!(
        t.get_image_data(),
        before,
        "the composite is the one that was saved"
    );
    assert_eq!(t.undo_count(), 0, "a restore is not an undo step");
}

#[test]
fn a_wrong_length_or_index_changes_nothing() {
    let mut t = ImageHorseTool::new(W, H);
    t.load_image(&red());
    assert!(!t.restore_layer_mask(0, &[0u8; PX - 1]));
    assert!(!t.restore_layer_mask(5, &[0u8; PX]));
    assert!(t.get_layer_mask(0).is_empty());
}

#[test]
fn a_restored_black_mask_hides_the_layer() {
    let mut t = ImageHorseTool::new(W, H);
    let rgba = red();
    t.begin_layer_restore();
    t.push_restored_layer(vec![0u8; PX * 4], W, H, "Bottom", true, 1.0);
    t.push_restored_layer(rgba.clone(), W, H, "Red", true, 1.0);
    t.finish_layer_restore(1);
    assert_eq!(&t.get_image_data()[..4], &[200, 30, 30, 255]);
    assert!(t.restore_layer_mask(1, &[0u8; PX]));
    assert_eq!(
        t.get_image_data()[3],
        0,
        "a black mask hides the whole layer"
    );
}

/// Raw RGBA of one layer, through the same PNG the writer stores.
fn layer_rgba(t: &ImageHorseTool, index: usize) -> Vec<u8> {
    let png = t.get_layer_png(index);
    match stamp_tool::decode_png_to_rgba(&png) {
        Ok(decoded) => decoded.rgba,
        Err(_) => panic!("layer {index}'s PNG does not decode"),
    }
}
