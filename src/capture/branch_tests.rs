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
    // v5 (ADR-127) added the FRAM tail and nothing else: without it, and with
    // master's version word back, these are master's bytes.
    let mut body = frame[..read_frame(&frame).tail_end].to_vec();
    body[4..8].copy_from_slice(&4u32.to_le_bytes());
    assert_eq!(
        fnv(&body),
        MASTER_FORKS_OFF,
        "forks off must write master's frame ({} bytes)",
        body.len()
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
        t.push_restored_layer(px.to_vec(), w, h, name, *visible, *opacity);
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
    let body = read_frame(&off).tail_at;
    assert_eq!(
        f.tail_at, body,
        "the tail starts where the forks-off body ends"
    );
    assert_eq!(&on[..body], &off[..body], "and nothing before it moved");
    assert_eq!(f.branches.len(), 1);
    // Forks on with nothing held: no tail at all.
    let mut t = ImageHorseTool::new(W, H);
    t.set_history_forks(true);
    t.load_image(&solid([1, 2, 3, 255]));
    t.adjust_brightness(0.1);
    let frame = t.capture_state();
    let f = read_frame(&frame);
    assert_eq!(f.tail_at, f.tail_end);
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

// ── The op-log resume (ADR-113 §3): the main timeline from the log, the
// branches from the record ─────────────────────────────────────────────────

#[cfg(feature = "tiles")]
fn paint(t: &mut ImageHorseTool, x: f64, color: &str) {
    t.paint_down(x, 6.0, 3.0, color, 1.0, 1.0, "off");
    t.paint_up();
    t.recomposite();
}

/// One content layer, so the op log records it: three strokes, two undone,
/// a new stroke (the fork) and one more, then an undo, leaving a redo step.
#[cfg(feature = "tiles")]
fn logged_forked_history() -> ImageHorseTool {
    let mut t = ImageHorseTool::new(W, H);
    t.set_history_forks(true);
    t.set_oplog_undo(true);
    t.load_image(&solid([100, 110, 120, 255]));
    for x in [2.0, 6.0, 10.0] {
        paint(&mut t, x, "#ff0000");
    }
    assert!(t.undo());
    assert!(t.undo());
    paint(&mut t, 12.0, "#00ff00"); // the fork: the two undone strokes
    paint(&mut t, 4.0, "#0000ff");
    assert!(t.undo());
    assert_eq!(t.history_branch_count(), 1);
    assert!(t.oplog_active(), "the scenario runs on the log");
    t
}

/// The app's op-log resume: `oplog_restore` from the persisted log, then,
/// when the record matches it, the record's steps and branches.
#[cfg(feature = "tiles")]
fn resume_from_log(t: &ImageHorseTool, f: &Frame3) -> (ImageHorseTool, bool) {
    let mut r = log_only(t, true);
    if !r.begin_log_history_restore(&f.canvas, f.undo.len() as u32, f.redo.len() as u32) {
        return (r, false);
    }
    for s in &f.undo {
        build_step(&mut r, s, &f.masks);
        assert!(r.stash_live_as_snapshot(1, &s.label));
    }
    for s in &f.redo {
        build_step(&mut r, s, &f.masks);
        assert!(r.stash_live_as_snapshot(2, &s.label));
    }
    for b in &f.branches {
        for s in &b.steps {
            build_step(&mut r, s, &f.masks);
            assert!(r.stash_live_as_snapshot(3, &s.label));
        }
        r.add_restored_history_branch(&b.label, b.fork_kind, b.fork_index);
    }
    assert!(r.end_log_history_restore());
    r.finish_history_branch_restore();
    (r, true)
}

/// Doc 23 step 3 on the op-log path: the live document and undo stay the
/// log's, and the record's branch comes back, taking it gives the pixels it
/// gives in the session that made it.
#[cfg(feature = "tiles")]
#[test]
fn an_op_log_resume_brings_the_records_branches_back_over_the_logs_timeline() {
    let mut t = logged_forked_history();
    let f = read_frame(&t.capture_state());
    let (mut r, took) = resume_from_log(&t, &f);
    assert!(took, "a record saved with the log matches it");
    assert_eq!(r.history_branch_count(), 1, "the branch came back");
    assert_eq!(
        r.composite_hash_hex(),
        t.composite_hash_hex(),
        "the log's live document"
    );
    assert!(r.oplog_active(), "the log still drives undo");
    assert_eq!(
        (r.undo_count(), r.redo_count()),
        (t.undo_count(), t.redo_count())
    );
    assert_eq!(r.history_labels(), t.history_labels());

    // Undo and redo still go through the log, in step with the snapshots.
    assert!(t.undo() && r.undo());
    assert_eq!(r.composite_hash_hex(), t.composite_hash_hex(), "undo");
    assert!(r.oplog_active(), "undo did not break the log");
    assert!(t.redo() && t.redo() && r.redo() && r.redo());
    assert_eq!(r.composite_hash_hex(), t.composite_hash_hex(), "redo");

    let (bt, br) = (branch_ids(&t)[0], branch_ids(&r)[0]);
    assert!(t.restore_history_branch(bt) && r.restore_history_branch(br));
    assert_eq!(
        r.get_image_data(),
        t.get_image_data(),
        "the branch's pixels"
    );
}

/// A record older than the log (a save still in flight, ADR-113 §3): its
/// fork positions can't be trusted, so nothing of it is taken, and the
/// resume is exactly today's.
#[cfg(feature = "tiles")]
#[test]
fn an_op_log_resume_takes_nothing_from_a_record_older_than_the_log() {
    let mut t = logged_forked_history();
    let f = read_frame(&t.capture_state());
    paint(&mut t, 8.0, "#ffffff"); // after the save
    let (mut r, took) = resume_from_log(&t, &f);
    assert!(!took, "the record's live document is not the log's");
    assert_eq!(r.history_branch_count(), 0);
    assert_eq!(r.composite_hash_hex(), t.composite_hash_hex());
    assert_eq!(r.undo_count(), t.undo_count(), "undo is the log's");
    assert!(r.oplog_active());

    // Pixels equal, but more steps than the log holds: refused too.
    let t = logged_forked_history();
    let f = read_frame(&t.capture_state());
    let mut r = log_only(&t, true);
    let gestures = r.undo_count() as u32;
    assert!(!r.begin_log_history_restore(&f.canvas, gestures + 1, 0));
    assert!(
        r.begin_log_history_restore(&f.canvas, gestures, 0),
        "as many is fine"
    );
    assert!(r.end_log_history_restore());
}

/// `oplog_restore` alone: what the resume does today.
#[cfg(feature = "tiles")]
fn log_only(t: &ImageHorseTool, forks: bool) -> ImageHorseTool {
    let (base, annotations) = (
        t.oplog_keyframe_pixels_rgba(0),
        t.oplog_keyframe_annotations(0),
    );
    let frames = t.oplog_encoded_ops(0, t.oplog_op_count() as u32);
    let mut r = ImageHorseTool::new(1, 1);
    r.set_history_forks(forks);
    r.set_oplog_undo(true);
    assert!(r.oplog_restore(&base, W, H, &annotations, &frames, t.oplog_cursor() as u32));
    r
}

/// Forks off, or no log to restore over: nothing begins, nothing changes.
#[cfg(feature = "tiles")]
#[test]
fn the_records_history_goes_over_the_log_only_with_forks_on_and_a_log() {
    let mut t = logged_forked_history();
    let f = read_frame(&t.capture_state());
    let mut off = log_only(&t, false);
    assert!(!off.begin_log_history_restore(&f.canvas, 0, 0), "forks off");
    assert!(!off.end_log_history_restore(), "nothing began");
    assert_eq!(off.composite_hash_hex(), t.composite_hash_hex());

    let mut none = ImageHorseTool::new(1, 1);
    none.set_history_forks(true);
    assert!(!none.begin_log_history_restore(&f.canvas, 0, 0), "no log");
}

/// Rebuilding the record's steps must not write to the log. Each step is
/// built as the live document for a moment, and every rebuild recomposites;
/// with the log still recording, a step without the live text read as a
/// `TextRemove`, and appending it cut the log's redo tail before the user
/// touched anything (CodeRabbit on #670).
#[cfg(feature = "tiles")]
#[test]
fn an_op_log_resume_leaves_the_log_and_its_redo_tail_as_they_were() {
    let mut t = ImageHorseTool::new(W, H);
    t.set_history_forks(true);
    t.set_oplog_undo(true);
    t.load_image(&solid([100, 110, 120, 255]));
    t.add_text_annotation(
        "Note", 6.0, 20, 20, 20, false, 1, 1, 0.0, 0, 0, 0, 0, 0, 0, 0, 0, "",
    );
    t.recomposite();
    for x in [2.0, 6.0, 10.0] {
        paint(&mut t, x, "#ff0000");
    }
    assert!(t.undo());
    assert!(t.undo());
    paint(&mut t, 12.0, "#00ff00"); // the fork
    paint(&mut t, 4.0, "#0000ff");
    assert!(t.undo()); // a redo step waiting
    assert!(t.oplog_active(), "the scenario runs on the log");
    let f = read_frame(&t.capture_state());

    let (mut r, took) = resume_from_log(&t, &f);
    assert!(took, "a record saved with the log matches it");
    assert!(r.oplog_active(), "the log is not broken");
    assert_eq!(
        (r.oplog_op_count(), r.oplog_cursor()),
        (t.oplog_op_count(), t.oplog_cursor()),
        "the log holds the same ops, cursor in the same place"
    );
    assert_eq!(
        (r.undo_count(), r.redo_count()),
        (t.undo_count(), t.redo_count())
    );
    assert_eq!(r.composite_hash_hex(), t.composite_hash_hex());
    assert!(t.redo() && r.redo(), "the redo step is still there");
    assert_eq!(r.composite_hash_hex(), t.composite_hash_hex(), "redo");
}

/// CodeRabbit on #670: a saved branch that won't rebuild (a damaged PNG)
/// must not fail the open. The app drops every branch read so far and opens
/// the saved steps and the live document without them: nothing half-read is
/// anchored later, and the steps stay as `restore` builds them.
#[test]
fn an_abandoned_branch_restore_keeps_the_steps_and_anchors_no_branch() {
    let t = forked_history(true);
    let f = read_frame(&t.capture_state());
    assert_eq!(f.branches.len(), 1, "the frame carries the branch");
    let whole = restore(&f, |_| {});

    let mut r = ImageHorseTool::new(W, H);
    r.set_history_forks(true);
    for s in &f.undo {
        build_step(&mut r, s, &f.masks);
        assert!(r.stash_live_as_snapshot(1, &s.label));
    }
    for s in &f.redo {
        build_step(&mut r, s, &f.masks);
        assert!(r.stash_live_as_snapshot(2, &s.label));
    }
    // One branch read whole, then the next one fails after its first step.
    let b = &f.branches[0];
    for s in &b.steps {
        build_step(&mut r, s, &f.masks);
        assert!(r.stash_live_as_snapshot(3, &s.label));
    }
    assert!(r.add_restored_history_branch(&b.label, b.fork_kind, b.fork_index));
    build_step(&mut r, &b.steps[0], &f.masks);
    assert!(r.stash_live_as_snapshot(3, "half read"));

    r.abandon_history_branch_restore();
    let live: Vec<_> = f
        .live_layer_pngs
        .iter()
        .enumerate()
        .map(|(i, png)| (png.clone(), format!("L{i}"), true, 1.0))
        .collect();
    build(&mut r, &live, &f.live_styles, live.len() - 1, &f.masks);
    r.finish_history_branch_restore();

    assert_eq!(r.history_branch_count(), 0, "no branch came back");
    assert_eq!(
        r.get_image_data(),
        whole.get_image_data(),
        "same live document"
    );
    assert_eq!(r.undo_count(), whole.undo_count(), "the undo steps stay");
    assert_eq!(r.redo_count(), whole.redo_count(), "the redo steps stay");
}

// ── A record that doesn't line up with the log (CodeRabbit on #670) ──────

/// Every state a history can reach by undo, oldest first, live one last.
#[cfg(feature = "tiles")]
fn walk_down(t: &mut ImageHorseTool) -> Vec<Vec<u8>> {
    let mut states = vec![t.get_image_data()];
    while t.undo() {
        states.push(t.get_image_data());
    }
    states.reverse();
    states
}

/// Twelve strokes, the last one undone and painted again in another color:
/// twelve steps of undo, and one branch off the eleventh state.
#[cfg(feature = "tiles")]
fn twelve_steps_and_a_branch() -> ImageHorseTool {
    let mut t = ImageHorseTool::new(W, H);
    t.set_history_forks(true);
    t.set_oplog_undo(true);
    t.load_image(&solid([100, 110, 120, 255]));
    for i in 0..12 {
        paint(
            &mut t,
            f64::from(i) + 2.0,
            &format!("#{:02x}4020", 20 * i + 10),
        );
    }
    assert!(t.undo());
    paint(&mut t, 13.0, "#00ff00");
    assert_eq!((t.undo_count(), t.history_branch_count()), (12, 1));
    t
}

/// `f` as a record that kept only its newest `keep` undo steps, its branches
/// still naming the steps they hang off.
#[cfg(feature = "tiles")]
fn capped(mut f: Frame3, keep: usize) -> Frame3 {
    let dropped = f.undo.len() - keep;
    f.undo.drain(..dropped);
    for b in &mut f.branches {
        if b.fork_kind == 0 {
            b.fork_index -= dropped as u32;
        }
    }
    f
}

/// A record saved just before a stroke that changes no pixel: the counts
/// fit and the canvas matches, but its steps are one gesture behind the log.
#[cfg(feature = "tiles")]
#[test]
fn a_record_from_before_a_pixel_neutral_stroke_is_not_taken_for_the_logs() {
    let mut t = logged_forked_history();
    assert!(t.redo());
    let f = read_frame(&t.capture_state());
    let before = t.get_image_data();
    paint(&mut t, 4.0, "#0000ff"); // the last stroke again, over itself
    assert_eq!(t.get_image_data(), before, "it changed no pixel");
    assert_eq!(t.undo_count(), f.undo.len() + 1, "but it is a gesture");

    let (mut r, _) = resume_from_log(&t, &f);
    assert_eq!(r.history_labels(), log_only(&t, true).history_labels());
    // The steps the next save writes are the log's, one for each gesture.
    r.build_log_steps(u32::MAX);
    let saved: Vec<_> = read_frame(&r.capture_state())
        .undo
        .iter()
        .map(|s| rgba(&s.composite))
        .collect();
    let mut want = walk_down(&mut t);
    want.pop();
    assert!(saved == want, "each saved step is the log's state there");
    // And one undo goes back exactly one gesture, on both.
    assert!(r.undo());
    assert_eq!(r.get_image_data(), before);
    assert_eq!(r.undo_count(), want.len() - 1);
}

/// The History list names every step undo can reach, not only those the
/// record kept.
#[cfg(feature = "tiles")]
#[test]
fn a_capped_record_leaves_every_step_in_the_history_list() {
    let mut t = twelve_steps_and_a_branch();
    let f = capped(read_frame(&t.capture_state()), 5);
    let (mut r, took) = resume_from_log(&t, &f);
    assert!(took);
    assert_eq!(r.history_branch_count(), 1);
    assert_eq!(r.undo_count(), 12);
    assert_eq!(r.history_labels(), t.history_labels());

    // Past the record's steps and back: every state, none skipped, and the
    // log still drives it.
    let want = walk_down(&mut t);
    assert!(walk_down(&mut r) == want, "undo reaches every state");
    assert_eq!(r.history_labels(), t.history_labels(), "all of them redo");
    for state in &want[1..] {
        assert!(r.redo());
        assert!(r.get_image_data() == *state, "redo skips none");
    }
    assert!(r.oplog_active());
    // A row of the list is where its jump lands.
    assert!(r.jump_to_history(2));
    assert!(r.get_image_data() == want[2]);
    assert!(r.jump_to_history(9));
    assert!(r.get_image_data() == want[9]);
}

/// The save after the resume carries the older steps too.
#[cfg(feature = "tiles")]
#[test]
fn the_save_after_a_capped_resume_carries_the_logs_older_steps() {
    let t = twelve_steps_and_a_branch();
    let full = read_frame(&t.capture_state());
    let (r, _) = resume_from_log(&t, &capped(read_frame(&t.capture_state()), 5));
    assert_eq!(r.log_steps_pending(), 7, "seven for the idle build");
    r.build_log_steps(u32::MAX);
    let f = read_frame(&r.capture_state());
    assert_eq!(f.undo.len(), 12);
    for (a, b) in f.undo.iter().zip(&full.undo) {
        assert_eq!(rgba(&a.composite), rgba(&b.composite));
    }
    let fork = |f: &Frame3| (f.branches[0].fork_kind, f.branches[0].fork_index);
    assert_eq!(fork(&f), fork(&full), "the branch hangs off the same step");
}

/// Taking a restored branch keeps the states only the log had: the
/// timeline you left still has all of them after another reload.
#[cfg(feature = "tiles")]
#[test]
fn taking_a_branch_after_a_capped_resume_keeps_the_logs_older_states() {
    let t = twelve_steps_and_a_branch();
    let f = capped(read_frame(&t.capture_state()), 5);
    let want = walk_down(&mut log_only(&t, true));
    let (mut r, _) = resume_from_log(&t, &f);
    let id = branch_ids(&r)[0];
    assert!(r.restore_history_branch(id));
    // The reload: no log now, so everything comes from the record.
    let mut back = restore(&read_frame(&r.capture_state()), |_| {});
    let left = branch_ids(&back)[0];
    assert!(back.restore_history_branch(left));
    assert!(
        walk_down(&mut back) == want,
        "all twelve states and the live one"
    );
}

/// With no room in the undo budget the older states are left behind, and
/// nothing already held is pushed out for them.
#[cfg(feature = "tiles")]
#[test]
fn older_states_never_push_a_branch_or_a_step_out_of_the_budget() {
    let t = twelve_steps_and_a_branch();
    let f = capped(read_frame(&t.capture_state()), 5);
    let (mut r, _) = resume_from_log(&t, &f);
    // Five steps, the branch, and room for two more.
    r.hist.max_bytes = (W * H * 4) as usize * 8;
    let id = branch_ids(&r)[0];
    assert!(r.restore_history_branch(id));
    assert_eq!(r.history_branch_count(), 1, "the timeline we left is held");
    assert_eq!(r.undo_snapshot_count(), 7, "the five, and the two that fit");
}

/// What a LIVE session at its undo budget does: the new edit takes the last
/// of the room, so the timeline it leaves is not held as a branch, and every
/// undo step is still there (the oldest ones from the log).
#[cfg(feature = "tiles")]
#[test]
fn a_live_session_at_its_budget_gives_up_the_branch_and_keeps_every_step() {
    for back in [1, 3, 5] {
        let mut t = ImageHorseTool::new(W, H);
        t.set_history_forks(true);
        t.set_oplog_undo(true);
        t.load_image(&solid([100, 110, 120, 255]));
        t.hist.max_bytes = (W * H * 4) as usize * 6;
        for i in 0..12 {
            let color = format!("#{:02x}4020", 20 * i + 10);
            paint(&mut t, f64::from(i) + 2.0, &color);
        }
        for _ in 0..back {
            assert!(t.undo());
        }
        paint(&mut t, 13.0, "#0000ff");
        assert_eq!(t.history_branch_count(), 0, "back {back}");
        assert_eq!(walk_down(&mut t).len() - 1, 12 - back + 1, "back {back}");
    }
}

/// The question before the jump: at a full budget it counts the steps the
/// jump then drops, asking changes nothing, and with room it is 0.
#[cfg(feature = "tiles")]
#[test]
fn the_drop_count_before_a_jump_is_what_the_jump_drops() {
    let mut t = twelve_steps_and_a_branch();
    let f = capped(read_frame(&t.capture_state()), 5);
    // Room for this many whole states; five steps and the branch's one are held.
    for (room, drops) in [(6, 7), (8, 5), (12, 1), (13, 0), (100, 0)] {
        let (mut r, _) = resume_from_log(&t, &f);
        r.hist.max_bytes = (W * H * 4) as usize * room;
        let id = branch_ids(&r)[0];
        let before = (r.edit_revision(), r.undo_count(), r.history_labels());
        assert_eq!(r.history_branch_drops(id), drops, "room for {room}");
        assert_eq!(r.history_branch_drops(9999), 0, "a branch that is gone");
        assert_eq!(
            before,
            (r.edit_revision(), r.undo_count(), r.history_labels()),
            "asking changes nothing"
        );
        // The branch's tip is as deep as the live state: twelve steps.
        assert!(r.restore_history_branch(id));
        assert_eq!(walk_down(&mut r).len() - 1, 12 - drops as usize);
    }
    let live = branch_ids(&t)[0];
    assert_eq!(t.history_branch_drops(live), 0, "a live session");
}

/// KNOWN GAP, PARKING_LOT 12-27-2026. The same budget, on a photo reopened
/// from its log: the record's branch is there to take, and taking it leaves
/// the seven oldest steps behind for good. Un-ignore with the fix.
#[cfg(feature = "tiles")]
#[test]
#[ignore = "known gap: a branch taken at a full undo budget loses the log's older steps"]
fn taking_a_branch_at_a_full_budget_keeps_the_logs_older_states() {
    let t = twelve_steps_and_a_branch();
    let f = capped(read_frame(&t.capture_state()), 5);
    let want = walk_down(&mut log_only(&t, true));
    let (mut r, _) = resume_from_log(&t, &f);
    // Five steps and the branch's one: the budget is exactly full.
    r.hist.max_bytes = (W * H * 4) as usize * 6;
    assert!(r.restore_history_branch(branch_ids(&r)[0]));
    assert!(r.restore_history_branch(branch_ids(&r)[0]), "and back");
    let got = walk_down(&mut r);
    assert_eq!(got.len(), want.len(), "every step is still reachable");
    assert!(got == want);
}
