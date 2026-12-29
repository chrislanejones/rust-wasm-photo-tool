// Only what British English says differently; every other key falls back to
// en-US. The tests refuse an entry that changes nothing, and an American
// spelling in en-US that has no entry here.
import type { Overlay } from "../t";
import type { EditorDictionary } from "./en-US";

export const editorEnGB = {
  // Settings
  "settings.appearance.motion.body":
    "Minimise animations — panel slides, fades and transitions — for a calmer, faster interface. Helpful if motion bothers you.",
  "settings.rulers.color": "Colour",
  "settings.security.online.body":
    "Off (the default): your photos stay in this tab. Editing and exporting run on your machine, and your photos and edits save in this browser. On adds the features that need a server. Settings sync and saved colours have their own rules, listed below. The New dialog has the same switch.",
  "settings.security.covers.note":
    "Off, those are greyed out and nothing uploads. On-device tools like Magic Eraser work either way, and deleting something you already uploaded still works.",

  // Shared, and its trash
  "account.shared.toast.trashed": "Moved to the bin",
  "account.shared.confirm.trashTitle": "Move this share link to the bin?",
  "account.shared.confirm.trashBody":
    "The link stops working for everyone right away. You can restore it from the Bin below until it is removed for good; until then it still counts towards your storage. Your own copy in the editor is not touched.",
  "account.shared.confirm.trash": "Move to bin",
  "account.shared.trash.emptied": "Bin emptied",
  "account.trash.title": "Bin",
  "account.trash.empty": "Empty bin",
  "account.trash.none": "Bin is empty.",
  "account.trash.list": "Items in the bin",
  "account.trash.confirm.title": "Empty the bin?",

  // Export, Connections
  "account.export.export.body":
    "Export the full project — every layer, with its mask and Colour Overlay — to OpenRaster (.ora), an open, layered format that opens in Krita, GIMP, and other editors. Text and shapes become pixels in the file and stay editable here.",
  "account.connections.can.body":
    "See your usage, shares, palette, recent text styles, export recipes, backup totals and Transfer inbox. Manage your shares and palette, save recipes, and send an image to your inbox. Deleting a share moves it to the bin.",

  // Toasts
  "toast.color.copyFailed": "Couldn't copy the colour.",

  // tools
  "tools.color": "Colour",
  "tools.strokeColor": "Stroke Colour",
  "tools.fillColor": "Fill Colour",
  "tools.swatches.custom": "Pick a custom colour",
  "tools.picker.title": "Pick a colour",
  "tools.picker.titleFor": "{label} colour",
  "tools.picker.introPalette":
    "Pick a colour, then + adds it as a swatch and × takes one off. OK saves the swatches.",
  "tools.picker.introWheel":
    "Drag on the wheel, or type a value. Save it to your palette to reuse it on every colour picker.",
  "tools.picker.introSquare":
    "Drag on the square, or type a value. Save it to your palette to reuse it on every colour picker.",
  "tools.picker.wheelName":
    "Colour wheel — hue {hue}°, saturation {saturation}%. Arrow keys: left/right hue, up/down saturation.",
  "tools.picker.squareName":
    "Colour square — saturation {saturation}%, brightness {brightness}%. Arrow keys: left/right saturation, up/down brightness.",
  "tools.picker.beforeName": "Current colour {color}",
  "tools.picker.afterName": "New colour {color}",
  "tools.picker.saved": "Saved colours",
  "tools.picker.swatchesInfo":
    "The colours on the {label} row. × takes one off, + adds the colour above, Reset puts the site's colours back. OK saves the palette; Cancel leaves it as it was. It stays in this browser.",
  "tools.picker.savedInfo":
    "Colours you save here show up on every colour picker in the app — stroke, fill, guides, text. They stay in this browser until you sign in, then follow your account.",
  "tools.picker.savedNote": "Saved colours appear on every picker.",
  "tools.picker.savedEmpty": "Press + to save the current colour.",
  "tools.picker.full": "{name} holds {max} colours",
  "tools.picker.resetName": "Reset {name} to the site colours",
  "tools.placement.topCenter": "Top centre",
  "tools.placement.center": "Centre",
  "tools.placement.bottomCenter": "Bottom centre",
  "tools.paint.brush.info":
    "Freehand-paints the active layer in the selected colour. <kbd>Ctrl+]</kbd>/<kbd>Ctrl+[</kbd> grows/shrinks the brush. Stroke Stabiliser smooths shaky drags.",
  "tools.paint.backgroundColor": "Background Colour",
  "tools.stabilizer": "Stroke Stabiliser",
  "tools.stabilizer.short": "Stabiliser",
  "tools.shapes.info":
    "Pick a shape and its fill colour, then click-drag on the canvas to draw it. A shape is filled and has no outline until you give it one under Stroke. It stays live-editable until you commit it: drag the handles to resize, the hook below the box to rotate (Shift snaps to 15°), the dots inside the corners to round them (Shift rounds one corner only), and a circle's oval handle — left of its box — to stretch it into an oval.",
  "tools.pins.steps.info":
    "Steps renumber themselves: delete a pin and the rest close up; set Next to a number already used to insert a step there. Only pins on the active layer count as one sequence; a pin on another layer keeps its number. A Callout is a pin with a label joined by a leader: type the label and press Enter. Leader picks a plain line or an arrow for the next callout. Drag the pin or the label and the leader follows; delete the pin and all three go. The label uses the Text tool's font, size and colour.",
  "tools.select.wand.info":
    "Flood-selects the connected region of similar colour around your click.",
  "tools.select.colorRange": "Colour Range",
  "tools.select.colorRange.info":
    "Takes every pixel of that colour anywhere in the image — not just the patch you clicked.",
  "tools.perspective.perspective.info":
    "Drag a corner and its neighbour mirrors it, so the edge narrows about its centre. This is the keystone — the gesture that makes a flat thing sit on a receding surface.",
  "tools.mask.feather.info":
    "How soft the stroke's edge is: 0% is a hard rim, 100% fades all the way to the centre.",
  "tools.overlay.title": "Colour Overlay",
  "tools.overlay.color": "Overlay Colour",
  "tools.overlay.strength.name": "Colour overlay strength",
  "tools.overlay.apply.title": "Apply colour overlay (bake in, permanent)",
  "tools.overlay.remove.title": "Remove colour overlay",
  "tools.guides.color": "Guide Colour",
  "tools.canvas.info":
    "Resizes the backing canvas, not the photo — content keeps its native resolution, centred; new area uses the backing colour. Nothing is resampled. Remove deletes the artboard's background layer.",
  "tools.crop.info":
    "Pick a ratio (or Free), drag the crop box on the canvas, then Apply Crop to bake it in. With a ratio picked, the box starts centred at that ratio and every drag snaps to it; Free drags without a constraint. Picking a ratio changes no pixels.",
  "tools.eyedropper.title": "Colour Picker",
  "tools.eyedropper.info":
    "Activate the eyedropper, then hover over the image: a magnifier follows the cursor. Click to pick — the colour becomes your brush and text colour. Esc stops picking. Recent Colours re-applies a pick; ✕ forgets one.",
  "tools.eyedropper.usedFor": "brush & text colour",
  "tools.eyedropper.recent": "Recent Colours",
  "tools.eyedropper.reapply": "Re-apply this colour",
  "tools.eyedropper.forget": "Forget this colour",

  // text
  "textTool.mode.text.info": "Font, weight and colour for the text itself.",
  "textTool.color": "Text Colour",
  "textTool.bg.info":
    "A fill behind the text — a plain box or a speech bubble, with its own colour, padding, corners and opacity.",
  "textTool.bg.color": "Background Colour",
  "textTool.border.color": "Border Colour",
  "textTool.stroke.color": "Stroke Colour",
  "textTool.shadow.info":
    "A soft shadow cast from the box, the text, or both — with its own colour, opacity, offset and blur.",
  "textTool.shadow.color": "Shadow Colour",
  "textTool.inBox.info":
    "Where the text sits inside its box. Left, centre or right lines up the lines; top, middle or bottom shows in a box dragged taller than the text.",
  "textTool.inBox.topCenter": "Top centre",
  "textTool.inBox.center": "Centre",
  "textTool.inBox.bottomCenter": "Bottom centre",
  "aiTool.eraser.info":
    "Drag on the canvas to scrub the active layer to transparent — revealing whatever's beneath it. Lower opacity erases gradually. Stroke Stabiliser smooths shaky drags. Local, free, no sign-in.",
  "presets.vivid.info": "Pushes contrast and colour hard",
  "presets.cool.info": "Pulls colour back for a cleaner, cooler picture",
  "resize.weight.info":
    'What Apply would save: this photo in its own format, at the size and quality above — measured by encoding it ("≈" while it measures; a PNG below Quality 100 waits for the measurement, because how much fewer colours save depends on the picture). Google\'s image check allows {limit} for {dimensions}; over that, PageSpeed lists it under "Improve image delivery". The bar is that weight against the limit.',
  "batch.margin.centered": "Centred: no margin.",
  "batch.logo.placement.info":
    "Which corner (or centre) of each photo the logo gets stamped onto.",
  "batch.text.color": "Colour",
  "batch.text.bg.color": "Background Colour",
  "batch.text.placement.info":
    "Which corner (or centre) of each photo the text gets stamped onto.",
  "batch.crop.anchor.info":
    "Which part of each photo survives the crop — centre trims evenly, top keeps the top of a tall photo. Picking one resets any frames you dragged.",
  "batch.redact.corner.center": "Centre",
  "batch.aiRename.info":
    "Scans each photo in the group that is showing in the Rust engine and names it from what it sees — dominant colour, tone, whether it’s a photo, a graphic or a screenshot, and a coarse subject guess (portrait / nature / sky). Runs offline on this device, no account needed, nothing is uploaded. It describes an image; it doesn’t recognise objects in it, so expect <code>{expect}</code>, not <code>{not}</code>. Nothing is renamed until you press Rename. Tokens: <tokens></tokens>.",
  "batch.aiRename.seen.color": "colour {value}",
  "nameToken.color": "dominant colour",

  // canvas
  "canvas.histogram.empty": "No image to analyse",
  "canvas.step.applyColorOverlay": "Apply Colour Overlay",
  "canvas.step.colorOverlay": "Colour Overlay",
  "canvas.step.colorRange": "Colour Range",
  "canvas.step.removeColorOverlay": "Remove Colour Overlay",
  "canvas.step.textColor": "Text Colour",
  "canvas.menu.sampleColor": "Sample colour here",
  "canvas.menu.row.color": "Colour",
  "canvas.menu.row.strokeColor": "Stroke colour",
  "canvas.menu.row.fillColor": "Fill colour",
  "canvas.menu.row.textColor": "Text colour",
  "canvas.objects.align.centerH": "Align centres",
  "canvas.objects.alignShort.centerH": "centres",

  // commands
  "commands.tool.enhance.presets.body":
    "One-click colour looks, previewed on your photo before you commit",
  "commands.tool.select.body":
    "Wand, edge-aware, lasso, colour range or marquee",
  "commands.tool.select.magicWand.body":
    "Flood-fill a region within a colour tolerance",
  "commands.tool.select.colorRange": "Colour Range",
  "commands.tool.select.colorRange.body":
    "Every pixel near the clicked colour, anywhere in the image",
  "commands.tool.edit.body":
    "Crop, transform, pick colours, and size the layer or canvas",
  "commands.tool.edit.colorPicker": "Colour Picker",
  "commands.tool.edit.colorPicker.body":
    "Eyedropper — sample a pixel into the brush and text colour",
  "commands.ui.swatch.color": "Colour {color}",
  "commands.ui.quota.trash": "Bin {size} · counts towards this",

  // files
  "files.psd.oneBit":
    "This PSD is a 1-bit bitmap. Image Horse reads 8-bit PSDs: in Photoshop, Image › Mode › Greyscale, then save a copy.",
  "files.psd.colorMode":
    "This PSD is {mode}. Image Horse reads RGB and greyscale PSDs: in Photoshop, Image › Mode › RGB Colour, then save a copy.",
  "files.psd.mode.grayscale": "greyscale",
  "files.psd.mode.indexed": "indexed colour",
  "files.psd.mode.other": "colour mode {number}",
  "files.psd.note.colorMode":
    "This PSD is {mode}. It was converted to RGB, so colours may shift.",
  "files.psd.style.colorOverlay": "Colour Overlay",
  "files.psd.style.colorOverlayMode": "Colour Overlay in {mode} mode",
  "files.psd.style.colorOverlayGroup": "Colour Overlay on a group",
  "files.ora.note.unstyled": {
    one: "{count} layer came in as it looks: its mask or Colour Overlay could not be read back as editable.",
    other:
      "{count} layers came in as they look: their mask or Colour Overlay could not be read back as editable.",
  },
  "files.recipe.crop.one": "{width}×{height} from the centre",
  "files.recipe.crop.all": "{cropped} of {total}, from the centre",
  "files.transfer.inbox.body":
    "Photos sent from your phone. Each waits 7 days and counts towards your storage until you add or delete it.",
  "files.transfer.status.canceled": "Cancelled",
  "files.transfer.canceled": "Cancelled.",
  "files.pair.canceled": "Cancelled",
  "files.pair.in.canceled": "{from} cancelled",
  "files.pair.out.canceled.phone": "Your phone cancelled",
  "files.pair.out.canceled.computer": "Your computer cancelled",
  "files.beta.trash.label": "Bin for share links",
  "files.beta.trash.blurb":
    "Deleting a share link moves it to a Bin at the bottom of Settings › Shared instead of removing it. It stops working at once, and you can restore it for 7 days (30 on Pro). What is in the Bin still counts towards your storage until it is emptied.",
  "files.network.colors":
    "<b>Your saved colours</b> — your saved swatches are kept on your account. Signed in only.",
  "files.sync.signedOut":
    "The server did not recognise your sign-in. Sign in again to resume syncing.",
  "commands.tool.create.stamps.body":
    "Approved, rejected or any word — a bordered stamp you can move, retype and recolour",
  "files.beta.transfer.blurb":
    "On your phone, Settings gets a Send to computer button. Photos you send wait in an Inbox in the editor's gallery for 7 days, and count towards your storage until you add or delete them. Turn this on on both devices.",
  "tools.overlay.info":
    "Tints the selected layer with a solid colour — clipped to what the layer actually contains, so transparent areas stay transparent. Pick a colour to switch it on, drag <b>Strength</b> to blend it back towards the true colours. <b>Apply</b> bakes it into the pixels permanently; <b>Remove</b> discards it. Undo reverses the whole overlay in one step.",
  "voice.edit.nothingLeft": "There'd be nothing left to see — fill it with a colour first",
  "voice.does.drawMore": "Say its size, colour and place too",
  "voice.does.recolor": "Recolour it",
  "voice.does.gray": "Takes the colour out",
  "voice.does.brushColor": "The Brush's colour: a swatch's name, like red or black",
} as const satisfies Overlay<EditorDictionary>;
