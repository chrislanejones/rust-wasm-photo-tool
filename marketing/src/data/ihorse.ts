import type { Faq } from "./openraster";

/* The questions on /ihorse. Read twice, like the OpenRaster lists: the page
 * renders them, and seo.ts puts the same pairs in the page's JSON-LD, so the
 * markup can never name a question the visitor cannot see. Answers are plain
 * text; `links` makes a phrase of one a link on the page. */
export const IHORSE_FAQ: readonly Faq[] = [
  {
    q: "Is my project uploaded when I open it on this page?",
    a: "No. The file is unzipped and drawn by this browser tab. Nothing is sent to a server, and the viewer keeps working with the network switched off once the page has loaded.",
  },
  {
    q: "What's the difference between .ihorse and .ora?",
    a: "Both are ZIPs of PNG layers. A .ora is the open format other editors read, so Image Horse writes its text, arrows and pins into it as paint. A .ihorse is Image Horse's own: the same layers, plus every text and shape as an object you can still edit, masks, and color overlays.",
    links: [{ text: ".ora", to: "/openraster" }],
  },
  {
    q: "Can Krita, GIMP or Photoshop open a .ihorse?",
    a: "No. Use .ora to move layers to Krita or GIMP, or a PNG to share the finished picture. Any ZIP tool can open a .ihorse and show you its PNGs, though.",
  },
  {
    q: "Does a project include my undo history?",
    a: "No. Version 1 saves the document as it is now, not how it got there. That keeps files small, and it means nothing you undid travels with the file.",
  },
  {
    q: "What does the editor warn me about when I save one?",
    a: "Anything in the file the picture doesn't show: hidden layers, layers at 0% opacity, and the pixels a mask hides. They are all saved, because a project is for picking the work up again. Send a PNG when you mean to send only the picture.",
  },
  {
    q: "Why does the text here look slightly different from the editor?",
    a: "Text and shapes are stored as objects, and only the editor's engine draws them exactly. This page draws them with the browser's own canvas, close but not identical. As saved shows the picture the editor drew, exactly as it was saved.",
  },
  {
    q: "How do I open a project in the editor?",
    a: "Drop the .ihorse on the editor, or use Open project in Settings › Import / Export. It opens as a new photo in your gallery and never replaces the one you are working on.",
    links: [{ text: "the editor", to: "editor" }],
  },
];
