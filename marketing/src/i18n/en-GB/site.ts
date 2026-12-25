import type { Partly } from "../words";
import type { site } from "../en-US/site";

export default {
  "footer.about": "Image Horse is a free online photo editor for cropping, resizing, annotating, compressing, retouching and organising images. Most editing happens directly in your browser, so your photos don’t need to be uploaded just to edit them.",
  "nav.annotate-image.detail": "Arrows, boxes, circles, diamonds, triangles, stars, numbered pins, speech bubbles, text in real typefaces, emoji, and stamps with any word (APPROVED, PAID…) that you can retype later. Turn any shape by its handle. Everything stays an object you can move, recolour or delete until you export. Snap to a nine-cell grid to line things up.",
  "nav.ihorse.detail": "A .ihorse keeps every layer, mask and colour overlay, and the text, arrows and pins you added, still editable. Open the sample on the page and take it apart: hide layers, inspect a mask, pick out an object — in the tab, never uploaded.",
  "nav.design-system.desc": "The editor's colours, typography, controls, and interaction rules.",
  "nav.design-system.detail": "How the editor looks and behaves, and why: both themes with their real colour values, the type scale, the spacing, every shared control, how loading and errors show, and the accessibility rules each panel is held to.",
} satisfies Partly<typeof site>;
