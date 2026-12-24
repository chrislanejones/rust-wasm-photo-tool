import { defineCopy } from "../words";

// The tools' names and one-liners are the menu's (site.ts, "nav.…").
export const tools = defineCopy("tools", {
  "eyebrow": { one: "Tools · {count} page", other: "Tools · {count} pages" },
  "heading": "Every tool, by the job you came to do.",
  "lede": "Each tool has a page of its own that says what it does and where it runs. Pick the job; the editor is one press away from any of them.",
  "key.solid": "Solid box: runs on your computer",
  "key.dashed": "Dashed box: runs on a server",
  "runs.local": "Your computer",
  "runs.both": "Mostly your computer",
  "runs.server": "A server · Pro",

  "job.count": { one: "{n} · {count} page", other: "{n} · {count} pages" },
  "job.enhance.title": "Fix and size a photo",
  "job.enhance.sub": "Crop it, correct it, shrink it.",
  "job.create.title": "Mark it up",
  "job.create.sub": "Arrows, pins, text and paint on their own layers.",
  "job.edit.title": "Hide what should not show",
  "job.edit.sub": "Blur or pixelate a face, a plate or a number.",
  "job.select.title": "Cut things out",
  "job.select.sub": "Background removal and the AI pass run on a server, so they need Pro and a connection, and Pro is not open yet. The Magic Eraser runs on your computer.",
  // Shown instead once Pro can be bought (PRO_OPEN, site/flags.ts).
  "job.select.sub.open": "Background removal and the AI pass run on a server, so they need Pro and a connection. The Magic Eraser runs on your computer.",
  "job.batch.title": "Do a whole folder",
  "job.batch.sub": "One change, every photo, one pass.",
  "job.principle.title": "Where your photos go",
  "job.principle.sub": "Two pages that say plainly what stays on your computer.",
  "job.formats.title": "Open and convert layered files",
  "job.formats.sub": "Every one of these reads the file in your browser tab.",

  "principle.image-editor-no-upload.title": "No-upload image editor",
  "principle.image-editor-no-upload.desc": "Your pictures stay on your computer. Here is exactly where the line is.",
  "principle.offline-photo-editor.title": "Offline photo editor",
  "principle.offline-photo-editor.desc": "Keeps editing and exporting when the network drops.",
  "format.openraster": "See the layers of an OpenRaster file and convert it.",
  "format.what-is-ora": "The short answer, and which apps open one.",
  "format.ora-to-png": "Flatten a layered file to one picture.",
  "format.psd-viewer": "Open a Photoshop file without Photoshop.",
  "format.ora-to-psd": "Turn a layered .ora into a layered PSD.",
  "format.ihorse": "A photo you can keep editing.",

  "closing.heading": "Not sure which one?",
  "closing.body": "Open the editor and they are all there. Nothing to install, no account.",
  "closing.features": "See the full feature list",
});
