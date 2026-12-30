// Toasts from everywhere else in the editor.

export const toasts = {
  // Used by more than one toast
  "toast.tryAgain": "Try again",
  "toast.unknownError": "Unknown error",
  "toast.checkingPlan": "Checking your plan. Try again in a moment.",

  // Adding and opening photos
  "toast.import.openFailed": "Couldn't open {name}.",
  "toast.import.switchFailed": "Couldn't open {name}. Select it again to retry, or choose another photo.",
  "toast.import.editsNotSaved":
    "Your edits to the current photo aren't saved yet, so nothing was added. Finish the number you're typing, then add the photos again.",
  "toast.import.insecurePage":
    "Can't save images on an insecure page. {origin} isn't a secure context, so the browser withholds the crypto API used to store originals. Use https, or localhost.",
  "toast.galleryFull.demo": "Demo galleries hold {max} photos. Sign in to load up to 24.",
  "toast.galleryFull.free": "Free accounts hold {max} photos. Pro (100) is coming soon.",
  "toast.galleryFull.paid": "Gallery is limited to {max} photos.",

  // Opening .ihorse, .psd and .ora files. {message} is the reason, a sentence.
  "toast.project.opened": "Opened {name}",
  "toast.project.openFailed": "Couldn't open that project. {message}",
  "toast.project.layers": { one: "{count} layer", other: "{count} layers" },
  "toast.project.objects": { one: "{count} editable object", other: "{count} editable objects" },
  "toast.project.masks": { one: "{count} mask", other: "{count} masks" },
  "toast.layered.opened": { one: "Opened {name}: {count} layer", other: "Opened {name}: {count} layers" },
  "toast.ora.openFailed": "Couldn't open that .ora file. {message}",
  "toast.psd.openFailed": "Couldn't open that PSD. {message}",
  "toast.psd.openMerged": "Open as Photoshop shows it",
  "toast.psd.mergedOpened": "Opened {name} as Photoshop shows it, as one layer.",
  "toast.psd.mergedFailed": "Couldn't open the Photoshop picture.",
  "toast.psd.mergedFailedWhy": "Couldn't open the Photoshop picture. {message}",
  "toast.psd.mergedBusy": "Couldn't open the Photoshop picture. Another photo was loading at the same time.",

  // Saving and exporting layered files. {ext} is ".psd", ".ora"…
  "toast.layered.exported": "Exported {ext}",
  "toast.layered.exportFailed": "Couldn't export the {ext} file.",
  "toast.layered.drewAnnotations": "Text and shapes are pixels in the file. Here they stay editable.",
  "toast.project.saved": "Saved {name}",
  "toast.project.saveFailed": "Couldn't save the project.",
  "toast.project.notAllowed": "Image Horse wasn't allowed to change {name}. Save the project somewhere else.",
  "toast.project.fileGone": "Couldn't find {name} any more. It may have been moved or deleted.",
  "toast.project.saveAs": "Save As…",
  // {list} is made of the three below it.
  "toast.project.privacy": "This project also holds {list}. Anyone you send it to can see them in Image Horse.",
  "toast.project.privacy.hidden": { one: "{count} hidden layer", other: "{count} hidden layers" },
  "toast.project.privacy.faint": { one: "{count} layer at 0% opacity", other: "{count} layers at 0% opacity" },
  "toast.project.privacy.masks": {
    one: "{count} mask (what a mask hides is still in the file)",
    other: "{count} masks (what a mask hides is still in the file)",
  },

  // Saving, copying and downloading the open photo
  "toast.canvas.saveFailed": "Couldn't save canvas changes",
  "toast.canvas.savedAsWebp": "Saved as WebP, because a JPEG can't keep a transparent background.",
  "toast.canvas.keptOriginal": "Not applied: the new file would be {next}, bigger than the {now} it is now.",
  "toast.copy.noImage": "No image to copy",
  "toast.copy.done": "Copied to clipboard",
  "toast.copy.failed": "Couldn't copy to clipboard: {reason}",
  "toast.copy.selectionDone": "Selection copied to clipboard",
  "toast.copy.selectionFailed": "Couldn't copy selection: {reason}",
  "toast.download.failed": "Couldn't download the image.",
  "toast.export.photoChanged": "The open photo changed, so Export closed. Choose Export again to export it.",
  "toast.export.nothingSelected": "Nothing is selected, so nothing was exported.",
  "toast.export.selectionChanged": "The selection changed, so nothing was exported. Choose Export again.",
  "toast.svg.beyondCrop":
    "This image can't be saved as SVG — it has been changed beyond a crop (rotated or resized unevenly).",
  "toast.svg.leftOut": {
    one: "{count} SVG was left out — changed beyond a crop.",
    other: "{count} SVGs were left out — changed beyond a crop.",
  },
  "toast.svg.noneSaved": "No SVG could be saved — each has been changed beyond a crop.",

  // The ZIP export
  "toast.zip.progress": "Zipping {n} of {total}…",
  "toast.zip.packaging": "Packaging ZIP…",
  "toast.zip.packagingPercent": "Packaging ZIP {percent}%",
  "toast.zip.saved": { one: "Zipped {count} photo", other: "Zipped {count} photos" },
  "toast.zip.savedSome": {
    one: "Zipped {done} of {total} — {count} couldn't be read",
    other: "Zipped {done} of {total} — {count} couldn't be read",
  },
  "toast.zip.recipe": "Recipe: {recipe} · Camera info: {cameraInfo}",
  "toast.zip.gpsRemoved": "GPS removed — camera info kept",
  "toast.zip.exifRemoved": "EXIF + GPS removed",
  "toast.zip.failed": "Couldn't make the ZIP. {reason}",
  "toast.zip.noneRead": "None of the photos could be read.",
  "toast.zip.timedOut": "Making the ZIP timed out.",

  // Selections
  "toast.selection.previewFailed": "Couldn't preview refinement. Showing the previous selection boundary.",
  "toast.selection.restoreFailed": "Couldn't restore the selection preview. Select a region again to continue.",
  "toast.selection.refineFailed": "Couldn't apply refinement. Try again.",
  "toast.selection.cut": "Selection cut to a new layer",
  "toast.selection.copied": "Selection copied to a new layer",

  // Transform: the eyedropper
  "toast.color.copied": "Copied {hex}",
  "toast.color.copyFailed": "Couldn't copy the color.",

  // Batch. In a "Some" message {count} is how many could not be done.
  "toast.batch.logo": { one: "Logo applied to {count} image", other: "Logo applied to {count} images" },
  "toast.batch.logoSome": {
    one: "Logo applied to {done} of {total} — {count} couldn't be processed",
    other: "Logo applied to {done} of {total} — {count} couldn't be processed",
  },
  "toast.batch.logoFailed": "Couldn't apply the logo.",
  "toast.batch.text": { one: "Text applied to {count} image", other: "Text applied to {count} images" },
  "toast.batch.textSome": {
    one: "Text applied to {done} of {total} — {count} couldn't be processed",
    other: "Text applied to {done} of {total} — {count} couldn't be processed",
  },
  "toast.batch.textFailed": "Couldn't apply the text.",
  "toast.batch.resize": { one: "Resized {count} image", other: "Resized {count} images" },
  "toast.batch.resizeSome": {
    one: "Resized {done} of {total} — {count} couldn't be processed",
    other: "Resized {done} of {total} — {count} couldn't be processed",
  },
  // Here {count} is how many were kept.
  "toast.batch.resizeKept": {
    one: "Resized {done} of {total} — {failed} couldn't be processed — {count} kept, they would have grown",
    other: "Resized {done} of {total} — {failed} couldn't be processed — {count} kept, they would have grown",
  },
  "toast.batch.resizeStopped": {
    one: "Stopped after {done} of {total} — {count} resized.",
    other: "Stopped after {done} of {total} — {count} resized.",
  },
  "toast.batch.resizeFailed": "Couldn't resize the photos.",
  "toast.batch.crop": { one: "Cropped {count} image", other: "Cropped {count} images" },
  "toast.batch.cropTo": { one: "Cropped {count} image to {ratio}", other: "Cropped {count} images to {ratio}" },
  "toast.batch.cropGroups": {
    one: "Cropped {count} image — Main to {main}, Exceptions to {exceptions}",
    other: "Cropped {count} images — Main to {main}, Exceptions to {exceptions}",
  },
  "toast.batch.cropSome": {
    one: "Cropped {done} of {total} — {count} couldn't be processed",
    other: "Cropped {done} of {total} — {count} couldn't be processed",
  },
  "toast.batch.cropGroupsSome": {
    one: "Cropped {done} of {total} — {count} couldn't be processed — Main to {main}, Exceptions to {exceptions}",
    other: "Cropped {done} of {total} — {count} couldn't be processed — Main to {main}, Exceptions to {exceptions}",
  },
  "toast.batch.cropFailed": "Couldn't crop the photos.",
  "toast.batch.redact": { one: "Redacted {count} image", other: "Redacted {count} images" },
  "toast.batch.redactSome": {
    one: "Redacted {done} of {total} — {count} couldn't be processed",
    other: "Redacted {done} of {total} — {count} couldn't be processed",
  },
  "toast.batch.redactFailed": "Couldn't redact the photos.",
  "toast.batch.stripped": {
    one: "Camera info removed from {count} photo",
    other: "Camera info removed from {count} photos",
  },
  "toast.batch.strippedSome": {
    one: "Camera info removed from {done} — {count} couldn't be read",
    other: "Camera info removed from {done} — {count} couldn't be read",
  },
  "toast.batch.renamed": { one: "Renamed {count} image", other: "Renamed {count} images" },
  "toast.batch.scanFailed": "Couldn't scan the images.",

  // Copy look and Paste look
  "toast.look.noPhoto": "Open a photo to copy its look.",
  "toast.look.nothingToCopy": "This photo has no Adjustments, Preset or Levels to copy.",
  "toast.look.copied": "Copied the look of {name}: {kinds}.",
  "toast.look.paste": { one: "Pasted the look on {count} image", other: "Pasted the look on {count} images" },
  "toast.look.pasteSome": {
    one: "Pasted the look on {done} of {total} — {count} couldn't be processed",
    other: "Pasted the look on {done} of {total} — {count} couldn't be processed",
  },
  "toast.look.pasteFailed": "Couldn't paste the look.",

  // Find duplicates
  "toast.duplicates.ticked": {
    one: "Ticked {count} look-alike. Delete ({count}) removes it.",
    other: "Ticked {count} look-alikes. Delete ({count}) removes them.",
  },

  // AI, OCR and Generate Image
  "toast.ai.otherPhoto": "That AI result was for another photo, so it wasn't applied. Open that photo and run it again.",
  "toast.ai.needsPaid": "Remove Background and Remove Object need sign-in and a Paid plan.",
  "toast.ai.onlineOff": "Online features are off. Turn them on in Settings to send the image to the AI server.",
  "toast.ocr.needsPaid": "OCR needs sign-in and a Paid plan.",
  "toast.ocr.onlineOff": "Online features are off. Turn them on in Settings to send the image to the OCR server.",
  "toast.ocr.editorLoading": "The editor is still loading. Try again in a moment.",
  "toast.generate.needsPaid": "Generate Image needs a Paid plan.",
  "toast.generate.needsSignIn": "Generate Image needs sign-in and a Paid plan.",
  "toast.generate.tooManyReferences": "Up to {max} reference images.",
  "toast.generate.notAnImage": "{name} is not an image.",
  "toast.generate.tooLarge": "{name} is larger than {mb} MB.",

  // Phone: pairing, the Inbox and the phone editor
  "toast.pair.linkCopied": "Link copied. Open it on your phone.",
  "toast.pair.linkCopyFailed": "Couldn't copy the link. Scan the code instead.",
  "toast.pair.nothingSent": "Nothing was sent. {name}: {reason}.",
  "toast.inbox.waiting": {
    one: "{count} photo from your phone is waiting.",
    other: "{count} photos from your phone are waiting.",
  },
  "toast.inbox.open": "Open Inbox",
  "toast.mobile.fileMissing": "Couldn't find this image's file",
  "toast.mobile.saveFailed": "Couldn't save this image",

  // Links
  "toast.link.copied": "Link copied",
  "toast.link.copyBlocked": "Copy this link — clipboard access was blocked",
  "toast.link.shareCopied": "Link copied to clipboard",

  // The one offer to install the editor as an app
  "toast.install.offer": "Install Image Horse as an app?",
  "toast.install.yes": "Install",
  "toast.install.notNow": "Not now",

  // Voice
  "toast.voice.notReady": "On-device speech isn't ready",
  "toast.voice.notReady.body":
    "Set it up again, or choose Browser's choice in Settings › Security to use your browser's speech service.",
  "toast.voice.notReady.setUp": "Set up",
  "toast.voice.onlineNote": "Voice uses your browser's speech service",
  "toast.voice.onlineNote.body":
    "To turn speech into text, Chrome sends the audio of what you say to Google and Edge sends it to Microsoft. Safari can do it on your device or send it to Apple. Only the spoken command goes — your photos never leave the tab.",
  "toast.voice.unsupported": "Voice commands aren't supported in this browser",
  "toast.voice.unsupported.orType": "Try Chrome, Edge or Safari — or type the command in the field.",
  "toast.voice.unsupported.body": "Try Chrome, Edge or Safari.",
  "toast.voice.micBlocked": "Microphone blocked",
  "toast.voice.micBlocked.body":
    "Allow the microphone from the lock icon in the address bar, then press the mic again.",
  "toast.voice.historyCopied": "Copied — paste it into a bug report",
  "toast.voice.historyCopyFailed": "Couldn't copy — select the list instead",
  "toast.voice.diagnosticsCopied": "Copied — the words are counted, not included",
  "toast.voice.diagnosticsCopyFailed": "Couldn't copy",
} as const;
