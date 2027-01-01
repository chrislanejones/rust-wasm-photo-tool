//! `frame` — where the opened file sat in the document (ADR-127).
//!
//! A file that was OPENED keeps its own size: a PNG with clear margins opens,
//! saves and exports with them. A picture pasted or dropped onto a canvas is
//! still trimmed. The pixels can't tell the two apart, so the document
//! remembers which it is: one box, set by the call that opened the file.
//!
//! * `File`: export is the box, grown to hold anything drawn outside it.
//! * `Page` (New Canvas): export is the drawn pixels; the box only when
//!   nothing is drawn (#746).
//! * none: the drawn pixels. Every photo saved before the field, and a
//!   document whose size was chosen outright (a crop, a canvas size).
//!
//! ⚠️ EVERY PLACE THAT SETS `self.width` MUST MOVE OR DROP THE BOX. A stale one
//! exports a clear band beside the picture and nothing fails. Two nets under
//! that: `frame()` answers none for a box outside the document, and
//! `tests/file_frame.rs` drives every place there is.

use crate::{tight_bbox, ImageHorseTool, PageBox};
use wasm_bindgen::prelude::*;

/// What the box is. The numbers are saved (`Op::Frame`, the archive's `FRAM`
/// section): never renumber. 0 is "none" on the wire.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum FrameKind {
    File = 1,
    Page = 2,
}

/// The box, in document pixels, and what it is.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct DocFrame {
    pub kind: FrameKind,
    pub at: PageBox,
}

impl DocFrame {
    /// From the saved form. An unknown kind or an empty box is none.
    pub fn from_parts(kind: u8, x: u32, y: u32, w: u32, h: u32) -> Option<DocFrame> {
        let kind = match kind {
            1 => FrameKind::File,
            2 => FrameKind::Page,
            _ => return None,
        };
        (w > 0 && h > 0).then_some(DocFrame {
            kind,
            at: (x, y, w, h),
        })
    }

    /// The saved form: `[kind, x, y, w, h]`.
    pub fn parts(&self) -> [u32; 5] {
        let (x, y, w, h) = self.at;
        [self.kind as u32, x, y, w, h]
    }

    /// The same frame, its box moved by `f`.
    pub(crate) fn map(self, f: impl FnOnce(PageBox) -> PageBox) -> DocFrame {
        DocFrame {
            at: f(self.at),
            ..self
        }
    }

    fn inside(&self, w: u32, h: u32) -> bool {
        let (x, y, fw, fh) = self.at;
        x.checked_add(fw).is_some_and(|r| r <= w) && y.checked_add(fh).is_some_and(|b| b <= h)
    }
}

/// The smallest box holding both.
pub(crate) fn union(a: PageBox, b: PageBox) -> PageBox {
    let (x, y) = (a.0.min(b.0), a.1.min(b.1));
    let right = (a.0 + a.2).max(b.0 + b.2);
    let bottom = (a.1 + a.3).max(b.1 + b.3);
    (x, y, right - x, bottom - y)
}

#[wasm_bindgen]
impl ImageHorseTool {
    /// Say what this document's frame is: `kind` 1 = an opened file, 2 = a New
    /// Canvas page, anything else = none; the box in document pixels. Called
    /// where a file is opened and where a saved one is restored, and never
    /// when a picture is added to an open document. No history step.
    pub fn set_frame(&mut self, kind: u8, x: u32, y: u32, w: u32, h: u32) {
        self.frame = DocFrame::from_parts(kind, x, y, w, h);
    }

    /// The frame as `[kind, x, y, w, h]`, empty for none.
    pub fn get_frame(&self) -> Vec<u32> {
        self.frame().map(|f| f.parts().to_vec()).unwrap_or_default()
    }
}

impl ImageHorseTool {
    /// The frame, if its box lies inside the document. A `Page` needs its
    /// Canvas too: with that gone, the document is the picture.
    pub(crate) fn frame(&self) -> Option<DocFrame> {
        self.frame.filter(|f| {
            f.inside(self.width, self.height)
                && (f.kind == FrameKind::File || self.canvas_idx().is_some())
        })
    }

    /// The opened file's box, when the document has one.
    pub(crate) fn file_box(&self) -> Option<PageBox> {
        self.frame()
            .filter(|f| f.kind == FrameKind::File)
            .map(|f| f.at)
    }

    /// What a save or an export crops to, given the box of what is drawn.
    pub(crate) fn framed(&self, drawn: Option<PageBox>) -> Option<PageBox> {
        match (self.frame(), drawn) {
            (Some(f), Some(d)) if f.kind == FrameKind::File => Some(union(f.at, d)),
            (Some(f), None) => Some(f.at),
            (_, drawn) => drawn,
        }
    }

    /// The box `set_artboard_border` rebuilds the document around, and the
    /// frame it leaves, both in today's document pixels.
    ///
    /// An opened file: everything it would export, every pixel its layers hold,
    /// and the file's own box. The pixels are read layer by layer, hidden and
    /// masked ones too: the rebuild cuts what lies outside this box, and
    /// showing the layer again could not bring it back. Any other document: the
    /// bottom picture's drawn pixels, as before, which become the page (an
    /// empty page keeps the one it had).
    pub(crate) fn border_box(&self, photo_idx: usize) -> (PageBox, DocFrame) {
        if let Some(file) = self.frame().filter(|f| f.kind == FrameKind::File) {
            let held = self
                .layers
                .iter()
                .filter(|l| !l.is_canvas())
                .filter_map(|l| tight_bbox(&l.buf.data, self.width, self.height));
            return (held.fold(self.excluding_background_box(), union), file);
        }
        let drawn = tight_bbox(&self.layers[photo_idx].buf.data, self.width, self.height);
        let around = drawn.unwrap_or((0, 0, self.width, self.height));
        let page = match (drawn, self.frame()) {
            (None, Some(page)) => page,
            _ => DocFrame {
                kind: FrameKind::Page,
                at: around,
            },
        };
        (around, page)
    }
}
