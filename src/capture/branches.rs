//! The BRCH tail of `capture_state` (ADR-113 §1-2): Time Machine branches,
//! each step in the STEP trailer's own record, against the same pool.
//!
//! Written only with history forks on and a branch held, and only AFTER
//! everything else, so with forks off (or nothing held) the frame is byte
//! for byte what it was, and with them on nothing before the tail moves.
//! The frame stays v4: the tail is a tagged addition the decoder reads when
//! there are bytes left, the trailer pattern the archive already uses.
//!
//! A branch names its fork by POSITION in this frame (`history::ForkAt`),
//! never by node: a node lives one session.
use super::{
    Frame, ImageHorseTool, MaskPool, PoolEntry, StepLayerRecord, StepPool, Style, POOL_BYTES,
    POOL_LIVE_LAYER,
};
use crate::history::{Branch, Snapshot};

/// "BRCH" (little-endian), the tail's tag.
pub(crate) const BRANCH_TAG: u32 = 0x48_43_52_42;
/// A branch step's composite the frame doesn't carry yet: its PNG follows.
pub(crate) const NEW_COMPOSITE: u32 = u32::MAX;

/// What the body of the frame already holds, for the tail to name.
pub(super) struct Tail<'f> {
    /// `(offset, len)` in the frame of each composite it carries: the
    /// canvas, then every undo step's, then every redo step's.
    pub composites: &'f [(usize, usize)],
    /// Undo and redo steps at the front of each list that only the op log
    /// held (their positions come before the snapshots').
    pub log_undo: usize,
    pub log_redo: usize,
}

/// One branch step, ready to write.
struct StepRecord<'a> {
    label: &'a str,
    /// Index into the frame's composites, or `None`: `png` goes in.
    composite: Option<u32>,
    png: &'a [u8],
    texts_json: String,
    export_quality: u8,
    layers: Vec<StepLayerRecord>,
    styles: Vec<Style>,
    active_id: u32,
}

/// Where a composite already is: in the frame body, or one of the tail's
/// own sent before it. Compared by bytes, length first: the canvas and
/// every step encode with `export_png_fast`, so the same pixels are the
/// same bytes.
fn find_composite(
    frame: &[u8],
    body: &[(usize, usize)],
    sent: &[&[u8]],
    png: &[u8],
) -> Option<u32> {
    body.iter()
        .position(|&(at, len)| len == png.len() && &frame[at..at + len] == png)
        .or_else(|| sent.iter().position(|s| *s == png).map(|i| body.len() + i))
        .map(|i| i as u32)
}

impl ImageHorseTool {
    /// Append the BRCH tail for the branches held, if any (see the module
    /// doc). `pool` and `masks` are this save's, already written: a branch
    /// layer they hold is named by its slot, and one they don't is added
    /// past the slots the body wrote, in the tail's own lists. Returns each
    /// written step's frame, in order, for the FRAM tail.
    pub(super) fn write_branch_tail<'a>(
        &'a self,
        f: &mut Frame,
        pool: &mut StepPool<'_>,
        masks: &mut MaskPool<'a>,
        tail: &Tail<'_>,
    ) -> Vec<Option<crate::frame::DocFrame>> {
        if !self.hist.forks {
            return Vec::new();
        }
        let written: Vec<&Branch> = self.hist.saveable_branches();
        if written.is_empty() {
            return Vec::new();
        }
        let pool_from = pool.entries.len();
        let masks_from = masks.kept.0.len();

        // Pass 1: every record, so the tail's own pool and masks are known
        // before the steps that name them are written.
        let mut sent: Vec<&[u8]> = Vec::new();
        let mut records: Vec<(&Branch, (u32, u32), Vec<StepRecord<'a>>)> = Vec::new();
        for b in &written {
            let Some(at) =
                self.hist
                    .fork_position(b.fork_node, tail.log_undo, tail.log_redo, &written)
            else {
                continue; // `saveable_branches` rules this out
            };
            let steps = b
                .steps
                .iter()
                .map(|snap| {
                    let png = snap.encoded_png();
                    let composite = find_composite(&f.0, tail.composites, &sent, png);
                    if composite.is_none() {
                        sent.push(png);
                    }
                    step_record(snap, png, composite, pool, masks)
                })
                .collect();
            records.push((b, at.to_parts(), steps));
        }

        // Pass 2: write.
        f.u32(BRANCH_TAG);
        f.u32((pool.entries.len() - pool_from) as u32);
        for entry in &pool.entries[pool_from..] {
            match *entry {
                PoolEntry::Kept(i) => {
                    f.u32(POOL_BYTES);
                    f.bytes(&pool.kept.0[i].1);
                }
                PoolEntry::Live(i) => {
                    f.u32(POOL_LIVE_LAYER);
                    f.u32(i as u32);
                }
            }
        }
        f.u32((masks.kept.0.len() - masks_from) as u32);
        for (_, png) in &masks.kept.0[masks_from..] {
            f.bytes(png);
        }
        f.u32(records.len() as u32);
        for (b, (kind, index), steps) in &records {
            f.str(&b.label);
            f.u32(*kind);
            f.u32(*index);
            f.u32(steps.len() as u32);
            for s in steps {
                f.str(s.label);
                match s.composite {
                    Some(i) => f.u32(i),
                    None => {
                        f.u32(NEW_COMPOSITE);
                        f.bytes(s.png);
                    }
                }
                f.str(&s.texts_json);
                f.u32(s.export_quality as u32);
                f.u32(s.layers.len() as u32);
                for (l, style) in s.layers.iter().zip(&s.styles) {
                    f.u32(l.id);
                    f.str(&l.name);
                    f.u32(l.visible as u32);
                    f.f64(l.opacity);
                    f.u32(l.png_ref);
                    f.str(&l.texts_json);
                    f.str(&l.shapes_json);
                    style.write(f);
                }
                f.u32(s.active_id);
            }
        }
        records
            .iter()
            .flat_map(|(b, ..)| b.steps.iter().map(|s| s.frame))
            .collect()
    }
}

/// One branch step's record: its layers through the STEP pool (a layer the
/// pool already has is named, not sent), its masks through the mask list,
/// and the active layer's texts, as an undo step's are written.
fn step_record<'a>(
    snap: &'a Snapshot,
    png: &'a [u8],
    composite: Option<u32>,
    pool: &mut StepPool<'_>,
    masks: &mut MaskPool<'a>,
) -> StepRecord<'a> {
    let (layers, active_id) = pool.snapshot(snap);
    let texts_json = snap.layers.get(snap.active).map_or_else(
        || String::from("[]"),
        |l| crate::annotations::annotations_to_json(&l.text_annotations),
    );
    StepRecord {
        label: &snap.label,
        composite,
        png,
        texts_json,
        export_quality: snap.export_quality,
        layers,
        styles: masks.styles(snap),
        active_id,
    }
}
