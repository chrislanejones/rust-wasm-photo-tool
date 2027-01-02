//! ADR-024 Stage 3.5 — the one-round-trip state capture.
//!
//! WHY THIS EXISTS. The save path reads ~18 separate values out of the engine to
//! build one archive: the canvas PNG, its dimensions, every undo and redo
//! snapshot with labels and per-step annotations, the live text and shape
//! overlays, and the whole layer stack. Today that is 18 synchronous calls with
//! no yield point between them, and `useEditPersistence.ts` says in as many
//! words that the absence of an `await` there is **load-bearing, not
//! incidental**:
//!
//! > "If anyone ever adds an `await` above this line, detaching stops being safe
//! > and this comment is the reason why."
//!
//! The reason is `detachCloudUpload`: a photo switch returns as soon as the
//! local write lands rather than blocking ~13s on the network, and that is only
//! safe because the bytes were already captured. A capture that yields midway
//! could have the switch complete underneath it, so the second half of the
//! archive would describe the INCOMING photo — uploaded under the OUTGOING
//! photo's key. Silent cross-photo corruption, in the cloud copy where the
//! local guard cannot see it.
//!
//! Stage 3.5's instruction is "make every value-consuming engine call async".
//! Applied naively here it produces exactly that bug: today `await` on a
//! synchronous value only yields to the microtask queue, so events cannot
//! interleave and it survives by luck — but once the engine is behind the
//! worker, every await is a real round trip and a photo switch, a stroke or an
//! undo CAN land mid-capture. Nothing throws; the archive is just wrong.
//!
//! So the fix is not to guard the sequence, it is to remove it. One call, one
//! round trip, atomic by construction because `&self` cannot be mutated while
//! it runs. That deletes ~32 conversions across `editPersistence.ts` and
//! `useEditPersistence.ts` instead of making each one a hazard.
//!
//! WHAT THIS DELIBERATELY DOES NOT DO. It does not produce the persisted
//! archive. ADR-024 says persisted formats are untouched by every stage, and
//! this repo's hard rule sends any IndexedDB format change through the
//! `dexie-migration` skill — "no exceptions, even just adding a field". So this
//! is a TRANSPORT frame: the engine hands over the pieces, and the existing JS
//! `encodeArchive` still owns the bytes that land on disk. Its format, its
//! version, its loader, its tests, all unchanged. The cost is one extra copy in
//! memory; the alternative is the engine quietly becoming the author of user
//! data with no migration story.
//!
//! It also adds no new dependency and sits behind no feature flag. `postcard`
//! would have been the natural encoder — the op log uses it — but it is behind
//! `tiles`, and a persistence-critical method that vanishes from a default
//! build is precisely the shape of the bug that shipped a featureless wasm for
//! ten releases. Hand-rolled little-endian framing has no such failure mode.
use crate::ImageHorseTool;
use wasm_bindgen::prelude::*;

/// "IHCS" — Image Horse Capture State. Distinct from the archive's "IHST" so a
/// transport blob can never be mistaken for something persistable.
const CAPTURE_MAGIC: u32 = 0x49_48_43_53;
/// v3 (ADR-112) appends the STEP trailer: each undo/redo step's layer stack.
/// v4 appends the MASK trailer: each layer's mask and Color Overlay, live and
/// in every step, which no version before it carried (a reload or a photo
/// switch came back without them).
/// v5 (ADR-127) appends the FRAM tail: the document's frame, and each step's.
const CAPTURE_VERSION: u32 = 5;

/// "FRAM" (little-endian), the frame tail's tag.
const FRAME_TAG: u32 = 0x4D_41_52_46;

/// A layer's `mask_ref` meaning "no mask".
const NO_MASK: u32 = u32::MAX;

/// A step layer's `png_ref` meaning "this step's own composite PNG": the
/// layer is the step's only visible layer and draws nothing over its pixels,
/// so the composite IS its pixels and they are not sent twice.
const SAME_AS_COMPOSITE: u32 = u32::MAX;
/// STEP pool entry kinds: the PNG's bytes follow, or "the live layer at this
/// index" (the same pixels the frame already carried above).
const POOL_BYTES: u32 = 0;
const POOL_LIVE_LAYER: u32 = 1;

mod branches;

/// Little-endian writer. Mirrors the conventions the JS archive already uses
/// (u32 lengths, length-prefixed blobs) so the decoder on the other side reads
/// like the one that is already there.
struct Frame(Vec<u8>);

impl Frame {
    fn with_capacity(n: usize) -> Self {
        Frame(Vec::with_capacity(n))
    }
    fn u32(&mut self, v: u32) {
        self.0.extend_from_slice(&v.to_le_bytes());
    }
    fn bytes(&mut self, b: &[u8]) {
        self.u32(b.len() as u32);
        self.0.extend_from_slice(b);
    }
    /// `bytes`, returning where they landed: `(offset, len)` in the frame.
    fn bytes_at(&mut self, b: &[u8]) -> (usize, usize) {
        self.bytes(b);
        (self.0.len() - b.len(), b.len())
    }
    fn str(&mut self, s: &str) {
        self.bytes(s.as_bytes());
    }
    fn f64(&mut self, v: f64) {
        self.0.extend_from_slice(&v.to_le_bytes());
    }
}

#[wasm_bindgen]
impl ImageHorseTool {
    /// How many undo steps an op-log resume left only in the log and the
    /// idle build hasn't built yet (feat/243-cost, 2b). 0 = "undo history
    /// ready": the next save carries every step. Cheap: builds nothing.
    pub fn log_steps_pending(&self) -> u32 {
        #[cfg(feature = "tiles")]
        {
            let wanted = self.log_step_positions();
            self.refresh_log_steps(&wanted, 0) as u32
        }
        #[cfg(not(feature = "tiles"))]
        {
            0
        }
    }

    /// Build at most `max_steps` of the pending steps (one forward replay,
    /// streamed) and return how many are still pending. The idle build calls
    /// this a step or two at a time, so an edit waits behind one short call,
    /// never behind the whole history.
    pub fn build_log_steps(&self, max_steps: u32) -> u32 {
        #[cfg(feature = "tiles")]
        {
            let wanted = self.log_step_positions();
            self.refresh_log_steps(&wanted, max_steps as usize) as u32
        }
        #[cfg(not(feature = "tiles"))]
        {
            let _ = max_steps;
            0
        }
    }

    /// Everything the SAVE path needs, in one call.
    ///
    /// ⚠️ **Not to be confused with `capture_ui_state()`.** Two methods that
    /// each describe "the document" is the shape that let two copies of a save
    /// routine drift until the cloud one quietly stopped storing drop shadows.
    /// The rule for choosing, in one line:
    ///
    /// > **This one is what gets WRITTEN TO DISK. `capture_ui_state()` is what
    /// > gets DRAWN ON SCREEN.**
    ///
    /// They overlap on four fields — width, height, the layer metadata JSON and
    /// the active layer id — and cannot drift on them, because BOTH are pure
    /// aggregations of the same public getters. There is exactly one definition
    /// of `width` (`self.width()`) and one of the layer metadata
    /// (`self.get_layers()`); each capture reads them, neither redefines them.
    /// Keeping both as aggregations is what makes the overlap safe, so do not
    /// "optimize" either into computing a field for itself.
    ///
    /// Neither can be built from the other, which is why there are two. This
    /// one carries every undo/redo snapshot PNG — megabytes — so deriving a
    /// zoom level from it would mean decoding an archive to read a float. The
    /// other carries no pixels at all, so the save path cannot use it.
    ///
    /// Layout (all lengths little-endian u32, every blob length-prefixed):
    ///
    /// ```text
    ///   magic(4) version(4) canvas_w(4) canvas_h(4)
    ///   canvas_png
    ///   undo_count(4)  { label, png, annotations_json } × N
    ///   redo_count(4)  { label, png, annotations_json } × N
    ///   text_annotations_json
    ///   shape_annotations_json
    ///   layers_json                       -- the get_layers() metadata array
    ///   layer_count(4) { png, text_json, shape_json } × N
    ///   active_layer_id(4)
    ///   export_quality(4) undo_qualities(4 × N) redo_qualities(4 × N)
    ///   -- v3 (ADR-112), the STEP trailer:
    ///   pool_count(4) { kind(4) (png | live_layer_index(4)) } × P
    ///   for each undo step, then each redo step:
    ///     layer_count(4) { id(4) name visible(4) opacity(f64) png_ref(4)
    ///                      text_json shape_json } × n
    ///     active_layer_id(4)
    ///   -- v4, the MASK trailer:
    ///   mask_count(4) { gray_png } × M          -- each distinct mask once
    ///   live_count(4) { style } × N           -- the live layers, in order
    ///   for each undo step, then each redo step (the STEP trailer's order):
    ///     layer_count(4) { style } × n
    ///   style = mask_ref(4, NO_MASK = none)
    ///           has_overlay(4) [ r(4) g(4) b(4) opacity(f64) ]
    ///   -- the BRCH tail (ADR-113): only with history forks on and branches
    ///   -- held. Nothing before it moves when it is there.
    ///   "BRCH"(4)
    ///   pool_count(4) { kind(4) (png | live_layer_index(4)) } × K
    ///                                       -- STEP pool slots P.., continued
    ///   mask_count(4) { gray_png } × J      -- MASK list slots M.., continued
    ///   branch_count(4) {                   -- age order, oldest first
    ///     label fork_kind(4) fork_index(4)  -- `history::ForkAt`
    ///     step_count(4) {                   -- oldest first
    ///       label composite(4) [png if NEW_COMPOSITE] text_annotations_json
    ///       export_quality(4)
    ///       layer_count(4) { id(4) name visible(4) opacity(f64) png_ref(4)
    ///                        text_json shape_json style } × n
    ///       active_layer_id(4)
    ///     } × n
    ///   } × N
    ///   -- v5, the FRAM tail (ADR-127), always last:
    ///   "FRAM"(4) count(4) { kind(4) [ x(4) y(4) w(4) h(4) if kind != 0 ] } × count
    ///                    -- the live document, each undo step, each redo
    ///                    -- step, then every branch step written above
    /// ```
    ///
    /// A branch step's `composite` names one the frame already carries: 0 is
    /// the canvas, then each undo step's, then each redo step's, then each
    /// NEW one this tail sent, in order. Its `png_ref` is a STEP pool slot or
    /// SAME_AS_COMPOSITE, as for an undo step. So a branch step whose pixels
    /// the frame holds costs no PNG (ADR-113 §1: the same pool).
    ///
    /// The undo list starts with any steps REBUILT FROM THE OP LOG: after an
    /// op-log resume the snapshot stacks are empty on purpose and the log holds
    /// the history, so without them the next save would write no undo at all
    /// (ADR-112 §2, `log_steps`).
    ///
    /// Every field is read through the same getter the JS used to call, so this
    /// is an aggregation and not a reimplementation — there is no second
    /// definition of "what the canvas PNG is" to drift from the first.
    pub fn capture_state(&self) -> Vec<u8> {
        // Steps the op log holds and the snapshot stacks don't (an op-log
        // resume), built by the idle build and cached. Empty in every other
        // session, and until the idle build has finished.
        let (log_undo, log_redo) = self.log_steps();
        let log_steps = self.log_steps.borrow();
        let (log_undo, log_redo) = (
            &log_steps[..log_undo],
            &log_steps[log_undo..log_undo + log_redo],
        );
        let mut pngs = self.save_pngs.borrow_mut();
        let mut f = Frame::with_capacity(self.capture_size_hint(&pngs, log_undo, log_redo));
        f.u32(CAPTURE_MAGIC);
        f.u32(CAPTURE_VERSION);
        f.u32(self.width());
        f.u32(self.height());
        // The autosave encoder: `Fast` deflate (see `codec::export_png_fast`),
        // and only for pixels that changed since the last save (`SavePngs`).
        let mut kept = SavePngs::default();
        let composite = crate::ImageBuffer {
            width: self.width(),
            height: self.height(),
            data: self.get_image_data(),
        };
        // Every composite the frame carries, by where it is: the BRCH tail
        // names one instead of sending it again.
        let mut composites: Vec<(usize, usize)> = Vec::new();
        composites.push(f.bytes_at(kept.png(&mut pngs, None, &composite)));

        // Snapshot PNGs come from each snapshot's cache, so a save encodes only
        // the snapshots taken since the last one, not the whole stack again.
        let undo = self.undo_snapshot_count();
        f.u32((log_undo.len() + undo) as u32);
        for step in log_undo {
            f.str(&step.label);
            composites.push(f.bytes_at(&step.composite_png));
            f.str(&step.texts_json);
        }
        for (i, snap) in self.hist.undo_stack.iter().enumerate() {
            f.str(&self.get_undo_snapshot_label(i));
            composites.push(f.bytes_at(snap.encoded_png()));
            f.str(&self.get_undo_snapshot_annotations(i));
        }

        let redo = self.redo_snapshot_count();
        f.u32((log_redo.len() + redo) as u32);
        for step in log_redo {
            f.str(&step.label);
            composites.push(f.bytes_at(&step.composite_png));
            f.str(&step.texts_json);
        }
        for (i, snap) in self.hist.redo_stack.iter().enumerate() {
            f.str(&self.get_redo_snapshot_label(i));
            composites.push(f.bytes_at(snap.encoded_png()));
            f.str(&self.get_redo_snapshot_annotations(i));
        }

        f.str(&self.get_text_annotations());
        f.str(&self.get_shape_annotations());

        let layers_json = self.get_layers();
        f.str(&layers_json);
        let layer_count = self.layer_count();
        f.u32(layer_count as u32);
        let mut live_prints = Vec::with_capacity(layer_count);
        for (i, layer) in self.layers.iter().enumerate().take(layer_count) {
            f.bytes(kept.png(&mut pngs, Some(layer.id), &layer.buf));
            live_prints.push(kept.0[kept.0.len() - 1].1);
            f.str(&self.get_layer_text_annotations(i));
            f.str(&self.get_layer_shape_annotations(i));
        }

        f.u32(self.active_layer_id());
        f.u32(self.export_quality() as u32);
        for _ in log_undo {
            f.u32(self.export_quality() as u32);
        }
        for snapshot in &self.hist.undo_stack {
            f.u32(snapshot.export_quality as u32);
        }
        for _ in log_redo {
            f.u32(self.export_quality() as u32);
        }
        for snapshot in &self.hist.redo_stack {
            f.u32(snapshot.export_quality as u32);
        }
        // Only what this save used survives, so a deleted layer's PNG goes too.
        *pngs = kept;
        drop(pngs);

        // ── v3: the STEP trailer (ADR-112) ──────────────────────────────────
        let mut step_pngs = self.step_pngs.borrow_mut();
        let mut pool = StepPool::new(std::mem::take(&mut *step_pngs), &live_prints);
        let mut records: Vec<(Vec<StepLayerRecord>, u32)> = Vec::new();
        for step in log_undo {
            records.push(pool.log_step(step));
        }
        for snap in &self.hist.undo_stack {
            records.push(pool.snapshot(snap));
        }
        for step in log_redo {
            records.push(pool.log_step(step));
        }
        for snap in &self.hist.redo_stack {
            records.push(pool.snapshot(snap));
        }
        f.u32(pool.entries.len() as u32);
        for entry in &pool.entries {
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
        for (layers, active_id) in &records {
            f.u32(layers.len() as u32);
            for l in layers {
                f.u32(l.id);
                f.str(&l.name);
                f.u32(l.visible as u32);
                f.f64(l.opacity);
                f.u32(l.png_ref);
                f.str(&l.texts_json);
                f.str(&l.shapes_json);
            }
            f.u32(*active_id);
        }
        // As with `SavePngs`: only the PNGs this save used are kept, and the
        // PNGs of every cached log step, written or not. A save between two
        // chunks of the idle build writes none of them, and a step whose
        // layer matched the live layer went in as "live" without its bytes:
        // either way, pruning them would make the next save build it again.
        for step in log_steps.iter() {
            for print in &step.prints {
                pool.keep(print);
            }
        }

        // ── v4: the MASK trailer ────────────────────────────────────────────
        // A mask is one byte per pixel and every undo step holds its own copy,
        // so each DISTINCT mask goes in once, as a grayscale PNG, and the
        // layers name it by index. The op log's steps have none: the log
        // describes one content layer without a mask or an overlay.
        let (w, h) = (self.width(), self.height());
        let mut mask_pngs = self.mask_pngs.borrow_mut();
        let mut masks = MaskPool::new(std::mem::take(&mut *mask_pngs));
        let live: Vec<Style> = self
            .layers
            .iter()
            .take(layer_count)
            .map(|l| masks.style(l, w, h))
            .collect();
        let mut steps: Vec<Vec<Style>> = Vec::with_capacity(records.len());
        for step in log_undo {
            steps.push(vec![Style::NONE; step.layers.len()]);
        }
        for snap in &self.hist.undo_stack {
            steps.push(masks.styles(snap));
        }
        for step in log_redo {
            steps.push(vec![Style::NONE; step.layers.len()]);
        }
        for snap in &self.hist.redo_stack {
            steps.push(masks.styles(snap));
        }
        f.u32(masks.kept.0.len() as u32);
        for (_, png) in &masks.kept.0 {
            f.bytes(png);
        }
        f.u32(live.len() as u32);
        for s in &live {
            s.write(&mut f);
        }
        for step in &steps {
            f.u32(step.len() as u32);
            for s in step {
                s.write(&mut f);
            }
        }

        // ── The BRCH tail (ADR-113): nothing with forks off ──────────────
        let tail = branches::Tail {
            composites: &composites,
            log_undo: log_undo.len(),
            log_redo: log_redo.len(),
        };
        let branch_frames = self.write_branch_tail(&mut f, &mut pool, &mut masks, &tail);

        // ── v5: the FRAM tail (ADR-127) ─────────────────────────────────────
        let frames: Vec<Option<crate::frame::DocFrame>> = std::iter::once(self.frame)
            .chain(log_undo.iter().map(|s| s.frame))
            .chain(self.hist.undo_stack.iter().map(|s| s.frame))
            .chain(log_redo.iter().map(|s| s.frame))
            .chain(self.hist.redo_stack.iter().map(|s| s.frame))
            .chain(branch_frames)
            .collect();
        f.u32(FRAME_TAG);
        f.u32(frames.len() as u32);
        for frame in frames {
            match frame {
                None => f.u32(0),
                Some(frame) => frame.parts().into_iter().for_each(|v| f.u32(v)),
            }
        }

        // Only the PNGs and masks this save used are kept, as with
        // `SavePngs`, branch steps' included.
        *step_pngs = pool.kept;
        drop(step_pngs);
        *mask_pngs = masks.kept;
        f.0
    }

    /// The document as it is now, without its undo steps: a `capture_state`
    /// frame with none, so the one decoder reads both. For the quick save
    /// between two full ones (ADR-129): a full capture encodes the canvas, the
    /// changed layer and the new step, ~0.4 s at 2068×1556, on the worker the
    /// next brush stroke needs. This one reuses the PNG of whatever the last
    /// full save encoded and stores the rest uncompressed.
    ///
    /// It only READS the PNG caches: a stored PNG left in one would go into the
    /// next full save at its full size.
    pub fn capture_live(&self) -> Vec<u8> {
        let pngs = self.save_pngs.borrow();
        let png = |buf: &crate::ImageBuffer| {
            let print = PixelPrint::of(buf);
            match pngs.0.iter().find(|(_, p, _)| *p == print) {
                Some((.., png)) => png.clone(),
                None => crate::codec::export_png_stored(buf),
            }
        };
        let (w, h) = (self.width(), self.height());
        let canvas = png(&crate::ImageBuffer {
            width: w,
            height: h,
            data: self.get_image_data(),
        });
        let layer_count = self.layer_count();
        let layers: Vec<Vec<u8>> = self
            .layers
            .iter()
            .take(layer_count)
            .map(|l| png(&l.buf))
            .collect();
        let size = canvas.len() + layers.iter().map(Vec::len).sum::<usize>();
        let mut f = Frame::with_capacity(size + 64 * 1024);
        f.u32(CAPTURE_MAGIC);
        f.u32(CAPTURE_VERSION);
        f.u32(w);
        f.u32(h);
        f.bytes(&canvas);
        f.u32(0); // undo steps
        f.u32(0); // redo steps
        f.str(&self.get_text_annotations());
        f.str(&self.get_shape_annotations());
        f.str(&self.get_layers());
        f.u32(layer_count as u32);
        for (i, png) in layers.iter().enumerate() {
            f.bytes(png);
            f.str(&self.get_layer_text_annotations(i));
            f.str(&self.get_layer_shape_annotations(i));
        }
        f.u32(self.active_layer_id());
        f.u32(self.export_quality() as u32);
        f.u32(0); // v3: no pooled step pixels

        // v4: the masks, each once. A copy of the cache, for the reason above.
        let mut masks = MaskPool::new(MaskPngs(self.mask_pngs.borrow().0.clone()));
        let styles: Vec<Style> = self
            .layers
            .iter()
            .take(layer_count)
            .map(|l| masks.style(l, w, h))
            .collect();
        f.u32(masks.kept.0.len() as u32);
        for (_, png) in &masks.kept.0 {
            f.bytes(png);
        }
        f.u32(styles.len() as u32);
        for s in &styles {
            s.write(&mut f);
        }

        // v5: the live frame alone.
        f.u32(FRAME_TAG);
        f.u32(1);
        match self.frame {
            None => f.u32(0),
            Some(frame) => frame.parts().into_iter().for_each(|v| f.u32(v)),
        }
        f.0
    }
}

/// The mask PNGs the last save wrote, by the print of the mask bytes (with
/// the mask's size), in the order the frame's mask list has them.
#[derive(Default)]
pub(crate) struct MaskPngs(Vec<(PixelPrint, Vec<u8>)>);

/// One layer's mask and Color Overlay as the MASK trailer writes them.
#[derive(Clone, Copy)]
struct Style {
    mask_ref: u32,
    overlay: Option<crate::layer::ColorOverlay>,
}

impl Style {
    const NONE: Style = Style {
        mask_ref: NO_MASK,
        overlay: None,
    };

    fn write(&self, f: &mut Frame) {
        f.u32(self.mask_ref);
        match self.overlay {
            None => f.u32(0),
            Some(o) => {
                f.u32(1);
                f.u32(o.r as u32);
                f.u32(o.g as u32);
                f.u32(o.b as u32);
                f.f64(o.opacity);
            }
        }
    }
}

/// Builds one save's mask list: each distinct mask once. Masks this save has
/// already listed are found by comparing bytes (a step's mask is a copy of
/// the live one, so most compare equal); a new one is printed, and its PNG
/// moved over from the last save when the print matches, else encoded.
struct MaskPool<'a> {
    prev: MaskPngs,
    kept: MaskPngs,
    /// Each listed mask, with its size, for the comparison.
    seen: Vec<(u32, u32, &'a [u8])>,
}

impl<'a> MaskPool<'a> {
    fn new(prev: MaskPngs) -> Self {
        MaskPool {
            prev,
            kept: MaskPngs::default(),
            seen: Vec::new(),
        }
    }

    /// A layer's style on a `w`×`h` canvas. A mask of the wrong length is
    /// none, as `render_layer` treats it.
    fn style(&mut self, layer: &'a crate::layer::Layer, w: u32, h: u32) -> Style {
        let mask_ref = match &layer.mask {
            Some(m) if m.len() == (w as usize) * (h as usize) => self.slot(w, h, m),
            _ => NO_MASK,
        };
        Style {
            mask_ref,
            overlay: layer.overlay,
        }
    }

    fn styles(&mut self, snap: &'a crate::history::Snapshot) -> Vec<Style> {
        snap.layers
            .iter()
            .map(|l| self.style(l, snap.width, snap.height))
            .collect()
    }

    fn slot(&mut self, w: u32, h: u32, mask: &'a [u8]) -> u32 {
        if let Some(i) = self
            .seen
            .iter()
            .position(|&(sw, sh, m)| sw == w && sh == h && m == mask)
        {
            return i as u32;
        }
        let print = PixelPrint::of_parts(w, h, mask);
        let png = match self.prev.0.iter().position(|(p, _)| *p == print) {
            Some(i) => self.prev.0.swap_remove(i).1,
            None => crate::codec::export_gray_png_fast(w, h, mask),
        };
        self.kept.0.push((print, png));
        self.seen.push((w, h, mask));
        (self.seen.len() - 1) as u32
    }
}

/// The undo steps' layer PNGs, by pixel print (ADR-112). Kept between saves,
/// pruned to what the last save used — `SavePngs`' rule.
#[derive(Default)]
pub(crate) struct StepPngs(Vec<(PixelPrint, Vec<u8>)>);

impl StepPngs {
    fn find(&self, print: &PixelPrint) -> Option<usize> {
        self.0.iter().position(|(p, _)| p == print)
    }
}

/// One undo step the op log held and the snapshot stacks didn't, rebuilt by
/// `log_steps`. Everything the frame needs, already serialized; its layer
/// PNGs live in `StepPngs` under each layer's print.
// Only `refresh_log_steps` (a `tiles` build) reads the cache keys.
#[cfg_attr(not(feature = "tiles"), allow(dead_code))]
pub(crate) struct LogStep {
    log: u64,
    generation: u64,
    pos: usize,
    redo: bool,
    /// The log's Canvas when this step was built. `OpLog::set_canvas` moves
    /// no id, generation or position, so the cache checks this too.
    #[cfg(feature = "tiles")]
    canvas: Option<crate::ops::CanvasParams>,
    label: String,
    composite_png: Vec<u8>,
    texts_json: String,
    layers: Vec<StepLayerRecord>,
    prints: Vec<PixelPrint>,
    active_id: u32,
    frame: Option<crate::frame::DocFrame>,
}

/// What `log_step_body` builds for one op position; a `LogStep` is this
/// plus the label and the cache keys.
#[cfg(feature = "tiles")]
struct LogStepBody {
    composite_png: Vec<u8>,
    texts_json: String,
    layers: Vec<StepLayerRecord>,
    prints: Vec<PixelPrint>,
    active_id: u32,
}

/// One layer of one step, as the STEP trailer writes it.
#[derive(Clone)]
pub(crate) struct StepLayerRecord {
    id: u32,
    name: String,
    visible: bool,
    opacity: f64,
    png_ref: u32,
    texts_json: String,
    shapes_json: String,
}

enum PoolEntry {
    /// Index into `StepPool::kept`.
    Kept(usize),
    /// Index into the live layer stack.
    Live(usize),
}

/// Builds one save's STEP pool: each distinct layer PNG once.
struct StepPool<'a> {
    prev: StepPngs,
    kept: StepPngs,
    live: &'a [PixelPrint],
    entries: Vec<PoolEntry>,
    /// The print of each `entries` slot, for the dedup.
    at: Vec<PixelPrint>,
}

impl<'a> StepPool<'a> {
    fn new(prev: StepPngs, live: &'a [PixelPrint]) -> Self {
        StepPool {
            prev,
            kept: StepPngs::default(),
            live,
            entries: Vec::new(),
            at: Vec::new(),
        }
    }

    /// The pool slot for these pixels: reused when already pooled this save,
    /// "the live layer" when the live stack has them, else their PNG (moved
    /// over from the last save, or `encode`d now).
    fn slot(&mut self, print: PixelPrint, encode: impl FnOnce() -> Vec<u8>) -> u32 {
        if let Some(i) = self.at.iter().position(|p| *p == print) {
            return i as u32;
        }
        let entry = match self.live.iter().position(|p| *p == print) {
            Some(i) => PoolEntry::Live(i),
            None => {
                let png = match self.kept.find(&print) {
                    Some(i) => self.kept.0[i].1.clone(),
                    None => match self.prev.find(&print) {
                        Some(i) => self.prev.0.swap_remove(i).1,
                        None => encode(),
                    },
                };
                self.kept.0.push((print, png));
                PoolEntry::Kept(self.kept.0.len() - 1)
            }
        };
        self.entries.push(entry);
        self.at.push(print);
        (self.entries.len() - 1) as u32
    }

    /// Carry `print`'s PNG over to the kept set without writing it.
    fn keep(&mut self, print: &PixelPrint) {
        if self.kept.find(print).is_none() {
            if let Some(i) = self.prev.find(print) {
                let png = self.prev.0.swap_remove(i);
                self.kept.0.push(png);
            }
        }
    }

    fn snapshot(&mut self, snap: &crate::history::Snapshot) -> (Vec<StepLayerRecord>, u32) {
        let prints = snap.layer_prints();
        let mut out = Vec::with_capacity(snap.layers.len());
        for (i, layer) in snap.layers.iter().enumerate() {
            let png_ref =
                if composite_is_layer(&snap.layers, i, snap.width, snap.height, snap.is_packed()) {
                    SAME_AS_COMPOSITE
                } else {
                    // A packed step already holds this layer's PNG (2c).
                    self.slot(prints[i], || match snap.packed_png(i) {
                        Some(png) => png.to_vec(),
                        None => crate::codec::export_png_fast(&layer.buf),
                    })
                };
            out.push(StepLayerRecord {
                id: layer.id,
                name: layer.name.clone(),
                visible: layer.visible,
                opacity: layer.opacity,
                png_ref,
                texts_json: crate::annotations::annotations_to_json(&layer.text_annotations),
                shapes_json: crate::annotations::shapes_to_json(&layer.shape_annotations),
            });
        }
        let active_id = snap.layers.get(snap.active).map_or(0, |l| l.id);
        (out, active_id)
    }

    fn log_step(&mut self, step: &LogStep) -> (Vec<StepLayerRecord>, u32) {
        let mut out = step.layers.clone();
        for (l, print) in out.iter_mut().zip(&step.prints) {
            if l.png_ref != SAME_AS_COMPOSITE {
                // `log_steps` put this PNG in `StepPngs` when it built the
                // step and checks it is still there before reusing one.
                l.png_ref = self.slot(*print, Vec::new);
            }
        }
        (out, step.active_id)
    }
}

/// Whether the composite of `layers` is exactly `layers[i]`'s pixels: the
/// single-visible-layer fast path of `composite_layers_into`, the same test.
/// `packed`: the layers' pixels are PNGs elsewhere (`Snapshot::packed`), so
/// their buffers are empty and only their size is checked.
fn composite_is_layer(
    layers: &[crate::layer::Layer],
    i: usize,
    w: u32,
    h: u32,
    packed: bool,
) -> bool {
    let mut visible = layers.iter().enumerate().filter(|(_, l)| l.visible);
    let (Some((only, l)), None) = (visible.next(), visible.next()) else {
        return false;
    };
    only == i
        && l.opacity >= 0.999
        && l.mask.is_none()
        && l.overlay.is_none()
        && crate::layer::layer_has_no_overlays(l)
        && if packed {
            l.buf.width == w && l.buf.height == h
        } else {
            l.buf.data.len() == (w as usize) * (h as usize) * 4
        }
}

impl ImageHorseTool {
    /// About how many bytes `capture_state`'s frame will be: every PNG it
    /// writes (the last save's sizes for the canvas and the layers, each
    /// step's own, every pooled step PNG and every mask PNG) plus 1 MB for
    /// the rest.
    ///
    /// WHY (feat/243-cost). A frame that grows by doubling copies itself at
    /// every step, and the blocks it leaves behind are too small for the
    /// next one: a 221 MB frame (20 steps at 2078²) took wasm memory from
    /// 379 MB to 1,050 MB, and wasm memory is never given back. One
    /// allocation of about the right size costs the frame and no more. A low
    /// guess only means one late grow.
    fn capture_size_hint(
        &self,
        prev: &SavePngs,
        log_undo: &[LogStep],
        log_redo: &[LogStep],
    ) -> usize {
        let fallback = (self.width() as usize) * (self.height() as usize) * 2;
        let canvas = prev
            .0
            .iter()
            .find(|(k, ..)| k.is_none())
            .map_or(fallback, |(.., png)| png.len());
        let layers: usize = (0..self.layer_count())
            .map(|i| {
                let id = self.layers.get(i).map(|l| l.id);
                prev.0
                    .iter()
                    .find(|(k, ..)| *k == id)
                    .map_or(fallback, |(.., png)| png.len())
            })
            .sum();
        let logged: usize = log_undo
            .iter()
            .chain(log_redo)
            .map(|s| s.composite_png.len())
            .sum();
        let snaps: usize = self
            .hist
            .undo_stack
            .iter()
            .chain(&self.hist.redo_stack)
            .chain(self.hist.branches.iter().flat_map(|b| &b.steps))
            .map(|s| s.encoded_png().len())
            .sum();
        let pooled: usize = self
            .step_pngs
            .borrow()
            .0
            .iter()
            .map(|(_, png)| png.len())
            .sum();
        let masks: usize = self
            .mask_pngs
            .borrow()
            .0
            .iter()
            .map(|(_, png)| png.len())
            .sum();
        canvas + layers + logged + snaps + pooled + masks + (1 << 20)
    }

    /// The steps from the op log this save writes: how many of
    /// `self.log_steps` are undo steps and how many redo steps (undo first,
    /// oldest first; redo in the redo stack's order, farthest first).
    /// ADR-112 §2.
    ///
    /// Only when the op log is the source of history (in scope, not broken,
    /// op-log undo on) and holds gestures the snapshot stacks don't: after an
    /// op-log resume the stacks are empty and the log has everything. In a
    /// session that never resumed, the oldest snapshot is the log's start and
    /// this adds nothing.
    ///
    /// The steps share the undo budget (`max_bytes`, `max_history`) with the
    /// snapshots already held, counted as `Snapshot::bytes` counts them;
    /// newest kept, oldest dropped first.
    ///
    /// NEVER BUILDS (feat/243-cost, 2b). Rebuilding here put every step's
    /// replay, composite and PNG encodes on the first save after a resume:
    /// 4.8 s and 1.3 GB of wasm memory at 2078² (night log 11-28). The steps
    /// are built by `build_log_steps`, a chunk at a time while the editor is
    /// idle. Until all of them are, this writes none, which is what v9.84
    /// wrote after a resume; a partial set would be an undo that skips.
    fn log_steps(&self) -> (usize, usize) {
        #[cfg(feature = "tiles")]
        {
            let wanted = self.log_step_positions();
            if self.refresh_log_steps(&wanted, 0) > 0 {
                return (0, 0);
            }
            let undo = wanted.iter().filter(|(_, _, redo)| !redo).count();
            (undo, wanted.len() - undo)
        }
        #[cfg(not(feature = "tiles"))]
        {
            (0, 0)
        }
    }

    /// The (op position, label, is_redo) of each step `log_steps` should hold,
    /// in frame order.
    #[cfg(feature = "tiles")]
    pub(crate) fn log_step_positions(&self) -> Vec<(usize, &'static str, bool)> {
        let mut out = Vec::new();
        if !self.oplog_use_for_undo || self.oplog_broken || self.content_idx() != Some(self.active)
        {
            return out;
        }
        let Some(log) = self.oplog.as_ref() else {
            return out;
        };
        // Where the snapshots' own history starts. A snapshot that can't say
        // (`None`: injected by a restore) means the snapshots are the history.
        let c0 = match self.hist.undo_stack.front() {
            None => log.cursor(),
            Some(s) => match s.oplog_cursor {
                Some(c) => c,
                None => return out,
            },
        };
        let mut gestures = Vec::new();
        let mut start = 0;
        for (end, label) in log.gesture_labels() {
            gestures.push((start, end, label));
            start = end;
        }
        let layers = if self.canvas_idx().is_some() { 2 } else { 1 };
        let per = (self.width as usize) * (self.height as usize) * 4 * layers;
        let held: usize = self
            .hist
            .undo_stack
            .iter()
            .map(|s| s.bytes())
            .sum::<usize>()
            + self
                .hist
                .redo_stack
                .iter()
                .map(|s| s.bytes())
                .sum::<usize>();
        let mut room = self.hist.max_bytes.saturating_sub(held);
        let mut steps_left = self
            .hist
            .max_history
            .saturating_sub(self.hist.undo_stack.len());
        // Undo: the state BEFORE each gesture that ends at or before c0,
        // newest first while it fits. The trim keeps at least one step, so do
        // the same when nothing else is held.
        for &(start, end, label) in gestures.iter().rev() {
            if end > c0 {
                continue;
            }
            let first = out.is_empty() && self.hist.undo_stack.is_empty();
            if steps_left == 0 || (per > room && !first) {
                break;
            }
            out.push((start, label, false));
            room = room.saturating_sub(per);
            steps_left -= 1;
        }
        out.reverse();
        // Redo: the state AFTER each gesture past the cursor, when the redo
        // stack doesn't already hold them. Nearest first while it fits; the
        // redo stack's order is farthest first, so reversed after.
        if self.hist.redo_stack.is_empty() {
            let cursor = log.cursor();
            let mut redo = Vec::new();
            for &(start, end, label) in &gestures {
                if start < cursor {
                    continue;
                }
                if per > room {
                    break;
                }
                redo.push((end, label, true));
                room = room.saturating_sub(per);
            }
            redo.reverse();
            out.extend(redo);
        }
        out
    }

    /// Make `self.log_steps` hold the `wanted` steps it already has, build
    /// at most `max_build` of the missing ones, and return how many are
    /// still missing. `max_build` 0 builds nothing (the save path).
    ///
    /// STREAMED (feat/243-cost, 2a). One forward replay of the log; each step
    /// is composited and encoded the moment the replay reaches it, and its
    /// pixels are dropped before the next. Collecting every step's layer
    /// stack first held them all at once: about 17 MB per 2078² layer per
    /// step, never given back, because wasm memory only grows.
    #[cfg(feature = "tiles")]
    fn refresh_log_steps(&self, wanted: &[(usize, &'static str, bool)], max_build: usize) -> usize {
        let mut cache = self.log_steps.borrow_mut();
        let Some(log) = self.oplog.as_ref() else {
            cache.clear();
            return 0;
        };
        let (id, generation, canvas) = (log.id(), log.generation(), log.canvas());
        let step_pngs = self.step_pngs.borrow();
        let mut old: Vec<Option<LogStep>> =
            std::mem::take(&mut *cache).into_iter().map(Some).collect();
        let mut out: Vec<Option<LogStep>> = Vec::with_capacity(wanted.len());
        let mut missing: Vec<usize> = Vec::new();
        for &(pos, _, redo) in wanted {
            let hit = old.iter().position(|s| {
                s.as_ref().is_some_and(|s| {
                    s.log == id
                        && s.generation == generation
                        && s.pos == pos
                        && s.redo == redo
                        && s.canvas == canvas
                        // Its PNGs must still be held, or it can't be written.
                        && s.layers.iter().zip(&s.prints).all(|(l, p)| {
                            l.png_ref == SAME_AS_COMPOSITE || step_pngs.find(p).is_some()
                        })
                })
            });
            match hit.and_then(|i| old[i].take()) {
                Some(step) => out.push(Some(step)),
                None => {
                    out.push(None);
                    missing.push(pos);
                }
            }
        }
        drop(step_pngs);
        missing.sort_unstable();
        missing.dedup();
        let build: Vec<usize> = missing.iter().copied().take(max_build).collect();
        let mut replay = self.log_replay.borrow_mut();
        if !build.is_empty() {
            let mut step_pngs = self.step_pngs.borrow_mut();
            let from = replay
                .take()
                .filter(|(l, g, _, _)| *l == id && *g == generation)
                .map(|(_, _, at, mut doc)| {
                    // The Canvas is metadata the log applies to every
                    // document at once; a paused replay missed any change.
                    doc.canvas = canvas;
                    (at, doc)
                });
            let stopped = log.replay_documents(from, &build, |pos, doc| {
                let body = self.log_step_body(doc, &mut step_pngs);
                #[cfg(test)]
                self.log_steps_built.set(self.log_steps_built.get() + 1);
                for (slot, &(at, label, redo)) in out.iter_mut().zip(wanted) {
                    if slot.is_none() && at == pos {
                        *slot = Some(LogStep {
                            log: id,
                            generation,
                            pos,
                            redo,
                            canvas,
                            label: label.to_string(),
                            composite_png: body.composite_png.clone(),
                            texts_json: body.texts_json.clone(),
                            layers: body.layers.clone(),
                            prints: body.prints.clone(),
                            active_id: body.active_id,
                            frame: doc.frame,
                        });
                    }
                }
            });
            *replay = stopped.map(|(at, doc)| (id, generation, at, doc));
        }
        let still = out.iter().filter(|s| s.is_none()).count();
        if still == 0 {
            // Finished: the replay document (one full-size copy of the
            // pixels) isn't needed until the log moves on.
            *replay = None;
        }
        *cache = out.into_iter().flatten().collect();
        still
    }

    /// One step's frame parts from the document the replay is at: the
    /// composite PNG, the active layer's texts, a record per layer, and each
    /// layer's PNG put in `step_pngs` under its print (once per distinct
    /// pixels). The layer pixels are dropped on return.
    #[cfg(feature = "tiles")]
    fn log_step_body(&self, doc: &crate::ops::Document, step_pngs: &mut StepPngs) -> LogStepBody {
        let (layers, active) = self.layers_from_log_document(doc);
        let (w, h) = (doc.width(), doc.height());
        let composite = crate::ImageBuffer {
            width: w,
            height: h,
            data: crate::layer::composite_layers(&layers, w, h, None, None),
        };
        // Held until the log moves on: no spare capacity (the encoder's
        // growth left up to half again, measured ~1 MB a step at 2078²).
        let mut composite_png = crate::codec::export_png_fast(&composite);
        composite_png.shrink_to_fit();
        drop(composite);
        let mut records = Vec::with_capacity(layers.len());
        let mut prints = Vec::with_capacity(layers.len());
        for (i, layer) in layers.iter().enumerate() {
            let print = PixelPrint::of(&layer.buf);
            let png_ref = if composite_is_layer(&layers, i, w, h, false) {
                SAME_AS_COMPOSITE
            } else {
                if step_pngs.find(&print).is_none() {
                    let mut png = crate::codec::export_png_fast(&layer.buf);
                    png.shrink_to_fit();
                    step_pngs.0.push((print, png));
                }
                0 // resolved per save by `StepPool::log_step`
            };
            prints.push(print);
            records.push(StepLayerRecord {
                id: layer.id,
                name: layer.name.clone(),
                visible: layer.visible,
                opacity: layer.opacity,
                png_ref,
                texts_json: crate::annotations::annotations_to_json(&layer.text_annotations),
                shapes_json: crate::annotations::shapes_to_json(&layer.shape_annotations),
            });
        }
        LogStepBody {
            composite_png,
            texts_json: crate::annotations::annotations_to_json(&layers[active].text_annotations),
            layers: records,
            prints,
            active_id: layers[active].id,
        }
    }

    /// The layer stack an op-log `Document` describes, with the live stack's
    /// layer ids and names: the Canvas (when the document has one) and the
    /// one content layer, its texts (ids kept) and shapes. Returns the stack
    /// and the content layer's index.
    #[cfg(feature = "tiles")]
    pub(crate) fn layers_from_log_document(
        &self,
        doc: &crate::ops::Document,
    ) -> (Vec<crate::layer::Layer>, usize) {
        let (w, h) = (doc.width(), doc.height());
        let mut layers = Vec::with_capacity(2);
        if let Some(c) = doc.canvas {
            let id = self
                .canvas_idx()
                .and_then(|i| self.layers.get(i))
                .map_or(0, |l| l.id);
            let mut canvas = crate::layer::Layer::new_canvas(id, w, h);
            canvas.visible = c.visible;
            canvas.opacity = c.opacity;
            if c.a != 0 {
                for px in canvas.buf.data.chunks_exact_mut(4) {
                    px.copy_from_slice(&[c.r, c.g, c.b, c.a]);
                }
            }
            layers.push(canvas);
        }
        let live = self.content_idx().and_then(|i| self.layers.get(i));
        let mut data = vec![0u8; (w as usize) * (h as usize) * 4];
        doc.pixels.blit_to_flat(&mut data);
        layers.push(crate::layer::Layer {
            id: live.map_or(1, |l| l.id),
            name: live.map_or_else(|| "Background".to_string(), |l| l.name.clone()),
            kind: crate::layer::LayerKind::Content,
            visible: live.is_none_or(|l| l.visible),
            opacity: live.map_or(1.0, |l| l.opacity),
            buf: crate::ImageBuffer {
                width: w,
                height: h,
                data,
            },
            mask: None,
            overlay: None,
            text_annotations: doc.texts.iter().map(crate::text_from_params).collect(),
            shape_annotations: doc.shapes.iter().map(|s| s.to_annotation()).collect(),
        });
        let content = layers.len() - 1;
        (layers, content)
    }
}

/// The PNGs the last save wrote, keyed by layer id (`None` = the flattened
/// canvas), each beside the [`PixelPrint`] of the pixels it was encoded from.
///
/// WHY. Autosave re-encoded the canvas and EVERY layer on every save, so its
/// cost grew with the layer count: five 3759×1304 screenshot layers took
/// ~0.7 s on the engine worker after a single opacity change, and nothing
/// queued behind it could run (measured 10-15-2026). Most saves change one
/// layer or none — an opacity, a rename, a shape — so most encodes produced
/// the bytes the previous save already had.
///
/// WHY A FINGERPRINT AND NOT A DIRTY FLAG. Layer pixels are written from ~70
/// sites in 14 files, and a flag one of them forgets saves a STALE layer —
/// silently, into IndexedDB, which has no backup. Hashing the pixels cannot
/// miss a writer: it reads what is there. It costs a few ms per layer against
/// ~115 ms per encode.
///
/// A list, not a map: a document holds a handful of layers, and a `HashMap`
/// keyed this way compiled to +4.8 KB of wasm for no measurable gain.
#[derive(Default)]
pub(crate) struct SavePngs(Vec<(Option<u32>, PixelPrint, Vec<u8>)>);

impl SavePngs {
    /// `buf`'s PNG: moved over from `prev` when the pixels match what it was
    /// encoded from, encoded fresh otherwise. Kept in `self` either way.
    fn png(&mut self, prev: &mut SavePngs, key: Option<u32>, buf: &crate::ImageBuffer) -> &[u8] {
        let print = PixelPrint::of(buf);
        let png = match prev.0.iter().position(|(k, ..)| *k == key) {
            Some(i) if prev.0[i].1 == print => prev.0.swap_remove(i).2,
            _ => crate::codec::export_png_fast(buf),
        };
        self.0.push((key, print, png));
        &self.0[self.0.len() - 1].2
    }

    #[cfg(test)]
    fn get(&self, key: Option<u32>) -> Option<&[u8]> {
        self.0
            .iter()
            .find(|(k, ..)| *k == key)
            .map(|(.., png)| &png[..])
    }
}

/// Dimensions plus two 64-bit lanes over the RGBA bytes, eight at a time.
///
/// Each lane's step — xor the word in, multiply by an odd constant, rotate —
/// is a bijection of the state for a given word, so two buffers that differ
/// in ONE word always end in different states: a single edited run of pixels
/// can never collide, by construction rather than by odds. Several scattered
/// differences cancelling in both lanes at once is the only way to collide,
/// ~2^-128 for edits that are not built to do it.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub(crate) struct PixelPrint {
    width: u32,
    height: u32,
    len: usize,
    a: u64,
    b: u64,
}

impl PixelPrint {
    pub(crate) fn of(buf: &crate::ImageBuffer) -> Self {
        Self::of_parts(buf.width, buf.height, &buf.data)
    }

    /// The print of `data` described as `width`×`height`: any bytes, such as
    /// a layer mask's one byte per pixel.
    pub(crate) fn of_parts(width: u32, height: u32, data: &[u8]) -> Self {
        let (mut a, mut b) = (0x243F_6A88_85A3_08D3u64, 0x1319_8A2E_0370_7344u64);
        let mut mix = |w: u64| {
            a = (a ^ w).wrapping_mul(0x9E37_79B9_7F4A_7C15).rotate_left(29);
            b = (b ^ w).wrapping_mul(0xC2B2_AE3D_27D4_EB4F).rotate_left(41);
        };
        let words = data.chunks_exact(8);
        let tail = words.remainder();
        for w in words {
            mix(u64::from_le_bytes(w.try_into().unwrap_or([0; 8])));
        }
        if !tail.is_empty() {
            let mut last = [0u8; 8];
            last[..tail.len()].copy_from_slice(tail);
            mix(u64::from_le_bytes(last));
        }
        PixelPrint {
            width,
            height,
            len: data.len(),
            a,
            b,
        }
    }
}

/// Pixels plus the dimensions that describe them, out of one call.
///
/// A struct rather than `capture_state`'s hand-rolled frame because the payload
/// is three fixed fields, not a variable-length list of lists — there is
/// nothing to length-prefix and no count to walk. `DecodedPng` already
/// established this shape for the same reason.
///
/// **Read each field once.** `getter_with_clone` is required (`Vec<u8>` is not
/// `Copy`) and it means every access to `.rgba` copies the whole buffer out of
/// wasm memory — 10 MB for a 3072×864 composite. Destructure, then `.free()`,
/// the way `openraster/import.ts` consumes `DecodedPng`.
#[wasm_bindgen(getter_with_clone)]
pub struct RgbaCapture {
    pub width: u32,
    pub height: u32,
    pub rgba: Vec<u8>,
}

/// The size an export will actually produce, with no pixels attached.
/// Returned by `export_dims_excluding_background()`.
///
/// No `getter_with_clone`: both fields are `u32`, which is `Copy`, so
/// wasm-bindgen generates plain getters and reading them copies nothing. That
/// is the entire reason this type exists rather than reusing `RgbaCapture` —
/// see the method's header.
#[wasm_bindgen]
pub struct ExportDims {
    pub width: u32,
    pub height: u32,
}

/// The twelve values `useEngineCore.ts`'s `syncState` publishes to React, out
/// of one call. Returned by `capture_ui_state()`.
///
/// Scalars plus two strings — no pixels anywhere, which is the whole difference
/// from `capture_state()`. `getter_with_clone` is needed only for the two
/// `String` fields; they are a history-label list and the layer metadata JSON,
/// both small, so the per-access clone that matters for `RgbaCapture` is not a
/// concern here. Still read each field once and `.free()` when done.
///
/// `history_labels` and `layers_json` stay RAW. The JS already owns both
/// formats — it splits the label string on `|` and `JSON.parse`s the layer
/// array — and parsing them engine-side would create a second definition of a
/// format that is currently defined in exactly one place.
///
/// ## `has_transparency` was REMOVED from this struct in v7.96
///
/// It used to be the eleventh field, and it was **the entire cost of this
/// call**: `has_transparency()` is `get_image_data().chunks_exact(4).any(...)`,
/// and `get_image_data()` composites every layer into a full-document RGBA
/// buffer first, so `.any()`'s early exit saves nothing. Measured on a
/// 1385×2068 document: **29.8 ms for that one field against 0.0 ms for the
/// other ten combined**, on a call `syncState` makes after essentially every
/// mutation.
///
/// It was removed rather than made cheap because **nothing consumed it**. The
/// canvas checkerboard was its only reader and stopped gating on it in
/// `5e46921` (2026-06-27), when the checkerboard became unconditional CSS; the
/// reader was deleted and this producer was left computing a discarded boolean
/// for six weeks. Proven by removing the React field outright — `tsc`, 461
/// tests, eslint and the production build all passed untouched.
///
/// **`has_transparency()` itself is deliberately still on `ImageHorseTool`.**
/// The capability is fine; paying for it on every sync was not. A future
/// consumer calls it directly and knowingly pays — and if it ever needs to be
/// cheap, THAT is the moment to design a cached-and-invalidated flag, with a
/// real consumer to define what "correct" means.
#[wasm_bindgen(getter_with_clone)]
pub struct UiStateCapture {
    pub has_source: bool,
    pub undo_count: u32,
    pub redo_count: u32,
    pub history_labels: String,
    pub zoom: f64,
    pub width: u32,
    pub height: u32,
    pub layers_json: String,
    pub active_layer_id: u32,
    pub export_quality: u8,
    /// The history-forks branch list (Beta, ADR-086), raw JSON for the same
    /// reason `layers_json` is raw. No pixel access anywhere in it, and a
    /// constant `"[]"` with no work while the Beta is off (which is also the
    /// default). It rides here rather than on its own call because the panel
    /// has to be right after EVERY history move, and `syncState` is the one
    /// place that already is.
    pub branches_json: String,
    /// `history_node()`: which history state is live. Rides here for the same
    /// reason as `branches_json` — the Batch › Crop frame has to know after
    /// EVERY history move whether its crop is the live state, and the undo
    /// count alone cannot say (crop, undo, one new edit: same count).
    pub history_node: f64,
    /// `edit_revision()`: moves on every history change, never back. The
    /// autosave's dirty mark, which the undo count cannot be (it can come
    /// back to a saved value on a different document). Rides here so the
    /// mirror that schedules a save reads it from the same capture as the
    /// count.
    pub edit_revision: f64,
}

/// The layer stack and the canvas it sits on. Returned by
/// `capture_layer_stack()`.
///
/// ⚠️ **A third "document" capture, and the reason it is not the second one —
/// REVISED in v7.96, because the original reason no longer exists.**
///
/// When this was added (v7.95) the argument was cost: `UiStateCapture` carried
/// `has_transparency`, which composited the whole document, so an `.ora` export
/// that wanted five scalars would have paid ~30 ms for a boolean it discarded.
/// **v7.96 removed that field entirely** (nothing consumed it), so
/// `capture_ui_state()` is now cheap too and that argument is gone. Recorded
/// rather than quietly deleted: a justification that has stopped being true is
/// worse than none, because the next reader trusts it.
///
/// What remains is weaker but still real:
///
/// - `capture_ui_state()` builds `history_labels`, a string over the whole undo
///   stack, which an export has no use for. Small, but not nothing, and it
///   grows with history depth.
/// - `layer_count` is not on `UiStateCapture` at all.
/// - Scope: the export path should not be shaped by the render capture. They
///   change for different reasons, and coupling them is how one caller's field
///   ends up added "just for" the other.
///
/// If a later session judges that too thin and folds this back into
/// `capture_ui_state()`, that is a defensible call — make it deliberately,
/// knowing this note is the whole argument, rather than by accident.
///
/// The overlap is safe for the same reason `capture_state` and
/// `capture_ui_state`'s is: all three are pure aggregations of the same public
/// getters, so there is exactly one definition of `width` and one of the layer
/// metadata. Do not "optimize" any of them into computing a field for itself.
#[wasm_bindgen(getter_with_clone)]
pub struct LayerStackCapture {
    pub width: u32,
    pub height: u32,
    /// Always equal to the length of `layers_json`'s array — `layer_count()` is
    /// `self.layers.len()` and `get_layers()` emits one object per layer. Kept
    /// as its own field anyway so callers that want a count do not have to know
    /// that, and so the equality can be pinned by a test rather than assumed at
    /// each call site.
    pub layer_count: u32,
    pub active_layer_id: u32,
    pub layers_json: String,
}

/// The pen path under a point, hit-test and lookup in one call. Returned by
/// `capture_pen_hit()`.
///
/// `getter_with_clone` is required for `points` (`Vec<f64>` is not `Copy`), so
/// reading it copies the control sequence out of wasm memory. A pen path is
/// tens of points, not megabytes, so unlike `RgbaCapture` there is no
/// read-once discipline to observe here beyond the usual `.free()`.
#[wasm_bindgen(getter_with_clone)]
pub struct PenHit {
    /// The bezier annotation's id, or **-1** for "no pen path here" — the same
    /// sentinel `shape_annotation_at` already uses, rather than a second
    /// convention for absence. (`Option<u32>` was the alternative; the
    /// annotations module notes wasm-bindgen's `Option` support is uneven, and
    /// the -1 it settled on is what every caller in this area already reads.)
    pub id: i32,
    /// The flat control sequence `[x0,y0,x1,y1,…]`. Flat because that is the
    /// form the caller built by hand — `path.points.flat()` — from the nested
    /// pairs in `get_shape_annotations`' JSON. Empty when `id` is -1.
    pub points: Vec<f64>,
}

#[wasm_bindgen]
impl ImageHorseTool {
    /// The composite and its dimensions, atomically.
    ///
    /// Replaces `get_image_data()` + `width()` + `height()` at the call sites
    /// that encode one for the other. Three separate reads describe one
    /// document state, so behind the worker a resize landing between them hands
    /// the encoder one state's pixels at another state's dimensions — the
    /// buffer is then the wrong length for the width×height it is paired with,
    /// and the result is a throw or a sheared image depending on which way the
    /// size moved.
    ///
    /// Aggregation, not reimplementation: every field comes from the getter the
    /// JS used to call, so there is no second definition of "the composite" to
    /// drift from the first.
    pub fn capture_composite(&self) -> RgbaCapture {
        RgbaCapture {
            width: self.width(),
            height: self.height(),
            rgba: self.get_image_data(),
        }
    }

    /// The scaled thumbnail and its dimensions, atomically.
    ///
    /// Replaces `thumbnail_width(n)` + `thumbnail_height(n)` + `thumbnail_data(n)`.
    /// Note that `codec::thumbnail_data` computes and returns all three
    /// together already — the split into three `#[wasm_bindgen]` wrappers threw
    /// two of them away at the boundary and made the callers recompute them, so
    /// this restores what the codec always had rather than adding anything.
    ///
    /// `thumb_dims` is a handful of arithmetic ops on `self.width`/`self.height`,
    /// so calling it twice more here costs nothing measurable and keeps this an
    /// aggregation of the existing getters. The composite still happens exactly
    /// once, inside `thumbnail_data`.
    pub fn capture_thumbnail(&self, max_px: u32) -> RgbaCapture {
        RgbaCapture {
            width: self.thumbnail_width(max_px),
            height: self.thumbnail_height(max_px),
            rgba: self.thumbnail_data(max_px),
        }
    }

    /// The background-excluded composite and its cropped dimensions, atomically.
    ///
    /// Replaces `get_image_data_excluding_background()` +
    /// `export_width_excluding_background()` +
    /// `export_height_excluding_background()`, which four call sites use as a
    /// unit to feed `encodeRgba(pixels, w, h, …)`.
    ///
    /// UNLIKE the two above, this one is not written as an aggregation of the
    /// three public getters, and the difference is the point. Each of those
    /// getters calls `composite_excluding_background()` and discards two of its
    /// three return values, so the three-call form does **three full composites,
    /// three `tight_bbox` scans and three crops** to answer one question. This
    /// calls the private helper once and keeps all three values — the same
    /// single definition the getters are built on, so there is still nothing to
    /// drift, but a third of the work.
    ///
    /// The correctness half is the same as `capture_composite`: the crop is
    /// content-dependent, so a stroke landing between the reads changes the
    /// tight bounding box and pairs one state's pixels with another state's
    /// dimensions.
    pub fn capture_composite_excluding_background(&self) -> RgbaCapture {
        let (rgba, width, height) = self.composite_excluding_background();
        RgbaCapture {
            width,
            height,
            rgba,
        }
    }

    /// The size an export will produce, without producing the export.
    ///
    /// Replaces `export_width_excluding_background()` +
    /// `export_height_excluding_background()`, which `useExportDimensions.ts`
    /// calls on the share path. Each of those getters runs a whole
    /// `composite_excluding_background()` internally and discards everything but
    /// one integer, so the pair did two full-document composites, two tight
    /// bounding-box scans and two crops to produce two numbers.
    ///
    /// Those numbers are not a caption, which is what the JS header used to say.
    /// They go to `createShare` and land in the Convex `shares` table, so a torn
    /// width/height pair is persisted against a public link where nothing
    /// downstream can tell it is wrong.
    ///
    /// Measured on a 1385×2068 document, production build: the two getters cost
    /// 39.9 ms, this costs **17.4 ms** (2.29×).
    ///
    /// **Deliberately not `capture_composite_excluding_background()`.** That
    /// method already returns these two numbers, so pointing this call site at
    /// it looks like the obvious reuse and is a mistake: `RgbaCapture.rgba` is
    /// `getter_with_clone`, so merely reading the struct would copy ~11 MB out
    /// of wasm memory and drop it on the floor. Halving the composites while
    /// adding an 11 MB copy is not a win. Hence a pixel-free return type.
    ///
    /// One definition, not two: the box comes from the same
    /// `excluding_background_parts()` the pixel path uses. This one just stops
    /// before the crop, which the pixel path needs and a caption does not.
    ///
    /// It is also an atomic capture, in miniature. The crop is
    /// CONTENT-dependent, so read separately behind the worker the width could
    /// describe one document state and the height another — and the label would
    /// state a size that no export ever had.
    pub fn export_dims_excluding_background(&self) -> ExportDims {
        let (_, _, width, height) = self.excluding_background_box();
        ExportDims { width, height }
    }

    /// Where the saved picture sits in the document: `[x, y, w, h]`, the exact
    /// crop `capture_composite_excluding_background()` makes.
    ///
    /// `photo_bounds()` answers a different question: where the BOTTOM content
    /// layer is. On a clear canvas with a picture pasted over it that layer is
    /// empty, so it said 520×520 while the file came out 311×452, and Resize &
    /// Compress sized and weighed a picture nobody would get (12-18-2026).
    pub fn export_bounds(&self) -> Vec<u32> {
        let (x, y, w, h) = self.excluding_background_box();
        vec![x, y, w, h]
    }

    /// Everything React renders from, in one call.
    ///
    /// ⚠️ **Not to be confused with `capture_state()`.** See that method's
    /// header for the full contrast; the one-line rule is:
    ///
    /// > **`capture_state()` is what gets WRITTEN TO DISK. This is what gets
    /// > DRAWN ON SCREEN.**
    ///
    /// Replaces the eleven separate reads in `useEngineCore.ts`'s `syncState`,
    /// which build a single object and hand it to one `setState`. That is an
    /// ATOMIC CAPTURE (ADR-024): the eleven describe one document state and are
    /// consumed together. Converted individually behind the worker, React would
    /// render a snapshot that never existed — a width from before a resize
    /// beside an undo count from after, a layer list from one moment beside the
    /// active layer id from another. Nothing throws; the UI is just wrong, and
    /// it self-corrects on the next sync, which is what would make it a
    /// months-long intermittent rather than a bug report.
    ///
    /// Aggregation, not reimplementation — every field is the getter the JS
    /// called. `history_labels` and `layers_json` are handed over as the raw
    /// strings the JS already parses, deliberately: parsing them here would put
    /// a second definition of those formats in the engine.
    pub fn capture_ui_state(&self) -> UiStateCapture {
        UiStateCapture {
            has_source: self.has_source(),
            undo_count: self.undo_count() as u32,
            redo_count: self.redo_count() as u32,
            history_labels: self.history_labels(),
            zoom: self.get_zoom(),
            width: self.width(),
            height: self.height(),
            layers_json: self.get_layers(),
            active_layer_id: self.active_layer_id(),
            export_quality: self.export_quality(),
            branches_json: self.history_branches_json(),
            history_node: self.history_node(),
            edit_revision: self.edit_revision(),
        }
    }

    /// The layer stack and its canvas, atomically — with no pixels touched.
    ///
    /// Replaces two sequences in `lib/openraster/export.ts`:
    ///
    /// ```text
    ///   exportOra                 layer_count + width + height + get_layers
    ///   flattenAllLayersInPlace   active_layer_id + layer_count + get_layers
    /// ```
    ///
    /// The first builds one `stack.xml` describing one document; the second
    /// picks the layers to visit and the layer to restore afterwards. Both are
    /// atomic captures (ADR-024): read separately behind the worker, the
    /// `stack.xml` written into the `.ora` archive could state a canvas size
    /// from before a resize beside a layer list from after it — a corrupt file
    /// the user keeps on disk, with nothing thrown at the time.
    ///
    /// ⚠️ **This does NOT make `exportOra` atomic, and must not be read as
    /// having done so.** The file separates these reads from
    /// `get_layer_png(i)` and `export_png()` with a real `await
    /// import("jszip")`, and mutates the live document mid-export
    /// (`set_active_layer` + `flatten_text_annotations`). Both are pre-existing,
    /// both are triaged in ADR-024, and both remain open. Closing them needs a
    /// single capture that carries the layer PNGs too — a design decision about
    /// what the engine owns, not a conversion.
    ///
    /// See `LayerStackCapture` for why this is not `capture_ui_state()`.
    pub fn capture_layer_stack(&self) -> LayerStackCapture {
        LayerStackCapture {
            width: self.width(),
            height: self.height(),
            layer_count: self.layer_count() as u32,
            active_layer_id: self.active_layer_id(),
            layers_json: self.get_layers(),
        }
    }

    /// The pen path under a canvas-space point, atomically.
    ///
    /// Replaces `shape_annotation_at(x, y)` + `get_shape_annotations()` in
    /// `AppShell`'s `handlePenHitTest`, which is the HIT-TEST THEN LOOK UP
    /// shape (`docs/engine-worker-capture-sweep.md`): read 1 answers *which
    /// one*, read 2 returns *all of them*, and the id from the first indexes
    /// into the second. An id is only meaningful against the list it was drawn
    /// from. Behind the worker, a shape deleted between the two reads makes
    /// `find` return `undefined`, `handlePenHitTest` return `null`, and the
    /// click do nothing at all — no throw, no console error, the pen simply
    /// does not enter re-edit.
    ///
    /// **TOPMOST-THEN-CHECK, not find-a-bezier.** This deliberately calls
    /// `shape_annotation_at`, which returns the newest shape of ANY kind at the
    /// point, and only then asks whether that shape is a pen path. Filtering to
    /// kind 7 inside the hit-test loop would be a different function: it would
    /// reach THROUGH a rectangle lying over a pen path and re-edit the path
    /// underneath, where today the rectangle means "no pen path here". That is
    /// why this is not named `bezier_annotation_at` — the hit-test is not
    /// bezier-aware and must not become so as a side effect of this change.
    ///
    /// Aggregation, not reimplementation: the hit logic is `shape_annotation_at`
    /// itself, so there is no second copy of the padding and
    /// distance-to-segment rules to drift from the first. Only the by-id lookup
    /// is here, and it is the lookup the JS was doing.
    pub fn capture_pen_hit(&self, x: f64, y: f64) -> PenHit {
        /// `ShapeAnnotation::kind` for a cubic pen path. The crate carries no
        /// named constant for the kind codes — they are documented on the field
        /// and written as literals — so this is local rather than a new shared
        /// definition that would have exactly one user.
        const KIND_BEZIER: u8 = 7;
        const MISS: PenHit = PenHit {
            id: -1,
            points: Vec::new(),
        };

        let id = self.shape_annotation_at(x, y);
        // A fast path, not the guard. `shape_annotation_at` returns -1 or a real
        // id, so a -1 reaching the lookup below simply matches nothing and lands
        // on `_ => MISS` — which is why mutating this condition is an EQUIVALENT
        // mutant and no test can kill it. The `_` arm is the actual backstop.
        if id < 0 {
            return MISS;
        }
        let Some(layer) = self.active_layer() else {
            return MISS;
        };
        match layer.shape_annotations.iter().find(|s| s.id as i32 == id) {
            Some(s) if s.kind == KIND_BEZIER => PenHit {
                id,
                points: s.points.iter().flat_map(|&(px, py)| [px, py]).collect(),
            },
            _ => MISS,
        }
    }
}

#[cfg(test)]
mod branch_tests;

#[cfg(test)]
mod capture_tests {
    use crate::ImageHorseTool;

    fn solid(w: u32, h: u32, px: [u8; 4]) -> Vec<u8> {
        let mut v = vec![0u8; (w * h * 4) as usize];
        for c in v.chunks_exact_mut(4) {
            c.copy_from_slice(&px);
        }
        v
    }

    /// Minimal reader mirroring the JS decoder, so the test reads the frame the
    /// same way the consumer will rather than trusting the writer's own maths.
    pub(super) struct Read<'a> {
        b: &'a [u8],
        p: usize,
    }
    impl<'a> Read<'a> {
        fn u32(&mut self) -> u32 {
            let v = u32::from_le_bytes(self.b[self.p..self.p + 4].try_into().unwrap()); // allow: rust-panic
            self.p += 4;
            v
        }
        fn blob(&mut self) -> &'a [u8] {
            let n = self.u32() as usize;
            let s = &self.b[self.p..self.p + n];
            self.p += n;
            s
        }
        fn text(&mut self) -> String {
            String::from_utf8(self.blob().to_vec()).unwrap() // allow: rust-panic
        }
        fn f64(&mut self) -> f64 {
            let v = f64::from_le_bytes(self.b[self.p..self.p + 8].try_into().unwrap()); // allow: rust-panic
            self.p += 8;
            v
        }
        /// One layer's style out of the v4 MASK trailer: the mask slot (None
        /// for no mask) and the overlay.
        fn style(&mut self) -> Style4 {
            let mask = match self.u32() {
                super::NO_MASK => None,
                i => Some(i as usize),
            };
            let overlay = match self.u32() {
                0 => None,
                _ => Some((
                    self.u32() as u8,
                    self.u32() as u8,
                    self.u32() as u8,
                    self.f64(),
                )),
            };
            (mask, overlay)
        }
        fn peek(&self) -> u32 {
            u32::from_le_bytes(self.b[self.p..self.p + 4].try_into().unwrap()) // allow: rust-panic
        }
        /// The FRAM tail (v5): `[kind, x, y, w, h]` per document, None for
        /// one without a frame.
        fn frames(&mut self) -> Vec<Option<[u32; 5]>> {
            assert_eq!(self.u32(), super::FRAME_TAG, "the FRAM tail");
            (0..self.u32())
                .map(|_| match self.u32() {
                    0 => None,
                    kind => Some([kind, self.u32(), self.u32(), self.u32(), self.u32()]),
                })
                .collect()
        }
    }

    /// (mask slot, overlay (r, g, b, opacity)) as the MASK trailer has them.
    pub(super) type Style4 = (Option<usize>, Option<(u8, u8, u8, f64)>);

    #[test]
    fn capture_state_round_trips_every_field() {
        let mut t = ImageHorseTool::new(24, 16);
        t.load_image(&solid(24, 16, [10, 20, 30, 255]));
        t.set_export_quality(37);
        t.add_shape_annotation(
            0, 2.0, 2.0, 10.0, 10.0, "#ff0000", 2.0, 0, 1, "#ff0000", "#ff0000", 0, 0, 0,
        );

        t.push_compress_marker(63);
        assert!(t.undo());
        let blob = t.capture_state();
        let mut r = Read { b: &blob, p: 0 };

        assert_eq!(r.u32(), 0x49_48_43_53, "magic");
        assert_eq!(r.u32(), 5, "version");
        assert_eq!(r.u32(), t.width(), "canvas width");
        assert_eq!(r.u32(), t.height(), "canvas height");

        // The autosave encodes with `Fast` deflate, so the bytes differ from the
        // `Balanced` getters; the PICTURE must not. Compare decoded pixels.
        let same_pixels = |a: &[u8], b: &[u8], what: &str| {
            let (pa, wa, ha) = crate::codec::decode_png(a).unwrap(); // allow: rust-panic
            let (pb, wb, hb) = crate::codec::decode_png(b).unwrap(); // allow: rust-panic
            assert_eq!((wa, ha), (wb, hb), "{what}: size");
            assert!(pa == pb, "{what}: pixels must match the getter's");
        };
        let png = r.blob();
        same_pixels(png, &t.export_png(), "canvas PNG");
        assert_eq!(&png[..4], &[0x89, b'P', b'N', b'G'], "and be a real PNG");

        let undo = r.u32() as usize;
        assert_eq!(undo, t.undo_snapshot_count(), "undo count");
        for i in 0..undo {
            assert_eq!(r.text(), t.get_undo_snapshot_label(i));
            assert_eq!(r.blob(), &t.get_undo_snapshot_png(i)[..]);
            assert_eq!(r.text(), t.get_undo_snapshot_annotations(i));
        }

        let redo = r.u32() as usize;
        assert_eq!(redo, t.redo_snapshot_count(), "redo count");
        for i in 0..redo {
            assert_eq!(r.text(), t.get_redo_snapshot_label(i));
            assert_eq!(r.blob(), &t.get_redo_snapshot_png(i)[..]);
            assert_eq!(r.text(), t.get_redo_snapshot_annotations(i));
        }

        assert_eq!(r.text(), t.get_text_annotations(), "live text overlays");
        let shapes = r.text();
        assert_eq!(shapes, t.get_shape_annotations(), "live shape overlays");
        // The color is stored as numeric r/g/b, not the "#ff0000" that was
        // passed in — assert on what the serialiser actually emits rather than
        // on the input, or this passes for the wrong reason.
        assert_eq!(t.shape_annotation_count(), 1, "the shape was added");
        assert!(
            shapes.contains("\"r\":255") && shapes.contains("\"g\":0"),
            "the added shape must be in the captured JSON, got: {shapes}"
        );

        assert_eq!(r.text(), t.get_layers(), "layer metadata JSON");
        let layers = r.u32() as usize;
        assert_eq!(layers, t.layer_count(), "layer count");
        for i in 0..layers {
            same_pixels(r.blob(), &t.get_layer_png(i), "layer PNG");
            assert_eq!(r.text(), t.get_layer_text_annotations(i));
            assert_eq!(r.text(), t.get_layer_shape_annotations(i));
        }

        assert_eq!(r.u32(), t.active_layer_id(), "active layer id");
        assert_eq!(r.u32(), 37, "current quality");
        for _ in 0..undo {
            assert_eq!(r.u32(), 37, "undo quality");
        }
        for _ in 0..redo {
            assert_eq!(r.u32(), 63, "redo quality");
        }
        // v3: the STEP trailer (ADR-112), checked in depth by the tests below.
        let pool = r.u32();
        for _ in 0..pool {
            if r.u32() == super::POOL_BYTES {
                r.blob();
            } else {
                r.u32();
            }
        }
        for _ in 0..undo + redo {
            for _ in 0..r.u32() {
                r.u32();
                r.text();
                r.u32();
                r.p += 8;
                r.u32();
                r.text();
                r.text();
            }
            r.u32();
        }
        // v4: the MASK trailer, checked in depth by the mask tests below.
        assert_eq!(r.u32(), 0, "no layer has a mask");
        assert_eq!(r.u32() as usize, layers, "a style per live layer");
        for _ in 0..layers {
            assert_eq!(r.style(), (None, None), "live layer: no mask, no overlay");
        }
        for _ in 0..undo + redo {
            for _ in 0..r.u32() {
                assert_eq!(r.style(), (None, None), "step layer: no mask, no overlay");
            }
        }
        // v5: the FRAM tail. This document was never told where a file sits.
        assert_eq!(r.frames(), vec![None; 1 + undo + redo]);
        assert_eq!(
            r.p,
            blob.len(),
            "frame must be fully consumed — no trailing bytes"
        );
    }

    /// A snapshot is encoded once. The first capture fills each snapshot's PNG
    /// cache; the second reuses it and produces the identical frame. Before the
    /// cache, every save re-encoded the whole undo stack and got slower with
    /// each edit (1.0 s after one paste, 4.1 s after five, 10-14-2026).
    #[test]
    fn capture_state_encodes_each_snapshot_once() {
        let mut t = ImageHorseTool::new(24, 16);
        t.load_image(&solid(24, 16, [10, 20, 30, 255]));
        t.add_layer("a");
        t.add_layer("b");
        assert!(t.undo_snapshot_count() >= 2, "the adds took snapshots");
        assert!(
            t.hist.undo_stack.iter().all(|s| s.png.get().is_none()),
            "nothing is encoded before a save"
        );
        let first = t.capture_state();
        assert!(
            t.hist.undo_stack.iter().all(|s| s.png.get().is_some()),
            "a save leaves every snapshot's PNG cached"
        );
        assert_eq!(
            first,
            t.capture_state(),
            "the cached save is byte-identical"
        );
    }

    // ── v3, the STEP trailer (ADR-112) ──────────────────────────────────

    /// One step layer as the trailer carries it, its PNG already resolved.
    #[derive(Debug, Clone)]
    pub(super) struct StepLayer {
        pub(super) id: u32,
        pub(super) name: String,
        pub(super) visible: bool,
        pub(super) opacity: f64,
        /// The pool slot it named, or `None` for "this step's composite".
        pub(super) slot: Option<usize>,
        pub(super) png: Vec<u8>,
        pub(super) texts: String,
        pub(super) shapes: String,
    }

    /// One undo or redo step out of a v3 frame. Every field is read so the
    /// frame is walked the way `decodeCapture` walks it, asserted on or not.
    #[derive(Debug, Clone)]
    #[allow(dead_code)]
    pub(super) struct Step {
        pub(super) label: String,
        pub(super) composite: Vec<u8>,
        pub(super) texts: String,
        pub(super) layers: Vec<StepLayer>,
        pub(super) active_id: u32,
        /// Each layer's mask and overlay, out of the v4 MASK trailer.
        pub(super) styles: Vec<Style4>,
    }

    /// The whole frame, read the way `decodeCapture` reads it.
    pub(super) struct Frame3 {
        /// The live document's composite PNG (the record's `canvasPng`):
        /// read by the op-log resume tests, which need `tiles`.
        #[cfg_attr(not(feature = "tiles"), allow(dead_code))]
        pub(super) canvas: Vec<u8>,
        pub(super) undo: Vec<Step>,
        pub(super) redo: Vec<Step>,
        pub(super) live_layer_pngs: Vec<Vec<u8>>,
        pub(super) pool: Vec<(u32, Vec<u8>)>,
        /// The MASK trailer's list, each PNG and its decoded gray bytes.
        pub(super) masks: Vec<(Vec<u8>, Vec<u8>)>,
        pub(super) live_styles: Vec<Style4>,
        /// The BRCH tail (ADR-113): absent, so empty, with forks off.
        pub(super) branches: Vec<BranchRead>,
        /// Where the BRCH tail starts: the frame's length when there is none.
        pub(super) tail_at: usize,
        /// Where BRCH ends and the FRAM tail starts.
        pub(super) tail_end: usize,
        /// The FRAM tail: live, undo steps, redo steps, branch steps.
        pub(super) frames: Vec<Option<[u32; 5]>>,
    }

    /// One branch out of the BRCH tail, its steps read like undo steps.
    #[derive(Debug, Clone)]
    pub(super) struct BranchRead {
        pub(super) label: String,
        pub(super) fork_kind: u32,
        pub(super) fork_index: u32,
        pub(super) steps: Vec<Step>,
        /// Each step's composite as an index into the frame's composites
        /// (every undo then redo step's, then each new one in order).
        pub(super) composite_slots: Vec<usize>,
    }

    pub(super) fn read_frame(blob: &[u8]) -> Frame3 {
        let mut r = Read { b: blob, p: 0 };
        assert_eq!(r.u32(), 0x49_48_43_53);
        assert_eq!(r.u32(), 5, "a v5 frame");
        r.u32();
        r.u32();
        let canvas = r.blob().to_vec();
        let mut stacks: Vec<Vec<Step>> = Vec::new();
        for _ in 0..2 {
            let mut v = Vec::new();
            for _ in 0..r.u32() {
                v.push(Step {
                    label: r.text(),
                    composite: r.blob().to_vec(),
                    texts: r.text(),
                    layers: Vec::new(),
                    active_id: 0,
                    styles: Vec::new(),
                });
            }
            stacks.push(v);
        }
        r.text();
        r.text();
        r.text();
        let mut live_layer_pngs = Vec::new();
        for _ in 0..r.u32() {
            live_layer_pngs.push(r.blob().to_vec());
            r.text();
            r.text();
        }
        r.u32();
        r.u32();
        let steps = stacks[0].len() + stacks[1].len();
        r.p += 4 * steps;
        let mut pool = Vec::new();
        for _ in 0..r.u32() {
            let kind = r.u32();
            if kind == super::POOL_BYTES {
                pool.push((kind, r.blob().to_vec()));
            } else {
                let i = r.u32() as usize;
                pool.push((kind, live_layer_pngs[i].clone()));
            }
        }
        for step in stacks.iter_mut().flatten() {
            for _ in 0..r.u32() {
                let id = r.u32();
                let name = r.text();
                let visible = r.u32() != 0;
                let opacity = f64::from_le_bytes(r.b[r.p..r.p + 8].try_into().unwrap()); // allow: rust-panic
                r.p += 8;
                let png_ref = r.u32();
                let (slot, png) = if png_ref == super::SAME_AS_COMPOSITE {
                    (None, step.composite.clone())
                } else {
                    (Some(png_ref as usize), pool[png_ref as usize].1.clone())
                };
                step.layers.push(StepLayer {
                    id,
                    name,
                    visible,
                    opacity,
                    slot,
                    png,
                    texts: r.text(),
                    shapes: r.text(),
                });
            }
            step.active_id = r.u32();
        }
        let mut masks = Vec::new();
        for _ in 0..r.u32() {
            let png = r.blob().to_vec();
            let gray = rgba(&png).chunks_exact(4).map(|p| p[0]).collect();
            masks.push((png, gray));
        }
        assert_eq!(
            r.u32() as usize,
            live_layer_pngs.len(),
            "a style per live layer"
        );
        let live_styles = (0..live_layer_pngs.len()).map(|_| r.style()).collect();
        for step in stacks.iter_mut().flatten() {
            for _ in 0..r.u32() {
                let s = r.style();
                step.styles.push(s);
            }
            assert_eq!(
                step.styles.len(),
                step.layers.len(),
                "a style per step layer"
            );
        }
        // ── The BRCH tail (ADR-113): only with forks on and branches held.
        let tail_at = r.p;
        let mut branches = Vec::new();
        if r.peek() == super::branches::BRANCH_TAG {
            r.u32();
            for _ in 0..r.u32() {
                let kind = r.u32();
                if kind == super::POOL_BYTES {
                    pool.push((kind, r.blob().to_vec()));
                } else {
                    let i = r.u32() as usize;
                    pool.push((kind, live_layer_pngs[i].clone()));
                }
            }
            for _ in 0..r.u32() {
                let png = r.blob().to_vec();
                let gray = rgba(&png).chunks_exact(4).map(|p| p[0]).collect();
                masks.push((png, gray));
            }
            // The canvas, then every undo and redo step's: what a branch
            // step's composite index counts through.
            let mut composites: Vec<Vec<u8>> = std::iter::once(canvas.clone())
                .chain(stacks.iter().flatten().map(|s| s.composite.clone()))
                .collect();
            for _ in 0..r.u32() {
                let label = r.text();
                let fork_kind = r.u32();
                let fork_index = r.u32();
                let mut steps = Vec::new();
                let mut composite_slots = Vec::new();
                for _ in 0..r.u32() {
                    let step_label = r.text();
                    let slot = match r.u32() {
                        super::branches::NEW_COMPOSITE => {
                            composites.push(r.blob().to_vec());
                            composites.len() - 1
                        }
                        i => i as usize,
                    };
                    let mut step = Step {
                        label: step_label,
                        composite: composites[slot].clone(),
                        texts: r.text(),
                        layers: Vec::new(),
                        active_id: 0,
                        styles: Vec::new(),
                    };
                    r.u32(); // export quality
                    for _ in 0..r.u32() {
                        let id = r.u32();
                        let name = r.text();
                        let visible = r.u32() != 0;
                        let opacity = r.f64();
                        let png_ref = r.u32();
                        let (slot, png) = if png_ref == super::SAME_AS_COMPOSITE {
                            (None, step.composite.clone())
                        } else {
                            (Some(png_ref as usize), pool[png_ref as usize].1.clone())
                        };
                        step.layers.push(StepLayer {
                            id,
                            name,
                            visible,
                            opacity,
                            slot,
                            png,
                            texts: r.text(),
                            shapes: r.text(),
                        });
                        step.styles.push(r.style());
                    }
                    step.active_id = r.u32();
                    steps.push(step);
                    composite_slots.push(slot);
                }
                branches.push(BranchRead {
                    label,
                    fork_kind,
                    fork_index,
                    steps,
                    composite_slots,
                });
            }
        }
        let tail_end = r.p;
        let frames = r.frames();
        assert_eq!(r.p, blob.len(), "v5 frame fully consumed");
        let redo = stacks.pop().unwrap(); // allow: rust-panic
        let undo = stacks.pop().unwrap(); // allow: rust-panic
        Frame3 {
            canvas,
            undo,
            redo,
            live_layer_pngs,
            pool,
            masks,
            live_styles,
            branches,
            tail_at,
            tail_end,
            frames,
        }
    }

    pub(super) fn rgba(png: &[u8]) -> Vec<u8> {
        crate::codec::decode_png(png).unwrap().0 // allow: rust-panic
    }

    /// Red on master (v2 has no step layers): each step carries its shapes,
    /// its texts with their ids, and its RAW pixels, not the composite.
    #[test]
    fn capture_v3_steps_keep_their_shapes_texts_and_raw_pixels() {
        let mut t = ImageHorseTool::new(40, 30);
        t.load_image(&solid(40, 30, [10, 20, 30, 255]));
        t.add_shape_annotation(
            0, 2.0, 2.0, 12.0, 12.0, "#ff0000", 2.0, 0, 1, "#ff0000", "#ff0000", 0, 0, 0,
        );
        let text = t.add_text_annotation(
            "Hi", 12.0, 0, 0, 0, true, 3, 3, 0.0, 0, 0, 0, 0, 0, 0, 0, 0, "",
        );
        t.add_shape_annotation(
            1, 20.0, 5.0, 30.0, 15.0, "#00ff00", 2.0, 0, 1, "#00ff00", "#00ff00", 0, 0, 0,
        );
        // Undo stack now: [empty, rect, rect+text]; live: rect+text+circle.
        let f = read_frame(&t.capture_state());
        assert_eq!(f.undo.len(), t.undo_snapshot_count());
        let last = f.undo.last().unwrap(); // allow: rust-panic
        assert_eq!(last.layers.len(), 1);
        let l = &last.layers[0];
        assert_eq!(
            l.shapes,
            t.hist
                .undo_stack
                .back()
                .map(|s| crate::annotations::shapes_to_json(&s.layers[0].shape_annotations))
                .unwrap()
        ); // allow: rust-panic
        assert!(
            l.shapes.contains("\"kind\":0"),
            "the rect is in the step: {}",
            l.shapes
        );
        assert!(
            l.texts.contains(&format!("\"id\":{text}")),
            "the text keeps its id: {}",
            l.texts
        );
        assert_eq!(
            (l.id, l.name.as_str(), l.visible, l.opacity),
            (1, "Background", true, 1.0)
        );
        assert_eq!(last.active_id, 1);
        // Raw pixels: the photo with NO shape or text ink, unlike the composite.
        assert_eq!(
            rgba(&l.png),
            solid(40, 30, [10, 20, 30, 255]),
            "the layer's own pixels"
        );
        assert_ne!(
            rgba(&last.composite),
            rgba(&l.png),
            "the composite has the ink"
        );
        // The first step (no overlays) is its own composite: not sent twice.
        assert!(
            f.undo[0].layers[0].slot.is_none(),
            "no overlays: the composite stands in"
        );
    }

    /// The same pixels are sent once however many steps hold them, and pixels
    /// the live stack already carries are named, not copied.
    #[test]
    fn capture_v3_pools_step_pixels() {
        let mut t = ImageHorseTool::new(40, 30);
        t.load_image(&solid(40, 30, [10, 20, 30, 255]));
        for i in 0..4 {
            let x = 2.0 + 8.0 * i as f64;
            t.add_shape_annotation(
                0,
                x,
                2.0,
                x + 6.0,
                8.0,
                "#ff0000",
                2.0,
                0,
                1,
                "#ff0000",
                "#ff0000",
                0,
                0,
                0,
            );
        }
        let f = read_frame(&t.capture_state());
        let slots: Vec<_> = f.undo.iter().skip(1).map(|s| s.layers[0].slot).collect();
        assert!(
            slots.iter().all(|s| *s == slots[0] && s.is_some()),
            "one slot for 3 steps: {slots:?}"
        );
        assert_eq!(f.pool.len(), 1);
        assert_eq!(
            f.pool[0].0,
            super::POOL_LIVE_LAYER,
            "the live layer has these pixels already"
        );
        assert_eq!(rgba(&f.pool[0].1), rgba(&f.live_layer_pngs[0]));

        // Pixels the live stack no longer has go as bytes, and a second save
        // that changed nothing writes the identical frame from the kept PNGs.
        // A left-to-right ramp, so the flip below really changes the pixels.
        let mut ramp = solid(40, 30, [10, 20, 30, 255]);
        for (i, p) in ramp.chunks_exact_mut(4).enumerate() {
            p[0] = ((i % 40) * 6) as u8;
        }
        let mut t = ImageHorseTool::new(40, 30);
        t.load_image(&ramp);
        t.add_shape_annotation(
            0, 2.0, 2.0, 8.0, 8.0, "#ff0000", 2.0, 0, 1, "#ff0000", "#ff0000", 0, 0, 0,
        );
        t.add_shape_annotation(
            0, 12.0, 2.0, 18.0, 8.0, "#ff0000", 2.0, 0, 1, "#ff0000", "#ff0000", 0, 0, 0,
        );
        t.flip_horizontal();
        let f = read_frame(&t.capture_state());
        assert_eq!(
            f.pool.len(),
            1,
            "both shape steps hold the unflipped pixels: one PNG"
        );
        assert_eq!(
            f.pool[0].0,
            super::POOL_BYTES,
            "the live layer is flipped now, so the bytes go"
        );
        assert_eq!(rgba(&f.pool[0].1), ramp);
        let first = t.capture_state();
        assert_eq!(
            first,
            t.capture_state(),
            "a second save reuses every step PNG"
        );
    }

    /// The tool state after an op-log RESUME, made without the round trip:
    /// the edits are recorded in the log, then the snapshot stacks are emptied
    /// exactly as `oplog_restore` empties them.
    #[cfg(feature = "tiles")]
    fn resumed(w: u32, h: u32) -> (ImageHorseTool, Frame3) {
        let mut t = ImageHorseTool::new(w, h);
        let mut px = solid(w, h, [200, 180, 160, 255]);
        for (i, p) in px.chunks_exact_mut(4).enumerate() {
            p[0] = (i % 251) as u8;
        }
        t.load_image(&px);
        t.set_oplog_undo(true);
        t.add_shape_annotation(
            0, 4.0, 4.0, 20.0, 20.0, "#ff0000", 2.0, 0, 1, "#ff0000", "#ff0000", 0, 0, 0,
        );
        t.recomposite();
        t.add_text_annotation(
            "Crack", 12.0, 0, 0, 0, true, 30, 6, 0.0, 0, 0, 0, 0, 0, 0, 0, 0, "",
        );
        t.recomposite();
        t.paint_down(5.0, 30.0, 6.0, "#0000ff", 1.0, 0.9, "off");
        t.paint_move(40.0, 30.0);
        t.paint_up();
        t.recomposite();
        t.add_shape_annotation(
            4, 30.0, 20.0, 50.0, 35.0, "#00ff00", 3.0, 1, 1, "#00ff00", "#00ff00", 0, 0, 0,
        );
        t.recomposite();
        assert!(!t.oplog_is_broken(), "every edit was recorded");
        assert_eq!(t.undo_snapshot_count(), 4);
        let before = read_frame(&t.capture_state());
        t.hist.clear();
        (t, before)
    }

    /// Red on master: after an op-log resume the next save wrote no undo at
    /// all (qc-1113 Q2d/Q2e). Rebuilt from the log, the steps are the ones
    /// the snapshots held before the resume: same pixels, same objects.
    #[cfg(feature = "tiles")]
    #[test]
    fn capture_after_an_oplog_resume_rebuilds_the_undo_steps_from_the_log() {
        let (t, before) = resumed(64, 48);
        assert_eq!(t.undo_snapshot_count(), 0, "resumed: the stacks are empty");
        assert_eq!(t.undo_count(), 4, "and the log has the history");
        assert_eq!(t.build_log_steps(u32::MAX), 0, "the idle build ran");
        let after = read_frame(&t.capture_state());
        assert_eq!(after.undo.len(), 4, "the save carries the log's four steps");
        for (i, (a, b)) in after.undo.iter().zip(&before.undo).enumerate() {
            assert_eq!(
                rgba(&a.composite),
                rgba(&b.composite),
                "step {i}: same picture"
            );
            assert_eq!(a.layers.len(), b.layers.len(), "step {i}: layer count");
            for (la, lb) in a.layers.iter().zip(&b.layers) {
                assert_eq!(la.shapes, lb.shapes, "step {i}: same shapes");
                assert_eq!(la.texts, lb.texts, "step {i}: same texts, same ids");
                assert_eq!(rgba(&la.png), rgba(&lb.png), "step {i}: same raw pixels");
                assert_eq!((la.id, &la.name), (lb.id, &lb.name), "step {i}: same layer");
            }
        }
        assert!(after.redo.is_empty());
    }

    /// After a resume with the cursor rewound, the redo past it is rebuilt too,
    /// in the redo stack's order (farthest first).
    #[cfg(feature = "tiles")]
    #[test]
    fn capture_after_an_oplog_resume_rebuilds_redo_past_the_cursor() {
        let (mut t, before) = resumed(64, 48);
        assert!(t.undo() && t.undo(), "two undos walk the log");
        assert_eq!(t.build_log_steps(u32::MAX), 0);
        let f = read_frame(&t.capture_state());
        assert_eq!((f.undo.len(), f.redo.len()), (2, 2));
        // redo[1] is the next redo: the state after gesture 3, which is the
        // state before gesture 4 — undo step 3 of the un-rewound save.
        assert_eq!(rgba(&f.redo[1].composite), rgba(&before.undo[3].composite));
        assert_eq!(f.redo[1].layers[0].shapes, before.undo[3].layers[0].shapes);
    }

    /// The rebuilt steps share the undo budget: with room for two, the two
    /// NEWEST are kept and the oldest go first.
    #[cfg(feature = "tiles")]
    #[test]
    fn rebuilt_steps_respect_the_undo_budget_oldest_first_out() {
        let (mut t, before) = resumed(64, 48);
        t.hist.max_bytes = 64 * 48 * 4 * 2;
        assert_eq!(t.build_log_steps(u32::MAX), 0);
        let f = read_frame(&t.capture_state());
        assert_eq!(f.undo.len(), 2, "two steps fit");
        assert_eq!(
            rgba(&f.undo[0].composite),
            rgba(&before.undo[2].composite),
            "the oldest went"
        );
        assert_eq!(rgba(&f.undo[1].composite), rgba(&before.undo[3].composite));
        // And the step cap.
        t.hist.max_bytes = usize::MAX;
        t.hist.max_history = 3;
        assert_eq!(t.build_log_steps(u32::MAX), 0);
        assert_eq!(read_frame(&t.capture_state()).undo.len(), 3);
    }

    /// A rebuilt step is built once: the second save after a resume writes
    /// the identical frame from the cache.
    #[cfg(feature = "tiles")]
    #[test]
    fn rebuilt_steps_are_cached_between_saves() {
        let (t, _) = resumed(64, 48);
        assert_eq!(t.build_log_steps(u32::MAX), 0);
        let first = t.capture_state();
        assert_eq!(t.log_steps.borrow().len(), 4);
        let ptr = t.log_steps.borrow()[0].composite_png.as_ptr();
        assert_eq!(first, t.capture_state());
        assert_eq!(
            t.log_steps.borrow()[0].composite_png.as_ptr(),
            ptr,
            "not rebuilt"
        );
    }

    /// 11-29 (feat/243-cost, 2b). Red on A′: the first save after an op-log
    /// resume rebuilt every step from the log on the save path (4.8 s at
    /// 2078², night log 11-28). A save no longer builds: until the idle build
    /// has finished, it writes what v9.84 wrote after a resume, no undo.
    #[cfg(feature = "tiles")]
    #[test]
    fn a_save_right_after_an_oplog_resume_rebuilds_nothing() {
        let (t, _) = resumed(64, 48);
        let f = read_frame(&t.capture_state());
        assert_eq!(t.log_steps_built.get(), 0, "the save rebuilt no step");
        assert!(
            f.undo.is_empty() && f.redo.is_empty(),
            "v9.84's save after a resume: no undo"
        );
        assert_eq!(
            t.log_steps_pending(),
            4,
            "the four steps wait for the idle build"
        );
    }

    /// The idle build runs in chunks, each a short engine call, and the save
    /// after the last chunk carries every step: the same steps the snapshots
    /// held before the resume.
    #[cfg(feature = "tiles")]
    #[test]
    fn the_idle_build_runs_in_chunks_then_a_save_carries_every_step() {
        let (t, before) = resumed(64, 48);
        assert_eq!(t.build_log_steps(1), 3, "one built, three to go");
        assert_eq!(t.build_log_steps(2), 1);
        assert!(
            read_frame(&t.capture_state()).undo.is_empty(),
            "not finished: no steps yet"
        );
        assert_eq!(t.build_log_steps(10), 0, "finished");
        assert_eq!(t.log_steps_built.get(), 4, "each step built once");
        let f = read_frame(&t.capture_state());
        assert_eq!(f.undo.len(), 4);
        for (i, (a, b)) in f.undo.iter().zip(&before.undo).enumerate() {
            assert_eq!(rgba(&a.composite), rgba(&b.composite), "step {i}");
            assert_eq!(a.layers[0].shapes, b.layers[0].shapes, "step {i}");
            assert_eq!(rgba(&a.layers[0].png), rgba(&b.layers[0].png), "step {i}");
        }
    }

    /// A save between two chunks prunes the step PNGs to what it wrote, and
    /// it wrote none: the steps already built must keep theirs, or the next
    /// chunk would build them again.
    #[cfg(feature = "tiles")]
    #[test]
    fn a_save_mid_build_keeps_the_steps_already_built() {
        let (t, _) = resumed(64, 48);
        assert_eq!(t.build_log_steps(3), 1);
        t.capture_state();
        assert_eq!(t.build_log_steps(10), 0);
        assert_eq!(t.log_steps_built.get(), 4, "the save cost no rebuild");
        let f = read_frame(&t.capture_state());
        assert_eq!(f.undo.len(), 4);
        assert_eq!(t.log_steps_built.get(), 4, "nor did the save after");
    }

    /// An edit between two chunks of the idle build: the build carries on
    /// from where its replay stopped, and the steps it finishes are still the
    /// pre-resume steps, with the new edit's own snapshot after them.
    #[cfg(feature = "tiles")]
    #[test]
    fn an_edit_mid_build_leaves_the_rebuilt_steps_right() {
        let (mut t, before) = resumed(64, 48);
        assert_eq!(t.build_log_steps(2), 2);
        t.add_shape_annotation(
            0, 40.0, 30.0, 60.0, 44.0, "#123456", 2.0, 0, 1, "#123456", "#123456", 0, 0, 0,
        );
        t.recomposite();
        assert_eq!(t.build_log_steps(10), 0);
        assert_eq!(t.log_steps_built.get(), 4, "nothing built twice");
        let f = read_frame(&t.capture_state());
        assert_eq!(f.undo.len(), 5, "four from the log, one snapshot");
        for (i, (a, b)) in f.undo.iter().zip(&before.undo).enumerate() {
            assert_eq!(rgba(&a.composite), rgba(&b.composite), "step {i}");
            assert_eq!(a.layers[0].shapes, b.layers[0].shapes, "step {i}");
        }
    }

    /// #527 review: a rebuilt step is cached by log id, generation and
    /// position, and a Canvas change moves none of them. The step built
    /// before the change, and the ones the paused replay builds after it,
    /// must all carry the log's current Canvas, or the next save writes the
    /// old opacity into undo.
    #[cfg(feature = "tiles")]
    #[test]
    fn a_canvas_change_mid_build_reaches_every_rebuilt_step() {
        let mut t = ImageHorseTool::new(40, 30);
        t.load_image_artboard(
            &solid(20, 15, [200, 100, 50, 255]),
            20,
            15,
            5,
            8,
            9,
            10,
            255,
        );
        t.set_oplog_undo(true);
        for x in [4.0, 12.0, 20.0] {
            t.add_shape_annotation(
                0,
                x,
                4.0,
                x + 6.0,
                10.0,
                "#ff0000",
                2.0,
                0,
                1,
                "#ff0000",
                "#ff0000",
                0,
                0,
                0,
            );
            t.recomposite();
        }
        assert!(!t.oplog_is_broken(), "every edit was recorded");
        t.hist.clear();
        assert_eq!(t.build_log_steps(1), 2, "one built, two to go");
        let canvas = t.layers[t.canvas_idx().unwrap()].id; // allow: rust-panic
        assert!(t.set_layer_opacity(canvas, 0.25));
        t.recomposite();
        assert_eq!(t.build_log_steps(u32::MAX), 0);
        let f = read_frame(&t.capture_state());
        assert!(f.undo.len() >= 3, "the three logged steps are there");
        for (i, s) in f.undo.iter().take(3).enumerate() {
            assert_eq!(s.layers[0].opacity, 0.25, "step {i}'s Canvas opacity");
        }
    }

    /// #527 review: a snapshot restore installs layers with the ids they were
    /// saved with. A rebuilt restore starts the layer id counter again for
    /// each step (`begin_layer_restore_keep_history`), so undo to a step with
    /// more layers than the live stack must still leave the counter above
    /// every id it brought back.
    #[test]
    fn undo_to_a_step_with_more_layers_never_reissues_a_layer_id() {
        let mut t = ImageHorseTool::new(8, 8);
        t.load_image(&solid(8, 8, [1, 2, 3, 255]));
        t.add_layer("a");
        t.add_layer("b");
        t.add_layer("c");
        let four = t.make_snapshot("four layers");
        // The live document as a rebuilt restore leaves it: one layer, the
        // counter just past it.
        t.begin_layer_restore_keep_history();
        t.push_restored_layer(solid(8, 8, [1, 2, 3, 255]), 8, 8, "Background", true, 1.0);
        t.restore_snapshot(four);
        t.add_layer("d");
        let mut ids: Vec<u32> = t.layers.iter().map(|l| l.id).collect();
        let n = ids.len();
        ids.sort_unstable();
        ids.dedup();
        assert_eq!(ids.len(), n, "every layer id is unique");
    }

    /// The canvas PNG and every layer PNG out of a frame, in order.
    fn frame_pngs(blob: &[u8]) -> (Vec<u8>, Vec<Vec<u8>>) {
        let mut r = Read { b: blob, p: 16 };
        let canvas = r.blob().to_vec();
        for _ in 0..2 {
            for _ in 0..r.u32() {
                r.text();
                r.blob();
                r.text();
            }
        }
        r.text(); // live text
        r.text(); // live shapes
        r.text(); // layer JSON
        let layers = (0..r.u32())
            .map(|_| {
                let png = r.blob().to_vec();
                r.text();
                r.text();
                png
            })
            .collect();
        (canvas, layers)
    }

    fn pixels(png: &[u8]) -> Vec<u8> {
        crate::codec::decode_png(png).unwrap().0 // allow: rust-panic
    }

    /// The safety half of the save cache: a layer whose pixels changed is
    /// re-encoded even when the write went straight into the buffer, past
    /// every setter — the case a dirty flag would miss and save stale.
    #[test]
    fn a_changed_layer_is_never_saved_from_the_cache() {
        let mut t = ImageHorseTool::new(24, 16);
        t.load_image(&solid(24, 16, [10, 20, 30, 255]));
        t.add_layer("top");
        t.capture_state();
        t.layers[1].buf.data[5 * 4] = 200; // one byte, written behind the engine's back
        let (canvas, layers) = frame_pngs(&t.capture_state());
        assert_eq!(
            pixels(&layers[1]),
            t.layers[1].buf.data,
            "the new pixels, not the cached ones"
        );
        assert_eq!(
            pixels(&layers[0]),
            t.layers[0].buf.data,
            "the untouched layer still right"
        );
        assert_eq!(
            pixels(&canvas),
            t.get_image_data(),
            "and the canvas follows"
        );
    }

    /// The speed half: an unchanged layer's PNG is the SAME allocation the
    /// last save made, moved over rather than encoded again.
    #[test]
    fn an_unchanged_layer_reuses_its_png() {
        let mut t = ImageHorseTool::new(24, 16);
        t.load_image(&solid(24, 16, [10, 20, 30, 255]));
        t.add_layer("top");
        let id = Some(t.layers[0].id);
        let first = t.capture_state();
        let ptr = t.save_pngs.borrow().get(id).map(<[u8]>::as_ptr);
        t.set_layer_opacity(t.layers[1].id, 0.5); // a property, not pixels
        let second = t.capture_state();
        assert_eq!(
            t.save_pngs.borrow().get(id).map(<[u8]>::as_ptr),
            ptr,
            "moved, not re-encoded"
        );
        assert_eq!(
            frame_pngs(&first).1,
            frame_pngs(&second).1,
            "same layer bytes"
        );
    }

    /// Only what a save used is kept, so a deleted layer's PNG is freed.
    #[test]
    fn a_deleted_layer_leaves_the_cache() {
        let mut t = ImageHorseTool::new(24, 16);
        t.load_image(&solid(24, 16, [10, 20, 30, 255]));
        t.add_layer("gone");
        let gone = t.layers[1].id;
        t.capture_state();
        assert!(t.save_pngs.borrow().get(Some(gone)).is_some());
        assert!(t.remove_layer(gone));
        t.capture_state();
        assert!(t.save_pngs.borrow().get(Some(gone)).is_none());
        assert_eq!(
            t.save_pngs.borrow().0.len(),
            t.layer_count() + 1,
            "layers + canvas"
        );
    }

    /// Any one changed byte changes the print — every position, including the
    /// tail that does not fill a whole 8-byte word.
    #[test]
    fn every_single_byte_change_changes_the_print() {
        let base = crate::ImageBuffer {
            width: 3,
            height: 3,
            data: (0..36).collect(),
        };
        let print = super::PixelPrint::of(&base);
        for i in 0..base.data.len() {
            for flip in [1u8, 0x80, 0xff] {
                let mut b = crate::ImageBuffer {
                    width: 3,
                    height: 3,
                    data: base.data.clone(),
                };
                b.data[i] ^= flip;
                assert_ne!(super::PixelPrint::of(&b), print, "byte {i} ^ {flip:#x}");
            }
        }
        let wider = crate::ImageBuffer {
            width: 9,
            height: 1,
            data: base.data.clone(),
        };
        assert_ne!(
            super::PixelPrint::of(&wider),
            print,
            "same bytes, other shape"
        );
    }

    /// Editing a stored snapshot (a session restore adds its text) clears the
    /// cache, so the next save draws the text instead of the stale picture.
    #[test]
    fn editing_a_stored_snapshot_clears_its_png() {
        let mut t = ImageHorseTool::new(64, 32);
        t.load_image(&solid(64, 32, [10, 20, 30, 255]));
        t.add_layer("a");
        let before = t.get_undo_snapshot_png(0);
        assert!(
            t.hist.undo_stack[0].png.get().is_some(),
            "cached by the read"
        );
        t.set_text_restore_target(1, 0);
        assert_ne!(
            t.restore_text_annotation(
                "Hi",
                20.0,
                255,
                255,
                255,
                true,
                4,
                4,
                0.0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                false,
                false,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                "",
                0,
                0,
                &[],
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0,
                0, // no box border (v17)
                None,
            ),
            0
        );
        assert!(
            t.hist.undo_stack[0].png.get().is_none(),
            "the edit cleared it"
        );
        assert_ne!(
            before,
            t.get_undo_snapshot_png(0),
            "the text is in the new PNG"
        );
    }

    /// The point of the whole exercise: one call, and the engine cannot change
    /// under it. Guards against someone later "optimizing" this into helpers
    /// that take `&mut self`, which would reopen the interleaving hole.
    #[test]
    fn capture_state_does_not_mutate_the_document() {
        let mut t = ImageHorseTool::new(20, 20);
        t.load_image(&solid(20, 20, [7, 7, 7, 255]));
        let before = t.get_image_data();
        let undo_before = t.undo_snapshot_count();
        let hist_before = t.history_labels();

        let a = t.capture_state();
        let b = t.capture_state();

        assert_eq!(
            t.get_image_data(),
            before,
            "pixels changed during a capture"
        );
        assert_eq!(
            t.undo_snapshot_count(),
            undo_before,
            "history grew during a capture"
        );
        assert_eq!(t.history_labels(), hist_before, "history labels changed");
        assert_eq!(
            a, b,
            "two captures of an unchanged document must be identical"
        );
    }

    #[test]
    fn capture_composite_matches_the_three_getters_it_replaces() {
        let mut t = ImageHorseTool::new(24, 16);
        t.load_image(&solid(24, 16, [10, 20, 30, 255]));

        let cap = t.capture_composite();
        assert_eq!(cap.width, t.width(), "width must match the getter");
        assert_eq!(cap.height, t.height(), "height must match the getter");
        assert_eq!(cap.rgba, t.get_image_data(), "pixels must match the getter");
    }

    #[test]
    fn capture_thumbnail_matches_the_three_getters_it_replaces() {
        let mut t = ImageHorseTool::new(64, 32);
        t.load_image(&solid(64, 32, [1, 2, 3, 255]));

        let cap = t.capture_thumbnail(16);
        assert_eq!(cap.width, t.thumbnail_width(16), "thumb width");
        assert_eq!(cap.height, t.thumbnail_height(16), "thumb height");
        assert_eq!(cap.rgba, t.thumbnail_data(16), "thumb pixels");
        // The scale actually happened — otherwise this passes on a no-op.
        assert!(cap.width < 64, "64px wide capped at 16 should shrink");
    }

    /// The invariant the split reads cannot offer: the buffer is always the
    /// right length for the dimensions it arrives with. This is the assertion
    /// that fails if anyone reassembles these from separate calls behind the
    /// worker and a resize lands between them.
    #[test]
    fn a_capture_is_always_self_consistent_across_a_resize() {
        let mut t = ImageHorseTool::new(40, 20);
        t.load_image(&solid(40, 20, [9, 9, 9, 255]));

        let before = t.capture_composite();
        let before_thumb = t.capture_thumbnail(16);
        t.resize(80, 60);
        let after = t.capture_composite();
        let after_thumb = t.capture_thumbnail(16);

        for (label, c) in [
            ("composite before", &before),
            ("composite after", &after),
            ("thumbnail before", &before_thumb),
            ("thumbnail after", &after_thumb),
        ] {
            assert_eq!(
                c.rgba.len() as u32,
                c.width * c.height * 4,
                "{label}: buffer length must describe its own dimensions"
            );
        }

        // And the resize is genuinely visible to the capture, so the test above
        // is not passing because nothing moved.
        assert_eq!((before.width, before.height), (40, 20));
        assert_eq!((after.width, after.height), (80, 60));
    }

    #[test]
    fn capture_excluding_background_matches_the_three_getters_it_replaces() {
        let mut t = ImageHorseTool::new(24, 16);
        t.load_image(&solid(24, 16, [10, 20, 30, 255]));

        let cap = t.capture_composite_excluding_background();
        assert_eq!(cap.width, t.export_width_excluding_background(), "width");
        assert_eq!(cap.height, t.export_height_excluding_background(), "height");
        assert_eq!(
            cap.rgba,
            t.get_image_data_excluding_background(),
            "pixels must match the getter"
        );
        assert_eq!(
            cap.rgba.len() as u32,
            cap.width * cap.height * 4,
            "buffer must describe its own dimensions"
        );
    }

    #[test]
    fn export_dims_matches_the_two_getters_it_replaces() {
        let mut t = ImageHorseTool::new(40, 40);
        t.load_image(&solid(40, 40, [0, 0, 0, 0]));
        t.add_layer("Art");
        t.add_shape_annotation(
            0, 5.0, 6.0, 20.0, 14.0, "#ff0000", 2.0, 0, 1, "#ff0000", "#ff0000", 0, 0, 0,
        );
        t.flatten_text_annotations();

        let dims = t.export_dims_excluding_background();

        assert_eq!(dims.width, t.export_width_excluding_background(), "width");
        assert_eq!(
            dims.height,
            t.export_height_excluding_background(),
            "height"
        );
        // And the crop is real, not a pass-through of the document size — or
        // this passes for the wrong reason on an untrimmable document.
        assert!(
            dims.width < 40 || dims.height < 40,
            "setup: the content must be croppable, got {}x{}",
            dims.width,
            dims.height
        );
    }

    /// THE DRIFT GUARD. `export_dims_excluding_background` and
    /// `capture_composite_excluding_background` now take different routes
    /// through `excluding_background_parts` — one stops before the crop, the
    /// other performs it. If they ever disagree, a caption would state a size
    /// no exported file has.
    #[test]
    fn export_dims_agrees_with_the_pixels_path() {
        let mut t = ImageHorseTool::new(64, 48);
        t.load_image(&solid(64, 48, [0, 0, 0, 0]));
        t.add_layer("Art");
        t.add_shape_annotation(
            0, 8.0, 4.0, 30.0, 22.0, "#00ff00", 2.0, 0, 1, "#00ff00", "#00ff00", 0, 0, 0,
        );
        t.flatten_text_annotations();

        let dims = t.export_dims_excluding_background();
        let cap = t.capture_composite_excluding_background();

        assert_eq!(
            (dims.width, dims.height),
            (cap.width, cap.height),
            "the dimensions-only path and the pixels path disagree"
        );
        assert_eq!(
            cap.rgba.len() as u32,
            dims.width * dims.height * 4,
            "the label's dimensions must describe the exported buffer"
        );
    }

    /// The untrimmable case: nothing to crop to, so both fall back to the full
    /// document size. Guards the `None` arm, which the cropping tests never hit.
    #[test]
    fn export_dims_falls_back_to_the_document_when_nothing_crops() {
        let mut t = ImageHorseTool::new(24, 18);
        t.load_image(&solid(24, 18, [7, 7, 7, 255])); // opaque, edge to edge

        let dims = t.export_dims_excluding_background();

        assert_eq!((dims.width, dims.height), (t.width(), t.height()));
        assert_eq!(dims.width, t.export_width_excluding_background());
        assert_eq!(dims.height, t.export_height_excluding_background());
    }

    /// The crop is CONTENT-dependent, not just size-dependent — that is what
    /// makes splitting these three reads a correctness bug and not merely a
    /// waste. Erasing part of the image moves the tight bounding box, so a
    /// stroke landing mid-read pairs one state's pixels with another's box.
    #[test]
    fn the_excluded_background_crop_moves_when_content_moves() {
        let mut t = ImageHorseTool::new(40, 40);
        t.load_image(&solid(40, 40, [0, 0, 0, 0])); // fully transparent
        t.add_layer("Art"); // >1 layer, so the exclude-Background path is live
                            // Paint a small opaque square, then a larger one, and watch the crop.
        t.add_shape_annotation(
            0, 4.0, 4.0, 10.0, 10.0, "#ff0000", 2.0, 0, 1, "#ff0000", "#ff0000", 0, 0, 0,
        );
        t.flatten_text_annotations();
        let small = t.capture_composite_excluding_background();

        t.add_shape_annotation(
            0, 4.0, 4.0, 30.0, 30.0, "#00ff00", 2.0, 0, 1, "#00ff00", "#00ff00", 0, 0, 0,
        );
        t.flatten_text_annotations();
        let big = t.capture_composite_excluding_background();

        assert!(
            big.width > small.width || big.height > small.height,
            "a bigger shape must widen the tight crop: {}x{} -> {}x{}",
            small.width,
            small.height,
            big.width,
            big.height
        );
        for (label, c) in [("small", &small), ("big", &big)] {
            assert_eq!(
                c.rgba.len() as u32,
                c.width * c.height * 4,
                "{label}: buffer must describe its own dimensions"
            );
        }
    }

    #[test]
    fn capture_ui_state_matches_the_ten_getters_it_replaces() {
        // EVERY FIELD IS DRIVEN OFF ITS DEFAULT FIRST, and that is the point.
        // An earlier version used a solid opaque image at default zoom and
        // quality, so a field pinned to a constant passed against a getter that
        // also returned false. Mutation testing caught it. A field is only
        // really asserted if the document makes its value distinctive.
        //
        // The field that taught that lesson was `has_transparency`, which left
        // this struct in v7.96 — see `UiStateCapture`'s header. The alpha in the
        // fixture below is kept anyway: it costs nothing and it keeps the
        // document non-trivial.
        let mut t = ImageHorseTool::new(32, 24);
        t.load_image(&solid(32, 24, [10, 20, 30, 128])); // alpha < 255
        t.add_layer("Art");
        // branches_json: "[]" -> one fork (history-forks Beta on, undo, edit).
        // First, because the undo restores a snapshot, which would reset the
        // source and quality set below.
        t.set_history_forks(true);
        t.add_shape_annotation(
            0, 1.0, 1.0, 5.0, 5.0, "#0000ff", 2.0, 0, 1, "#0000ff", "#0000ff", 0, 0, 0,
        );
        t.undo();
        t.set_source(4, 5); // has_source: false -> true
        t.set_zoom(2.5); // zoom: 1.0 -> 2.5
        t.set_export_quality(37); // quality: default -> 37
        t.add_shape_annotation(
            0, 2.0, 2.0, 8.0, 8.0, "#00ff00", 2.0, 0, 1, "#00ff00", "#00ff00", 0, 0, 0,
        );

        // Prove the setup actually moved things, or the assertions below are
        // once again comparing defaults to defaults.
        assert!(t.has_source(), "setup: source must be set");
        assert_eq!(t.get_zoom(), 2.5, "setup: zoom must be non-default");
        assert_eq!(t.export_quality(), 37, "setup: quality must be non-default");
        assert!(t.undo_count() > 0, "setup: history must be non-empty");
        assert_eq!(t.history_branch_count(), 1, "setup: one fork must be held");
        assert!(
            t.history_node() > 0.0,
            "setup: the live node must not be the load's"
        );

        let ui = t.capture_ui_state();

        // One assertion per field, against the getter `syncState` used to call.
        // Field-by-field on purpose: a struct-level compare would pass if two
        // fields were transposed, and width/height are the same type.
        assert_eq!(ui.has_source, t.has_source(), "has_source");
        assert_eq!(ui.undo_count, t.undo_count() as u32, "undo_count");
        assert_eq!(ui.redo_count, t.redo_count() as u32, "redo_count");
        assert_eq!(ui.history_labels, t.history_labels(), "history_labels");
        assert_eq!(ui.zoom, t.get_zoom(), "zoom");
        assert_eq!(ui.width, t.width(), "width");
        assert_eq!(ui.height, t.height(), "height");
        assert_eq!(ui.layers_json, t.get_layers(), "layers_json");
        assert_eq!(ui.active_layer_id, t.active_layer_id(), "active_layer_id");
        assert_eq!(ui.export_quality, t.export_quality(), "export_quality");
        assert_eq!(ui.branches_json, t.history_branches_json(), "branches_json");
        assert_eq!(ui.history_node, t.history_node(), "history_node");
    }

    /// width and height are both `u32` and adjacent in the struct, so a
    /// transposition compiles and the equal-dimensions case above would not
    /// notice. Assert on a document whose sides differ.
    #[test]
    fn capture_ui_state_does_not_transpose_width_and_height() {
        let mut t = ImageHorseTool::new(64, 16);
        t.load_image(&solid(64, 16, [1, 2, 3, 255]));

        let ui = t.capture_ui_state();

        assert_eq!((ui.width, ui.height), (64, 16), "width/height transposed");
    }

    /// The reason this capture exists: the eleven must describe ONE state.
    /// Mutate between two captures and every field that should move, moves —
    /// together. A field wired to a stale cache would sit still here.
    #[test]
    fn capture_ui_state_moves_as_one_document_state() {
        let mut t = ImageHorseTool::new(40, 20);
        t.load_image(&solid(40, 20, [9, 9, 9, 255]));
        let before = t.capture_ui_state();

        t.resize(80, 60);

        let after = t.capture_ui_state();
        assert_eq!((before.width, before.height), (40, 20), "before");
        assert_eq!((after.width, after.height), (80, 60), "after");
        assert!(
            after.undo_count > before.undo_count,
            "a resize must be undoable, so the count must have moved: {} -> {}",
            before.undo_count,
            after.undo_count
        );
        // And the whole struct still agrees with the live getters afterwards,
        // which is what fails if any field is served from a stale mirror.
        assert_eq!(after.width, t.width());
        assert_eq!(after.undo_count, t.undo_count() as u32);
        assert_eq!(after.history_labels, t.history_labels());
    }

    /// Same guard `capture_state` carries: these must stay `&self`. A helper
    /// that took `&mut self` would reopen the interleaving hole they exist to
    /// close, and would still compile.
    #[test]
    fn captures_do_not_mutate_the_document() {
        let mut t = ImageHorseTool::new(20, 20);
        t.load_image(&solid(20, 20, [7, 7, 7, 255]));
        let before = t.get_image_data();
        let hist_before = t.history_labels();

        let a = t.capture_composite();
        let b = t.capture_composite();
        let ta = t.capture_thumbnail(8);
        let tb = t.capture_thumbnail(8);

        assert_eq!(
            t.get_image_data(),
            before,
            "pixels changed during a capture"
        );
        assert_eq!(t.history_labels(), hist_before, "history changed");
        assert_eq!(
            (a.width, a.height, a.rgba),
            (b.width, b.height, b.rgba),
            "two composite captures of an unchanged document must be identical"
        );
        assert_eq!(
            (ta.width, ta.height, ta.rgba),
            (tb.width, tb.height, tb.rgba),
            "two thumbnail captures of an unchanged document must be identical"
        );
    }

    #[test]
    fn capture_state_survives_an_empty_document() {
        // No image loaded: every list is empty and the frame must still parse.
        let t = ImageHorseTool::new(4, 4);
        let blob = t.capture_state();
        let mut r = Read { b: &blob, p: 0 };
        assert_eq!(r.u32(), 0x49_48_43_53);
        assert_eq!(r.u32(), super::CAPTURE_VERSION);
        r.u32();
        r.u32();
        r.blob();
        let u = r.u32();
        for _ in 0..u {
            r.text();
            r.blob();
            r.text();
        }
        let d = r.u32();
        for _ in 0..d {
            r.text();
            r.blob();
            r.text();
        }
        r.text();
        r.text();
        r.text();
        let l = r.u32();
        for _ in 0..l {
            r.blob();
            r.text();
            r.text();
        }
        r.u32();
        assert_eq!(r.u32(), 75, "empty-document quality");
        for _ in 0..u + d {
            assert_eq!(r.u32(), 75, "empty-document snapshot quality");
        }
        // v3's STEP trailer (ADR-112): an empty pool, and no steps.
        assert_eq!(u + d, 0, "an empty document has no history");
        assert_eq!(r.u32(), 0, "empty-document STEP pool");
        assert_eq!(r.u32(), 0, "empty-document MASK list");
        assert_eq!(r.u32(), l, "a style per live layer");
        for _ in 0..l {
            assert_eq!(r.style(), (None, None));
        }
        assert_eq!(r.frames(), vec![None], "empty-document frame");
        assert_eq!(r.p, blob.len(), "empty-document frame must parse cleanly");
    }

    /// ADR-127: the live document's frame and every step's, in stack order.
    #[test]
    fn capture_v5_carries_the_frame_of_every_step() {
        let mut t = ImageHorseTool::new(40, 30);
        t.load_image(&solid(40, 30, [10, 20, 30, 255]));
        t.set_frame(1, 0, 0, 40, 30);
        t.set_artboard_border(5, 0, 0, 0, 0);
        t.clear_history();
        t.adjust_brightness(0.1);
        t.crop(6, 6, 20, 10);
        t.adjust_brightness(0.1);
        assert!(t.undo());
        let f = read_frame(&t.capture_state());
        let file = Some([1, 5, 5, 40, 30]);
        assert_eq!((f.undo.len(), f.redo.len()), (2, 1));
        assert_eq!(f.frames, vec![None, file, file, None], "live, undo, redo");
    }

    // ── v4, the MASK trailer ─────────────────────────────────────────────

    /// A photo with a mask whose bytes are all different, then a shape and a
    /// Color Overlay on top: three undo steps. Returns the tool, the masked
    /// layer's index and the mask.
    fn masked_photo() -> (ImageHorseTool, usize, Vec<u8>) {
        let mut t = ImageHorseTool::new(8, 6);
        t.load_image(&solid(8, 6, [10, 20, 30, 255]));
        let id = t.active_layer_id();
        assert!(t.add_layer_mask(id), "step 1 is the photo before its mask");
        let idx = t.layers.iter().position(|l| l.id == id).unwrap(); // allow: rust-panic
        let mask: Vec<u8> = (0..48u32).map(|i| (i * 5) as u8).collect();
        t.layers[idx].mask = Some(mask.clone());
        t.add_shape_annotation(
            0, 1.0, 1.0, 4.0, 4.0, "#ff0000", 2.0, 0, 1, "#ff0000", "#ff0000", 0, 0, 0,
        );
        assert!(t.set_layer_color_overlay(id, 200, 100, 50, 0.4));
        (t, idx, mask)
    }

    /// Red before v4: no frame carried a mask or an overlay, so a reload or
    /// a photo switch gave the photo back without them, and every undo step
    /// with them.
    #[test]
    fn the_mask_trailer_carries_each_masks_bytes_and_each_overlay_live_and_in_every_step() {
        let (mut t, idx, mask) = masked_photo();
        let f = read_frame(&t.capture_state());
        assert_eq!(
            f.masks.len(),
            1,
            "one distinct mask, listed once for the live layer and its steps"
        );
        assert_eq!(f.masks[0].1, mask, "the mask comes back byte for byte");
        assert_eq!(
            f.live_styles[idx],
            (Some(0), Some((200, 100, 50, 0.4))),
            "the live layer: its mask and its overlay"
        );
        let steps: Vec<Style4> = f.undo.iter().map(|s| s.styles[idx]).collect();
        assert_eq!(
            steps,
            vec![(None, None), (Some(0), None), (Some(0), None)],
            "before the mask; masked, before the shape; masked, before the overlay"
        );
        assert!(t.undo(), "undo the overlay");
        let f = read_frame(&t.capture_state());
        assert_eq!(
            f.live_styles[idx],
            (Some(0), None),
            "undone: masked, no overlay"
        );
        assert_eq!(
            f.redo[0].styles[idx],
            (Some(0), Some((200, 100, 50, 0.4))),
            "the redo step keeps the overlay"
        );
    }

    /// The quick save's frame is the full one's live half, pixel for pixel,
    /// and taking it changes nothing the next full save writes.
    #[test]
    fn capture_live_is_the_full_capture_without_its_steps() {
        let (mut t, idx, mask) = masked_photo();
        let (mut twin, ..) = masked_photo(); // never quick-saved
                                             // Nothing saved yet, then with every PNG cached, then one layer moved on.
        for round in 0..3 {
            if round == 2 {
                t.adjust_brightness(0.2);
                twin.adjust_brightness(0.2);
            }
            let live = read_frame(&t.capture_live());
            let after = t.capture_state();
            assert!(
                after == twin.capture_state(),
                "the full save differs, round {round}"
            );
            let full = read_frame(&after);
            assert!(live.undo.is_empty() && live.redo.is_empty());
            assert_eq!(rgba(&live.canvas), rgba(&full.canvas), "canvas {round}");
            assert_eq!(live.live_layer_pngs.len(), full.live_layer_pngs.len());
            for (a, b) in live.live_layer_pngs.iter().zip(&full.live_layer_pngs) {
                assert_eq!(rgba(a), rgba(b), "layer {round}");
            }
            assert_eq!(live.live_styles, full.live_styles);
            assert_eq!(live.masks[0].1, mask);
            assert!(live.live_styles[idx].0.is_some());
            assert_eq!(live.frames, full.frames[..1]);
        }
    }

    /// A mask is encoded once, like the layer PNGs: an unchanged document
    /// saves to the identical frame, and a painted mask gets a new PNG while
    /// the steps keep the old one.
    #[test]
    fn a_mask_is_encoded_once_and_again_only_when_it_changes() {
        let (mut t, idx, mask) = masked_photo();
        let first = t.capture_state();
        assert_eq!(first, t.capture_state(), "unchanged: the identical frame");
        assert_eq!(t.mask_pngs.borrow().0.len(), 1, "one mask PNG kept");
        let mut painted = mask.clone();
        painted[0] = 255;
        t.layers[idx].mask = Some(painted.clone());
        let f = read_frame(&t.capture_state());
        assert_eq!(f.masks.len(), 2, "the painted mask and the steps' mask");
        let live = f.live_styles[idx].0.unwrap(); // allow: rust-panic
        assert_eq!(
            f.masks[live].1, painted,
            "the live layer has the painted mask"
        );
        let step = f.undo[2].styles[idx].0.unwrap(); // allow: rust-panic
        assert_eq!(f.masks[step].1, mask, "the steps keep the mask they had");
        assert_eq!(
            t.mask_pngs.borrow().0.len(),
            2,
            "both kept for the next save"
        );
    }

    // ── capture_pen_hit ────────────────────────────────────────────────────
    //
    // Every field is driven OFF its default before it is asserted: the id is
    // never 0 or -1 (both defaults for `i32` and for "miss"), and the points
    // are distinct non-zero values in a deliberate order. A test whose expected
    // value equals the type's default passes for the wrong reason — that exact
    // mistake survived a mutant in a5.

    /// A pen path whose control sequence is asymmetric in x, y AND order, so a
    /// mutant that flattens the pairs the wrong way round, drops a coordinate,
    /// or reverses the sequence cannot produce this list by accident.
    const PEN_PTS: [f64; 8] = [12.0, 34.0, 56.0, 78.0, 90.0, 21.0, 43.0, 65.0];

    /// The probe point, and it is asymmetric ON PURPOSE. `PEN_PTS` has a padded
    /// bounding box of x∈[6,96], y∈[15,84], so a point like (43,65) is inside it
    /// BOTH ways round and cannot tell `shape_annotation_at(x, y)` from
    /// `shape_annotation_at(y, x)`. That mutant survived the first version of
    /// these tests. (85,25) is inside; its swap (25,85) is above the box.
    const HIT: (f64, f64) = (85.0, 25.0);

    /// The two getters `capture_pen_hit` replaces, run the old way — hit-test,
    /// parse the whole list, index into it by id. The capture must agree with
    /// this on every input, because this is literally the code it replaced.
    fn pen_hit_the_old_way(t: &ImageHorseTool, x: f64, y: f64) -> Option<(i32, Vec<f64>)> {
        let id = t.shape_annotation_at(x, y);
        if id < 0 {
            return None;
        }
        let json = t.get_shape_annotations();
        // Walk the JSON the way the JS did: find the object with this id, and
        // require kind 7. Parsed by hand — pulling in serde for one test would
        // add a dependency the crate deliberately does not carry.
        let needle = format!("\"id\":{},\"kind\":7,", id);
        let at = json.find(&needle)?;
        let pts_at = json[at..].find("\"points\":[")? + at + "\"points\":[".len();
        // Scan to the bracket that MATCHES the one `"points":[` consumed. The
        // first draft of this helper stopped at the first `]`, which is the end
        // of the first coordinate PAIR, not of the list — it read 2 values out
        // of 8 and failed the capture for being right. Depth-count instead.
        let mut depth = 1usize;
        let mut end = pts_at;
        for (i, c) in json[pts_at..].char_indices() {
            match c {
                '[' => depth += 1,
                ']' => {
                    depth -= 1;
                    if depth == 0 {
                        end = pts_at + i;
                        break;
                    }
                }
                _ => {}
            }
        }
        let mut flat = Vec::new();
        for pair in json[pts_at..end].split("],[") {
            for n in pair.trim_matches(|c| c == '[' || c == ']').split(',') {
                if !n.is_empty() {
                    flat.push(n.parse::<f64>().unwrap()); // allow: rust-panic
                }
            }
        }
        Some((id, flat))
    }

    #[test]
    fn capture_pen_hit_agrees_with_the_two_getters_it_replaces() {
        let mut t = ImageHorseTool::new(128, 128);
        t.load_image(&solid(128, 128, [10, 20, 30, 255]));
        // Burn two ids so the one under test is neither 0 nor 1 — a capture
        // that returned a hardcoded or off-by-one id would still pass against
        // the first annotation ever added.
        t.add_shape_annotation(
            0, 100.0, 100.0, 110.0, 110.0, "#ff0000", 2.0, 0, 0, "#000000", "#000000", 0, 0, 0,
        );
        t.add_shape_annotation(
            0, 112.0, 112.0, 120.0, 120.0, "#ff0000", 2.0, 0, 0, "#000000", "#000000", 0, 0, 0,
        );
        let pen_id = t.add_bezier_annotation(&PEN_PTS, "#00ff00", 3.0, 0, "#000000");

        assert!(pen_id > 1, "id must be off its default: got {pen_id}");

        // A point on the path's bounding box — the same point both paths see.
        let (hx, hy) = HIT;
        let old = pen_hit_the_old_way(&t, hx, hy).expect("the old way must find it"); // allow: rust-panic
        assert_eq!(old.0, pen_id as i32);

        let hit = t.capture_pen_hit(hx, hy);
        assert_eq!(hit.id, old.0, "id must agree with shape_annotation_at");
        assert_eq!(
            hit.points, old.1,
            "points must agree with get_shape_annotations"
        );
        // And independently of the old way, against the input itself.
        assert_eq!(
            hit.points,
            PEN_PTS.to_vec(),
            "points must be the flat input"
        );
        assert_eq!(hit.points.len(), 8, "four control points, flattened");
        assert_ne!(hit.id, 0, "id is off the i32 default");
        assert_ne!(hit.id, -1, "id is off the miss sentinel");
    }

    #[test]
    fn capture_pen_hit_misses_report_minus_one_and_no_points() {
        let mut t = ImageHorseTool::new(128, 128);
        t.load_image(&solid(128, 128, [10, 20, 30, 255]));
        t.add_bezier_annotation(&PEN_PTS, "#00ff00", 3.0, 0, "#000000");

        // Far outside the path's padded bbox.
        let hit = t.capture_pen_hit(126.0, 126.0);
        assert_eq!(hit.id, -1, "empty space is a miss");
        assert!(hit.points.is_empty(), "a miss carries no points");
        assert!(
            pen_hit_the_old_way(&t, 126.0, 126.0).is_none(),
            "and the old way agrees it is a miss"
        );
    }

    #[test]
    fn capture_pen_hit_is_topmost_then_check_not_find_a_bezier() {
        // THE BEHAVIOR-PRESERVING CASE, and the one a "smarter" implementation
        // breaks. `shape_annotation_at` returns the newest shape of ANY kind;
        // the caller then required kind 7. So a rectangle drawn OVER a pen path
        // means "no pen path here". An implementation that filtered to kind 7
        // inside the hit-test loop would reach through the rectangle and return
        // the path — a different feature, silently introduced.
        let mut t = ImageHorseTool::new(128, 128);
        t.load_image(&solid(128, 128, [10, 20, 30, 255]));
        t.add_bezier_annotation(&PEN_PTS, "#00ff00", 3.0, 0, "#000000");
        // A FILLED rect covering the whole path, added AFTER it so it is
        // newest. Filled, because since 2026-08-28 an unfilled rect is only its
        // outline to the hit-test — its empty middle is not ink and does not
        // shadow what is drawn inside it (see the twin below). A solid fill is
        // ink all the way across and still covers the path.
        t.add_shape_annotation(
            0, 5.0, 5.0, 95.0, 95.0, "#ff0000", 2.0, 0, 1, "#000000", "#000000", 0, 0, 0,
        );

        let hit = t.capture_pen_hit(HIT.0, HIT.1);
        assert_eq!(
            hit.id, -1,
            "a shape on top of the path must read as a miss, not reach through it"
        );
        assert!(hit.points.is_empty());
        // The old way must agree — this is the whole point of the assertion.
        let old = pen_hit_the_old_way(&t, HIT.0, HIT.1);
        assert!(
            old.is_none(),
            "the code being replaced also returned nothing here"
        );
    }

    /// The twin of the case above, pinning the 2026-08-28 rule from this side:
    /// an UNFILLED rect drawn over the path is a frame around it, not a lid on
    /// it, so the path stays reachable through the hollow middle.
    #[test]
    fn capture_pen_hit_reaches_a_bezier_through_an_unfilled_rects_hollow_middle() {
        let mut t = ImageHorseTool::new(128, 128);
        t.load_image(&solid(128, 128, [10, 20, 30, 255]));
        let pen_id = t.add_bezier_annotation(&PEN_PTS, "#00ff00", 3.0, 0, "#000000");
        t.add_shape_annotation(
            0, 5.0, 5.0, 95.0, 95.0, "#ff0000", 2.0, 0, 0, "#000000", "#000000", 0, 0, 0,
        );

        let hit = t.capture_pen_hit(HIT.0, HIT.1);
        assert_eq!(
            hit.id, pen_id as i32,
            "the hollow rect does not shadow the path"
        );
        assert_eq!(hit.points, PEN_PTS.to_vec());
        assert_eq!(
            pen_hit_the_old_way(&t, HIT.0, HIT.1).map(|o| o.0),
            Some(pen_id as i32),
            "and the two-call path agrees"
        );
    }

    #[test]
    fn capture_pen_hit_takes_self_by_reference() {
        // `&self` is what makes the capture atomic behind the worker: the
        // document cannot be mutated while it runs. A future edit promoting it
        // to `&mut self` would silently remove that guarantee, so it is pinned
        // by compiling a call through a shared reference — which does not
        // compile against `&mut self`.
        let mut t = ImageHorseTool::new(64, 64);
        t.load_image(&solid(64, 64, [1, 2, 3, 255]));
        let id = t.add_bezier_annotation(&PEN_PTS, "#00ff00", 3.0, 0, "#000000");

        fn through_shared_ref(t: &ImageHorseTool, x: f64, y: f64) -> i32 {
            t.capture_pen_hit(x, y).id
        }
        // Two live shared borrows across the call: impossible if it took &mut.
        let borrow_a = &t;
        let borrow_b = &t;
        assert_eq!(through_shared_ref(borrow_a, HIT.0, HIT.1), id as i32);
        assert_eq!(borrow_b.capture_pen_hit(HIT.0, HIT.1).id, id as i32);
    }

    #[test]
    fn capture_pen_hit_ignores_non_bezier_shapes_under_the_point() {
        // A rect alone under the point: hit-test finds it, kind check rejects
        // it. Distinguishes "found nothing" from "found something that is not a
        // pen path" — both are -1, and they must be.
        let mut t = ImageHorseTool::new(128, 128);
        t.load_image(&solid(128, 128, [10, 20, 30, 255]));
        t.add_shape_annotation(
            0, 20.0, 20.0, 60.0, 60.0, "#ff0000", 2.0, 0, 0, "#000000", "#000000", 0, 0, 0,
        );

        // Probe the rect's LEFT STROKE (x = 20), not its center: an unfilled
        // rect's empty interior stopped counting as a hit on 2026-08-28 (so a
        // shape can be drawn inside another), and the control below is about
        // the rect being found at all, not about where.
        assert!(
            t.shape_annotation_at(20.0, 40.0) >= 0,
            "control: the rect IS under the point"
        );
        let hit = t.capture_pen_hit(20.0, 40.0);
        assert_eq!(hit.id, -1, "a rect is not a pen path");
        assert!(hit.points.is_empty());
    }

    // ── capture_layer_stack ────────────────────────────────────────────────
    //
    // Driven off defaults throughout: a NON-square canvas (so width and height
    // cannot be swapped undetectably), more than one layer, and an active layer
    // that is neither the first nor the default id.

    #[test]
    fn capture_layer_stack_agrees_with_the_five_getters_it_replaces() {
        let mut t = ImageHorseTool::new(37, 21); // non-square, non-round
        t.load_image(&solid(37, 21, [10, 20, 30, 255]));
        t.add_layer("second");
        let third = t.add_layer("third");
        t.add_layer("fourth");
        // Make a layer active that is NOT the last added and NOT index 0.
        assert!(t.set_active_layer(third), "control: the layer exists");

        let cap = t.capture_layer_stack();

        assert_eq!(cap.width, t.width(), "width must agree with the getter");
        assert_eq!(cap.height, t.height(), "height must agree with the getter");
        assert_eq!(
            cap.layer_count,
            t.layer_count() as u32,
            "layer_count must agree with the getter"
        );
        assert_eq!(
            cap.active_layer_id,
            t.active_layer_id(),
            "active_layer_id must agree with the getter"
        );
        assert_eq!(
            cap.layers_json,
            t.get_layers(),
            "layers_json must be the getter's string verbatim"
        );

        // Off their defaults, so none of the above can pass by accident.
        assert_ne!(cap.width, cap.height, "a square canvas would hide a swap");
        assert_eq!(cap.width, 37);
        assert_eq!(cap.height, 21);
        assert!(cap.layer_count > 2, "got {}", cap.layer_count);
        assert_eq!(cap.active_layer_id, third);
        assert_ne!(cap.active_layer_id, 0, "0 is the not-found fallback");
        assert!(cap.layers_json.contains("\"name\":\"third\""));
    }

    #[test]
    fn capture_layer_stack_count_matches_the_json_array_length() {
        // The invariant `openraster/export.ts` leans on: it iterates by count
        // and indexes into the parsed array. If these ever disagreed the export
        // would silently skip or overrun a layer, so it is pinned here rather
        // than assumed at the call site.
        let mut t = ImageHorseTool::new(16, 9);
        t.load_image(&solid(16, 9, [1, 2, 3, 255]));
        t.add_layer("b");
        t.add_layer("c");

        let cap = t.capture_layer_stack();
        let objects = cap.layers_json.matches("\"id\":").count() as u32;
        assert_eq!(
            cap.layer_count, objects,
            "layer_count must equal the number of layer objects in layers_json"
        );
        assert!(cap.layer_count >= 3, "got {}", cap.layer_count);
    }

    #[test]
    fn capture_layer_stack_counts_every_layer_including_the_canvas() {
        // `layer_count()` counts ALL layers; `content_layer_count()` excludes the
        // artboard Canvas (ADR-016). A document with no artboard makes the two
        // equal, which is why the first version of these tests could not tell
        // them apart and a `content_layer_count` mutant survived.
        //
        // It is not a cosmetic distinction: `exportOra` iterates
        // `for (i = n - 1; i >= 0; i--)` writing `data/layer${i}.png` from
        // `get_layer_png(i)`. The content count would silently drop a layer from
        // the archive — a lossy `.ora` with nothing thrown.
        let mut t = ImageHorseTool::new(40, 30);
        t.load_image_artboard(
            &solid(20, 15, [200, 100, 50, 255]),
            20,
            15,
            5,
            8,
            9,
            10,
            255,
        );
        t.add_layer("content-b");

        let cap = t.capture_layer_stack();
        assert!(
            t.content_layer_count() < t.layer_count(),
            "control: this fixture must actually HAVE a canvas layer \
             (layer_count {}, content {})",
            t.layer_count(),
            t.content_layer_count()
        );
        assert_eq!(
            cap.layer_count,
            t.layer_count() as u32,
            "layer_count must count EVERY layer, canvas included"
        );
        assert_ne!(
            cap.layer_count,
            t.content_layer_count() as u32,
            "and must not be the content-only count"
        );
        assert!(cap.layers_json.contains("\"kind\":\"canvas\""));
    }

    #[test]
    fn capture_layer_stack_touches_no_pixels() {
        // This capture must never grow a field that touches pixels. When it was
        // added, the contrast was `capture_ui_state`'s `has_transparency`, which
        // composited the whole document; v7.96 removed that field, so BOTH
        // captures are cheap now and the contrast no longer exists.
        //
        // The invariant this still pins is the one that matters going forward:
        // capturing must not disturb the document, and every field must still
        // equal its getter after an arbitrary number of captures. Proven
        // structurally rather than by timing — a timing assertion on a build
        // machine is a flake.
        let mut t = ImageHorseTool::new(64, 48);
        t.load_image(&solid(64, 48, [9, 8, 7, 255]));
        t.add_layer("b");

        let before = t.get_layers();
        for _ in 0..25 {
            let c = t.capture_layer_stack();
            assert_eq!(c.width, 64);
            assert_eq!(c.layer_count, t.layer_count() as u32);
        }
        assert_eq!(t.get_layers(), before, "capturing must not mutate anything");

        // The two captures overlap on width/height/layers/active-id and must
        // never disagree — both are aggregations of the same getters.
        let ui = t.capture_ui_state();
        let ls = t.capture_layer_stack();
        assert_eq!(ui.width, ls.width, "shared field: width");
        assert_eq!(ui.height, ls.height, "shared field: height");
        assert_eq!(ui.layers_json, ls.layers_json, "shared field: layers_json");
        assert_eq!(
            ui.active_layer_id, ls.active_layer_id,
            "shared field: active_layer_id"
        );
    }

    #[test]
    fn capture_layer_stack_takes_self_by_reference() {
        // `&self` is what makes the capture atomic behind the worker. Pinned by
        // holding two shared borrows across the call, which does not compile
        // against `&mut self`.
        let mut t = ImageHorseTool::new(20, 12);
        t.load_image(&solid(20, 12, [4, 5, 6, 255]));
        t.add_layer("b");

        fn through_shared_ref(t: &ImageHorseTool) -> u32 {
            t.capture_layer_stack().layer_count
        }
        let borrow_a = &t;
        let borrow_b = &t;
        assert_eq!(through_shared_ref(borrow_a), t.layer_count() as u32);
        assert_eq!(borrow_b.capture_layer_stack().width, 20);
    }
}
