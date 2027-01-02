// Files and sizes, opening and saving errors, Pair, Transfer, shared pages.

export const files = {
  // ── Opening and saving layered files ──────────────────────────────────────
  // Why a file did not open or save. Shown in a toast, often after "Couldn't
  // open it:". Read by lib/fileMessage.ts, some of them inside a Web Worker.

  // Any layered file
  "files.open.tooNarrow":
    "Layered files open in the editor, which doesn't load on a screen this narrow. Open it on a computer or in a wider window.",
  "files.open.noLayers": "The file has no layers to open.",
  "files.open.galleryFull": "The gallery is full, so the file was not opened.",
  "files.open.photoNotLoaded": "The new photo didn't load, so the file's layers weren't added to it. Open the file again.",
  "files.open.notKept":
    "Another photo was picked before the file's layers could be saved, so they weren't kept. Open the file again.",
  "files.open.busy": "Another photo was loading at the same time.",
  "files.save.noImage": "Open or create an image first.",
  "files.save.stillOpening": "A photo is still opening. Export again once it has.",
  "files.save.changed": "The photo changed while it was being exported, so nothing was saved. Export it again.",
  "files.save.layerSize": "Layer {layer} is {width}×{height} but the canvas is {canvasWidth}×{canvasHeight}.",

  // Photoshop (.psd)
  "files.psd.notPsd": "Not a Photoshop file. A .psd starts with “8BPS”, and this one doesn't.",
  "files.psd.needsCanvas": "This PSD needs a feature Image Horse doesn't read (it asked for a canvas).",
  // "Image › Mode › …" is a Photoshop menu: use its names in your language.
  "files.psd.oneBit":
    "This PSD is a 1-bit bitmap. Image Horse reads 8-bit PSDs: in Photoshop, Image › Mode › Grayscale, then save a copy.",
  "files.psd.bits":
    "This PSD is {bits}-bit. Image Horse reads 8-bit and 16-bit PSDs: in Photoshop, Image › Mode › 16 Bits/Channel, then save a copy.",
  "files.psd.pixels": "This PSD's pixels aren't 8-bit or 16-bit, and Image Horse reads only those.",
  "files.psd.noSize": "This PSD has no size.",
  "files.psd.tooWide": "This PSD is {width}×{height}. Image Horse opens up to {max} px a side.",
  "files.psd.tooManyLayers": "This PSD has {layers} layers. Image Horse opens up to {max}.",
  "files.psd.tooLarge":
    "This PSD is too large to open: {width}×{height}, {layers} layers, about {need} MB to open, and the limit is {limit} MB.",
  "files.psd.overLimit": "This PSD is too large to open: it needs more than {limit} MB.",
  // {mode} is one of files.psd.mode.*.
  "files.psd.colorMode":
    "This PSD is {mode}. Image Horse reads RGB and grayscale PSDs: in Photoshop, Image › Mode › RGB Color, then save a copy.",
  "files.psd.unreadable": "This PSD couldn't be read: {reason}",
  "files.psd.empty": "This PSD has no layers and no image Image Horse can read.",
  "files.psd.notWritten": "The PSD couldn't be written. Export it again.",
  "files.psd.layerSize": "Layer “{name}” is not {width}×{height}.",
  "files.psd.maskSize": "Layer “{name}” has a mask that is not {width}×{height}.",

  // Photoshop's color modes, inside "This PSD is …"
  "files.psd.mode.bitmap": "bitmap",
  "files.psd.mode.grayscale": "grayscale",
  "files.psd.mode.indexed": "indexed color",
  "files.psd.mode.cmyk": "CMYK",
  "files.psd.mode.multichannel": "multichannel",
  "files.psd.mode.duotone": "duotone",
  "files.psd.mode.lab": "Lab",
  "files.psd.mode.other": "color mode {number}",
  "files.psd.mode.notRgb": "not RGB",

  // What a .psd lost when it opened, said under "Opened …"
  "files.psd.note.sixteenBit": "This PSD is 16-bit. It was opened as 8-bit, so very smooth gradients may show steps.",
  "files.psd.note.colorMode": "This PSD is {mode}. It was converted to RGB, so colors may shift.",
  "files.psd.note.groups": {
    one: "{count} layer group came in as plain layers; the folders are gone.",
    other: "{count} layer groups came in as plain layers; the folders are gone.",
  },
  // {modes} is a list of Photoshop's own names, in English: "multiply, screen".
  "files.psd.note.blendModes":
    "Some layers use blend modes Image Horse doesn't have ({modes}). They came in as Normal, so they may look different.",
  "files.psd.note.groupMasks": {
    one: "{count} group mask was dropped. The layers in the group came in unmasked.",
    other: "{count} group masks were dropped. The layers in the group came in unmasked.",
  },
  "files.psd.note.vectorMasks": {
    one: "{count} vector mask was dropped. Image Horse keeps pixel masks only.",
    other: "{count} vector masks were dropped. Image Horse keeps pixel masks only.",
  },
  "files.psd.note.disabledMasks": {
    one: "{count} turned-off layer mask was dropped.",
    other: "{count} turned-off layer masks were dropped.",
  },
  // Density and Feather are Photoshop's names for two mask settings.
  "files.psd.note.softMasks": {
    one: "{count} layer mask uses Density or Feather, which Image Horse doesn't apply. The mask came in at full strength with hard edges, so those layers may look different.",
    other:
      "{count} layer masks use Density or Feather, which Image Horse doesn't apply. The masks came in at full strength with hard edges, so those layers may look different.",
  },
  // {styles} is a list of files.psd.style.*.
  "files.psd.note.styles":
    "Some layer styles aren't in Image Horse ({styles}). They were dropped, so those layers may look different.",
  "files.psd.note.groupOpacity": {
    one: "{count} group had an opacity below 100%. It was applied to each layer inside, so overlapping layers may look lighter.",
    other:
      "{count} groups had an opacity below 100%. It was applied to each layer inside, so overlapping layers may look lighter.",
  },
  "files.psd.note.clipped": {
    one: "{count} clipped layer came in unclipped.",
    other: "{count} clipped layers came in unclipped.",
  },
  "files.psd.note.adjustments": {
    one: "{count} adjustment layer was dropped; they hold settings, not pixels.",
    other: "{count} adjustment layers were dropped; they hold settings, not pixels.",
  },
  "files.psd.note.text": {
    one: "{count} text layer came in as pixels, so the text can't be edited.",
    other: "{count} text layers came in as pixels, so the text can't be edited.",
  },
  "files.psd.note.smartObjects": {
    one: "{count} smart object came in as pixels.",
    other: "{count} smart objects came in as pixels.",
  },

  // The layer styles in Photoshop's Layer Style dialog
  "files.psd.style.dropShadow": "Drop Shadow",
  "files.psd.style.innerShadow": "Inner Shadow",
  "files.psd.style.outerGlow": "Outer Glow",
  "files.psd.style.innerGlow": "Inner Glow",
  "files.psd.style.bevel": "Bevel & Emboss",
  "files.psd.style.satin": "Satin",
  "files.psd.style.stroke": "Stroke",
  "files.psd.style.gradientOverlay": "Gradient Overlay",
  "files.psd.style.patternOverlay": "Pattern Overlay",
  "files.psd.style.colorOverlay": "Color Overlay",
  // {mode} is Photoshop's own name, in English: "multiply".
  "files.psd.style.colorOverlayMode": "Color Overlay in {mode} mode",
  "files.psd.style.colorOverlayGroup": "Color Overlay on a group",

  // OpenRaster (.ora). "It" is the file.
  "files.ora.notZip": "It is not a .ora file (not a zip archive).",
  "files.ora.wrongType": 'It is not a .ora file (its type is "{type}").',
  "files.ora.noType": "It is not a .ora file (no mimetype entry).",
  "files.ora.noStack": "The file has no stack.xml.",
  "files.ora.stackUnreadable": "Its stack.xml can't be read.",
  "files.ora.stackBroken": "Invalid .ora file: stack.xml is not well-formed XML.",
  "files.ora.stackNoImage": "Invalid .ora file: stack.xml has no {tag} root.",
  "files.ora.stackNoStack": "Invalid .ora file: stack.xml has no {tag}.",
  "files.ora.noSize": "Its stack.xml gives no canvas size.",
  "files.ora.tooWide": "It is {width}×{height}. Image Horse opens up to {max} px a side.",
  "files.ora.tooManyLayers": "It has {layers} layers. Image Horse opens up to {max}.",
  "files.ora.tooLarge": "It is too large to open here: its layers would not fit in memory.",
  "files.ora.note.missing": {
    one: "{count} layer could not be read and was left out.",
    other: "{count} layers could not be read and were left out.",
  },
  "files.ora.note.unstyled": {
    one: "{count} layer came in as it looks: its mask or Color Overlay could not be read back as editable.",
    other: "{count} layers came in as they look: their mask or Color Overlay could not be read back as editable.",
  },
  "files.ora.note.blendModes": {
    one: "{count} layer lost its blend mode and is blended as Normal.",
    other: "{count} layers lost their blend modes and are blended as Normal.",
  },
  "files.ora.note.groups": {
    one: "{count} layer group was left out: Image Horse opens top-level layers only.",
    other: "{count} layer groups were left out: Image Horse opens top-level layers only.",
  },

  // Image Horse project (.ihorse)
  "files.project.pickerType": "Image Horse project",
  // Ctrl+S found its .ihorse file changed on disk since this app last wrote or opened it (ADR-117 §8). {name} is the file's name.
  "files.project.changed.title": "This file has changed",
  "files.project.changed.body": "{name} has changed since Image Horse last saved or opened it: in another tab, on another device or in another app. Replacing it loses those changes.",
  "files.project.changed.saveAs": "Save As…",
  "files.project.changed.replace": "Replace it",
  // Recent projects: .ihorse files saved into or opened, newest first (ADR-117 §9).
  "files.recent.title": "Recent projects",
  "files.recent.open": "Open {name}",
  "files.recent.remove": "Remove {name} from the list",
  "files.recent.clear": "Clear list",
  "files.recent.alreadyOpen": "{name} is already open. Here it is.",
  "files.recent.notAllowed": "Image Horse wasn't allowed to open {name}.",
  "files.recent.gone": "Couldn't find {name} any more, so it's off the list. It may have been moved or deleted.",
  "files.project.pickFailed": "The file couldn't be read.",
  "files.project.notProject": "This file is not an Image Horse project.",
  "files.project.notProjectOrDamaged": "This file is not an Image Horse project, or it is damaged.",
  // "Manifest" is the list of contents inside the file.
  "files.project.noManifest": "This project is missing its manifest.",
  "files.project.damagedManifest": "This project's manifest is damaged.",
  "files.project.wrongManifest": "This is not an Image Horse project.",
  "files.project.newer":
    "A newer version of Image Horse made this project. Reload the page to update, then open it again.",
  "files.project.canvasSize": "This project's canvas size is not one Image Horse can open.",
  "files.project.noLayers": "This project has no layers.",
  "files.project.tooManyLayers": "This project has more than {max} layers.",
  "files.project.layerUnreadable": "Layer {layer} in this project is not readable.",
  "files.project.layerNoPixels": "Layer {layer} in this project has no pixels.",
  "files.project.missingPixels": "This project is missing the pixels of layer {layer}.",
  "files.project.missingMask": "This project is missing the mask of layer {layer}.",
  "files.project.missingPreview": "This project is missing its preview image.",
  "files.project.layerDamaged": "A layer in this project is damaged.",
  "files.project.layerSize":
    "A layer in this project is {width}×{height}, but its canvas is {canvasWidth}×{canvasHeight}.",
  "files.project.galleryFull": "The gallery is full, so the project was not opened.",
  "files.project.photoNotLoaded": "The new photo didn't load, so the project wasn't opened into it. Try again.",
  "files.project.notKept":
    "Another photo was picked before the project could be saved, so it wasn't kept. Open the file again.",
  "files.project.changed": "The photo changed while it was being saved. Try again.",

  // Any long job: opening, exporting, zipping
  "files.task.failed": "Something went wrong.",
  "files.task.timedOut": "This operation timed out.",

  // ── Export recipes and formats (Download) ─────────────────────────────────
  "files.recipe.article": "Article image",
  "files.recipe.product": "Product photo",
  "files.recipe.social": "Social card",
  "files.recipe.web": "Web 1600",
  "files.recipe.email": "Email small",
  // The name a copy of a built-in recipe starts with.
  "files.recipe.copyName": "{name} (copy)",
  // What a recipe writes: "1600 px long edge WEBP"
  "files.recipe.writes.width": "{size} px wide {format}",
  "files.recipe.writes.long": "{size} px long edge {format}",
  "files.recipe.writes.keep": "same size {format}",
  // The rows of "what this recipe changes": the setting, then its value
  "files.recipe.term.format": "Format",
  "files.recipe.term.crop": "Crop",
  "files.recipe.term.quality": "Quality",
  "files.recipe.size.width": "{size} px wide",
  "files.recipe.size.long": "{size} px long edge",
  "files.recipe.crop.one": "{width}×{height} from the center",
  // "2 of 3": two of the three photos are cropped.
  "files.recipe.crop.all": "{cropped} of {total}, from the center",

  // Under each format's tile
  "files.format.jpeg": "Small · no transparency",
  "files.format.png": "Lossless · transparency",
  "files.format.webp": "Small · transparency",
  "files.format.avif": "Smallest · modern",
  "files.format.avif.unsupported": "Not supported here · saves as PNG",
  "files.format.ihorse": "Image Horse · stays editable",

  // ── Full-screen messages ──────────────────────────────────────────────────
  "files.boot.loading": "Loading your workspace…",
  "files.loadingImage": "Loading image",
  "files.idle.title": "Paused to save power",
  "files.idle.continue": "Continue with Image Horse",
  "files.idle.body": "Background activity is throttled after a while idle. Your edits are safe.",
  "files.otherTab.title": "Use Image Horse here?",
  "files.otherTab.useHere": "Use here",
  "files.otherTab.body":
    "Image Horse is open in another tab. Only one can edit at a time, so two tabs can’t overwrite each other’s work. Your edits are safe.",
  "files.update.title": "Update to the latest version?",
  "files.update.no": "No",
  "files.update.yes": "Yes",
  "files.update.body":
    "A new version of Image Horse is ready. Updating reloads this tab. Your photos and edits are stored in this browser and stay where they are.",

  // A photo's small picture. {name} is its file name, or "Photo preview".
  "files.tile.alt": "Photo preview",
  "files.tile.failed": "{name} could not be displayed. Resume editing to open the photo.",

  // {what} is a whole sentence: "OCR sends the image to a server to read the text."
  "files.onlineOff.body": "Online features are off, so nothing leaves this tab. {what}",
  "files.onlineOff.open": "Turn them on in Settings › Security",

  // ── The status bar ────────────────────────────────────────────────────────
  "files.status.switchedTo": "Switched to {name}",
  "files.status.site": "Visit imagehorse.app",
  "files.status.site.aria": "Image Horse — visit imagehorse.app (opens in a new tab)",
  // After a key: "Ctrl+Z undo", "H or Space pan"
  "files.status.hint.undo": "undo",
  "files.status.hint.redo": "redo",
  "files.status.hint.pan.keys": "H or Space",
  "files.status.hint.pan": "pan",
  "files.status.hint.photos": "photos",
  "files.status.hint.zoom": "zoom",
  // Press Alt+, then choose "copy link".
  "files.status.hint.share.keys": "Alt+, → copy link",
  "files.status.hint.share": "share this view",
  "files.status.hint.shortcuts": "shortcuts",
  "files.status.hint.commands": "commands",
  "files.status.saveFailed": "Couldn’t save changes",
  "files.status.backupFailed": "Not backed up — saved on this device",
  "files.status.backupFailed.title":
    "Your edits are saved on this device. The cloud copy didn't upload; the next save tries again.",
  "files.status.syncFailed": "Sync failed. Your changes are still saved on this device.",
  "files.status.syncRetry": "Retry",
  "files.status.maskEditing": "Editing mask · black hides, white reveals",
  // The .ihorse file the photo is saved in, at the right of the status bar. {name} is the file's name;
  // {key} is the save shortcut as this computer writes it (Ctrl+S, or ⌘S on a Mac).
  "files.status.project.saved": "Saved",
  "files.status.project.edited": "{name} · edited",
  "files.status.project.title": "This photo is saved in {name}. {key} saves into it again.",
  "files.status.project.title.download": "This photo is in the copy you downloaded, {name}. {key} downloads a new copy.",
  "files.status.project.edited.title": "Changed since it was saved in {name}. {key} saves it.",
  "files.status.project.edited.title.download": "Changed since you downloaded {name}. {key} downloads a new copy.",
  "files.status.loading": "Loading",
  "files.status.loading.title": "Loading…",
  // How much room the undo history has left.
  "files.status.undo": "Undo {percent}%",
  "files.status.size": "Size of the saved file",
  "files.status.size.previewed": "Size at the Resize & Compress settings, the same as its Image weight",
  "files.status.size.stale":
    "The saved file is from before this edit. Resize & Compress and Export show this picture's size",
  "files.status.original": "Original: {width}×{height}",
  "files.status.original.title": "Dimensions of the photo as uploaded",
  "files.status.photo": "Photo: {size}",
  "files.status.photo.title": "Size of the photo itself, not the canvas it sits on",

  // ── A shared image's page ─────────────────────────────────────────────────
  "files.share.heading": "Shared image",
  "files.share.loading": "Loading shared image",
  "files.share.gone.title": "This link is no longer available.",
  "files.share.gone.body": "The share may have been deleted, or the link is incorrect.",
  "files.share.expired": "This link has expired.",
  "files.share.viewLimit": "This link has reached its view limit.",
  "files.share.turnedOff": "The owner has turned this link off.",
  "files.share.unavailable": "shared {date}. Ask whoever sent it to turn it back on.",
  "files.share.unavailable.titled": "“{title}”, shared {date}. Ask whoever sent it to turn it back on.",
  "files.share.openEditor": "Open the editor",
  "files.share.views": { one: "{count} view", other: "{count} views" },
  "files.share.download": "Download",
  "files.share.copyLink": "Copy link",
  "files.share.imageFailed": "This image could not be loaded.",
  "files.share.retry": "Try again",

  // ── Send to computer and the Inbox (Settings › Beta › "transfer") ─────────
  "files.device.androidPhone": "Android phone",
  "files.device.androidTablet": "Android tablet",
  // The other device, when it doesn't say what it is.
  "files.device.phone": "Phone",
  "files.device.computer": "Computer",
  "files.phone.online.allow": "Allow online features on this phone",
  "files.phone.online.label": "Online features — lets this phone send data to a server",
  "files.transfer.send.title": "Send to computer",
  "files.transfer.send.body": "Pick photos here and they wait in the editor’s Inbox on your computer for 7 days.",
  "files.transfer.send.onlineOff": "Transfer is off while everything stays in your browser.",
  "files.transfer.send.choose": "Choose photos",
  "files.transfer.send.list": "Photos being sent",
  "files.transfer.connecting": "Connecting to your account…",
  "files.transfer.signedOut": "Sign in to send photos to your computer.",
  "files.transfer.onlineOff": "Transfer is off while everything stays in your browser (Settings › Security).",
  "files.transfer.status.waiting": "Waiting",
  "files.transfer.status.sending": "Sending…",
  "files.transfer.status.sent": "Sent",
  "files.transfer.status.failed": "Not sent",
  "files.transfer.status.canceled": "Canceled",
  "files.transfer.tooBig": "Too big: {size} MB. The limit is {limit} MB a photo.",
  "files.transfer.canceled": "Canceled.",
  "files.transfer.timedOut": "Upload timed out. Try again.",
  "files.transfer.uploadFailed": "Upload failed ({status}). Try again.",
  "files.transfer.unknown": "Something went wrong. Try again.",
  "files.transfer.result.noneOfOne": "The photo was not sent.",
  "files.transfer.result.none": "No photos were sent.",
  "files.transfer.result.all": {
    one: "{count} photo sent. It'll wait 7 days.",
    other: "{count} photos sent. They'll wait 7 days.",
  },
  "files.transfer.result.some": {
    one: "{count} of {total} sent. It'll wait 7 days.",
    other: "{count} of {total} sent. They'll wait 7 days.",
  },
  "files.transfer.inbox.title": "Inbox",
  "files.transfer.inbox.button": {
    one: "Inbox: {count} photo from your phone",
    other: "Inbox: {count} photos from your phone",
  },
  "files.transfer.inbox.body":
    "Photos sent from your phone. Each waits 7 days and counts toward your storage until you add or delete it.",
  "files.transfer.inbox.empty": "Nothing is waiting.",
  "files.transfer.inbox.list": "Photos waiting in the inbox",
  "files.transfer.inbox.from": "{size} · from {device}",
  "files.transfer.inbox.expiresIn": { one: "Expires in {count} day", other: "Expires in {count} days" },
  "files.transfer.inbox.expiresToday": "Expires today",
  "files.transfer.inbox.expired": "Expired, removed soon",
  "files.transfer.inbox.add": "Add to gallery",
  "files.transfer.inbox.adding": "Adding…",
  "files.transfer.inbox.add.label": "Add {name} to the gallery",
  "files.transfer.inbox.delete": "Delete",
  "files.transfer.inbox.delete.label": "Delete {name} from the inbox",
  "files.transfer.inbox.addAll": "Add all",
  "files.transfer.inbox.added": { one: "{count} added to the gallery.", other: "{count} added to the gallery." },
  "files.transfer.inbox.full": {
    one: "The gallery is full: {count} photo is still in the inbox.",
    other: "The gallery is full: {count} photos are still in the inbox.",
  },
  "files.transfer.inbox.gone": "This photo is no longer on the server.",
  "files.transfer.inbox.downloadFailed": "Couldn't download it. Try again.",
  "files.transfer.inbox.notConfirmed":
    "Added to the gallery, but the save could not be confirmed, so it stays here too. Delete it once you see it in the gallery.",
  "files.transfer.inbox.notCleared":
    "Added to the gallery, but it couldn't be cleared from the inbox. Delete it here.",
  "files.transfer.inbox.deleteFailed": "Couldn't delete it. Try again.",

  // ── Pair a phone (Settings › Beta › "pair"): connecting ───────────────────
  "files.pair.title": "Pair a phone",
  "files.pair.button.connected": "Paired with a phone",
  "files.pair.button.paired": "Paired",
  "files.pair.body":
    "Connect your phone straight to this browser. No account needed, and photos don’t go through a server.",
  "files.pair.qr": "QR code for pairing a phone",
  "files.pair.expiresIn": "Expires in {time}",
  "files.pair.copyLink": "Copy link",
  "files.pair.newCode": "New code",
  "files.pair.disconnect": "Disconnect",
  "files.pair.useInbox": "Use the Transfer inbox instead",
  "files.pair.onlineOff":
    "Pairing is off while everything stays in your browser. It asks a server to introduce your two devices, and photos then leave this tab.",
  // Follows files.pair.onlineOff, on the computer.
  "files.pair.onlineOff.computer": "Turn on online features in Settings › Security to pair.",
  "files.pair.noServer": "Pairing isn't available in this build of Image Horse.",
  "files.pair.connected": "Connected",
  "files.pair.unreachable.title": "Couldn't connect the two devices",
  "files.pair.unreachable.body":
    "They didn't reach each other within 15 seconds. Some networks (offices, schools, some mobile carriers) block direct connections, and Image Horse doesn't relay photos through a server. Putting both on the same Wi-Fi usually works.",
  "files.pair.tampered.title": "This connection couldn't be verified",
  "files.pair.busy.title": "Too many people are pairing right now",
  "files.pair.busy.body": "Try again in a minute.",
  "files.pair.cannotStart.title": "Pairing couldn't start",
  "files.pair.cannotStart.body": "This browser may not support direct connections.",
  // On the computer
  "files.pair.computer.starting": "Making a code…",
  "files.pair.computer.waiting.title": "Scan this with your phone's camera",
  "files.pair.computer.waiting.body": "The code works once.",
  "files.pair.computer.connecting": "Phone found. Connecting…",
  "files.pair.computer.connected.body": "Your phone and this computer are paired. Keep both open.",
  "files.pair.computer.expired.title": "This code expired",
  "files.pair.computer.expired.body": "Codes last 5 minutes. Make a new one to try again.",
  "files.pair.computer.tampered.body":
    "The handshake didn't match the QR code, so it was dropped before anything connected. Make a new code and scan it again.",
  "files.pair.computer.disconnected": "The phone disconnected",
  // On the phone
  "files.pair.phone.title": "Pair with your computer",
  "files.pair.phone.fromCode": "This page was opened from a pairing code.",
  "files.pair.phone.close": "Close pairing",
  "files.pair.phone.connecting": "Pairing with computer…",
  "files.pair.phone.connected.body": "Paired with your computer. Keep this page open.",
  "files.pair.phone.expired.title": "This code has expired or was already used",
  "files.pair.phone.expired.body": "Make a new one on the computer and scan it again.",
  "files.pair.phone.tampered.body":
    "The handshake didn't match the QR code, so it was dropped before anything connected. Make a new code on the computer and scan it again.",
  "files.pair.phone.disconnected": "The computer disconnected",
  "files.pair.phone.ended": "Close this to keep using the gallery.",
  "files.pair.phone.useInbox": "Send through the Transfer inbox instead",
  "files.pair.phone.send": "Send photos to computer",

  // ── Pair a phone: sending photos ──────────────────────────────────────────
  "files.pair.send": "Send to phone",
  "files.pair.send.title": "Send to phone. Sends the originals; edits aren't included.",
  "files.pair.send.some": "Send {number} to phone",
  "files.pair.send.some.title": "Send {number} to phone. Sends the originals; edits aren't included.",
  "files.pair.dialog.in": "Photos from your paired device.",
  "files.pair.dialog.out": "Photos to your paired device.",
  "files.pair.decline": "Decline",
  "files.pair.accept": "Accept",
  // {number} photos of the ones offered.
  "files.pair.accept.some": "Accept {number}",
  "files.pair.done": "Done",
  "files.pair.size.kb": "{size} KB",
  "files.pair.size.mb": "{size} MB",
  "files.pair.batch": { one: "{count} photo ({size})", other: "{count} photos ({size})" },
  "files.pair.progress.photo": "Photo {index} of {total}: {name}",
  // {done} and {total} are sizes: "5 MB of 16 MB".
  "files.pair.progress.size": "{done} of {total}",
  "files.pair.canceled": "Canceled",
  "files.pair.disconnected": "Disconnected",
  "files.pair.failed": "{name}: {error}",
  "files.pair.failed.more": { one: "{count} more weren't added.", other: "{count} more weren't added." },
  // Receiving. {from} is a device: "iPhone", "Android phone", or one of the next two.
  "files.pair.peer.phone": "Your phone",
  "files.pair.peer.computer": "Your computer",
  // {photos} is files.pair.batch: "4 photos (18 MB)".
  "files.pair.offer.title": "{from} wants to send {photos}",
  "files.pair.offer.noRoom": {
    one: "Your gallery has room for {room} more, so {count} won't fit.",
    other: "Your gallery has room for {room} more, so {count} won't fit.",
  },
  // {reason} is one of files.pair.reason.* below, which start lowercase.
  "files.pair.offer.skipped": "{name} can't come: {reason}.",
  "files.pair.offer.skipped.more": { one: "{count} more can't come.", other: "{count} more can't come." },
  "files.pair.receiving": "Receiving from {from}",
  "files.pair.discarded": "The photo in progress was discarded.",
  "files.pair.addedBefore": {
    one: "{count} photo was added before that.",
    other: "{count} photos were added before that.",
  },
  "files.pair.in.added": { one: "{count} photo added to your gallery", other: "{count} photos added to your gallery" },
  "files.pair.in.nothing": "Nothing was added",
  "files.pair.in.noRoom": {
    one: "{count} didn't fit: the gallery is full.",
    other: "{count} didn't fit: the gallery is full.",
  },
  "files.pair.in.declined": "Declined. Nothing was added.",
  "files.pair.in.canceled": "{from} canceled",
  "files.pair.in.refused.phone": "Photos from your phone were refused",
  "files.pair.in.refused.computer": "Photos from your computer were refused",
  "files.pair.refused.malformed": "The list of photos it sent didn't make sense.",
  "files.pair.refused.overBatch": {
    one: "It offered {count} photos, over the {max} a batch.",
    other: "It offered {count} photos, over the {max} a batch.",
  },
  "files.pair.refused.noPhotos": "None of them are photos this gallery can take.",
  "files.pair.refused.full": "Your gallery is full.",
  // Sending
  "files.pair.editsNote": "Sends the original photos. Edits aren't included unless you export the photo first.",
  "files.pair.out.skipped": "{name} can't go: {reason}.",
  "files.pair.out.skipped.more": { one: "{count} more can't go.", other: "{count} more can't go." },
  "files.pair.out.preparing": { one: "Getting {count} photo ready…", other: "Getting {count} photos ready…" },
  "files.pair.out.waiting.phone": "Waiting for your phone to accept…",
  "files.pair.out.waiting.computer": "Waiting for your computer to accept…",
  "files.pair.out.sending.phone": "Sending to your phone",
  "files.pair.out.sending.computer": "Sending to your computer",
  "files.pair.out.sent": { one: "{count} photo sent", other: "{count} photos sent" },
  "files.pair.out.sentSome": { one: "{count} of {total} sent", other: "{count} of {total} sent" },
  "files.pair.out.noRoom.phone": {
    one: "{count} didn't fit: your phone's gallery is full.",
    other: "{count} didn't fit: your phone's gallery is full.",
  },
  "files.pair.out.noRoom.computer": {
    one: "{count} didn't fit: your computer's gallery is full.",
    other: "{count} didn't fit: your computer's gallery is full.",
  },
  "files.pair.out.full.phone": "Your phone's gallery is full. Nothing was sent.",
  "files.pair.out.full.computer": "Your computer's gallery is full. Nothing was sent.",
  "files.pair.out.busy.phone": "Your phone is busy with other photos. Try again in a moment.",
  "files.pair.out.busy.computer": "Your computer is busy with other photos. Try again in a moment.",
  "files.pair.out.refused.phone": "Your phone refused them. Nothing was sent.",
  "files.pair.out.refused.computer": "Your computer refused them. Nothing was sent.",
  "files.pair.out.declined.phone": "Your phone declined. Nothing was sent.",
  "files.pair.out.declined.computer": "Your computer declined. Nothing was sent.",
  "files.pair.out.canceled.phone": "Your phone canceled",
  "files.pair.out.canceled.computer": "Your computer canceled",
  "files.pair.out.lost": "The photo in progress didn't arrive.",
  // Follows files.pair.out.lost: these photos did arrive.
  "files.pair.out.arrived": { one: "{count} photo did.", other: "{count} photos did." },
  // Why a photo can't go or come. These finish "{name} can't go: {reason}."
  "files.pair.reason.tooBig": "{size} MB, over the {limit} MB limit for one photo",
  "files.pair.reason.notPhoto": "not a photo Image Horse can open",
  "files.pair.reason.empty": "empty",
  "files.pair.reason.overBatch": "over the {max} photos you can send at once",
  "files.pair.reason.noOriginal": "its original isn't on this device",
  // Why a photo that was sent isn't in the gallery. Each is a whole sentence.
  "files.pair.reason.changed": "It changed on the way (the check didn't match), so it was dropped.",
  "files.pair.reason.wrongSize": "It was a different size than it said, so it was dropped.",
  "files.pair.reason.neverArrived": "It never arrived.",
  "files.pair.reason.full": "The gallery is full.",
  "files.pair.reason.notAdded": "Couldn't add it to the gallery.",
  "files.pair.reason.cannotAdd": "This page can't add photos right now.",

  // ── Settings › Beta: each feature's name, and what is unfinished about it ─
  "files.beta.connections.label": "MCP Connections preview",
  "files.beta.connections.blurb":
    "Preview AI app setup, account access boundaries and example prompts. It is built, but switched off on our server until we have checked it by hand, so no app can connect yet. To ask for it, open an issue at github.com/chrislanejones/rust-wasm-photo-tool.",
  "files.beta.trash.label": "Trash for share links",
  "files.beta.trash.blurb":
    "Deleting a share link moves it to a Trash at the bottom of Settings › Shared instead of removing it. It stops working at once, and you can restore it for 7 days (30 on Pro). Trash still counts toward your storage until it is emptied.",
  "files.beta.transfer.label": "Send photos from your phone",
  "files.beta.transfer.blurb":
    "On your phone, Settings gets a Send to computer button. Photos you send wait in an Inbox in the editor's gallery for 7 days, and count toward your storage until you add or delete them. Turn this on on both devices.",
  "files.beta.pair.label": "Pair a phone",
  "files.beta.pair.blurb":
    "The gallery gets a Pair a phone button. It shows a QR code; scan it with your phone's camera and the two connect directly, with no sign-in. Then Send to phone in the gallery, or Send photos to computer on the phone, moves photos either way, straight between the two. Needs online features on, on both devices.",
  "files.beta.smartBrush.label": "Smart Brush",
  "files.beta.smartBrush.blurb":
    "Paint strokes that stop at an edge instead of running over it. The engine side is tested; what nobody has judged is the feel — whether a stroke stops where you expect.",
  "files.beta.photoInfo.label": "Photo info, handled by the engine",
  "files.beta.photoInfo.blurb":
    "Reads, strips and keeps your photos' camera info (EXIF and location) with the app's Rust engine instead of JavaScript. It is checked against the old way on every photo; if the two ever disagree you get the old result, and the difference is noted in Diagnostics.",
  "files.beta.pageSpeed.label": "PageSpeed budget",
  "files.beta.pageSpeed.blurb":
    "Auto Compress aims for the size Google PageSpeed actually allows for each photo — bytes against pixels — instead of a flat 200 KB.",
  "files.beta.branches.label": "Keep the steps you undo",
  "files.beta.branches.blurb":
    "Undo a few steps and then make a different edit, and the steps you undid are kept as a branch under History instead of thrown away. Click one to go back to it. Branches are saved with the photo and come back after a reload; on large photos there is often no room to keep one.",
  "files.beta.heic.label": "Open iPhone photos (HEIC)",
  "files.beta.heic.blurb":
    "Open the .heic photos an iPhone takes. They open like any other photo, camera info and all, and save as WebP. The first one takes a moment: a 2 MB decoder downloads then, and only then.",
  "files.beta.offline.label": "Open without a connection",
  "files.beta.offline.blurb":
    "Keeps a copy of the app on this device, so it opens with no connection. When you have just opened it, with no photo and nothing pressed yet, it moves to the newest version by itself; otherwise it asks. With another tab open it does neither. Your photos are never in that copy. Turn it off and reload, and the copy is removed.",
  "files.beta.gpuBlur.label": "Blur on the graphics card",
  "files.beta.gpuBlur.blurb":
    "Runs a whole-image blur through WebGPU when your machine has real graphics hardware, instead of the CPU. Measured faster on one image at a time; a software adapter is refused, and any failure falls back to the CPU.",

  // ── Settings › Security: what reaches a server (shared/networkPaths.ts) ───
  // {tool} is a tool that uses the server, under its group: "Retouch › Remove object".
  "files.network.aiGeneration":
    "<b>Create AI Image</b> — your prompt and any images go to an AI server.",
  "files.network.aiTools":
    "<b>{group} › {tool}</b> — the image goes to an AI server.",
  "files.network.backup":
    "<b>Edit backup</b> — the latest uploaded copy of each photo you edit is kept on our server, with its layers, text and shapes. Undo steps are left out: they stay in this browser.",
  "files.network.settings":
    "<b>Your settings</b> — your preferences are kept on your account, so your devices match. Own switch: Settings › Sync.",
  "files.network.colors":
    "<b>Your saved colors</b> — your saved swatches are kept on your account. Signed in only.",
  "files.network.share":
    "<b>Share links</b> — a flat copy is stored on our server for anyone with the link to see.",
  "files.network.transfer":
    "<b>Send from phone</b> — each photo is held on our server up to 7 days, until your computer takes it or you delete it.",
  "files.network.pair":
    "<b>Phone pairing</b> — our server holds both devices' network addresses for up to 35 minutes from the start (Cloudflare's STUN server sees them too); photos go device to device.",
  "files.network.voice":
    "<b>Voice commands</b> — the audio of what you say after pressing the mic goes to your browser's maker to become text; never your photos, and nothing to our server. Own switch: Settings › Security › Voice commands.",
  "files.network.account":
    "<b>Signing in</b> — your email, to the sign-in provider.",
  "files.network.analytics":
    "<b>Anonymous usage analytics</b> — page views and feature counts, with cookies — never your photos or file names.",

  // ── Copy look → Paste to selected ─────────────────────────────────────────
  "files.look.adjustments": "Adjustments",
  "files.look.preset": "Preset",
  "files.look.levels": "Levels",
  // One slider and how far it moved: "Brightness +40".
  "files.look.brightness": "Brightness {change}",
  "files.look.contrast": "Contrast {change}",
  "files.look.saturation": "Saturation {change}",
  "files.look.shadows": "Shadows {change}",
  "files.look.highlights": "Highlights {change}",
  "files.look.sharpen": "Sharpen {change}",
  "files.look.blur": "Blur {change}",
  // Times the Adjustments panel was used; {changes} is the last one's sliders.
  "files.look.sessions": { one: "{count} session, last: {changes}", other: "{count} sessions, last: {changes}" },
  "files.look.points": "black {black}, white {white}, gamma {gamma}",
  "files.look.then": "{first}; then {next}",
  "files.look.presets": { one: "{count} preset", other: "{count} presets, in order" },

  // ── Paste SVG ─────────────────────────────────────────────────────────────
  "files.svg.notSvg": "That isn't SVG code. It should start with <svg.",
  "files.svg.empty": "This <svg> is empty. There is nothing inside it to draw.",

  // ── AI jobs ───────────────────────────────────────────────────────────────
  "files.ai.timedOut": "The AI service didn't answer in time. Your photo is unchanged.",
  "files.ai.failed": "AI job failed",
  "files.ai.onlineOff":
    "Online features are off, so nothing is sent. Turn them on in Settings › Security to use this.",
  "files.ai.generationFailed": "Generation failed",
  "files.ai.generate.onlineOff":
    "Online features are off, so nothing is sent. Turn them on in Settings › Security.",
  "files.ai.referenceFailed": "Reference upload failed ({status})",

  // ── Making a share link: shown as the reason it failed ────────────────────
  "files.share.onlineOff": "Online features are off, so nothing leaves this tab.",
  "files.share.uploadFailed": "Snapshot upload failed ({status})",

  // ── Settings › Sync: what went wrong, in one line ─────────────────────────
  "files.sync.outOfStep": "This version of Image Horse is out of step with the server. Reload to update it.",
  "files.sync.tooLarge": "One of your synced documents is larger than the server accepts.",
  "files.sync.signedOut": "The server did not recognize your sign-in. Sign in again to resume syncing.",
  // {name} is the document's internal name.
  "files.sync.keptChanging": "\"{name}\" kept changing on another device while this one was sending.",

  // ── Plans ─────────────────────────────────────────────────────────────────
  "files.tier.anonymous": "anonymous",
  "files.tier.free": "free",
  "files.tier.price": "$10/mo",
  // Layers a photo may have.
  "files.tier.layers": "{limit} per image",

  // ── Switching to another photo ────────────────────────────────────────────
  "files.switch.notSaved":
    "The outgoing edits couldn't be saved ({name}). They are still in the canvas; select that photo to continue editing or try again.",
  // {name} in the line above, when the photo's own name isn't known.
  "files.switch.currentPhoto": "current photo",

  // A picture that can't be opened. {width}, {height} and the MP are whole numbers.
  "files.open.tooLarge":
    "Image is too large to open ({width}x{height}, {megapixels} MP). The limit is {limit} MP.",
  "files.heic.noImage": "No image found in this HEIC file",
  "files.heic.noSize": "HEIC image reports no usable size",
  "files.heic.noWorker": "HEIC files are decoded in a Web Worker, and this browser wouldn't start one.",

  // The undo readout's tooltip in the status bar. {max} is Settings' history depth.
  "files.undoDepth.full": "Undo can go back the full {max} steps.",
  "files.undoDepth.all": "Undo can go back {max} steps.",
  "files.undoDepth.some": {
    one: "Undo can go back about {count} step of {max}. Each step keeps a whole copy of this image, and the room for copies is fixed, so the bigger the image, the fewer fit.",
    other: "Undo can go back about {count} steps of {max}. Each step keeps a whole copy of this image, and the room for copies is fixed, so the bigger the image, the fewer fit.",
  },
} as const;
