// The gallery, New/Upload, the phone screens and Copy look.

export const gallery = {
  // Any photo, wherever it is drawn: the gallery, the full-screen gallery, the phone.
  "gallery.photo.loading": "Loading {name}",
  "gallery.photo.notShown": "{name} could not be displayed",
  "gallery.photo.notLoaded": "This photo couldn't be loaded.",
  "gallery.photo.previous": "Previous photo",
  "gallery.photo.next": "Next photo",
  "gallery.photo.position": "{place} of {total}",
  "gallery.photo.opening": "Opening {name}",

  // The bar itself.
  "gallery.bar.loading": { one: "Loading {count} photo…", other: "Loading {count} photos…" },
  "gallery.bar.close": "Close Gallery",
  "gallery.bar.scrollUp": "Scroll up",
  "gallery.bar.scrollDown": "Scroll down",
  "gallery.bar.scrollLeft": "Scroll left",
  "gallery.bar.scrollRight": "Scroll right",

  // The count: "12 photos · 24 max". <n> is a number in a small box.
  "gallery.count.selected": "Selected: <n>{selected}</n> of <n>{total}</n>",
  "gallery.count.photos": { one: "<n>{count}</n> photo", other: "<n>{count}</n> photos" },
  "gallery.count.max": "<n>{max}</n> max",
  "gallery.count.limit": "Gallery limit",
  "gallery.count.limit.title": "Gallery photos per session",
  "gallery.count.limit.loggedOut": "Logged out",
  "gallery.count.limit.loggedIn": "Logged in",
  "gallery.count.limit.paid": "Paid · {price}",

  // Previous / Next photo: "5 of 9", and "3 selected" beside it.
  "gallery.nav.photo": "Photo",
  "gallery.nav.position": "<n>{place}</n> of <n>{total}</n>",
  "gallery.nav.ticked": { one: "selected", other: "selected" },
  "gallery.nav.first": "This is the first photo",
  "gallery.nav.last": "This is the last photo",
  "gallery.nav.comparing": "Finish comparing to change photo",
  "gallery.nav.finishEdit": "Place or cancel what you're editing first",
  "gallery.nav.group": "Photo navigation",

  // The bar's buttons. "({count})" is how many photos are ticked; the `.name`
  // is what a screen reader hears, and starts with the words on the button.
  "gallery.action.unselect": "Unselect",
  "gallery.action.unselect.tooltip": "Clear selection",
  "gallery.action.export": "Export",
  "gallery.action.export.long": "Export or Share Image",
  "gallery.action.export.tooltip": "Export or share image",
  "gallery.action.exportSelected": "Export ({count})",
  "gallery.action.exportSelected.name": {
    one: "Export ({count}) selected image",
    other: "Export ({count}) selected images",
  },
  "gallery.action.exportSelected.tooltip": {
    one: "Export or share the selected image",
    other: "Export or share the {count} selected images",
  },
  "gallery.action.deleteSelected": "Delete ({count})",
  "gallery.action.deleteSelected.name": {
    one: "Delete ({count}) selected image",
    other: "Delete ({count}) selected images",
  },
  "gallery.action.deleteSelected.tooltip": {
    one: "Delete the selected image",
    other: "Delete the {count} selected images",
  },

  // Compress.
  "gallery.compress": "Compress",
  "gallery.compress.info":
    "One click, aiming at a web-ready file (~200\u00a0KB): it re-encodes the photo, and if either side is over <b>2500\u00a0px</b> it scales the image down as well.",
  "gallery.compress.info.limit":
    "It stops at 1280\u00a0px on the long edge, so it will never shrink a photo to mush chasing the target. The green badge on the thumbnail shows what you saved.",
  "gallery.compress.selected": "Compress Selected",
  "gallery.compress.selected.tooltip": "Compress the selected photos",
  "gallery.compress.image": "Compress Image",
  "gallery.compress.image.tooltip": "Compress the photo on the canvas",
  "gallery.compress.all": "Compress All",
  "gallery.compress.all.tooltip": "Compress every photo in the gallery",

  // Comparing two photos. <n> is a number in a small box.
  "gallery.compare": "Compare",
  "gallery.compare.name": "Compare two photos",
  "gallery.compare.stop": "Stop comparing",
  "gallery.compare.pick": "Pick {total} photos to compare",
  "gallery.compare.picked": "<n>{picked}</n> of <n>{total}</n>",
  "gallery.compare.comparing": "Comparing <n>{total}</n> photos",
  "gallery.compare.opening": "Opening the second photo…",
  "gallery.compare.info.pick":
    "Tick two photos to compare them. The open photo is B; if neither is open, the second one you tick opens.",
  "gallery.compare.info.modes":
    "The Compare bar under the photo shows what changed, as an Overlay, Side by side, Blink or Slider. Untick one to pick another.",
  "gallery.compare.info.stop":
    "The X here, the top bar's Compare button or a click outside the gallery ends compare mode.",
  "gallery.compare.info.stop.compact":
    "The Stop comparing button in this tab or a click outside the gallery ends compare mode.",

  // Select ▾: tick photos by a rule. Edited and Unedited are photos; Invert is a command.
  "gallery.selectBy": "Select",
  "gallery.selectBy.name": "Select by",
  "gallery.selectBy.tooltip": "Tick photos by a rule — Shift adds to the ticks",
  "gallery.selectBy.portrait": "Portrait",
  "gallery.selectBy.landscape": "Landscape",
  "gallery.selectBy.square": "Square",
  "gallery.selectBy.larger": "Larger than…",
  "gallery.selectBy.larger.size": "File size",
  "gallery.selectBy.larger.apply": "Tick",
  "gallery.selectBy.edited": "Edited",
  "gallery.selectBy.unedited": "Unedited",
  "gallery.selectBy.invert": "Invert",
  "gallery.selectBy.duplicates": "Find duplicates…",
  "gallery.selectBy.duplicates.tooltip": "Group photos that look the same and tick the extra copies",

  // Find duplicates. "Tick" is ticking a photo's checkbox.
  "gallery.duplicates.title": "Find duplicates",
  "gallery.duplicates.working": { one: "Comparing {count} photo…", other: "Comparing {count} photos…" },
  "gallery.duplicates.failed": "Couldn't compare the photos.",
  "gallery.duplicates.none": "No look-alikes among {checked} photos.",
  "gallery.duplicates.found": {
    one: "{count} group of look-alikes among {checked} photos. Ticked photos join the gallery selection; nothing is deleted here.",
    other:
      "{count} groups of look-alikes among {checked} photos. Ticked photos join the gallery selection; nothing is deleted here.",
  },
  "gallery.duplicates.group": { one: "Group {number}: {count} photo", other: "Group {number}: {count} photos" },
  // Shown only when {edited} is 2 or more.
  "gallery.duplicates.group.edited":
    "{edited} of these are edited, so none is ticked. Tick the ones to delete yourself.",
  "gallery.duplicates.keep": "Keep",
  "gallery.duplicates.sizeUnknown": "Size unknown",
  "gallery.duplicates.edited": "Edited",
  "gallery.duplicates.notEdited": "Not edited",
  "gallery.duplicates.tick": "Tick",
  "gallery.duplicates.tick.name": "Tick {name}",
  "gallery.duplicates.apply": "Tick {count} in gallery",

  // One thumbnail: its buttons, badge and right-click menu.
  "gallery.thumb.open": "Select photo {name}",
  "gallery.thumb.remove": "Remove",
  "gallery.thumb.remove.name": "Remove image",
  "gallery.thumb.select": "Select",
  "gallery.thumb.select.name": "Select image",
  "gallery.thumb.deselect": "Deselect",
  "gallery.thumb.larger": "{percent}% larger than the uploaded file",
  "gallery.thumb.smaller": "{percent}% smaller than the uploaded file",
  "gallery.thumb.compareWith": "Compare with this",
  // While comparing, the checkbox picks the two photos.
  "gallery.thumb.pick": "Pick to compare",
  "gallery.thumb.pick.full": "Two photos are picked — untick one first",
  "gallery.thumb.unpick": "Unpick",
  // In Batch, a ticked photo is an Exception and the others are Main.
  "gallery.thumb.exception": "Exception",
  "gallery.thumb.exception.tooltip": "Exception — treat this photo differently",
  "gallery.thumb.exception.back": "Back to Main",

  // The mark in a thumbnail's corner: its cloud state.
  "gallery.mark.failed": "Upload failed: retry",
  "gallery.mark.conflict": "Changed in two places: choose a version",
  "gallery.mark.changedElsewhere": "Changed on another device",
  "gallery.mark.working": "Uploading",
  "gallery.mark.backedUp": "Backed up",
  "gallery.mark.resolve": "Resolve the conflict",
  "gallery.mark.resolve.keepThis": "Keep this one",
  "gallery.mark.resolve.useOther": "Use the other version",
  "gallery.mark.resolve.keepBoth": "Keep both",

  // The button that opens the full-screen gallery.
  "gallery.fullscreen": "Full-screen gallery",
  "gallery.fullscreen.short": "Full Screen",
  "gallery.fullscreen.signIn": "Full-screen gallery: sign in to use",
  "gallery.fullscreen.tooltip": "Open the gallery full screen",
  "gallery.fullscreen.signIn.tooltip": "Sign in to open the gallery full screen",

  // The full-screen gallery: both views.
  "gallery.viewer.close": "Close full-screen gallery",
  "gallery.viewer.photo": "{name}, {place} of {total}",
  "gallery.viewer.photo.selected": "{name}, {place} of {total}, selected",

  // The full-screen gallery: the grid.
  "gallery.grid.title": "Gallery",
  "gallery.grid.count": { one: "{count} photo", other: "{count} photos" },
  "gallery.grid.show": "Show",
  "gallery.grid.show.all": "All",
  "gallery.grid.show.selected": "Selected ({count})",
  "gallery.grid.size": "Preview size",
  "gallery.grid.size.small": "Small previews",
  "gallery.grid.size.medium": "Medium previews",
  "gallery.grid.size.large": "Large previews",
  "gallery.grid.clear": "Clear selection",
  "gallery.grid.clear.tooltip": "Clear selection: untick every photo",
  "gallery.grid.export.tooltip": {
    one: "Export or share the selected photo",
    other: "Export or share the {count} selected photos",
  },
  "gallery.grid.all": "All photos",
  "gallery.grid.selected": "Selected photos",
  // A badge on the photo that is on the canvas now: "Open" is a state, not a command.
  "gallery.grid.open": "Open",
  "gallery.grid.select": "Select {name}",
  "gallery.grid.tick.tooltip": "Tick to select (Shift: add a range)",
  "gallery.grid.untick.tooltip": "Untick (Shift: add a range)",

  // The full-screen gallery: one photo.
  "gallery.single.back.all": "All Photos",
  "gallery.single.back.all.tooltip": "Back to all photos (Esc)",
  "gallery.single.back.selected": "Selected Photos",
  "gallery.single.back.selected.tooltip": "Back to the selected photos (Esc)",
  "gallery.single.stored": "Stored image",
  "gallery.single.stored.tooltip":
    "The stored file. Edits on the canvas are not shown here: Open in Editor to see them.",
  "gallery.single.select": "Select",
  "gallery.single.select.tooltip": "Tick this photo",
  "gallery.single.selected": "Selected",
  "gallery.single.selected.tooltip": "Untick this photo",
  "gallery.single.openInEditor": "Open in Editor",
  "gallery.single.openInEditor.tooltip": "Open this photo on the canvas",
  "gallery.single.previous.tooltip": "Previous (←)",
  "gallery.single.next.tooltip": "Next (→)",
  "gallery.single.pan": "{name} at {percent}%: drag, or Shift and an arrow key, to pan",
  "gallery.single.filmstrip": "Photos",
  "gallery.single.filmstrip.hide": "Hide filmstrip",
  "gallery.single.filmstrip.hide.tooltip": "Hide the filmstrip: more room for the photo",
  "gallery.single.filmstrip.show": "Show filmstrip",
  "gallery.single.filmstrip.show.tooltip": "Show the filmstrip",
  "gallery.single.zoom": "Zoom",
  "gallery.single.zoom.out": "Zoom out",
  "gallery.single.zoom.in": "Zoom in",
  // "Fit" is a zoom level: the whole photo fits in the window.
  "gallery.single.zoom.fit": "Fit",
  "gallery.single.zoom.fit.tooltip": "Fit: the whole photo (double-click the photo)",
  "gallery.single.zoom.actual.tooltip": "100%: one image pixel per screen pixel (double-click the photo)",
  "gallery.single.zoom.between.tooltip": "Zoomed to {percent}%. Click for 100%, one image pixel per screen pixel",
  "gallery.single.zoom.said": "Zoom {percent}%",

  // Copy look and Paste look. A "look" is a photo's Adjustments, Preset and Levels.
  "gallery.look.copy": "Copy look",
  "gallery.look.copy.tooltip": "Copy the open photo's Adjustments, Preset and Levels (Ctrl+Alt+C)",
  "gallery.look.paste": "Paste look to selected…",
  "gallery.look.paste.tooltip": "Paste the copied look onto the ticked photos (Ctrl+Alt+V)",
  "gallery.look.paste.tooltip.empty": "Copy a look first",
  "gallery.look.title": "Paste look",
  "gallery.look.from": {
    one: "From {name}, onto {count} ticked photo.",
    other: "From {name}, onto {count} ticked photos.",
  },
  "gallery.look.autoTone": "Auto tone pastes the values it picked, not Auto itself.",
  "gallery.look.empty": "Copy a look first: Ctrl+Alt+C on the open photo, or Select ▾ › Copy look.",
  "gallery.look.kinds": "Paste",
  "gallery.look.noneTicked": "Tick the photos to paste onto in the gallery first.",
  "gallery.look.noUndo":
    "Paste can't be undone on photos that aren't open ({count} here). Their stored files are replaced.",
  "gallery.look.apply": "Paste to {count}",
  "gallery.look.applying": "Pasting {place} of {total}…",
  // One line per photo when it is done, then why in parentheses (`note.*`).
  "gallery.look.row.pasted": "{name}: pasted",
  "gallery.look.row.skipped": "{name}: skipped",
  "gallery.look.row.failed": "{name}: failed",
  "gallery.look.note.svg": "SVG — kept as a vector",
  "gallery.look.note.ownEdits": "has edits of its own — open it and paste there",
  "gallery.look.note.unreadable": "couldn't read the stored file",
  "gallery.look.note.failed": "failed",

  // An image dropped or pasted into the app: where it should go.
  "upload.overlay.title": "Drop image to import",
  "upload.overlay.body": "Add it as a new layer, onto your image, or to the gallery",
  "upload.import.title": "Add this image",
  "upload.import.body":
    "Stack it as a <b>new layer</b> you can move and edit separately, or keep it apart as a new image in your gallery.",
  "upload.import.body.noPhoto":
    "Add it to your <b>gallery</b> to start editing. (Open an image first to stack it as a layer.)",
  "upload.import.preview": "Image to import",
  "upload.import.preview.none": "Preview unavailable",
  "upload.import.layer": "Add to Layer",
  "upload.import.layer.tooltip":
    "Stack it above the current layer as its own new layer — non-destructive, keeps both images separately editable",
  "upload.import.layer.tooltip.noPhoto": "Open an image first",
  "upload.import.layer.tooltip.logIn": "Log in to use layers",
  "upload.import.gallery": "Add Image to Gallery",
  "upload.import.gallery.tooltip":
    "Add as a new, separate image in the gallery — unrelated to the image you're editing",

  // The start screen: its name while the app loads, then when it is ready.
  "upload.start.loading": "Loading Image Horse",
  "upload.start.ready": "Get started",

  // The start screen for someone coming back.
  "upload.resume.title": "Welcome back",
  "upload.resume.continue": "Resume editing",
  "upload.resume.fresh": "Start fresh",

  // Paste SVG.
  "upload.svg.code": "SVG code",
  "upload.svg.code.info":
    "The text of an SVG file, or an icon's code copied from a web page. It is turned into pixels the same way a dropped .svg file is.",
  "upload.svg.status.empty": "Paste the code of an SVG: everything from <svg to </svg>.",
  "upload.svg.status.drawnAt": "Drawn at {width} × {height}. It keeps that shape at any size.",
  "upload.svg.status.noSize": "This code gives no size, so it starts square.",
  "upload.svg.reason.noCode": "Paste SVG code first.",
  "upload.svg.reason.size": "Width and height go from 1 to {max}.",

  // Create AI Image.
  "upload.ai.info":
    "Describe the image you want, pick the model that suits the job, and generate it. The prompt — and any reference images you attach — are sent to Replicate; the photos already open in this tab are not.",
  "upload.ai.model": "Model",
  "upload.ai.model.info":
    "Which Replicate model draws the image. Schnell is the cheap, fast default; 1.1 Pro looks best and costs most; Ideogram is the one that renders readable text; Kontext and SD 3.5 are the two that actually look at a reference image.",
  "upload.ai.model.tooltip": "Which Replicate model draws the image",
  "upload.ai.model.fluxSchnell": "Fastest and cheapest — a few seconds a frame. Good for trying prompts out.",
  "upload.ai.model.fluxDev": "Slower than Schnell, noticeably better at detail and prompt-following.",
  "upload.ai.model.fluxPro": "Best-looking output in this list, and the most expensive per image.",
  "upload.ai.model.fluxKontext": "Edits from a reference image — the one to pick when you attach something.",
  "upload.ai.model.sd35": "Open-weights workhorse; takes a reference image to work from.",
  "upload.ai.model.ideogram": "The one that renders readable text — signs, posters, packaging.",
  "upload.ai.prompt": "Prompt",
  "upload.ai.prompt.info":
    "Say what the picture is of, then how it should look — subject first, then lighting, lens, medium, mood. Specific beats long.",
  "upload.ai.prompt.placeholder":
    "A rain-slicked Tokyo side street at dusk, neon signs reflected in the puddles, shot on 35mm",
  "upload.ai.references": "Reference Images",
  "upload.ai.references.optional": "Reference Images <b>(optional)</b>",
  "upload.ai.references.info":
    "Up to {max} images the model draws from. They are resized to {edge}px in this tab before anything is sent. Only models that read reference images can use them — Flux Kontext Pro, Stable Diffusion 3.5 and Ideogram v3 in this list.",
  "upload.ai.references.remove": "Remove {name}",
  "upload.ai.references.add": "Add a reference image",
  "upload.ai.references.add.unsupported":
    "{model} doesn't read reference images — pick Flux Kontext Pro, Stable Diffusion 3.5 or Ideogram v3 to attach one.",
  "upload.ai.references.unused": {
    one: "{model} doesn't read reference images, so that one stays in this tab. Switch model to use it.",
    other: "{model} doesn't read reference images, so those {count} stay in this tab. Switch model to use them.",
  },
  "upload.ai.ratio": "Aspect Ratio",
  "upload.ai.ratio.info":
    "The shape of the generated frame. Provisional: each model publishes its own list of sizes, and this one is replaced by the model's real list when generation is wired up.",
  // The consent line above Generate: exactly what is sent. A promise, so translate it closely.
  "upload.ai.consent": "Your prompt is sent to generate this image. Your photos stay in this tab.",
  "upload.ai.consent.references": {
    one: "Your prompt and the {count} image you attach are sent, resized to {edge}px. Nothing else leaves this tab.",
    other: "Your prompt and the {count} images you attach are sent, resized to {edge}px. Nothing else leaves this tab.",
  },
  "upload.ai.sending": "Sending your prompt…",
  "upload.ai.running": "Generating — usually a few seconds.",
  "upload.ai.generate": "Generate Image",
  "upload.ai.generate.busy": "Generating…",

  // The phone: upload and look, no editing.
  "mobile.header.subtitle": "Mobile — upload & view",
  "mobile.header.settings.tooltip": "Theme and motion",
  "mobile.empty.body":
    "Add images from your photo library or camera. They land in your gallery, ready to edit next time you're on a bigger screen.",
  "mobile.add": "Add Images",
  "mobile.count": "{count} of {max} photos",
  "mobile.photo.view": "View photo {name}",
  "mobile.photo.download": "Download image",
  "mobile.photo.delete": "Delete image",

  // Shown when the window gets narrow, or phone-sized.
  "notice.compact.title": "Compact version",
  "notice.compact.body":
    "At this width Image Horse switches to its compact version — the full editor, laid out for a window snapped to half the screen (Win+←/→) or split-screen. Widen the window any time for the full desktop workspace.",
  "notice.compact.confirm": "Continue",
  "notice.mobile.title": "Mobile version",
  "notice.mobile.body":
    "The mobile version uploads and downloads images. For the full photo editing suite, open Image Horse on a desktop or a wider window.",
  "notice.mobile.confirm": "Got it",

  // Ctrl+\: a little party for what shipped this month. {month} is its name.
  "celebration.title": "{month} shipping spree",
  "celebration.shipped": "things shipped in {month}\u00a0🐎",
  // One line made of three counts: "across 27 releases · 50 features, 39 fixes".
  "celebration.across": "across {releases} · {features}, {fixes}",
  "celebration.across.releases": { one: "{count} release", other: "{count} releases" },
  "celebration.across.features": { one: "{count} feature", other: "{count} features" },
  "celebration.across.fixes": { one: "{count} fix", other: "{count} fixes" },
  // Under a big number.
  "celebration.stat.releases": "releases",
  "celebration.stat.allTime": "all-time",
  "celebration.stat.thisMonth": "this month",
  "celebration.feature.star": "A triangle, and a star with 3 to 12 points",
  "celebration.feature.turn": "A handle to turn any shape",
  "celebration.feature.plugins": "Plugins, added from a file you pick",
  "celebration.feature.batchCrop": "Batch Crop: every photo the same shape",
  "celebration.feature.svg": "An SVG comes back out as an SVG",
  "celebration.feature.avif": "AVIF export writes a real AVIF",
  "celebration.feature.switching": "Fast photo switching stopped losing edits",
  "celebration.feature.combine": "Combine moved to Review, and takes objects",
  "celebration.feature.refine": "Select, then Refine, then a mask",
  "celebration.feature.typeface": "The typeface you pick survives a reload",
  "celebration.close": "Keep shipping",
} as const;
