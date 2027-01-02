/// Undo / redo history system.
///
/// Each snapshot stores a full copy of the **layer stack** (every layer's pixel
/// buffer + annotations), the active layer index, the canvas dimensions, and a
/// label. Storing the whole stack — not just one buffer — is what makes layer
/// structural operations (add / delete / reorder / merge) undoable alongside
/// ordinary per-layer pixel edits.
///
/// Storing dimensions is necessary because some operations (crop, resize,
/// rotate) change the canvas size — without restoring width/height, undo would
/// put the wrong dimensions back and corrupt the display.
use std::collections::VecDeque;

use crate::layer::Layer;
use crate::settings;

pub struct Snapshot {
    pub label: String,
    /// Full layer stack at the time of the snapshot, bottom → top.
    pub layers: Vec<Layer>,
    /// Active layer index within `layers`.
    pub active: usize,
    pub width: u32,
    pub height: u32,
    /// Where the opened file sat (ADR-127): undo brings back the step's own box.
    pub frame: Option<crate::frame::DocFrame>,
    /// The selection mask at the time of the snapshot — selection changes are
    /// undo steps (each select / add / subtract / deselect), and pixel-step
    /// undo also restores the mask that was live at that moment.
    pub selection: Option<Vec<bool>>,
    /// True when this snapshot was pushed by a selection-only action. Such
    /// steps recorded NO op, so undo/redo must treat them as transparent to
    /// the op log: restore just the mask, never seek the log cursor (see
    /// `ImageHorseTool::undo`). The layer stack in a selection-only snapshot
    /// is identical to the state below it by construction.
    pub selection_only: bool,
    /// The op-log cursor when this snapshot was taken (ADR-088): where an undo
    /// that pops it must seek the log, however many ops the gesture recorded.
    /// `None` when there was no log, or for a snapshot injected by a session
    /// restore, which cannot know; the log's own gesture markers decide then.
    /// Read only by the op-log undo path, which builds with `tiles`.
    #[cfg_attr(not(feature = "tiles"), allow(dead_code))]
    pub oplog_cursor: Option<usize>,
    /// Export quality at the time of the snapshot, 1..=100. ADR-031.
    ///
    /// The only non-pixel parameter here that the engine itself never reads —
    /// see `ImageHorseTool::export_quality`. Captured on every snapshot, not
    /// just compress ones, so undoing a brush stroke also restores the quality
    /// that was live when that stroke was made.
    pub export_quality: u8,
    /// Identity of the document state this snapshot holds — minted by
    /// [`History`], never by the caller, and carried THROUGH undo/redo so a
    /// state keeps one id however many times it moves between the stacks.
    ///
    /// Depth cannot do this job: after one fork "index 4" names two different
    /// documents (see [`Branch::fork_node`]), and a branch store anchored on
    /// depth would graft a branch onto whichever one is there, silently.
    ///
    /// `0` is the document as it was loaded. Minted whether or not history
    /// forks are on, so turning the Beta on mid-session anchors correctly.
    pub node: u64,
    /// The flattened PNG of this snapshot, encoded once on first request and
    /// reused by every later save. A snapshot's pixels never change after it is
    /// pushed, so re-encoding the whole undo stack on each autosave (what
    /// `capture_state` did) made every save slower than the last: 1.0 s after
    /// one paste, 4.1 s after five (10-14-2026). The two places that do edit a
    /// stored snapshot (`push_annotation_to_*_snapshot`, session restore) clear
    /// it. Empty for every freshly built snapshot.
    ///
    /// Shared (`Arc`): a packed one-layer step whose composite IS its layer's
    /// pixels points at that layer's PNG instead of holding a second encode
    /// of the same pixels (see [`PackedLayers::of`]).
    pub png: std::cell::OnceCell<std::sync::Arc<Vec<u8>>>,
    /// Each layer's pixel print, computed on first request and cached
    /// (ADR-112). The saved undo steps pool their layer PNGs by print, and a
    /// snapshot's pixels never change once pushed (the overlay writers above
    /// change texts, not pixels), so it is hashed once, not on every save.
    pub prints: std::cell::OnceCell<Vec<crate::capture::PixelPrint>>,
    /// A restored step's layer pixels, still PNG-encoded (ADR-112 §3, 2c):
    /// one PNG per entry of `layers`, same order, while each layer's
    /// `buf.data` is empty. `None` for every snapshot a live session builds.
    ///
    /// A v7 restore used to hold every saved step as decoded layers: four
    /// 2078² buffers per step on a 4-layer photo, 579 MB of wasm memory for 7
    /// steps against v9.84's 232 MB. Now a step is decoded when it is USED
    /// (`unpack`: undo, redo, branch travel), and until then it costs its
    /// PNGs, shared between steps whose layer pixels are the same (`Arc`).
    /// The PNGs are encoded from the very pixels the restore built
    /// (`export_png_fast`, lossless), so unpacking gives them back byte for
    /// byte. `bytes()` still counts the decoded size, so the undo budget keeps
    /// exactly the steps it kept before.
    pub packed: Option<Vec<std::sync::Arc<Vec<u8>>>>,
}

impl Snapshot {
    /// The layers' pixel prints, computed once (see `prints`).
    pub(crate) fn layer_prints(&self) -> &[crate::capture::PixelPrint] {
        self.prints.get_or_init(|| {
            self.layers
                .iter()
                .map(|l| crate::capture::PixelPrint::of(&l.buf))
                .collect()
        })
    }

    /// The flattened PNG, encoded on first use and cached (see `png`). A
    /// packed step's is set when it is packed; if a text restore cleared it
    /// since, the layers are decoded into a copy just for this.
    pub fn encoded_png(&self) -> &[u8] {
        self.png.get_or_init(|| {
            let unpacked;
            let layers = match &self.packed {
                Some(pngs) => {
                    unpacked = unpacked_layers(&self.layers, pngs);
                    &unpacked
                }
                None => &self.layers,
            };
            std::sync::Arc::new(composite_png(layers, self.width, self.height))
        })
    }

    /// Approximate heap bytes this snapshot holds. The dominant cost is each
    /// layer's pixel buffer (width·height·4); the annotation vecs are negligible
    /// by comparison, so they're omitted. The selection adds 1 byte/px when
    /// present.
    ///
    /// A packed step counts as its decoded size: the budget then keeps exactly
    /// the steps it kept before packing existed, and a step that is unpacked
    /// later never takes the history over what the trim allowed.
    pub fn bytes(&self) -> usize {
        self.layers
            .iter()
            .map(|l| self.layer_bytes(l))
            .sum::<usize>()
            + self.selection.as_ref().map_or(0, |s| s.len())
    }

    fn layer_bytes(&self, l: &Layer) -> usize {
        if self.packed.is_some() {
            (l.buf.width as usize) * (l.buf.height as usize) * 4
        } else {
            l.buf.data.len()
        }
    }

    /// Whether this step's layer pixels are still PNGs (see `packed`).
    pub fn is_packed(&self) -> bool {
        self.packed.is_some()
    }

    /// Layer `i`'s PNG while packed: what the save writes for it, so a
    /// packed step is never decoded just to be encoded again.
    pub(crate) fn packed_png(&self, i: usize) -> Option<&[u8]> {
        self.packed.as_ref()?.get(i).map(|p| p.as_slice())
    }

    /// Decode a packed step's layers in place. A no-op for any other step.
    /// Called before a step's pixels are used: `restore_snapshot` (undo,
    /// redo, branch travel) and anything that compares them.
    pub fn unpack(&mut self) {
        if let Some(pngs) = self.packed.take() {
            self.layers = unpacked_layers(&self.layers, &pngs);
        }
    }
}

/// The flattened PNG of `layers`: `encoded_png`'s, and `PackedLayers::of`'s.
fn composite_png(layers: &[Layer], width: u32, height: u32) -> Vec<u8> {
    let data = composite_layers(layers, width, height, None, None);
    held_png(&ImageBuffer {
        width,
        height,
        data,
    })
}

/// `export_png_fast` for a PNG that history HOLDS (a packed step's layers,
/// a step's cached composite), trimmed to its length. The encoder's buffer
/// grows by doubling, so a 40 MB PNG at 24 MP sat in up to 64 MB of capacity
/// for as long as the step lived (ADR-113 "Measured", 12-18-2026). Same
/// bytes; only the spare capacity goes. A save's own PNGs are short-lived
/// and are not trimmed.
fn held_png(buf: &ImageBuffer) -> Vec<u8> {
    let mut png = codec::export_png_fast(buf);
    png.shrink_to_fit();
    png
}

/// A layer stack packed for a history step (see [`Snapshot::packed`]): the
/// layers without their pixels, a PNG of each (shared through the pool), and
/// the prints and flattened PNG taken from the pixels while they are here, so
/// a save never has to decode the step. Built straight from the live stack,
/// with no decoded copy of it.
pub(crate) struct PackedLayers {
    pub layers: Vec<Layer>,
    pub pngs: Vec<std::sync::Arc<Vec<u8>>>,
    pub prints: Vec<crate::capture::PixelPrint>,
    pub composite: std::sync::Arc<Vec<u8>>,
}

impl PackedLayers {
    pub(crate) fn of(layers: &[Layer], width: u32, height: u32, pool: &mut PackPool) -> Self {
        let prints: Vec<_> = layers
            .iter()
            .map(|l| crate::capture::PixelPrint::of(&l.buf))
            .collect();
        // When one layer's pixels ARE the composite (the compositor's
        // straight copy: a one-layer photo, the common case), the composite
        // PNG is that layer's PNG — same pixels, same encoder, same bytes —
        // and is shared, not encoded and held a second time. Decided from
        // the layers alone, so no composite-sized scratch is allocated
        // beside the live stack: at 24 MP the second PNG was about 40 MB a
        // step and the scratch made memory grow by a document each step
        // (ADR-113 "Measured", 12-18-2026). Any other stack is flattened
        // and encoded as before.
        let n = (width as usize) * (height as usize) * 4;
        let shared = crate::layer::layer_that_is_the_composite(layers, n)
            .filter(|&i| (layers[i].buf.width, layers[i].buf.height) == (width, height));
        let pngs: Vec<_> = layers
            .iter()
            .zip(&prints)
            .map(|(l, p)| pool.png(*p, &l.buf))
            .collect();
        let composite = match shared {
            Some(i) => pngs[i].clone(),
            None => std::sync::Arc::new(composite_png(layers, width, height)),
        };
        PackedLayers {
            composite,
            pngs,
            layers: layers.iter().map(|l| l.clone_without_pixels()).collect(),
            prints,
        }
    }
}

/// `layers` with each one's pixels decoded from `pngs` (same order). A PNG
/// that will not decode, or decodes to another size, gives a transparent
/// layer of the right size rather than a panic; neither can happen to a PNG
/// `PackedLayers::of` wrote (the Rust tests decode every step they pack).
fn unpacked_layers(layers: &[Layer], pngs: &[std::sync::Arc<Vec<u8>>]) -> Vec<Layer> {
    layers
        .iter()
        .zip(pngs)
        .map(|(l, png)| {
            let (w, h) = (l.buf.width, l.buf.height);
            let data = match codec::decode_png(png) {
                Ok((px, pw, ph)) if pw == w && ph == h => px,
                _ => vec![0u8; (w as usize) * (h as usize) * 4],
            };
            Layer {
                buf: ImageBuffer {
                    width: w,
                    height: h,
                    data,
                },
                ..l.clone_without_pixels()
            }
        })
        .collect()
}

/// The PNGs packed steps share (see [`PackedLayers::of`]), by pixel print: a
/// layer the restore left alone between two steps is encoded once. Holds
/// only weak references, so a PNG goes when the last step using it does.
#[derive(Default)]
pub struct PackPool(Vec<(crate::capture::PixelPrint, std::sync::Weak<Vec<u8>>)>);

impl PackPool {
    fn png(
        &mut self,
        print: crate::capture::PixelPrint,
        buf: &ImageBuffer,
    ) -> std::sync::Arc<Vec<u8>> {
        self.0.retain(|(_, w)| w.strong_count() > 0);
        if let Some(png) = self
            .0
            .iter()
            .find(|(p, _)| *p == print)
            .and_then(|(_, w)| w.upgrade())
        {
            return png;
        }
        let png = std::sync::Arc::new(held_png(buf));
        self.0.push((print, std::sync::Arc::downgrade(&png)));
        png
    }
}

/// Ceiling on how many abandoned timelines the store keeps. The byte budget is
/// the real bound; this stops a long session of small edits from turning the
/// panel into a scroll of one-step forks nobody reads.
pub const MAX_BRANCHES: usize = 12;

/// One abandoned forward path: the redo tail that an edit made after an undo
/// used to drop (Beta "history forks", ADR-086). Only ever built while
/// [`History::forks`] is on.
///
/// `fork_node` names the state it hangs off, `steps` are the states along it
/// oldest first (`steps.last()` is the tip), and [`History::take_branch`]
/// grafts it back onto the live timeline, archiving whatever it displaces as
/// a branch of its own, so travel goes both ways.
pub struct Branch {
    /// Stable id for the UI. Never reused within a session.
    pub id: u32,
    /// The tip's label: the last thing done on that timeline.
    pub label: String,
    /// The [`Snapshot::node`] this branch forks from — NOT a depth. It may be
    /// on the live timeline or inside ANOTHER branch's steps (the DAG case,
    /// which `take_branch` walks). A fork in neither is pruned.
    pub fork_node: u64,
    /// The states along this timeline, oldest first.
    pub steps: Vec<Snapshot>,
}

impl Branch {
    /// Heap bytes held, counted exactly as an undo step is — the two share
    /// one budget, so they share one definition of "big".
    pub fn bytes(&self) -> usize {
        self.steps.iter().map(|s| s.bytes()).sum()
    }
}

/// Where a saved branch hangs (ADR-113 §2): a POSITION in the saved record,
/// because a [`Snapshot::node`] lives one session and is never saved.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ForkAt {
    /// Undo step `i`, oldest first, as the record lists them.
    Undo(usize),
    /// Redo step `i`, in the redo stack's order (farthest first).
    Redo(usize),
    /// The live document.
    Live,
    /// Step `i` of the record's branches, counted through every branch's
    /// steps in record order. Branches are kept in age order and taking a
    /// branch archives the timeline it displaces as the NEWEST, so a parent
    /// can come after its child: the count runs over all of them.
    BranchStep(usize),
}

impl ForkAt {
    /// `(fork_kind, fork_index)` as the record writes them.
    pub fn to_parts(self) -> (u32, u32) {
        match self {
            ForkAt::Undo(i) => (0, i as u32),
            ForkAt::Redo(i) => (1, i as u32),
            ForkAt::Live => (2, 0),
            ForkAt::BranchStep(i) => (3, i as u32),
        }
    }

    /// The position a record's `(fork_kind, fork_index)` names; `None` for
    /// a kind this build doesn't know (that branch is dropped).
    pub fn from_parts(kind: u32, index: u32) -> Option<Self> {
        let i = index as usize;
        match kind {
            0 => Some(ForkAt::Undo(i)),
            1 => Some(ForkAt::Redo(i)),
            2 => Some(ForkAt::Live),
            3 => Some(ForkAt::BranchStep(i)),
            _ => None,
        }
    }
}

/// A saved history coming back (ADR-113 §2). Each restored step's node is
/// noted under its POSITION in the record as it goes in, so a branch is
/// anchored to the state that position held when it was saved. Not to the
/// state at that index NOW: the undo budget trims a restore oldest first,
/// and the index of every kept step moves when it does.
///
/// Empty outside a restore. `History::clear` (every load) empties it, and
/// `finish_branch_restore` consumes it.
#[derive(Default)]
pub struct RestoreAnchors {
    undo: Vec<u64>,
    redo: Vec<u64>,
    branch_steps: Vec<u64>,
    /// The steps of the branch being restored, oldest first.
    steps: Vec<Snapshot>,
    /// Branches read so far: label, fork, steps, and where their steps
    /// start in `branch_steps` (a branch can't hang inside itself).
    branches: Vec<(String, Option<ForkAt>, Vec<Snapshot>, usize)>,
    /// The op-log resume's live document, moved aside while the record's
    /// steps are built over it (`begin_log_history_restore`).
    pub held_live: Option<HeldLive>,
    /// …and where in the log each of those steps should be, so each can be
    /// checked against it (`src/log_history.rs`).
    #[cfg(feature = "tiles")]
    pub log_at: Option<crate::log_history::LogPositions>,
}

#[cfg(feature = "tiles")]
impl RestoreAnchors {
    /// Undo steps of the record restored so far.
    pub fn undo_noted(&self) -> usize {
        self.undo.len()
    }

    /// Redo steps of the record restored so far.
    pub fn redo_noted(&self) -> usize {
        self.redo.len()
    }
}

/// The live document `begin_log_history_restore` moved aside: the layers
/// themselves (moved, not copied) and what building a step changes.
pub struct HeldLive {
    pub layers: Vec<Layer>,
    pub active: usize,
    pub width: u32,
    pub height: u32,
    pub frame: Option<crate::frame::DocFrame>,
    pub next_layer_id: u32,
    pub export_quality: u8,
}

pub struct History {
    pub undo_stack: VecDeque<Snapshot>,
    pub redo_stack: Vec<Snapshot>,
    /// Live undo depth (user-tunable via settings; defaults to
    /// `settings::DEFAULT_MAX_HISTORY`). Enforced here on push.
    pub max_history: usize,
    /// Hard byte ceiling on the undo stack (defaults to
    /// `settings::DEFAULT_MAX_HISTORY_BYTES`). Enforced alongside `max_history`
    /// on every push so large/multi-layer canvases can't balloon to GBs.
    pub max_bytes: usize,
    /// Moves on EVERY change to the history — push, undo, redo, delete, clear.
    /// Undo depth is not a substitute: undo followed by a new edit lands on the
    /// same depth with different pixels. Anything that holds a copy of the
    /// document across calls (the Levels preview) compares this before writing
    /// the copy back. Never persisted; it only has to be monotonic per session.
    pub generation: u64,
    /// Beta "history forks" (ADR-086). OFF by default, and OFF is master's
    /// behavior exactly: an edit after an undo clears the redo stack. ON, that
    /// tail is archived as a [`Branch`] instead. Set from JS at engine init
    /// and on toggle (`set_history_forks`).
    pub forks: bool,
    /// Abandoned forward paths, oldest first — the order IS the age, which
    /// eviction (oldest out) and the panel (newest first) both read. Always
    /// empty while `forks` is off.
    pub branches: Vec<Branch>,
    /// Source of [`Snapshot::node`] ids. Monotonic, never reused, never
    /// persisted.
    next_node: u64,
    /// The node id of the LIVE document — the one state no snapshot holds.
    /// Undo/redo hand it back and forth with the stacks.
    current_node: u64,
    /// Source of [`Branch::id`]s. Starts at 1 so 0 is never a valid branch.
    next_branch_id: u32,
    /// The PNGs packed restored steps share (ADR-112 §3, 2c). Weak, so it
    /// holds nothing a step doesn't.
    pub pack_pool: PackPool,
    /// A saved history coming back: where each restored step went
    /// (ADR-113 §2). Empty outside a restore.
    pub restoring: RestoreAnchors,
}

impl History {
    pub fn new() -> Self {
        Self {
            pack_pool: PackPool::default(),
            undo_stack: VecDeque::new(),
            redo_stack: Vec::new(),
            max_history: settings::DEFAULT_MAX_HISTORY,
            max_bytes: settings::DEFAULT_MAX_HISTORY_BYTES,
            generation: 0,
            forks: false,
            branches: Vec::new(),
            next_node: 1,
            current_node: 0,
            next_branch_id: 1,
            restoring: RestoreAnchors::default(),
        }
    }

    /// Update the undo depth at runtime (clamped to the allowed range) and trim
    /// the oldest snapshots immediately if the new cap is lower.
    pub fn set_max_history(&mut self, n: usize) {
        self.max_history = settings::clamp_max_history(n);
        self.trim();
    }

    /// Push a pre-built snapshot onto the undo stack. Clears the redo stack —
    /// or, with history forks on, archives it as a [`Branch`] first.
    pub fn push(&mut self, mut snap: Snapshot) {
        self.generation += 1;
        // Archive FIRST: the tail forks from the state this snapshot holds,
        // which is still the live node until the two lines below move it on.
        if self.forks {
            self.abandon_redo_tail();
        }
        snap.node = self.current_node;
        self.current_node = self.mint_node();
        self.undo_stack.push_back(snap);
        self.trim();
        self.redo_stack.clear();
    }

    /// Push a snapshot WITHOUT clearing the redo stack — used by the clone-stamp
    /// stroke path, which pushes its pre-stroke snapshot directly. Enforces the
    /// same count + byte limits as [`push`](Self::push).
    pub fn push_stroke(&mut self, mut snap: Snapshot) {
        self.generation += 1;
        snap.node = self.current_node;
        self.current_node = self.mint_node();
        self.undo_stack.push_back(snap);
        self.trim();
    }

    /// Mint the next node id. The one place `next_node` moves.
    pub fn mint_node(&mut self) -> u64 {
        let n = self.next_node;
        self.next_node += 1;
        n
    }

    /// The live document's node id.
    pub fn current_node(&self) -> u64 {
        self.current_node
    }

    /// Turn history forks on or off. Turning them OFF forgets every branch,
    /// so the memory is given back and nothing the user can no longer reach
    /// stays held.
    pub fn set_forks(&mut self, on: bool) {
        self.forks = on;
        if !on && !self.branches.is_empty() {
            self.branches.clear();
            self.generation += 1;
        }
    }

    /// Leave the redo stack empty. With forks off that is a plain clear —
    /// master's behavior; with them on the tail becomes a [`Branch`] hanging
    /// off the live state.
    ///
    /// Public because the clone-stamp stroke path clears the redo stack at
    /// stroke START (`StampState::begin_stroke`), and a fork it dropped
    /// silently would be the one hole in "nothing is thrown away".
    pub fn abandon_redo_tail(&mut self) {
        if !self.forks {
            self.redo_stack.clear();
            return;
        }
        if self.redo_stack.is_empty() {
            return;
        }
        // `redo_stack` is top-is-next; the branch wants forward order.
        let steps: Vec<Snapshot> = self.redo_stack.drain(..).rev().collect();
        let fork = self.current_node;
        self.archive_branch(fork, steps);
    }

    /// Record `steps` as a branch forking at `fork_node`. Callers hand over
    /// snapshots they are done with — nothing is cloned.
    fn archive_branch(&mut self, fork_node: u64, steps: Vec<Snapshot>) {
        let Some(tip) = steps.last() else {
            return;
        };
        let label = tip.label.clone();
        let id = self.next_branch_id;
        self.next_branch_id += 1;
        self.branches.push(Branch {
            id,
            label,
            fork_node,
            steps,
        });
    }

    /// Bytes held by everything the undo budget pays for, and the redo stack.
    #[cfg(feature = "tiles")]
    pub fn held_bytes(&self) -> usize {
        self.undo_bytes()
            + self.redo_stack.iter().map(|s| s.bytes()).sum::<usize>()
            + self.branches.iter().map(|b| b.bytes()).sum::<usize>()
    }

    /// Total bytes currently held by the undo stack.
    fn undo_bytes(&self) -> usize {
        self.undo_stack.iter().map(|s| s.bytes()).sum()
    }

    /// Evict oldest snapshots until the undo stack is within BOTH the step cap
    /// (`max_history`) and the byte budget (`max_bytes`). Always keeps at least
    /// one snapshot, so undo still works even when a single snapshot is larger
    /// than the whole budget.
    ///
    /// Branches share that same byte budget and are evicted FIRST, oldest
    /// first, before a single undo step goes. So total memory is bounded by
    /// `max_bytes` exactly as before, and undo depth is never shorter because
    /// a branch was kept. With forks off the branch store is empty and this
    /// is master's trim, step for step.
    fn trim(&mut self) {
        while self.undo_stack.len() > self.max_history {
            self.undo_stack.pop_front();
        }
        let mut total = self.undo_bytes();
        if !self.branches.is_empty() {
            let mut branch_total: usize = self.branches.iter().map(|b| b.bytes()).sum();
            while !self.branches.is_empty()
                && (self.branches.len() > MAX_BRANCHES || total + branch_total > self.max_bytes)
            {
                let dropped = self.branches.remove(0);
                branch_total -= dropped.bytes();
            }
        }
        while self.undo_stack.len() > 1 && total > self.max_bytes {
            if let Some(s) = self.undo_stack.pop_front() {
                total -= s.bytes();
            }
        }
        // Both evictions delete nodes, which can orphan a branch whose fork
        // was one of them.
        self.prune_branches();
    }

    /// Every node id on the LIVE timeline: undo stack, live state, redo tail.
    fn timeline_nodes(&self) -> Vec<u64> {
        let mut nodes: Vec<u64> = self.undo_stack.iter().map(|s| s.node).collect();
        nodes.push(self.current_node);
        nodes.extend(self.redo_stack.iter().map(|s| s.node));
        nodes
    }

    /// Where `node` sits on the live timeline, counted forward from the oldest
    /// undo entry (`0`) through the live state (`undo_stack.len()`) and on
    /// into the redo tail. `None` when it is not on this timeline.
    fn timeline_index(&self, node: u64) -> Option<usize> {
        if let Some(i) = self.undo_stack.iter().position(|s| s.node == node) {
            return Some(i);
        }
        if self.current_node == node {
            return Some(self.undo_stack.len());
        }
        // `redo_stack` is top-is-next: element `i` of `len` is `len - i`
        // steps ahead of live.
        let len = self.redo_stack.len();
        self.redo_stack
            .iter()
            .position(|s| s.node == node)
            .map(|i| self.undo_stack.len() + (len - i))
    }

    /// True when `node` is a state on the live timeline.
    pub fn on_timeline(&self, node: u64) -> bool {
        self.timeline_index(node).is_some()
    }

    /// Drop branches whose fork state no longer exists anywhere. Run to a
    /// fixpoint: dropping one can orphan another that forked from inside it.
    fn prune_branches(&mut self) {
        while !self.branches.is_empty() {
            let mut alive = self.timeline_nodes();
            for b in &self.branches {
                alive.extend(b.steps.iter().map(|s| s.node));
            }
            let before = self.branches.len();
            self.branches.retain(|b| alive.contains(&b.fork_node));
            if self.branches.len() == before {
                return;
            }
        }
    }

    /// Undo: pops the most recent undo snapshot and returns it for the caller
    /// to restore. `current` is the live state; it is pushed onto the redo
    /// stack (re-labeled with the popped snapshot's label so the History panel
    /// reads naturally). Returns `None` when there is nothing to undo.
    pub fn undo(&mut self, current: Snapshot) -> Option<Snapshot> {
        if let Some(snap) = self.undo_stack.pop_back() {
            self.generation += 1;
            let mut cur = current;
            cur.label = snap.label.clone();
            // The redo entry stands in for the step being undone, so it keeps
            // the step's kind too — a selection-only step must redo through
            // the selection-only (log-transparent) path.
            cur.selection_only = snap.selection_only;
            // Identity travels WITH the state: the live document becomes a
            // redo entry and keeps its node; the popped snapshot's node
            // becomes the live one.
            cur.node = self.current_node;
            self.current_node = snap.node;
            self.redo_stack.push(cur);
            Some(snap)
        } else {
            None
        }
    }

    /// Redo: pops the most recent redo snapshot and returns it for restore.
    /// `current` is pushed back onto the undo stack.
    pub fn redo(&mut self, current: Snapshot) -> Option<Snapshot> {
        if let Some(snap) = self.redo_stack.pop() {
            self.generation += 1;
            let mut cur = current;
            cur.label = snap.label.clone();
            // Mirror of `undo` — the undo entry keeps the redone step's kind.
            cur.selection_only = snap.selection_only;
            cur.node = self.current_node;
            self.current_node = snap.node;
            self.undo_stack.push_back(cur);
            Some(snap)
        } else {
            None
        }
    }

    pub fn undo_count(&self) -> usize {
        self.undo_stack.len()
    }

    pub fn redo_count(&self) -> usize {
        self.redo_stack.len()
    }

    /// Serialize history labels as "type:label|type:label|…" for the JS side.
    pub fn labels(&self) -> String {
        let mut parts: Vec<String> = Vec::new();
        for s in &self.undo_stack {
            parts.push(format!("undo:{}", s.label));
        }
        parts.push("current:Current State".to_string());
        for s in self.redo_stack.iter().rev() {
            parts.push(format!("redo:{}", s.label));
        }
        parts.join("|")
    }

    /// Delete a history entry by index without restoring canvas state.
    /// Returns true if the entry existed and was removed.
    pub fn delete_entry(&mut self, index: usize) -> bool {
        if index >= self.undo_stack.len() {
            return false;
        }
        self.generation += 1;
        // With forks on, the tail this deletion abandons is kept like any
        // other fork. Off, this is the plain clear it always was.
        if self.forks {
            self.abandon_redo_tail();
        }
        self.undo_stack.remove(index);
        self.redo_stack.clear();
        self.prune_branches();
        true
    }

    pub fn clear(&mut self) {
        self.generation += 1;
        self.undo_stack.clear();
        self.redo_stack.clear();
        // Clear means clear: a branch off a history that no longer exists is
        // a row that cannot be taken.
        self.branches.clear();
        self.restoring = RestoreAnchors::default();
    }

    // ── Saved branches (ADR-113 §2) ─────────────────────────────────────────

    /// Where `node` is, as a saved record names it, given that the record's
    /// undo list starts with `log_undo` steps the op log holds and the
    /// snapshot stacks don't (and its redo list with `log_redo`). `None`
    /// for a node the record doesn't hold: that branch is not saved.
    ///
    /// `written` is the branches the record carries, in its order; a fork
    /// inside one of them is a [`ForkAt::BranchStep`].
    pub fn fork_position(
        &self,
        node: u64,
        log_undo: usize,
        log_redo: usize,
        written: &[&Branch],
    ) -> Option<ForkAt> {
        if node == self.current_node {
            return Some(ForkAt::Live);
        }
        if let Some(i) = self.undo_stack.iter().position(|s| s.node == node) {
            return Some(ForkAt::Undo(log_undo + i));
        }
        if let Some(i) = self.redo_stack.iter().position(|s| s.node == node) {
            return Some(ForkAt::Redo(log_redo + i));
        }
        let mut at = 0;
        for b in written {
            if let Some(i) = b.steps.iter().position(|s| s.node == node) {
                return Some(ForkAt::BranchStep(at + i));
            }
            at += b.steps.len();
        }
        None
    }

    /// The branches a record can carry, in age order: each one whose fork is
    /// on the timeline or inside another that can be carried. Prune keeps
    /// that true of every held branch; this re-checks, so a record never
    /// names a fork it doesn't hold.
    pub fn saveable_branches(&self) -> Vec<&Branch> {
        let mut keep: Vec<bool> = self
            .branches
            .iter()
            .map(|b| self.on_timeline(b.fork_node))
            .collect();
        loop {
            let mut moved = false;
            for (i, b) in self.branches.iter().enumerate() {
                if keep[i] {
                    continue;
                }
                let inside_kept = self.branches.iter().enumerate().any(|(j, p)| {
                    j != i && keep[j] && p.steps.iter().any(|s| s.node == b.fork_node)
                });
                if inside_kept {
                    keep[i] = true;
                    moved = true;
                }
            }
            if !moved {
                break;
            }
        }
        self.branches
            .iter()
            .zip(keep)
            .filter_map(|(b, k)| k.then_some(b))
            .collect()
    }

    /// Note that the restored step at the top of `stack` (1 undo, 2 redo)
    /// holds the record's next step of that stack.
    pub fn note_restored(&mut self, stack: u8, node: u64) {
        match stack {
            1 => self.restoring.undo.push(node),
            2 => self.restoring.redo.push(node),
            _ => {}
        }
    }

    /// One restored step of the branch being read, oldest first.
    pub fn stash_branch_step(&mut self, snap: Snapshot) {
        self.restoring.branch_steps.push(snap.node);
        self.restoring.steps.push(snap);
    }

    /// The branch whose steps were just stashed, hanging at `kind`/`index`.
    /// `false` (and the steps dropped) when there were none.
    pub fn add_restored_branch(&mut self, label: &str, kind: u32, index: u32) -> bool {
        let steps = std::mem::take(&mut self.restoring.steps);
        if steps.is_empty() {
            return false;
        }
        let first = self.restoring.branch_steps.len() - steps.len();
        self.restoring.branches.push((
            label.to_string(),
            ForkAt::from_parts(kind, index),
            steps,
            first,
        ));
        true
    }

    /// Drop the branches read so far and the steps of the one being read; the
    /// record's undo and redo anchors (and `held_live`) stay.
    pub fn abandon_branch_restore(&mut self) {
        self.restoring.branches.clear();
        self.restoring.steps.clear();
        self.restoring.branch_steps.clear();
    }

    /// Anchor every restored branch to the node its fork position held, in
    /// record order (which is age order, so ids and eviction come back as
    /// they were). A branch whose position names nothing restored, or a step
    /// the budget trimmed away, is dropped, never grafted onto what is at
    /// that index now. Then the budget, branches first, as on every push.
    /// Returns how many branches are held.
    pub fn finish_branch_restore(&mut self) -> usize {
        let r = std::mem::take(&mut self.restoring);
        if !self.forks {
            return self.branches.len();
        }
        let mut added = false;
        for (label, fork, steps, first) in r.branches {
            let node = match fork {
                Some(ForkAt::Undo(i)) => r.undo.get(i).copied(),
                Some(ForkAt::Redo(i)) => r.redo.get(i).copied(),
                Some(ForkAt::Live) => Some(self.current_node),
                // Not inside itself: that is no fork at all.
                Some(ForkAt::BranchStep(i)) if (first..first + steps.len()).contains(&i) => None,
                Some(ForkAt::BranchStep(i)) => r.branch_steps.get(i).copied(),
                None => None,
            };
            let Some(node) = node else {
                continue;
            };
            self.archive_branch(node, steps);
            if let Some(b) = self.branches.last_mut() {
                b.label = label;
            }
            added = true;
        }
        if added {
            self.generation += 1;
            // A trimmed fork's node went with its step: this drops its branch.
            self.prune_branches();
            self.trim();
        }
        self.branches.len()
    }

    /// Number of branches currently held.
    pub fn branch_count(&self) -> usize {
        self.branches.len()
    }

    /// Restore an abandoned timeline, landing on its TIP.
    ///
    /// `current` is the caller's snapshot of the live document; the returned
    /// snapshot is the new live document, for the caller to restore. `None`
    /// means the branch is gone or unreachable, and NOTHING changed.
    ///
    /// Splices the branch onto the timeline at its fork and archives whatever
    /// that displaces as a new branch, so taking a branch is reversible by
    /// taking the one it creates. Snapshots are moved, never cloned.
    pub fn take_branch(&mut self, id: u32, current: Snapshot) -> Option<Snapshot> {
        self.take_branch_inner(id, current, 0)
    }

    fn take_branch_inner(&mut self, id: u32, current: Snapshot, depth: usize) -> Option<Snapshot> {
        // Each level materializes (and removes) one branch, so the store's
        // length bounds the walk; this guards a malformed store only.
        if depth > self.branches.len() {
            return None;
        }
        let pos = self.branches.iter().position(|b| b.id == id)?;
        let fork = self.branches[pos].fork_node;

        // ── The DAG walk ──
        // A branch may fork from a state inside ANOTHER branch. Splicing needs
        // the fork on the live timeline, so take the parent first. Resolved
        // before anything moves: a miss here leaves the store untouched.
        let mut live = current;
        if !self.on_timeline(fork) {
            let parent = self
                .branches
                .iter()
                .find(|b| b.id != id && b.steps.iter().any(|s| s.node == fork))
                .map(|b| b.id)?;
            live = self.take_branch_inner(parent, live, depth + 1)?;
        }

        // From here on every exit must hand back the state we are actually
        // in: the recursion above may ALREADY have moved the document to the
        // parent's tip, and `None` would leave the caller holding a live
        // document the stacks no longer describe.
        let Some(pos) = self.branches.iter().position(|b| b.id == id) else {
            // The parent's restore had to trim and this branch fell off the
            // budget. We stand on the parent's tip, and the stacks say so.
            return Some(live);
        };
        let fork_node = self.branches[pos].fork_node;
        // `live` is the document, so its id is the live one.
        live.node = self.current_node;
        // …and it takes the label of the entry below it, exactly as `undo`
        // relabels the live state when it joins a stack — otherwise the way
        // back is archived under the caller's "Current State" placeholder.
        if let Some(below) = self.undo_stack.back() {
            live.label = below.label.clone();
        }
        let Some(at) = self.timeline_index(fork_node) else {
            return Some(live);
        };
        let branch = self.branches.remove(pos);

        // Flatten the live timeline into one forward-ordered vec, by moves.
        let mut timeline: Vec<Snapshot> = self.undo_stack.drain(..).collect();
        timeline.push(live);
        while let Some(s) = self.redo_stack.pop() {
            timeline.push(s);
        }

        // Split at the fork: everything past it is the timeline we are
        // leaving, archived so the trip is reversible; the branch takes its
        // place.
        let abandoned: Vec<Snapshot> = timeline.split_off(at + 1);
        self.archive_branch(fork_node, abandoned);
        timeline.extend(branch.steps);

        // Land on the tip. `timeline[..=at]` survived the split, so there is
        // at least the fork state itself.
        let tip = timeline.pop()?;
        self.current_node = tip.node;
        self.undo_stack = VecDeque::from(timeline);
        self.generation += 1;
        self.trim();
        Some(tip)
    }

    /// Forget one branch. `true` when it existed.
    pub fn delete_branch(&mut self, id: u32) -> bool {
        let Some(pos) = self.branches.iter().position(|b| b.id == id) else {
            return false;
        };
        self.branches.remove(pos);
        self.generation += 1;
        // Deleting a branch can orphan one that forked from inside it.
        self.prune_branches();
        true
    }
}

// ── History snapshot serialization (for JS-side persistence) ────────────────
//
// Moved out of lib.rs (#45's Rust twin). Twelve wasm-exported methods that do
// ONE job — turn history snapshots into something IndexedDB can hold and back
// again — sitting in a file that is under a line ratchet. They belong next to
// the History they serialize.

use crate::annotations::annotations_to_json;
use crate::layer::composite_layers;
use crate::{codec, ImageBuffer, ImageHorseTool};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
impl ImageHorseTool {
    // ── Beta: history forks (ADR-086) ───────────────────────────────────────

    /// Turn history forks on or off for this engine. Default OFF, which is
    /// the old behavior exactly. Turning it off forgets every held branch.
    pub fn set_history_forks(&mut self, on: bool) {
        self.hist.set_forks(on);
    }

    /// Is the switch on?
    pub fn history_forks(&self) -> bool {
        self.hist.forks
    }

    /// How many abandoned timelines are held right now.
    pub fn history_branch_count(&self) -> usize {
        self.hist.branch_count()
    }

    /// The document's edit revision: it moves on every history change (an
    /// edit, an undo, a redo, a branch taken or deleted, a step joined through
    /// `continue_step`) and never goes back. Runtime only, never saved.
    ///
    /// The autosave compares it with the revision its last write captured
    /// (PARKING_LOT 12-18-2026). The undo count can come back to a value
    /// already saved on a different document (Vivid saved at 1, then Noir,
    /// Undo, Undo, Warm: 1 again), and read clean; this cannot. A photo load
    /// may start a new engine, so like [`Self::history_node`] it is only
    /// compared within one load. Joined steps are counted with the `tiles`
    /// feature, the shipped build. `f64` so it crosses to JS as a number.
    pub fn edit_revision(&self) -> f64 {
        #[cfg(feature = "tiles")]
        let joined = u64::from(self.oplog_joined_steps);
        #[cfg(not(feature = "tiles"))]
        let joined = 0u64;
        self.hist.generation.wrapping_add(joined) as f64
    }

    /// Identity of the LIVE document state ([`Snapshot::node`]): the same
    /// number however many times undo and redo leave and come back to it, and
    /// a new one for every new edit. Undo depth cannot tell "crop, undo, paint"
    /// from "crop" (both land on the same count); this can. Read-only.
    ///
    /// Only meaningful within one engine document: a load or a session restore
    /// rebuilds the history, so a caller that keeps one across a load must pair
    /// it with its own load marker. `f64` so it crosses to JS as a plain number
    /// (exact far past any session's edit count), not a `BigInt`.
    pub fn history_node(&self) -> f64 {
        self.hist.current_node() as f64
    }

    /// Every state in the history by identity ([`Snapshot::node`]), with each
    /// step's label: `{"undo":[[1,"Crop"]],"now":2,"redo":[[3,"Blur"]],"branches":0}`,
    /// both stacks in stack order. Two of these from one load of a document say
    /// which steps they share, which counts can't: "undo, paint, undo" has the
    /// counts of "undo" and another redo step (ADR-129).
    pub fn history_timeline_json(&self) -> String {
        let step = |s: &Snapshot| {
            let label = crate::utils::json_escape(&s.label);
            format!(r#"[{},"{label}"]"#, s.node)
        };
        let undo: Vec<String> = self.hist.undo_stack.iter().map(step).collect();
        let redo: Vec<String> = self.hist.redo_stack.iter().map(step).collect();
        format!(
            r#"{{"undo":[{}],"now":{},"redo":[{}],"branches":{}}}"#,
            undo.join(","),
            self.hist.current_node(),
            redo.join(","),
            self.hist.branch_count()
        )
    }

    /// The branch list for the History panel, newest first:
    /// `[{"id":3,"label":"Crop","steps":4,"bytes":50331648,"nested":false}]`.
    ///
    /// Hand-built JSON like `layers_json`. `nested` is true when the branch
    /// forks off a state inside another branch (taking it takes that parent
    /// first). `"[]"` with no work at all when nothing is held — which is
    /// always, with the Beta off — because this rides on every
    /// `capture_ui_state()`.
    pub fn history_branches_json(&self) -> String {
        if self.hist.branches.is_empty() {
            return String::from("[]");
        }
        let mut parts: Vec<String> = Vec::with_capacity(self.hist.branches.len());
        for b in self.hist.branches.iter().rev() {
            parts.push(format!(
                r#"{{"id":{},"label":"{}","steps":{},"bytes":{},"nested":{}}}"#,
                b.id,
                crate::utils::json_escape(&b.label),
                b.steps.len(),
                b.bytes(),
                !self.hist.on_timeline(b.fork_node)
            ));
        }
        format!("[{}]", parts.join(","))
    }

    /// How many of the oldest undo steps `restore_history_branch(id)` would
    /// drop for good: the ones only the op log holds that the undo budget has
    /// no room for. 0 when there is room, and for a branch that is gone.
    /// Changes nothing: the panel asks before the jump, and the jump is as it was.
    pub fn history_branch_drops(&mut self, id: u32) -> u32 {
        #[cfg(feature = "tiles")]
        if self.hist.branches.iter().any(|b| b.id == id) {
            return self.log_undo_steps_without_room() as u32;
        }
        let _ = id;
        0
    }

    /// Travel to an abandoned timeline, landing on its tip. `false` when the
    /// branch is gone, and then nothing moved.
    ///
    /// A snapshot restore, so — exactly like snapshot undo — it marks a live
    /// op log stale: an append-only log cannot describe a jump between
    /// timelines.
    ///
    /// States only that log holds (a saved record capped shorter than it) are
    /// taken into the snapshots first, as far as the undo budget has room, so
    /// the timeline you leave keeps them.
    pub fn restore_history_branch(&mut self, id: u32) -> bool {
        #[cfg(feature = "tiles")]
        if self.hist.branches.iter().any(|b| b.id == id) {
            self.hold_log_only_states();
        }
        let current = self.make_snapshot("Current State");
        match self.hist.take_branch(id, current) {
            Some(snap) => {
                self.restore_snapshot(snap);
                true
            }
            None => false,
        }
    }

    /// Forget one branch. `false` when it was already gone.
    pub fn delete_history_branch(&mut self, id: u32) -> bool {
        self.hist.delete_branch(id)
    }

    // ── History snapshot serialization (for JS-side persistence) ────────────

    pub fn undo_snapshot_count(&self) -> usize {
        self.hist.undo_stack.len()
    }

    pub fn redo_snapshot_count(&self) -> usize {
        self.hist.redo_stack.len()
    }

    pub fn get_undo_snapshot_png(&self, index: usize) -> Vec<u8> {
        self.hist
            .undo_stack
            .get(index)
            .map(|snap| snap.encoded_png().to_vec())
            .unwrap_or_default()
    }

    pub fn get_undo_snapshot_label(&self, index: usize) -> String {
        self.hist
            .undo_stack
            .get(index)
            .map(|s| s.label.clone())
            .unwrap_or_default()
    }

    pub fn get_redo_snapshot_png(&self, index: usize) -> Vec<u8> {
        self.hist
            .redo_stack
            .get(index)
            .map(|snap| snap.encoded_png().to_vec())
            .unwrap_or_default()
    }

    pub fn get_redo_snapshot_label(&self, index: usize) -> String {
        self.hist
            .redo_stack
            .get(index)
            .map(|s| s.label.clone())
            .unwrap_or_default()
    }

    /// Append a raw-RGBA snapshot to the undo stack (used when restoring a
    /// session). The snapshot is reconstructed as a single Background layer;
    /// annotations start empty — the JS side adds them one by one with
    /// `push_annotation_to_undo_snapshot` after this returns. (Multi-layer
    /// history is not yet persisted; restored snapshots are single-layer.)
    pub fn inject_undo_snapshot(&mut self, data: &[u8], w: u32, h: u32, label: &str) {
        let layer = Layer::from_snapshot_pixels(data, w, h);
        self.hist.generation += 1;
        // Injected states are states: they get an id like any other.
        let node = self.hist.mint_node();
        self.hist.note_restored(1, node);
        self.hist.undo_stack.push_back(Snapshot {
            node,
            png: Default::default(),
            prints: Default::default(),
            // Reconstructed from the op log — it rebuilds a document, it does
            // not change a setting, so it carries the live quality (ADR-031).
            export_quality: self.export_quality,
            label: label.to_string(),
            layers: vec![layer],
            active: 0,
            width: w,
            height: h,
            frame: None,
            selection: None,
            selection_only: false,
            oplog_cursor: None,
            packed: None,
        });
    }

    /// Append a raw-RGBA snapshot to the redo stack (used when restoring a session).
    pub fn inject_redo_snapshot(&mut self, data: &[u8], w: u32, h: u32, label: &str) {
        let layer = Layer::from_snapshot_pixels(data, w, h);
        self.hist.generation += 1;
        let node = self.hist.mint_node();
        self.hist.note_restored(2, node);
        self.hist.redo_stack.push(Snapshot {
            node,
            png: Default::default(),
            prints: Default::default(),
            export_quality: self.export_quality,
            label: label.to_string(),
            layers: vec![layer],
            active: 0,
            width: w,
            height: h,
            frame: None,
            selection: None,
            selection_only: false,
            oplog_cursor: None,
            packed: None,
        });
    }

    /// Move the LIVE document into history as a step (ADR-112): `stack` 1 =
    /// the top of the undo stack, 2 = the top of the redo stack. The v7 restore
    /// builds each saved step as a real document (`begin_layer_restore_keep_history`,
    /// the layers, `finish_layer_restore`) and then stashes it here, oldest
    /// first, so the step keeps its layers, shapes and text ids — not the one
    /// flattened layer `inject_undo_snapshot` makes.
    ///
    /// The live stack is left as it was (a copy goes in), and the caller builds
    /// the next step or the live document over it. The undo stack is trimmed
    /// to the budget after the push, so the oldest steps go first and a restore
    /// holds no more than a live session could. Returns false, changing
    /// nothing, for any other `stack`.
    pub fn stash_live_as_snapshot(&mut self, stack: u8, label: &str) -> bool {
        // 3: a step of a saved branch (ADR-113), held until
        // `add_restored_history_branch`. Only while forks are on: a branch is
        // never held with them off.
        if !(1..=3).contains(&stack) || (stack == 3 && !self.hist.forks) {
            return false;
        }
        // Over an op log, the step's place in it, once it is shown to be that
        // state: undo then stays in lockstep with the log by position.
        #[cfg(feature = "tiles")]
        let oplog_cursor = self.restored_step_log_position(stack);
        #[cfg(not(feature = "tiles"))]
        let oplog_cursor = None;
        self.hist.generation += 1;
        let node = self.hist.mint_node();
        // Packed (2c): the step keeps PNGs of its layers, not the layers'
        // pixels, until undo or redo reaches it (see `Snapshot::packed`).
        let packed = PackedLayers::of(
            &self.layers,
            self.width,
            self.height,
            &mut self.hist.pack_pool,
        );
        let snap = Snapshot {
            node,
            png: std::cell::OnceCell::from(packed.composite),
            prints: std::cell::OnceCell::from(packed.prints),
            export_quality: self.export_quality,
            label: label.to_string(),
            layers: packed.layers,
            active: self.active,
            width: self.width,
            height: self.height,
            frame: self.frame,
            selection: None,
            selection_only: false,
            oplog_cursor,
            packed: Some(packed.pngs),
        };
        match stack {
            1 => {
                self.hist.undo_stack.push_back(snap);
                self.hist.note_restored(1, node);
                self.hist.trim();
            }
            2 => {
                self.hist.redo_stack.push(snap);
                self.hist.note_restored(2, node);
            }
            _ => self.hist.stash_branch_step(snap),
        }
        true
    }

    /// A saved branch (ADR-113 §2): the steps stashed with
    /// `stash_live_as_snapshot(3, …)` since the last call, hanging at the
    /// record's fork position (`fork_kind` 0 undo step, 1 redo step, 2 the
    /// live document, 3 a step of the record's branches). Anchored by
    /// `finish_history_branch_restore`, once every step is in. `false` when
    /// no steps were stashed for it.
    pub fn add_restored_history_branch(
        &mut self,
        label: &str,
        fork_kind: u32,
        fork_index: u32,
    ) -> bool {
        self.hist.add_restored_branch(label, fork_kind, fork_index)
    }

    /// A saved branch that won't rebuild (ADR-113 §2): drop every branch
    /// read so far, and the steps of the one being read, so the open goes on
    /// with the record's steps and live document and no branches. The steps'
    /// anchors and a live document held aside stay as they were.
    pub fn abandon_history_branch_restore(&mut self) {
        self.hist.abandon_branch_restore();
    }

    /// Anchor the restored branches to the states their fork positions held
    /// (fresh nodes, minted as each step went in) and apply the budget.
    /// A branch whose fork isn't in the restored history is dropped. Returns
    /// how many branches are held. Call it once the live document is built.
    ///
    /// Over an op log, a record with any step that isn't the log's state at
    /// its place gives nothing: its steps go too, and history is the log's.
    pub fn finish_history_branch_restore(&mut self) -> u32 {
        // A live document still moved aside comes back first: finishing
        // drops the rest of the restore state, and must never drop it.
        self.end_log_history_restore();
        #[cfg(feature = "tiles")]
        if !self.record_is_the_logs() {
            self.hist.clear();
            return 0;
        }
        self.hist.finish_branch_restore() as u32
    }

    /// The op-log resume with the Time Machine on (ADR-113 §3): the log has
    /// restored the live document and undo; the saved record supplies the
    /// branches, which hang off its steps. Its steps go in beside the log's
    /// gestures (snapshot undo's lockstep, as in a live session), then its
    /// branches, then `end_log_history_restore` puts the log's live document
    /// back and `finish_history_branch_restore` anchors the branches.
    ///
    /// Moves the live layers aside and returns true only when the record
    /// matches the log: forks on, a live log in scope, no history held yet,
    /// the record's live composite (`canvas_png`) equal to the log's pixel
    /// for pixel, and no more steps than the log has gestures on each side
    /// of its cursor. Anything else returns false, changing nothing: a record
    /// older than the log (a save in flight) gives no branches, never
    /// guessed ones. That can't tell a record saved before a gesture that
    /// changed no pixel, so each step is checked against the log as it goes
    /// in, and `finish_history_branch_restore` has the last word.
    pub fn begin_log_history_restore(
        &mut self,
        canvas_png: &[u8],
        undo_steps: u32,
        redo_steps: u32,
    ) -> bool {
        #[cfg(feature = "tiles")]
        {
            if !self.hist.forks
                || self.hist.restoring.held_live.is_some()
                || self.hist.undo_count() != 0
                || self.hist.redo_count() != 0
                || self.hist.branch_count() != 0
                || self.oplog_broken
                || !self.oplog_in_scope()
            {
                return false;
            }
            let Some(at) = self.log_positions_for(undo_steps as usize, redo_steps as usize) else {
                return false;
            };
            let Ok((rgba, w, h)) = crate::codec::decode_png(canvas_png) else {
                return false;
            };
            if (w, h) != (self.width, self.height) || rgba != self.get_image_data() {
                return false;
            }
            self.hist.restoring.log_at = Some(at);
            self.hist.restoring.held_live = Some(HeldLive {
                layers: std::mem::take(&mut self.layers),
                active: self.active,
                width: self.width,
                height: self.height,
                frame: self.frame,
                next_layer_id: self.next_layer_id,
                export_quality: self.export_quality,
            });
            true
        }
        #[cfg(not(feature = "tiles"))]
        {
            let _ = (canvas_png, undo_steps, redo_steps);
            false
        }
    }

    /// Put back the live document `begin_log_history_restore` moved aside.
    /// False when nothing was moved.
    pub fn end_log_history_restore(&mut self) -> bool {
        let Some(held) = self.hist.restoring.held_live.take() else {
            return false;
        };
        self.layers = held.layers;
        self.active = held.active;
        self.width = held.width;
        self.height = held.height;
        self.frame = held.frame;
        self.next_layer_id = held.next_layer_id;
        self.export_quality = held.export_quality;
        self.editing_shape_id = None;
        self.editing_text_id = None;
        self.text_restore_target = (0, 0);
        self.restore_text_id = 0;
        self.recomposite();
        true
    }

    /// Per-snapshot annotation state as JSON (active layer's text annotations).
    /// Mirrors `get_text_annotations` so JS can read snapshot overlays with the
    /// same parser. Used by the persistence layer for round-trip saves.
    pub fn get_undo_snapshot_annotations(&self, index: usize) -> String {
        match self
            .hist
            .undo_stack
            .get(index)
            .and_then(|s| s.layers.get(s.active))
        {
            None => String::from("[]"),
            Some(layer) => annotations_to_json(&layer.text_annotations),
        }
    }

    pub fn get_redo_snapshot_annotations(&self, index: usize) -> String {
        match self
            .hist
            .redo_stack
            .get(index)
            .and_then(|s| s.layers.get(s.active))
        {
            None => String::from("[]"),
            Some(layer) => annotations_to_json(&layer.text_annotations),
        }
    }
}

// ── The branch store's arithmetic (Beta history forks, ADR-086) ─────────────
//
// Engine-level behavior lives in `tests/history_branches.rs`; what is here
// needs a budget small enough to overflow on purpose.
#[cfg(test)]
mod branch_budget_tests {
    use super::*;

    /// A snapshot holding `px` bytes of pixels, and nothing else that costs.
    fn snap(label: &str, px: usize) -> Snapshot {
        Snapshot {
            node: 0,
            png: Default::default(),
            prints: Default::default(),
            label: label.to_string(),
            layers: vec![Layer::from_snapshot_pixels(
                &vec![0u8; px],
                px as u32 / 4,
                1,
            )],
            active: 0,
            width: px as u32 / 4,
            height: 1,
            frame: None,
            selection: None,
            selection_only: false,
            oplog_cursor: None,
            packed: None,
            export_quality: 75,
        }
    }

    /// Wind a history forward `n` steps, then back `back` of them.
    fn wound(forks: bool, n: usize, back: usize, px: usize) -> History {
        let mut h = History::new();
        h.set_forks(forks);
        for i in 0..n {
            h.push(snap(&format!("step {i}"), px));
        }
        for _ in 0..back {
            h.undo(snap("live", px));
        }
        h
    }

    #[test]
    fn forks_are_off_by_default() {
        assert!(!History::new().forks, "the Beta starts OFF");
    }

    #[test]
    fn with_forks_off_an_edit_after_undo_clears_redo_and_keeps_no_branch() {
        let px = 1024;
        let mut h = wound(false, 6, 3, px);
        assert_eq!(h.redo_count(), 3);
        let depth_before = h.undo_count();
        h.push(snap("the edit", px));

        assert_eq!(h.branch_count(), 0, "OFF: nothing is archived");
        assert_eq!(h.redo_count(), 0, "OFF: redo is cleared, as on master");
        assert_eq!(h.undo_count(), depth_before + 1);
        assert_eq!(
            h.labels(),
            "undo:step 0|undo:step 1|undo:step 2|undo:the edit|current:Current State"
        );
    }

    #[test]
    fn with_forks_off_delete_entry_clears_redo_and_keeps_no_branch() {
        let px = 256;
        let mut h = wound(false, 4, 2, px);
        assert!(h.delete_entry(0));
        assert_eq!(h.redo_count(), 0);
        assert_eq!(h.branch_count(), 0);
    }

    #[test]
    fn a_fork_costs_the_undo_stack_nothing() {
        let px = 1024;
        let mut h = wound(true, 6, 3, px);
        let depth_before = h.undo_count();
        h.push(snap("the fork", px));

        assert_eq!(h.branch_count(), 1, "the abandoned tail is archived");
        assert_eq!(h.redo_count(), 0, "and the redo stack is still empty");
        assert_eq!(
            h.undo_count(),
            depth_before + 1,
            "the undo stack grew by exactly the one step pushed"
        );
    }

    #[test]
    fn branches_are_evicted_before_undo_steps() {
        let px = 4096;
        let mut h = wound(true, 6, 3, px);
        // Room for the undo stack after the push (4 steps) and nothing more.
        h.max_bytes = px * 4;
        h.push(snap("the fork", px));

        assert_eq!(h.branch_count(), 0, "the branch does not fit, so it goes");
        assert_eq!(
            h.undo_count(),
            4,
            "and the undo stack keeps every step it would have kept without it"
        );
    }

    #[test]
    fn a_branch_that_fits_beside_the_undo_stack_is_kept() {
        // The other half of the eviction rule: the budget is SHARED, not
        // zero. 4 undo steps + a 3-step branch = 7 copies fit in 7.
        let px = 4096;
        let mut h = wound(true, 6, 3, px);
        h.max_bytes = px * 7;
        h.push(snap("the fork", px));
        assert_eq!(h.branch_count(), 1);
        assert_eq!(h.undo_count(), 4);
    }

    #[test]
    fn the_store_is_capped_at_max_branches() {
        let px = 256;
        let mut h = History::new();
        h.set_forks(true);
        for i in 0..(MAX_BRANCHES + 4) {
            // Each round: two steps forward, one back, one edit — one fork.
            h.push(snap(&format!("a{i}"), px));
            h.push(snap(&format!("b{i}"), px));
            h.undo(snap("live", px));
            h.push(snap(&format!("fork {i}"), px));
        }
        assert_eq!(h.branch_count(), MAX_BRANCHES, "oldest forks fall off");
    }

    #[test]
    fn a_branch_whose_fork_was_trimmed_away_is_dropped() {
        let px = 256;
        let mut h = wound(true, 4, 2, px);
        h.push(snap("the fork", px));
        assert_eq!(h.branch_count(), 1);

        // Squeeze the depth cap until the fork's own state is evicted off the
        // front (set directly — `set_max_history` clamps to the slider range).
        h.max_history = 1;
        h.push(snap("after", px));
        assert_eq!(h.undo_count(), 1);
        assert_eq!(h.branch_count(), 0, "unreachable branches are pruned");
    }

    #[test]
    fn taking_a_branch_that_is_not_there_changes_nothing() {
        let px = 256;
        let mut h = wound(true, 3, 1, px);
        h.push(snap("the fork", px));
        let depth = h.undo_count();

        assert!(h.take_branch(9999, snap("live", px)).is_none());
        assert_eq!(h.undo_count(), depth);
        assert_eq!(h.branch_count(), 1, "and the real branch is still there");
    }

    #[test]
    fn turning_forks_off_forgets_every_branch() {
        let px = 256;
        let mut h = wound(true, 3, 2, px);
        h.push(snap("the fork", px));
        assert_eq!(h.branch_count(), 1);
        h.set_forks(false);
        assert_eq!(h.branch_count(), 0);
        assert!(!h.forks);
    }
}

#[cfg(test)]
mod history_node_tests {
    use crate::ImageHorseTool;

    fn tool() -> ImageHorseTool {
        let mut t = ImageHorseTool::new(40, 20);
        t.load_image(&[200u8; 40 * 20 * 4]);
        t
    }

    /// Batch › Crop's re-apply (PARKING_LOT 09-29-2026): crop, undo, one new
    /// edit lands on the same undo COUNT as the crop did. The node must not
    /// match, or re-apply rewinds the new edit instead of the crop.
    #[test]
    fn a_new_edit_after_undo_is_a_new_node_at_the_same_depth() {
        let mut t = tool();
        let before = t.history_node();
        t.crop(0, 0, 20, 20);
        let cropped = t.history_node();
        let depth = t.undo_count();
        assert_ne!(cropped, before, "the crop is a new state");

        assert!(t.undo());
        assert_eq!(
            t.history_node(),
            before,
            "undo lands back on the pre-crop state"
        );

        t.resize(30, 10);
        assert_eq!(t.undo_count(), depth, "setup: the count matches again");
        assert_ne!(t.history_node(), cropped, "…but it is not the crop's state");
        assert_ne!(
            t.history_node(),
            before,
            "…and not the pre-crop state either"
        );
    }

    /// The autosave's dirty mark (PARKING_LOT 12-18-2026): the undo count
    /// comes back to a saved value on a different document; the revision
    /// does not, and no history move takes it backwards.
    #[test]
    fn the_edit_revision_only_ever_increases() {
        let mut t = tool();
        let mut last = t.edit_revision();
        let mut moved = |t: &ImageHorseTool, what: &str| {
            let now = t.edit_revision();
            assert!(now > last, "{what} moves the revision ({last} -> {now})");
            last = now;
        };
        t.crop(0, 0, 30, 15);
        moved(&t, "an edit");
        let saved_depth = t.undo_count();
        t.resize(20, 10);
        moved(&t, "a second edit");
        assert!(t.undo());
        moved(&t, "undo");
        assert!(t.undo());
        moved(&t, "a second undo");
        assert!(t.redo());
        moved(&t, "redo");
        t.resize(10, 10);
        moved(&t, "an edit after undo");
        assert_eq!(t.undo_count(), saved_depth + 1);
        assert!(t.undo());
        assert_eq!(
            t.undo_count(),
            saved_depth,
            "setup: the count is back on the saved one"
        );
        moved(&t, "…and the revision is not");
    }

    /// "Undo" and "undo, edit, undo" have the same counts; only the first
    /// still has the old redo step.
    #[test]
    fn the_timeline_tells_an_old_redo_step_from_a_new_one() {
        let mut t = tool();
        t.crop(0, 0, 30, 15);
        t.resize(20, 10);
        assert!(t.undo());
        let undone = t.history_timeline_json();
        let counts = (t.undo_count(), t.redo_count());
        assert!(t.redo() && t.undo());
        assert_eq!(t.history_timeline_json(), undone, "there and back");
        t.resize(10, 10);
        assert!(t.undo());
        assert_eq!((t.undo_count(), t.redo_count()), counts);
        let (a, b) = (undone, t.history_timeline_json());
        let kept = |s: &str| s.split(r#","redo""#).next().map(String::from);
        assert_eq!(kept(&a), kept(&b), "the undo steps and the live state");
        assert_ne!(a, b, "the redo step");
    }

    /// A step joined into the open one changes the document without a new
    /// undo entry: the count stays, the revision moves.
    #[cfg(feature = "tiles")]
    #[test]
    fn a_joined_step_moves_the_edit_revision() {
        let mut t = tool();
        t.crop(0, 0, 30, 15);
        let (depth, rev) = (t.undo_count(), t.edit_revision());
        t.continue_step();
        t.resize(20, 10);
        assert_eq!(t.undo_count(), depth, "setup: joined, no new step");
        assert!(t.edit_revision() > rev);
    }

    /// The case re-apply must still recognize: leaving the crop's state and
    /// coming back to it by redo is the SAME state.
    #[test]
    fn undo_then_redo_returns_to_the_same_node() {
        let mut t = tool();
        t.crop(0, 0, 20, 20);
        let cropped = t.history_node();
        assert!(t.undo());
        assert!(t.redo());
        assert_eq!(t.history_node(), cropped);
    }
}

/// ADR-112 §3 (2c): a v7 restore keeps its saved steps packed until they are
/// used. Built the way `restoreSavedSteps` builds them: each step as a live
/// stack (`begin_layer_restore_keep_history`, the layers,
/// `finish_layer_restore`), then `stash_live_as_snapshot`.
#[cfg(test)]
mod packed_restore_tests {
    use crate::ImageHorseTool;

    const W: u32 = 64;
    const H: u32 = 48;

    /// Layer `layer`'s pixels in step `step`: a different pattern per layer,
    /// soft alpha on every layer but the bottom (the straight-alpha RGB a
    /// canvas round trip would lose), and only layer `step % 4` changing from
    /// one step to the next, as a real history does.
    fn pixels(layer: usize, step: usize) -> Vec<u8> {
        let edits = (0..=step).filter(|s| s % 4 == layer).count() as u32;
        let mut px = vec![0u8; (W * H * 4) as usize];
        for (i, p) in px.chunks_exact_mut(4).enumerate() {
            let (x, y) = (i as u32 % W, i as u32 / W);
            p[0] = (x * 3 + layer as u32 * 50 + edits * 7) as u8;
            p[1] = (y * 5 + edits * 11) as u8;
            p[2] = (x ^ y) as u8;
            p[3] = if layer == 0 {
                255
            } else {
                ((x + y + edits) % 7 * 40) as u8
            };
        }
        px
    }

    fn build(t: &mut ImageHorseTool, step: usize) {
        t.begin_layer_restore_keep_history();
        for l in 0..4 {
            t.push_restored_layer(pixels(l, step), W, H, &format!("L{l}"), true, 1.0);
        }
        t.finish_layer_restore(3);
    }

    /// Steps 0..6 into undo, step 7 into redo, step 6 live: the restore's order.
    fn restored() -> ImageHorseTool {
        let mut t = ImageHorseTool::new(W, H);
        t.begin_layer_restore();
        for step in 0..6 {
            build(&mut t, step);
            assert!(t.stash_live_as_snapshot(1, &format!("step {step}")));
        }
        build(&mut t, 7);
        assert!(t.stash_live_as_snapshot(2, "step 7"));
        build(&mut t, 6);
        t
    }

    fn live_pixels(t: &ImageHorseTool) -> Vec<Vec<u8>> {
        t.layers.iter().map(|l| l.buf.data.clone()).collect()
    }

    fn expected(step: usize) -> Vec<Vec<u8>> {
        (0..4).map(|l| pixels(l, step)).collect()
    }

    #[test]
    fn restored_steps_hold_no_decoded_pixels_until_used() {
        let t = restored();
        let held: usize = t
            .hist
            .undo_stack
            .iter()
            .chain(&t.hist.redo_stack)
            .flat_map(|s| &s.layers)
            .map(|l| l.buf.data.len())
            .sum();
        assert_eq!(
            held,
            0,
            "decoded pixel bytes held by 7 restored steps of 4 layers (eager: {})",
            7 * 4 * W * H * 4
        );
        assert_eq!(
            live_pixels(&t),
            expected(6),
            "the live document is built as before"
        );
    }

    #[test]
    fn undo_and_redo_give_back_every_step_byte_for_byte() {
        let mut t = restored();
        for step in (0..6).rev() {
            assert!(t.undo(), "undo to step {step}");
            assert_eq!(live_pixels(&t), expected(step), "step {step}'s pixels");
            assert_eq!(t.layers.len(), 4);
            assert_eq!(
                t.layers[1].name, "L1",
                "the layer's name comes back with it"
            );
        }
        assert!(!t.undo(), "nothing before step 0");
        for step in 1..=7 {
            assert!(t.redo(), "redo to step {step}");
            assert_eq!(
                live_pixels(&t),
                expected(step),
                "step {step}'s pixels on redo"
            );
        }
    }

    type Png = std::sync::Arc<Vec<u8>>;

    /// The newest undo step, its layer PNGs and its composite PNG.
    fn packed_step(t: &ImageHorseTool) -> (&super::Snapshot, &[Png], &Png) {
        let snap = t.hist.undo_stack.back().expect("the step"); // allow: rust-panic
        let pngs = snap.packed.as_deref().expect("a restored step is packed"); // allow: rust-panic
        let composite = snap.png.get().expect("its composite is set when packed"); // allow: rust-panic
        (snap, pngs, composite)
    }

    /// ADR-113 "Measured" (12-18-2026): a packed one-layer step held its
    /// composite PNG beside its layer's PNG, the same pixels encoded twice
    /// (about 40 MB a step at 24 MP). It now points at the layer's PNG, and
    /// the bytes a save writes for it are the ones `composite_png` makes.
    #[test]
    fn a_one_layer_step_shares_its_layers_png_as_its_composite() {
        let mut t = ImageHorseTool::new(W, H);
        t.begin_layer_restore();
        t.push_restored_layer(pixels(0, 0), W, H, "Photo", true, 1.0);
        t.finish_layer_restore(0);
        assert!(t.stash_live_as_snapshot(1, "one layer"));
        let (snap, pngs, composite) = packed_step(&t);
        assert!(
            std::sync::Arc::ptr_eq(composite, &pngs[0]),
            "the composite is the layer's PNG, not a second encode"
        );
        let decoded = super::unpacked_layers(&snap.layers, pngs);
        assert_eq!(
            snap.encoded_png(),
            super::composite_png(&decoded, W, H).as_slice(),
            "the bytes a save writes are composite_png's"
        );
    }

    #[test]
    fn a_step_of_several_layers_keeps_its_own_composite() {
        let t = restored();
        let (snap, pngs, composite) = packed_step(&t);
        assert!(pngs.iter().all(|p| !std::sync::Arc::ptr_eq(composite, p)));
        let decoded = super::unpacked_layers(&snap.layers, pngs);
        assert_eq!(
            snap.encoded_png(),
            super::composite_png(&decoded, W, H).as_slice()
        );
    }

    /// The rule is the compositor's: one VISIBLE layer whose pixels are the
    /// composite shares its PNG even with hidden layers beside it.
    #[test]
    fn a_step_with_one_visible_opaque_layer_shares_that_layers_png() {
        let mut t = ImageHorseTool::new(W, H);
        t.begin_layer_restore();
        t.push_restored_layer(pixels(0, 0), W, H, "Photo", true, 1.0);
        t.push_restored_layer(pixels(1, 0), W, H, "Hidden", false, 1.0);
        t.finish_layer_restore(0);
        assert!(t.stash_live_as_snapshot(1, "one visible"));
        let (snap, pngs, composite) = packed_step(&t);
        assert!(std::sync::Arc::ptr_eq(composite, &pngs[0]));
        let decoded = super::unpacked_layers(&snap.layers, pngs);
        assert_eq!(
            snap.encoded_png(),
            super::composite_png(&decoded, W, H).as_slice()
        );
    }

    /// `push_restored_layer` takes its pixels by value now (the layer keeps
    /// wasm-bindgen's buffer); pixels of the wrong size still give a
    /// transparent layer of the canvas's size, as before.
    #[test]
    fn a_restored_layer_keeps_its_pixels_and_a_wrong_size_gives_a_blank_one() {
        let mut t = ImageHorseTool::new(W, H);
        t.begin_layer_restore();
        t.push_restored_layer(pixels(0, 3), W, H, "Photo", true, 1.0);
        t.push_restored_layer(vec![9u8; 12], W, H, "Short", true, 1.0);
        t.finish_layer_restore(0);
        assert_eq!(t.layers[0].buf.data, pixels(0, 3));
        assert_eq!(t.layers[1].buf.data, vec![0u8; (W * H * 4) as usize]);
        assert_eq!((t.layers[1].buf.width, t.layers[1].buf.height), (W, H));
    }

    /// Review on #576: a layer whose decoded pixels pass the png crate's
    /// default 64 MiB `Limits` must still unpack. It does, because in png 0.18
    /// the limit counts the decoder's own scratch (one row, ancillary chunks),
    /// not the output buffer `decode_png` allocates. 4200×4100 RGBA is
    /// 68.9 MB. If a png bump ever counts the output, this goes red instead of
    /// undo quietly giving back a transparent layer.
    #[test]
    fn a_layer_past_64_mib_unpacks_byte_for_byte() {
        let (w, h) = (4200u32, 4100u32);
        assert!(
            (w * h * 4) as usize > 64 * 1024 * 1024,
            "setup: past the default limit"
        );
        let mut l = crate::layer::Layer::new(1, "big".into(), w, h);
        for (i, b) in l.buf.data.iter_mut().enumerate() {
            *b = (i % 251) as u8;
        }
        let print = crate::capture::PixelPrint::of(&l.buf);
        let png = super::PackPool::default().png(print, &l.buf);
        let back = super::unpacked_layers(&[l.clone_without_pixels()], &[png]);
        // Not assert_eq!: a failure would print 69 MB.
        assert!(
            back[0].buf.data == l.buf.data,
            "the large layer's pixels come back as stored"
        );
    }

    #[test]
    fn the_budget_counts_a_packed_step_at_its_decoded_size() {
        let t = restored();
        let one = 4 * (W * H * 4) as usize;
        for s in &t.hist.undo_stack {
            assert_eq!(s.bytes(), one, "{}", s.label);
        }
    }

    #[test]
    fn layers_left_alone_between_steps_share_one_png() {
        let t = restored();
        let pngs: Vec<_> = t
            .hist
            .undo_stack
            .iter()
            .flat_map(|s| s.packed.as_ref().expect("packed")) // allow: rust-panic (test)
            .collect();
        let distinct = pngs
            .iter()
            .enumerate()
            .filter(|(i, p)| !pngs[..*i].iter().any(|q| std::sync::Arc::ptr_eq(q, p)))
            .count();
        // 4 layers in step 0, then one changed layer per step.
        assert_eq!(pngs.len(), 24);
        assert_eq!(distinct, 4 + 5);
    }

    #[test]
    fn a_save_writes_the_same_frame_packed_or_decoded() {
        let mut t = restored();
        let packed = t.capture_state();
        // Undo to the bottom, redo to the top, then undo once: back where the
        // restore left off, with every step a decoded snapshot again (the
        // ones undo and redo push are built from the live stack).
        while t.undo() {}
        while t.redo() {}
        assert!(t.undo());
        assert!(t
            .hist
            .undo_stack
            .iter()
            .chain(&t.hist.redo_stack)
            .all(|s| !s.is_packed()));
        assert_eq!((t.hist.undo_stack.len(), t.hist.redo_stack.len()), (6, 1));
        assert_eq!(live_pixels(&t), expected(6));
        assert_eq!(t.capture_state(), packed, "the saved frame, byte for byte");
    }
}
