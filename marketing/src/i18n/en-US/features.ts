import { defineCopy } from "../words";

export const features = defineCopy("features", {
  "eyebrow": "Features · {count} of them, from the repo’s own list",
  "heading": "Everything the editor does, in plain words.",
  "lede":
    "Mark up a screenshot, edit a photo, get files ready to send. The editing tools run on your own machine and are free. Search for a feature, or jump to a group. Each row has a plain line first; open it for the engineering line.",
  "note.title": "Don’t know what it’s called?",
  "note.body": "Search by the job: blur, crop, shrink.",

  "index": "Feature index",
  "find": "Find a feature",
  "find.placeholder": "crop, blur, text, SVG…",
  "jump": "Jump to a group",
  "found": {
    one: "{count} feature matches “{query}”",
    other: "{count} features match “{query}”",
  },
  "everything": "Show everything",
  "none": "Nothing on the list matches that. Try a shorter word.",

  // Pressing one searches for the word itself, so each must find something.
  "quick": "People look for",
  "quick.crop": "crop",
  "quick.blur": "blur",
  "quick.text": "text",
  "quick.compress": "compress",
  "quick.svg": "SVG",
  "quick.undo": "undo",
  "quick.batch": "batch",
  "quick.share": "share",
  "quick.beta": "Beta",

  "group.count": "{hits} of {count}",
  "group.up": "Index ↑",
  "group.all": "Show all {count} in this group",
  "group.fewer": "Show fewer",
  // `short` is the index label, where the full name is too long.
  "group.annotate.name": "Mark up screenshots",
  "group.annotate.short": "Mark up",
  "group.annotate.blurb":
    "Arrows, numbered pins, labels, shapes and text on a screenshot or a photo. Every mark is its own object until you flatten it, so you can move it, recolor it or undo it later.",
  "group.enhance.name": "Edit photos",
  "group.enhance.short": "Edit photos",
  "group.enhance.blurb":
    "Make the photo look better and weigh less. Sliders, presets and levels preview live on your own picture.",
  "group.export.name": "Prepare files for sharing",
  "group.export.short": "Prepare files",
  "group.export.blurb":
    "Get photos in, get them out at the size and in the format you need, and share a link when you want to.",
  "group.select.name": "Select & mask",
  "group.select.short": "Select & mask",
  "group.select.blurb":
    "Pick exactly the pixels you mean — by color, by edge, or by hand — and everything you do next stays inside the marching ants.",
  "group.edit.name": "Edit & layout",
  "group.edit.short": "Edit & layout",
  "group.edit.blurb": "Crop, rotate, line things up, and compare before with after.",
  "group.layers.name": "Layers & history",
  "group.layers.short": "Layers & history",
  "group.layers.blurb":
    "Nothing is lost. Every step is in the history, every photo keeps its own session, and layers survive a reload.",
  "group.privacy.name": "Privacy, sync & settings",
  "group.privacy.short": "Privacy & sync",
  "group.privacy.blurb":
    "Local editing keeps your photos in this browser. Your settings can follow you across tabs, and across devices when you sign in. Cloud copies, share links and the AI tools send a photo only when you turn them on.",
  "group.hood.name": "Under the hood",
  "group.hood.short": "Under the hood",
  "group.hood.blurb": "The plumbing that keeps the rest fast and consistent.",

  "new": "Just shipped",
  "new.lede": "The {count} newest feature notes, straight from the <a>Trail Log</a>, so this page can’t fall behind.",
  // January to December, one space between.
  "months": "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec",
  "close": "{count} of them, and the editing ones are all free.",
  "close.log": "See what shipped this month",
});
