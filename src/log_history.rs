//! History that is part snapshots, part op log (Beta "history forks",
//! ADR-113 §3). After an op-log resume the saved record's steps go in beside
//! the log's gestures, and either may hold steps the other doesn't: the
//! record may have been capped shorter than the log, or saved one gesture
//! earlier. This is the one place that says which snapshot is which position
//! of the log, so nothing has to assume the counts line up.
//!
//! Everything here is for a session with forks ON. Off, none of it runs.

use crate::history::Snapshot;
use crate::ops::Document;
use crate::ImageHorseTool;

/// Where a record's steps sit in the op log, worked out when the record goes
/// in (`begin_log_history_restore`), and how many proved to be the log's.
pub struct LogPositions {
    /// The log position of each of the record's undo steps, oldest first.
    undo: Vec<usize>,
    /// …and redo steps, in the redo stack's order (farthest first).
    redo: Vec<usize>,
    /// Steps whose document is the log's at that position.
    matched: usize,
    /// The replay, paused at the last step checked, so a run of undo steps
    /// replays each op once.
    replay: Option<(usize, Document)>,
}

/// One row of the History list the log holds and the snapshots don't.
type LogRow = (usize, &'static str);

/// Are two buffers the same picture? Byte for byte, except that a
/// translucent pixel may differ by what an 8-bit trip through premultiplied
/// alpha costs: the app decodes a saved step through a 2D canvas, which keeps
/// `color × alpha`, not the color.
fn same_picture(a: &[u8], b: &[u8]) -> bool {
    let near = |p: &[u8], q: &[u8]| {
        p[3] == q[3]
            && p[3] < 255
            && (0..3).all(|i| {
                let alpha = i32::from(p[3]);
                ((i32::from(p[i]) - i32::from(q[i])) * alpha).abs() <= 2 * 255
            })
    };
    a.len() == b.len()
        && a.chunks_exact(4)
            .zip(b.chunks_exact(4))
            .all(|(p, q)| p == q || near(p, q))
}

/// Does `layer` hold what the log's document does: the same pixels, and the
/// same texts and shapes in the same places? Compared on the fields every
/// saved step gives back. Ids are not compared (a restore mints shape ids
/// again), nor is a shape's perspective (an archive doesn't carry it).
fn layer_is_document(layer: &crate::layer::Layer, doc: &Document) -> bool {
    if (layer.buf.width, layer.buf.height) != (doc.width(), doc.height())
        || layer.mask.is_some()
        || layer.overlay.is_some()
        || layer.text_annotations.len() != doc.texts.len()
        || layer.shape_annotations.len() != doc.shapes.len()
    {
        return false;
    }
    let texts = layer.text_annotations.iter().zip(&doc.texts).all(|(a, t)| {
        let t = crate::text_from_params(t);
        (&a.text, a.x, a.y, a.r, a.g, a.b, a.a, a.bold)
            == (&t.text, t.x, t.y, t.r, t.g, t.b, t.a, t.bold)
            && a.font_size == t.font_size
            && a.font_id == t.font_id
    });
    let shapes = layer
        .shape_annotations
        .iter()
        .zip(&doc.shapes)
        .all(|(a, s)| {
            let s = s.to_annotation();
            (a.kind, a.number, a.r, a.g, a.b, a.a.0) == (s.kind, s.number, s.r, s.g, s.b, s.a.0)
                && (a.x0, a.y0, a.x1, a.y1) == (s.x0, s.y0, s.x1, s.y1)
                && a.stroke_width == s.stroke_width
                && a.points == s.points
        });
    if !texts || !shapes {
        return false;
    }
    let mut flat = vec![0u8; layer.buf.data.len()];
    doc.pixels.blit_to_flat(&mut flat);
    same_picture(&layer.buf.data, &flat)
}

impl ImageHorseTool {
    /// The positions a record of `undo` and `redo` steps would have if its
    /// live document is the log's: its undo steps are the states before the
    /// last `undo` gestures up to the cursor, its redo steps the states after
    /// the next `redo`. `None` when the log hasn't that many.
    pub(crate) fn log_positions_for(&self, undo: usize, redo: usize) -> Option<LogPositions> {
        let log = self.oplog.as_ref()?;
        let cursor = log.cursor();
        let (mut before, mut after) = (Vec::new(), Vec::new());
        let mut start = 0;
        for (end, _) in log.gesture_labels() {
            if end <= cursor {
                before.push(start);
            } else {
                after.push(end);
            }
            start = end;
        }
        if undo > before.len() || redo > after.len() {
            return None;
        }
        after.truncate(redo);
        after.reverse();
        Some(LogPositions {
            undo: before.split_off(before.len() - undo),
            redo: after,
            matched: 0,
            replay: None,
        })
    }

    /// The log position of the record's next step for `stack` (1 undo, 2
    /// redo), just built live, once it is shown to BE the log's state there.
    /// `None` outside an op-log resume, and for a step that isn't: that
    /// refuses the whole record (`record_is_the_logs`).
    pub(crate) fn restored_step_log_position(&mut self, stack: u8) -> Option<usize> {
        let mut at = self.hist.restoring.log_at.take()?;
        let position = match stack {
            1 => at.undo.get(self.hist.restoring.undo_noted()),
            2 => at.redo.get(self.hist.restoring.redo_noted()),
            _ => None,
        }
        .copied();
        let mut found = None;
        if let (Some(n), Some(log), Some(content)) =
            (position, self.oplog.as_ref(), self.content_idx())
        {
            let from = at.replay.take().filter(|(paused, _)| *paused <= n);
            let layer = &self.layers[content];
            at.replay = log.replay_documents(from, &[n], |_, doc| {
                if layer_is_document(layer, doc) {
                    found = Some(n);
                }
            });
            at.matched += usize::from(found.is_some());
        }
        self.hist.restoring.log_at = Some(at);
        found
    }

    /// Every step of the record that went in over the log is the log's own.
    /// True as well when no log was involved. A record saved just before a
    /// gesture that changed no pixel has the log's live picture and a count
    /// that fits, and every one of its steps is one gesture behind.
    pub(crate) fn record_is_the_logs(&self) -> bool {
        self.hist
            .restoring
            .log_at
            .as_ref()
            .is_none_or(|at| at.matched == at.undo.len() + at.redo.len())
    }

    /// The rows of the History list only the log can name: the gestures older
    /// than the oldest snapshot, those between the live state and the nearest
    /// redo snapshot (undo went past the snapshots), and those beyond the
    /// farthest. All empty when the log isn't the history, a snapshot doesn't
    /// know its position, or forks are off.
    pub(crate) fn log_only_rows(&self) -> [Vec<LogRow>; 3] {
        let mut rows = [Vec::new(), Vec::new(), Vec::new()];
        if !self.hist.forks
            || !self.oplog_use_for_undo
            || self.oplog_broken
            || !self.oplog_in_scope()
        {
            return rows;
        }
        let Some(log) = self.oplog.as_ref() else {
            return rows;
        };
        let cursor = log.cursor();
        let at = |s: Option<&Snapshot>, none: usize| match s {
            Some(s) => s.oplog_cursor,
            None => Some(none),
        };
        let (Some(oldest), Some(nearest), Some(farthest)) = (
            at(self.hist.undo_stack.front(), cursor),
            at(self.hist.redo_stack.last(), log.len() + 1),
            at(self.hist.redo_stack.first(), log.len()),
        ) else {
            return rows;
        };
        for (end, label) in log.gesture_labels() {
            if end <= oldest {
                rows[0].push((end, label));
            } else if end > cursor && end < nearest {
                rows[1].push((end, label));
            } else if end > farthest {
                rows[2].push((end, label));
            }
        }
        rows
    }

    /// The History list with the log's own rows around the snapshots'.
    pub(crate) fn merged_history_labels(&self) -> String {
        let [older, between, beyond] = self.log_only_rows();
        let mut parts: Vec<String> = Vec::new();
        parts.extend(older.iter().map(|(_, l)| format!("undo:{l}")));
        parts.extend(
            self.hist
                .undo_stack
                .iter()
                .map(|s| format!("undo:{}", s.label)),
        );
        parts.push("current:Current State".to_string());
        parts.extend(between.iter().map(|(_, l)| format!("redo:{l}")));
        parts.extend(
            self.hist
                .redo_stack
                .iter()
                .rev()
                .map(|s| format!("redo:{}", s.label)),
        );
        parts.extend(beyond.iter().map(|(_, l)| format!("redo:{l}")));
        parts.join("|")
    }

    /// How many more whole states the undo budget has room for.
    fn room_for_log_states(&self) -> usize {
        let layers = 1 + usize::from(self.canvas_idx().is_some());
        let per = (self.width as usize) * (self.height as usize) * 4 * layers;
        self.hist.max_bytes.saturating_sub(self.hist.held_bytes()) / per.max(1)
    }

    /// How many undo steps `hold_log_only_states` would leave behind, oldest
    /// first, if a branch were taken now. Changes nothing (`&mut` only for the
    /// composite cache the sync check reads).
    pub(crate) fn log_undo_steps_without_room(&mut self) -> usize {
        if !self.hist.forks || !self.oplog_engine_in_sync() {
            return 0;
        }
        let [older, ..] = self.log_only_rows();
        // What the budget and the step cap let be built…
        let steps = self.log_step_positions();
        let undo = steps.iter().filter(|(_, _, redo)| !redo).count();
        // …and what then fits beside the branches as well.
        older.len() - older.len().min(undo.min(self.room_for_log_states()))
    }

    /// Hold the states only the log has as snapshots, before a branch is
    /// taken: the log can't follow a jump between timelines, so whatever it
    /// alone holds is gone once the jump is made. Newest first, and only as
    /// many as the undo budget has room for beside everything already held: a
    /// step or a branch is never pushed out for one.
    pub(crate) fn hold_log_only_states(&mut self) {
        if !self.hist.forks || !self.oplog_engine_in_sync() {
            return;
        }
        let mut wanted = self.log_step_positions();
        let room = self.room_for_log_states();
        // Undo steps come first, oldest first; then redo, farthest first.
        // Either way the farthest from the live state goes first.
        let undo = wanted.iter().filter(|(_, _, redo)| !redo).count();
        let mut redo = wanted.split_off(undo);
        wanted.drain(..undo - undo.min(room));
        let left = room - wanted.len();
        redo.drain(..redo.len() - redo.len().min(left));
        for (steps, is_redo) in [(wanted, false), (redo, true)] {
            let mut positions: Vec<usize> = steps.iter().map(|&(at, ..)| at).collect();
            positions.sort_unstable();
            let mut built: Vec<(usize, Snapshot)> = Vec::with_capacity(steps.len());
            if let Some(log) = self.oplog.as_ref() {
                log.for_each_document_at(&positions, |at, doc| {
                    let (layers, active) = self.layers_from_log_document(doc);
                    let mut snap = self.make_snapshot_of(layers, active, doc.width(), doc.height());
                    snap.oplog_cursor = Some(at);
                    built.push((at, snap));
                });
            }
            for &(at, label, _) in steps.iter().rev() {
                let Some(i) = built.iter().position(|(n, _)| *n == at) else {
                    return;
                };
                let (_, mut snap) = built.swap_remove(i);
                snap.label = label.to_string();
                snap.node = self.hist.mint_node();
                if is_redo {
                    self.hist.redo_stack.insert(0, snap);
                } else {
                    self.hist.undo_stack.push_front(snap);
                }
            }
        }
    }
}
