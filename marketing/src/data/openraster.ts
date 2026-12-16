import { PSD_IN_EDITOR } from "../site/flags";

/* The questions on the layered-file pages (/openraster, /what-is-ora,
 * /ora-to-png, /ora-to-psd, /psd-viewer). One list per page, read twice:
 * the page renders it as the visible FAQ, and seo.ts puts the same pairs in
 * the page's JSON-LD. Google only allows FAQPage markup for questions that are
 * actually on the page, and sharing the array is what makes that impossible to
 * get wrong.
 *
 * `links` turns a phrase of the answer into a link on the page. The JSON-LD
 * gets the answer as plain text, so the words must appear in `a` verbatim.
 */
export interface Faq {
  q: string;
  a: string;
  links?: readonly { text: string; to: string }[];
}

export const OPENRASTER_FAQ: readonly Faq[] = [
  {
    q: "Is my .ora file uploaded when I open it on this page?",
    a: "No. The archive is unzipped and drawn by this browser tab. Nothing is sent to a server, and the viewer keeps working with the network switched off.",
  },
  {
    q: "Can I still edit my text after a round trip?",
    a: "Not as text. Image Horse bakes text and shapes into their layer's pixels on export, so they come back as paint.",
  },
  {
    q: "Does Photoshop open .ora files?",
    a: "Not natively. Use the PSD export on this page — layers, names, opacity, blend modes and offsets carry across — or open the .ora in Krita or GIMP and save a PSD there.",
    links: [{ text: "PSD export", to: "/ora-to-psd" }],
  },
  {
    q: "Is .ora the same as Krita's .kra?",
    a: "No. Both are ZIP archives, but .kra carries Krita-specific data. .ora is the shared format that any editor can read.",
  },
  {
    q: "Why is a .ora bigger than a PNG of the same picture?",
    a: "It holds one full PNG per layer, plus a flattened copy of the whole picture and a small thumbnail. Five layers is roughly six PNGs.",
  },
  {
    q: "What resolution do I get?",
    a: "The canvas size written in the file, pixel for pixel. Nothing is scaled.",
  },
];

export const WHAT_IS_ORA_FAQ: readonly Faq[] = [
  {
    q: "How do I open a .ora file?",
    a: "Drop it on this page to see its layers without installing anything, or open it in Krita, GIMP, MyPaint or Image Horse.",
    links: [{ text: "Image Horse", to: "editor" }],
  },
  {
    q: "How do I convert a .ora file?",
    a: "Open it above and press PNG for a flattened image, or PSD for a layered Photoshop file. Both are made in your browser. There are dedicated pages for .ora to PNG and .ora to PSD.",
    links: [
      { text: ".ora to PNG", to: "/ora-to-png" },
      { text: ".ora to PSD", to: "/ora-to-psd" },
    ],
  },
  {
    q: "Is .ora a Krita file?",
    a: "Krita reads and writes it, but .ora is not Krita's own format — that's .kra. OpenRaster is the shared one any editor can open.",
  },
];

export const ORA_TO_PNG_FAQ: readonly Faq[] = [
  {
    q: "Is the PNG the same as the one already inside the .ora?",
    a: "Not quite. Every .ora carries a flattened mergedimage.png as saved by the last app. Saving as PNG re-composites from the layers as you see them now, so hidden layers and blend modes are respected. Pick As saved in the view toggle to see the stored one.",
  },
  {
    q: "What resolution do I get?",
    a: "The canvas size written in the file, pixel for pixel. Nothing is scaled.",
  },
  {
    q: "Can I go the other way, PNG to .ora?",
    a: "Yes — open the PNG in the editor, add your layers, and use Export as .ora.",
    links: [{ text: "the editor", to: "editor" }],
  },
];

export const ORA_TO_PSD_FAQ: readonly Faq[] = [
  {
    q: "Will my text layers be editable in Photoshop?",
    a: "No. OpenRaster has no text layers — whatever app made the file already painted the text into pixels. The PSD keeps those pixels on their own layer.",
  },
  {
    q: "Why is the PSD bigger than the .ora?",
    a: "PNG compresses harder than PSD's run-length encoding. Expect two to four times the size for photographic layers; flat artwork stays close.",
  },
  {
    q: "Can I convert PSD to .ora here?",
    a: "Yes. Open the PSD in the PSD viewer and save it as .ora. Layer groups are flattened, and anything the viewer can't carry across, like adjustment layers, is listed for that file.",
    links: [{ text: "PSD viewer", to: "/psd-viewer" }],
  },
  PSD_IN_EDITOR
    ? {
        q: "Does the Image Horse editor open PSD files?",
        a: "Yes. Import the .psd and it opens as a new photo with its layers; export a layered .psd the same way.",
      }
    : {
        q: "Does the Image Horse editor open PSD files?",
        a: "Not yet: PSD in the editor is being built. Until then, open the PSD on this site, save it as .ora, and import that.",
        links: [{ text: "being built", to: "/in-the-works" }],
      },
];

export const PSD_VIEWER_FAQ: readonly Faq[] = [
  {
    q: "Do I need Photoshop or an Adobe account?",
    a: "No. This page reads the file itself, in your browser. There is nothing to install and no account to make.",
  },
  {
    q: "Is my PSD uploaded anywhere?",
    a: "No. It is opened on your own computer, in this tab. Closing the tab is the end of it.",
  },
  {
    q: "Which PSD files open here?",
    a: "8-bit RGB ones, which is most of them. A 16-bit, CMYK or .psb file is turned away with the reason, and Photoshop can save an 8-bit RGB copy that opens.",
  },
  {
    q: "What carries across from the PSD?",
    a: "Each layer's name, order, opacity and position, and whether it was hidden. Layer groups are flattened into one stack. Adjustment layers, masks and layer styles aren't applied; As saved shows the file's own flattened picture with them.",
  },
  {
    q: "Can I save it as something else?",
    a: "Yes: a PNG, a .ora that Krita and GIMP open, a zip with every layer as a PNG, or a fresh .psd.",
  },
  {
    q: "Is it free?",
    a: "Yes. Opening, viewing and converting a layered file needs no account and costs nothing.",
  },
];
