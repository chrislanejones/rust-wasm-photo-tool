import type { Partly } from "../words";
import type { toolPages } from "../en-US/toolPages";

export default {
  "annotate-image.does.1": "Arrows, boxes, circles, diamonds, triangles, lines and stars, in any colour",
  "annotate-image.does.6": "Emoji, and stamps you can move, retype and recolour",
  "annotate-image.does.9": "Move, recolour or delete anything right up until export",
  "annotate-image.part.1.body": "An arrow you drew an hour ago is still an arrow. It can be dragged, recoloured, resized or deleted, because annotations are kept as a list of shapes rather than burnt into the pixels. They are only flattened when you export, and the original stays untouched underneath.",
  "batch-image-editor.does.11": "Or name each file from its colours, tone and subject",
  "batch-image-editor.part.1.body": "AI Rename measures each photo — its main colour, light or dark, photo or screenshot, a rough subject like portrait, nature or sky — and builds a filename from that. So a folder of DSC_0431.JPG becomes dark-blue-portrait and bright-white-screenshot, which you can at least search. It runs in the engine on your machine, with no account and no per-image cost. It describes; it does not recognise. It will never tell you the photo is a golden retriever.",
  "clone-stamp.does.3": "Stroke Stabiliser smooths a shaky hand",
  "clone-stamp.part.2.title": "Stabiliser",
  "blur-image.image": "The editor in its dark palette with the Paint panel open: brush size, opacity, hardness and Stroke Stabiliser, over a Tokyo crossing.",
  "image-compressor.image": "The editor open to Resize and Compress, with a grey Buick Envision scaled to 80 per cent and its weight passing Google’s PageSpeed limit.",
  "pixelate-image.image": "The editor open to Magic Wand, with the sky selected right up to the roof and bonnet of a white Grand Wagoneer.",
} satisfies Partly<typeof toolPages>;
