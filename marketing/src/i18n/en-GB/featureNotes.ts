import type { Lagging } from "../words";

// Only the lines that spell a word differently. See es/featureNotes.ts.
export default {
  // ── the engineering lines ──
  "fill-color-and-stroke.detail": "Every swatch row is seven across and two rows tall, with grey and brown in the mix now. The row's + opens Edit swatches: take a colour off, add the one you picked, or Reset to the site colours, then OK. Your palette stays on this device. The checkerboard swatch is transparent, and a shape with no stroke given a transparent fill gets a stroke, so it can't vanish. The outline lives under Stroke, which starts at None. Diagram shapes can still fill with a gradient or the photo underneath pixelated.",
  "text-shadow.detail": "Shared colour / opacity / offset / blur; offset + box-blurred silhouette rendered in Rust, tile grown so Align sees it.",
  "placement-grid.detail": "Nine-cell grid in the Text and Shapes panels; Rust centres the bounding box in the cell (align_annotation) as one undo step.",
  "color-picker.detail": "Edit → Colour Picker; 11×11 magnifier sourced from Rust get_pixel_region.",
  "color-picker-history.detail": "Per-session list under Edit → Colour Picker; same list UI as guides.",
  "photoshop-psd.detail": "Drop one on the window or use Browse Files; it opens as a new photo. Save with Export's PSD tile. Layer masks and one plain colour overlay stay editable, text and shapes are drawn into their layer, and 16-bit opens as 8-bit. CMYK and 32-bit files are turned away with what to do instead.",
  "image-horse-project-file-ihorse.detail": "Save Project in Export (the IHORSE tile), the command palette or Settings › Import / Export. Drop a .ihorse on the window to open it. Every layer, mask and colour overlay is kept; hidden layers and what a mask hides travel with the file, and Save says so. No undo history. The status bar names the file and says when your edits aren't in it yet. imagehorse.app/ihorse opens one in the browser.",
  "mcp-connections-preview-beta-settings-beta.detail": "A readiness checklist, an access summary and three example prompts. The account-access switch stays greyed out until sign-in checks and the server side are switched on (ADR-095).",
  "voice-commands.detail": "Runs palette commands, numbers and “again”, and edits the photo: draw, write, recolour, move, adjust, layers. Deleting a layer or everything asks first; deleting one shape doesn't, and Undo brings it back. Your browser turns the speech into text (Chrome → Google, Edge → Microsoft, Safari on the device or Apple); never a photo, nothing to our server. On by default; Settings › Security turns it off.",
  "responsive-snapped-windows.detail": "One useBreakpoint hook: the top bar goes icon-only when its labelled row, Voice included, doesn't fit; overlay drawers below ~900px; phone surface below ~600px.",
  "one-header-row-on-every-second-step-dialog.detail": "One PaneHeader, a 1fr auto 1fr grid, so the title stays centred; Back and close are the same 24px button.",

  // ── "Just shipped" ──
  "v10.13.3": "Voice commands (Beta) edit the photo: draw a shape, write text, then change its colour, size or place, adjust the photo, and work the layers. Each edit is one undo step.",
} satisfies Lagging;
