//! Time Machine branches through `capture_state` (ADR-113 §1-2, doc 23 step 1).
use crate::ImageHorseTool;

const W: u32 = 16;
const H: u32 = 12;

fn solid(px: [u8; 4]) -> Vec<u8> {
    let mut v = vec![0u8; (W * H * 4) as usize];
    for c in v.chunks_exact_mut(4) {
        c.copy_from_slice(&px);
    }
    v
}

/// FNV-1a over the whole frame: a fingerprint to pin bytes against.
fn fnv(bytes: &[u8]) -> u64 {
    let mut h = 0xcbf2_9ce4_8422_2325u64;
    for &b in bytes {
        h ^= b as u64;
        h = h.wrapping_mul(0x0000_0100_0000_01b3);
    }
    h
}

/// One fixed history: two layers, a mask, pixel steps, an edit after an
/// undo (which forks, with the switch on), a shape, and a redo step left
/// waiting. With `forks` on it ends holding one branch.
fn forked_history(forks: bool) -> ImageHorseTool {
    let mut t = ImageHorseTool::new(W, H);
    t.set_history_forks(forks);
    t.load_image(&solid([100, 110, 120, 255]));
    let top = t.add_layer("top");
    assert!(t.add_layer_mask(top));
    t.adjust_brightness(10.0 / 255.0);
    t.adjust_brightness(5.0 / 255.0);
    t.adjust_brightness(3.0 / 255.0);
    assert!(t.undo());
    assert!(t.undo());
    t.adjust_brightness(7.0 / 255.0); // the fork: the two undone steps
    t.add_shape_annotation(
        0, 2.0, 2.0, 9.0, 8.0, "#ff0000", 2.0, 0, 1, "#ff0000", "#ff0000", 0, 0, 0,
    );
    assert!(t.undo());
    assert_eq!(t.history_branch_count(), usize::from(forks));
    t
}

/// The frame master (`4112c7ae`) writes for `forked_history(false)`, pinned
/// by running this test there. Forks off is master's behavior exactly
/// (ADR-113 §1: "with forks off the section is absent"), so this must not
/// move. If a PNG encoder update moves it, re-pin it from a master run, never
/// from this branch.
const MASTER_FORKS_OFF: u64 = 15_307_820_075_902_644_738;

#[test]
fn forks_off_capture_state_is_byte_for_byte_masters() {
    let frame = forked_history(false).capture_state();
    assert_eq!(
        fnv(&frame),
        MASTER_FORKS_OFF,
        "forks off must write master's frame ({} bytes)",
        frame.len()
    );
}

// ── The round trip: capture → a fresh engine → take the branch ────────────
use super::capture_tests::{read_frame, rgba, Frame3, Step, Style4};

/// Build `layers` as the live document and apply their masks and overlays:
/// what `restoreLayerStack` does in the app (begin, push each layer, finish,
/// then masks by index).
fn build(
    t: &mut ImageHorseTool,
    layers: &[(Vec<u8>, String, bool, f64)],
    styles: &[Style4],
    active: usize,
    masks: &[(Vec<u8>, Vec<u8>)],
) {
    t.begin_layer_restore_keep_history();
    for (png, name, visible, opacity) in layers {
        let (px, w, h) = crate::codec::decode_png(png).unwrap(); // allow: rust-panic
        t.push_restored_layer(&px, w, h, name, *visible, *opacity);
    }
    t.finish_layer_restore(active);
    for (i, (mask, overlay)) in styles.iter().enumerate() {
        if let Some(m) = mask {
            assert!(t.restore_layer_mask(i, &masks[*m].1));
        }
        if let Some((r, g, b, o)) = overlay {
            t.restore_layer_color_overlay(i, *r, *g, *b, *o);
        }
    }
}

fn build_step(t: &mut ImageHorseTool, s: &Step, masks: &[(Vec<u8>, Vec<u8>)]) {
    let layers: Vec<_> = s
        .layers
        .iter()
        .map(|l| (l.png.clone(), l.name.clone(), l.visible, l.opacity))
        .collect();
    let active = s
        .layers
        .iter()
        .position(|l| l.id == s.active_id)
        .unwrap_or(0);
    build(t, &layers, &s.styles, active, masks);
}

/// The app's v7 restore (`restoreSavedSteps`, then the live stack), plus
/// the branches (ADR-113 §2): each branch's steps stashed, the branch
/// named by its fork position, and every anchor resolved at the end.
/// `before_branches` runs after the steps are stashed: a test shrinks the
/// budget there to trim them.
fn restore(f: &Frame3, before_branches: impl FnOnce(&mut ImageHorseTool)) -> ImageHorseTool {
    let mut t = ImageHorseTool::new(W, H);
    t.set_history_forks(true);
    for s in &f.undo {
        build_step(&mut t, s, &f.masks);
        assert!(t.stash_live_as_snapshot(1, &s.label));
    }
    for s in &f.redo {
        build_step(&mut t, s, &f.masks);
        assert!(t.stash_live_as_snapshot(2, &s.label));
    }
    before_branches(&mut t);
    for b in &f.branches {
        for s in &b.steps {
            build_step(&mut t, s, &f.masks);
            assert!(
                t.stash_live_as_snapshot(3, &s.label),
                "a branch step stashes"
            );
        }
        t.add_restored_history_branch(&b.label, b.fork_kind, b.fork_index);
    }
    // The live stack. Its names and visibility come from the layer JSON in
    // the app; every layer here is visible at full opacity.
    let live: Vec<_> = f
        .live_layer_pngs
        .iter()
        .enumerate()
        .map(|(i, png)| (png.clone(), format!("L{i}"), true, 1.0))
        .collect();
    build(&mut t, &live, &f.live_styles, live.len() - 1, &f.masks);
    t.finish_history_branch_restore();
    t
}

/// `history_branches_json`'s ids, newest first.
fn branch_ids(t: &ImageHorseTool) -> Vec<u32> {
    t.history_branches_json()
        .split("\"id\":")
        .skip(1)
        .map(|rest| {
            rest.chars()
                .take_while(|c| c.is_ascii_digit())
                .collect::<String>()
                .parse()
                .unwrap() // allow: rust-panic
        })
        .collect()
}

/// Doc 23's red: a forked history captured, restored into a fresh engine,
/// and the branch taken there gives the pixels it gives here.
#[test]
fn a_forked_history_restores_into_a_fresh_engine_and_its_branch_gives_the_same_pixels() {
    let mut t = forked_history(true);
    let f = read_frame(&t.capture_state());
    assert_eq!(f.branches.len(), 1, "the frame carries the branch");

    let mut r = restore(&f, |_| {});
    assert_eq!(r.history_branch_count(), 1, "the branch came back");
    assert_eq!(r.get_image_data(), t.get_image_data(), "same live document");

    let here = branch_ids(&t)[0];
    let there = branch_ids(&r)[0];
    assert!(t.restore_history_branch(here));
    assert!(r.restore_history_branch(there));
    assert_eq!(
        r.get_image_data(),
        t.get_image_data(),
        "the branch's tip, the same pixels"
    );
    // …with its mask, not just its composite: the step's top layer.
    assert_eq!(
        r.layers[1].mask, t.layers[1].mask,
        "the tip's mask came back"
    );
    // And one undo walks the branch the same way in both.
    assert!(t.undo());
    assert!(r.undo());
    assert_eq!(
        r.get_image_data(),
        t.get_image_data(),
        "the step below the tip"
    );
    // The timeline it displaced is a branch now, in both.
    assert_eq!(r.history_branch_count(), t.history_branch_count());
}

/// A branch off a state inside ANOTHER branch (the DAG case). The parent is
/// the newer of the two, so it comes after its child in the section: the
/// position names it anyway, and the child is still reached through it.
#[test]
fn a_branch_off_a_branch_comes_back_hanging_off_the_same_state() {
    let mut t = ImageHorseTool::new(W, H);
    t.set_history_forks(true);
    t.load_image(&solid([100, 100, 100, 255]));
    t.adjust_brightness(10.0 / 255.0); // s1
    t.adjust_brightness(5.0 / 255.0); // s2
    assert!(t.undo());
    t.adjust_brightness(7.0 / 255.0); // s3: branch [s2] forks at s1
    assert!(t.undo());
    assert!(t.undo());
    t.adjust_brightness(9.0 / 255.0); // s4: branch [s1, s3] forks at s0
    assert_eq!(t.history_branch_count(), 2);
    assert!(t.history_branches_json().contains("\"nested\":true"));

    let f = read_frame(&t.capture_state());
    assert_eq!(f.branches.len(), 2);
    assert_eq!(
        f.branches[0].fork_kind, 3,
        "the older branch hangs inside the newer"
    );

    let mut r = restore(&f, |_| {});
    assert_eq!(r.history_branch_count(), 2);
    // Ids are minted in section order, which is age order: the same list.
    assert_eq!(r.history_branches_json(), t.history_branches_json());
    // The nested one is the older: last in panel order.
    let nested_here = *branch_ids(&t).last().unwrap(); // allow: rust-panic
    let nested_there = *branch_ids(&r).last().unwrap(); // allow: rust-panic
    assert!(t.restore_history_branch(nested_here));
    assert!(r.restore_history_branch(nested_there));
    assert_eq!(
        r.get_image_data(),
        t.get_image_data(),
        "s2, reached through its parent"
    );
}

/// A fork whose state the restore did not keep (the undo budget trimmed it)
/// is dropped. Indexing the restored stack would graft the branch onto
/// whatever is at that index now: a different document.
#[test]
fn a_branch_whose_fork_was_trimmed_is_dropped_not_misanchored() {
    let mut t = ImageHorseTool::new(W, H);
    t.set_history_forks(true);
    t.load_image(&solid([100, 100, 100, 255]));
    t.adjust_brightness(10.0 / 255.0);
    t.adjust_brightness(5.0 / 255.0);
    assert!(t.undo());
    assert!(t.undo());
    t.adjust_brightness(3.0 / 255.0); // branch forks at s0, the oldest step
    t.adjust_brightness(4.0 / 255.0);
    t.adjust_brightness(6.0 / 255.0);
    let f = read_frame(&t.capture_state());
    assert_eq!(f.undo.len(), 3);
    assert_eq!(
        (f.branches[0].fork_kind, f.branches[0].fork_index),
        (0, 0),
        "forks at undo step 0"
    );

    let step = (W * H * 4) as usize;
    let r = restore(&f, |r| {
        // A budget of two steps: the oldest (the fork) is trimmed away.
        r.hist.max_bytes = 2 * step;
        assert!(r.stash_live_as_snapshot(1, "one more"));
        assert_eq!(r.undo_snapshot_count(), 2);
        r.hist.max_bytes = crate::settings::DEFAULT_MAX_HISTORY_BYTES;
    });
    assert_eq!(
        r.history_branch_count(),
        0,
        "dropped, not grafted onto step 1"
    );

    // A position past the end of what was restored: dropped the same way.
    let mut r = restore(&f, |_| {});
    assert_eq!(r.history_branch_count(), 1);
    assert!(r.stash_live_as_snapshot(3, "stray"));
    assert!(r.add_restored_history_branch("stray", 0, 99));
    assert_eq!(r.finish_history_branch_restore(), 1, "only the real one");
}

/// With forks on, everything up to the BRCH tail is the forks-off frame:
/// the branch adds bytes after it and changes none before it.
#[test]
fn forks_on_writes_the_forks_off_frame_then_only_the_branch_tail() {
    let off = forked_history(false).capture_state();
    let on = forked_history(true).capture_state();
    let f = read_frame(&on);
    assert_eq!(
        f.tail_at,
        off.len(),
        "the tail starts where the forks-off frame ends"
    );
    assert_eq!(&on[..off.len()], &off[..], "and nothing before it moved");
    assert_eq!(f.branches.len(), 1);
    // Forks on with nothing held: no tail at all.
    let mut t = ImageHorseTool::new(W, H);
    t.set_history_forks(true);
    t.load_image(&solid([1, 2, 3, 255]));
    t.adjust_brightness(0.1);
    let frame = t.capture_state();
    assert_eq!(read_frame(&frame).tail_at, frame.len());
}

/// A branch step whose pixels the frame already carries (the live canvas,
/// an undo step, a pooled layer) is named, not sent again: only the one
/// new state on the branch adds a PNG.
#[test]
fn a_branch_step_the_frame_already_carries_adds_no_png() {
    let mut t = ImageHorseTool::new(W, H);
    t.set_history_forks(true);
    t.load_image(&solid([100, 100, 100, 255]));
    t.adjust_brightness(10.0 / 255.0); // s1
    t.adjust_brightness(5.0 / 255.0); // s2
    assert!(t.undo());
    assert!(t.undo());
    t.adjust_brightness(10.0 / 255.0); // live = s1's pixels again; branch [s1, s2]
    let f = read_frame(&t.capture_state());
    let b = &f.branches[0];
    assert_eq!(b.steps.len(), 2);
    let body = 1 + f.undo.len() + f.redo.len(); // canvas, undo, redo
    assert_eq!(
        b.composite_slots[0], 0,
        "s1 is the live canvas: named, not sent"
    );
    assert_eq!(b.composite_slots[1], body, "s2 is new: its one PNG");
    assert_eq!(rgba(&b.steps[0].composite), t.get_image_data());
}
