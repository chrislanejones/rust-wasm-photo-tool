// The Tools panel: tool groups, tiles and each tool's settings.

export const tools = {
  // Rows that more than one tool shows.
  "tools.noImage": "No image",
  "tools.color": "Color",
  "tools.size": "Size",
  "tools.brushSize": "Brush Size",
  "tools.opacity": "Opacity",
  "tools.hardness": "Hardness",
  "tools.strokeWidth": "Stroke Width",
  "tools.strokeColor": "Stroke Color",
  "tools.fillColor": "Fill Color",
  "tools.blockSize": "Block Size",

  // The Color row: swatches, a + that opens the picker, and small print under
  // them. {label} is the row's name ("Fill Color", "Guide Color").
  "tools.swatches.transparent": "Transparent",
  "tools.swatches.edit": "Edit swatches",
  "tools.swatches.editLabel": "Edit {label} swatches",
  "tools.swatches.custom": "Pick a custom color",
  "tools.swatches.opacity": "Opacity {percent}%",
  "tools.swatches.opacityOriginal": "Opacity {percent}% (original)",
  "tools.swatches.opacityName":
    "{label} opacity {percent}%. Hold Alt (⌥ Option on a Mac) over the swatches to change the opacity, or click here.",

  // Tint: lighter than the color. Shade: darker.
  "tools.swatches.tint": "Tint {color}",
  "tools.swatches.tintOriginal": "Tint {color} (original)",
  "tools.swatches.shade": "Shade {color}",
  "tools.swatches.tints": "Tints & Shades",
  "tools.swatches.tintsName": "{label} Tints & Shades",

  // The color picker dialog.
  "tools.picker.title": "Pick a color",
  "tools.picker.titleFor": "{label} color",
  "tools.picker.introPalette":
    "Pick a color, then + adds it as a swatch and × takes one off. OK saves the swatches.",
  "tools.picker.introWheel":
    "Drag on the wheel, or type a value. Save it to your palette to reuse it on every color picker.",
  "tools.picker.introSquare":
    "Drag on the square, or type a value. Save it to your palette to reuse it on every color picker.",
  "tools.picker.shape": "Picker shape",
  "tools.picker.wheel": "Wheel",
  "tools.picker.rect": "Rectangle",
  "tools.picker.wheelName":
    "Color wheel — hue {hue}°, saturation {saturation}%. Arrow keys: left/right hue, up/down saturation.",
  "tools.picker.squareName":
    "Color square — saturation {saturation}%, brightness {brightness}%. Arrow keys: left/right saturation, up/down brightness.",
  "tools.picker.brightness": "Brightness",
  "tools.picker.hue": "Hue",

  // The preview's two halves: the color it had, and the one it will get.
  "tools.picker.before": "Current: {color}",
  "tools.picker.beforeName": "Current color {color}",
  "tools.picker.after": "New: {color}",
  "tools.picker.afterName": "New color {color}",

  // {name} below is one of these three palette names.
  "tools.picker.palette": "Palette",
  "tools.picker.saved": "Saved colors",
  "tools.picker.swatches": "{label} swatches",
  "tools.picker.counted": "{name} ({used}/{max})",
  "tools.picker.swatchesInfo":
    "The colors on the {label} row. × takes one off, + adds the color above, Reset puts the site's colors back. OK saves the palette; Cancel leaves it as it was. It stays in this browser.",
  "tools.picker.savedInfo":
    "Colors you save here show up on every color picker in the app — stroke, fill, guides, text. They stay in this browser until you sign in, then follow your account.",
  "tools.picker.unsaved": "OK saves these changes.",
  "tools.picker.savedNote": "Saved colors appear on every picker.",
  "tools.picker.savedEmpty": "Press + to save the current color.",
  "tools.picker.add": "Save to {name}",
  "tools.picker.already": "Already in {name}",
  "tools.picker.full": "{name} holds {max} colors",
  "tools.picker.reset": "Reset",
  "tools.picker.resetName": "Reset {name} to the site colors",
  "tools.picker.use": "Use {color}",
  "tools.picker.remove": "Remove {color} from {name}",
  "tools.picker.ok": "OK",

  // Width, height and Scale (Resize, Canvas Size). W and H are the short forms.
  "tools.dimensions.scale": "Scale",
  "tools.dimensions.width": "width",
  "tools.dimensions.widthShort": "W",
  "tools.dimensions.height": "height",
  "tools.dimensions.heightShort": "H",
  "tools.dimensions.lock": "Lock aspect ratio",
  "tools.dimensions.unlock": "Unlock aspect ratio",

  // The 3×3 placement grid.
  "tools.placement.name": "Placement",
  "tools.placement.topLeft": "Top left",
  "tools.placement.topCenter": "Top center",
  "tools.placement.topRight": "Top right",
  "tools.placement.middleLeft": "Middle left",
  "tools.placement.center": "Center",
  "tools.placement.middleRight": "Middle right",
  "tools.placement.bottomLeft": "Bottom left",
  "tools.placement.bottomCenter": "Bottom center",
  "tools.placement.bottomRight": "Bottom right",

  // Brush, Blur Brush and Pen.
  "tools.paint.brush": "Brush",
  "tools.paint.brush.info":
    "Freehand-paints the active layer in the selected color. <kbd>Ctrl+]</kbd>/<kbd>Ctrl+[</kbd> grows/shrinks the brush. Stroke Stabilizer smooths shaky drags.",
  "tools.paint.blur": "Blur Brush",
  "tools.paint.blur.info":
    "Softens (Blur), mosaics (Pixelate), or fully redacts (Solid) whatever you drag over on the active layer. <kbd>Ctrl+]</kbd>/<kbd>Ctrl+[</kbd> grows/shrinks the brush.",
  "tools.paint.pen": "Pen",
  "tools.paint.pen.info":
    "Click to drop points, drag to pull Bézier handles. The ring on your first point shows the join: dashed while the path is open, solid blue when a click there would connect the ends — or once they are. <kbd>Enter</kbd> closes the path and keeps it selected, so Stroke and Background restyle it. <kbd>Esc</kbd> finishes it open and deselects, <kbd>Backspace</kbd> undoes a point.",
  "tools.paint.smart": "Smart Brush",
  "tools.paint.smart.on": "Smart Brush: on",
  "tools.paint.smart.title": "Stop the brush bleeding across object edges",
  "tools.paint.smart.body":
    "The stroke stops at strong edges instead of spilling across them — same edge detection the Edge-aware wand uses.",
  "tools.paint.smart.strength": "Edge strength",
  "tools.paint.blurMode": "Blur mode",
  "tools.paint.blurMode.blur": "Blur",
  "tools.paint.blurMode.pixelate": "Pixelate",
  "tools.paint.blurMode.solid": "Solid",
  "tools.paint.blurIntensity": "Blur Intensity",
  "tools.paint.background": "Background",
  "tools.paint.background.none": "None",
  "tools.paint.background.solid": "Solid",
  "tools.paint.backgroundColor": "Background Color",

  // Stroke Stabilizer: how hard a shaky line is steadied. The short name is for
  // the right-click menu, the levels for narrow tiles.
  "tools.stabilizer": "Stroke Stabilizer",
  "tools.stabilizer.short": "Stabilizer",
  "tools.stabilizer.off": "Off",
  "tools.stabilizer.low": "Low",
  "tools.stabilizer.med": "Med",
  "tools.stabilizer.high": "High",

  // Clone Stamp and Emoji.
  "tools.stamp.clone": "Clone Stamp",
  "tools.stamp.clone.info":
    "Alt+Click to set the clone source, then paint elsewhere on the canvas to stamp copies of it.",
  "tools.stamp.emoji": "Emoji",
  "tools.stamp.emoji.info": "Pick an emoji, then click on the canvas to place it at the chosen size.",
  "tools.stamp.emoji.name": "Emoji {emoji}",
  "tools.stamp.emoji.picked": "Selected · click the canvas to place it",
  "tools.stamp.emoji.none": "Pick an emoji, then click the canvas",
  "tools.stamp.emoji.size": "Emoji size",

  // Stamps: a word in a border. These are the tiles' names; the word itself is
  // stamped in English capitals (APPROVED).
  "tools.stamps.approved": "Approved",
  "tools.stamps.rejected": "Rejected",
  "tools.stamps.draft": "Draft",
  "tools.stamps.confidential": "Confidential",
  "tools.stamps.review": "Under Review",
  "tools.stamps.pick": "Stamp",
  "tools.stamps.word": "Word",
  "tools.stamps.placeholder": "PAID",
  "tools.stamps.size": "Stamp size",

  // Corner Radius. A corner's name also follows the label: "Corner Radius · Top Left".
  "tools.corner.label": "Corner Radius",
  "tools.corner.labelOne": "Corner Radius · {corner}",
  "tools.corner.labelPill": "{label} · Pill",
  "tools.corner.topLeft": "Top Left",
  "tools.corner.topRight": "Top Right",
  "tools.corner.bottomRight": "Bottom Right",
  "tools.corner.bottomLeft": "Bottom Left",
  "tools.corner.top": "Top",
  "tools.corner.right": "Right",
  "tools.corner.bottom": "Bottom",
  "tools.corner.left": "Left",

  // A box's corners, from square to fully round.
  "tools.corner.square": "Square",
  "tools.corner.rounded": "Rounded",
  "tools.corner.round": "Round",
  "tools.corner.pill": "Pill",

  // One corner at a time, while Alt is held.
  "tools.corner.group": "Corner",
  "tools.corner.all": "All",
  "tools.corner.allCorners": "All corners",
  "tools.corner.mixed": "Mixed",
  "tools.corner.tileMixed": "{corner}, mixed",
  "tools.corner.tile": "{corner}, {radius} px",
  "tools.corner.hintAll": "Hold Alt (⌥) to round one corner at a time",
  "tools.corner.hintOne": "Hold Alt (⌥) and pick All to round every corner again",

  // The small print, and what a screen reader hears for it. Its name must hold the
  // words shown.
  "tools.corner.one": "One corner",
  "tools.corner.oneName":
    "Corner Radius: one corner at a time. Hold Alt (⌥) to round one corner at a time, or click here.",
  "tools.corner.pickedName":
    "Corner Radius: {corner}, one corner at a time. Hold Alt (⌥) and pick All to round every corner again, or click here.",

  // Shapes, Pins, Arrows & Diagram Shapes.
  "tools.shapes.title": "Shapes",
  "tools.shapes.info":
    "Pick a shape and its fill color, then click-drag on the canvas to draw it. A shape is filled and has no outline until you give it one under Stroke. It stays live-editable until you commit it: drag the handles to resize, the hook below the box to rotate (Shift snaps to 15°), the dots inside the corners to round them (Shift rounds one corner only), and a circle's oval handle — left of its box — to stretch it into an oval.",
  "tools.shapes.pins": "Pins",
  "tools.shapes.pins.info":
    "Click the canvas to drop an auto-sequenced callout pin — Numbers or Letters, in the order you place them.",
  "tools.shapes.arrows": "Arrows & Diagram Shapes",
  "tools.shapes.arrows.info":
    "A single or double-headed arrow, or one of 30 diagram shapes — flowchart symbols, basic shapes and block arrows. Drag on the canvas to draw it. An arrow's endpoints snap to 0/90/180/270° with Shift; a shape resizes, turns and fills like any other.",
  "tools.shapes.shape": "Shape",
  "tools.shapes.rect": "Rectangle",
  "tools.shapes.circle": "Circle",
  "tools.shapes.line": "Line",
  "tools.shapes.diamond": "Diamond",
  "tools.shapes.star": "Star",
  "tools.shapes.triangle": "Triangle",
  "tools.shapes.points": "Points",
  "tools.shapes.sloppiness": "Sloppiness",
  "tools.shapes.pinLabel": "Pin label style",
  "tools.shapes.pinLabel.numbers": "Numbers",
  "tools.shapes.pinLabel.letters": "Letters",
  "tools.shapes.pinLabel.roman": "Roman",
  "tools.shapes.arrowStyle": "Arrows",
  "tools.shapes.arrowStyle.single": "Single",
  "tools.shapes.arrowStyle.double": "Double",
  "tools.shapes.stroke": "Stroke",
  "tools.shapes.stroke.none": "None",
  "tools.shapes.fill": "Fill",
  "tools.shapes.fill.none": "None",
  "tools.shapes.fill.solid": "Solid",
  "tools.shapes.fill.gradient": "Gradient",
  "tools.shapes.fill.pixelate": "Pixelate",
  "tools.shapes.fill.pixelate.body":
    "Mosaics whatever is beneath the shape — a re-selectable redaction you can move, resize, and undo from the Review panel.",

  // A gradient's first color, its last, and which way it runs.
  "tools.shapes.from": "From",
  "tools.shapes.to": "To",
  "tools.shapes.direction": "Direction",
  "tools.shapes.place.info": "Numpad 1-9 also work, spatially matched to the grid.",
  "tools.shapes.place.none": "Select a shape to place it on the canvas.",

  // The 30 diagram shapes, in three groups. Narrow tiles: "Double", "Four-way" and
  // "Step" are block arrows, "Junction" and "Tape" are flowchart symbols.
  "tools.diagram.flowchart": "Flowchart",
  "tools.diagram.basic": "Basic",
  "tools.diagram.blockArrows": "Block arrows",
  "tools.diagram.terminator": "Terminator",
  "tools.diagram.data": "Data",
  "tools.diagram.document": "Document",
  "tools.diagram.multiDocument": "Documents",
  "tools.diagram.predefinedProcess": "Subprocess",
  "tools.diagram.manualInput": "Manual Input",
  "tools.diagram.manualOperation": "Manual Op",
  "tools.diagram.preparation": "Preparation",
  "tools.diagram.database": "Database",
  "tools.diagram.internalStorage": "Storage",
  "tools.diagram.offPageConnector": "Off-page",
  "tools.diagram.delay": "Delay",
  "tools.diagram.display": "Display",
  "tools.diagram.storedData": "Stored Data",
  "tools.diagram.merge": "Merge",
  "tools.diagram.card": "Card",
  "tools.diagram.punchedTape": "Tape",
  "tools.diagram.summingJunction": "Junction",
  "tools.diagram.pentagon": "Pentagon",
  "tools.diagram.octagon": "Octagon",
  "tools.diagram.cloud": "Cloud",
  "tools.diagram.callout": "Callout",
  "tools.diagram.cross": "Cross",
  "tools.diagram.cube": "Cube",
  "tools.diagram.note": "Note",
  "tools.diagram.blockArrow": "Block Arrow",
  "tools.diagram.doubleBlockArrow": "Double",
  "tools.diagram.quadArrow": "Four-way",
  "tools.diagram.chevron": "Chevron",
  "tools.diagram.stepArrow": "Step",

  // Pins: numbered steps and callouts. The leader joins a callout to its label.
  "tools.pins.steps": "Steps",
  "tools.pins.steps.info":
    "Steps renumber themselves: delete a pin and the rest close up; set Next to a number already used to insert a step there. Only pins on the active layer count as one sequence; a pin on another layer keeps its number. A Callout is a pin with a label joined by a leader: type the label and press Enter. Leader picks a plain line or an arrow for the next callout. Drag the pin or the label and the leader follows; delete the pin and all three go. The label uses the Text tool's font, size and color.",

  // What a click drops.
  "tools.pins.drop": "Drop",
  "tools.pins.drop.pin": "Pin",
  "tools.pins.drop.callout": "Callout",
  "tools.pins.leader": "Leader",
  "tools.pins.leader.line": "Line",
  "tools.pins.leader.arrow": "Arrow",

  // The next pin's number.
  "tools.pins.next": "Next",
  "tools.pins.renumber": "Renumber",
  "tools.pins.renumber.title": "Number the pins 1, 2, 3… again, in their order, closing every gap",

  // Select.
  "tools.select.wand": "Magic Wand",
  "tools.select.wand.info": "Flood-selects the connected region of similar color around your click.",
  "tools.select.edge": "Edge-aware",
  "tools.select.edge.info":
    "The wand, but it stops at object outlines instead of leaking through soft gradients.",
  "tools.select.lasso": "Magnetic Lasso",
  "tools.select.lasso.info":
    "Click anchors around an object; the wire snaps to the edge between them. Double-click to close, Esc to cancel.",
  "tools.select.colorRange": "Color Range",
  "tools.select.colorRange.info":
    "Takes every pixel of that color anywhere in the image — not just the patch you clicked.",
  "tools.select.rect": "Rectangle",
  "tools.select.rect.info": "Drag a rectangle. This one ignores clicks — press, drag, release.",
  "tools.select.ellipse": "Ellipse",
  "tools.select.ellipse.info":
    "Drag the ellipse inscribed in the box you sweep. Ignores clicks — press, drag, release.",

  // The end of every mode's explanation: the gesture, then the shortcuts.
  "tools.select.howDrag": "Press, drag and release on the canvas.",
  "tools.select.howClick": "Click the canvas to select.",
  "tools.select.keys":
    "<kbd>Alt+A</kbd> selects all, <kbd>Alt+D</kbd> deselects, <kbd>Ctrl+J</kbd> copies and <kbd>Ctrl+Shift+J</kbd> cuts the selection to a new layer. Whether this replaces the selection or adds to it is Combine — New, Add, Subtract or Intersect — in the Review panel (<kbd>Alt+R</kbd>) and the right-click menu; <kbd>Shift</kbd> adds and <kbd>Alt</kbd> subtracts for one gesture whatever it says.",
  "tools.select.nothing": "Nothing selected",
  "tools.select.settings": "{mode} settings",
  "tools.select.tolerance": "Tolerance",
  "tools.select.threshold": "Edge threshold",
  "tools.select.threshold.info":
    "How strong an outline must be to stop the fill. Lower stops at fainter edges and selects less; higher stops only at strong outlines.",

  // The six actions: a tile's word, then its tooltip. `menu` is the same action in
  // the right-click menu.
  "tools.select.actions": "Selection actions",
  "tools.select.all": "All",
  "tools.select.all.title": "Select all (Alt+A)",
  "tools.select.all.menu": "Select all",
  "tools.select.deselect": "Deselect",
  "tools.select.deselect.title": "Deselect (Alt+D)",
  "tools.select.deselect.menu": "Deselect",
  "tools.select.copy": "Copy",
  "tools.select.copy.title": "Copy selection to a new layer (Ctrl+J)",
  "tools.select.copy.menu": "Copy to new layer",
  "tools.select.cut": "Cut",
  "tools.select.cut.title": "Cut selection to a new layer — removes it from this one (Ctrl+Shift+J)",
  "tools.select.cut.menu": "Cut to new layer",
  "tools.select.delete": "Delete",
  "tools.select.delete.title": "Delete selection — clears the selected pixels",
  "tools.select.delete.menu": "Delete selection",
  "tools.select.remove": "Remove",
  "tools.select.remove.title":
    "Remove: erase the selection and fill it from the rest of the photo. A whole background turns white; use Delete to make it see-through.",
  "tools.select.remove.menu": "Remove object",

  // Refine the selection's edge.
  "tools.refine.title": "Refine",
  "tools.refine.info":
    "Clean Up removes specks under 4 px, fills pinholes under 6 px, smooths the edge and pulls it in 1 px, in one step. The five operations do the same one at a time: pick one, move its value to preview it on the ants and the readout, then Apply. Feather only softens a mask made from the selection (Layers → Add mask), so it changes nothing to apply here. Apply is one undo step, and like any selection change it keeps a full copy of the image, so on a very large photo it spends one of your few undo steps — the Undo readout in the status bar shows when.",
  "tools.refine.busy": "Refining…",
  "tools.refine.pending": "Preview not applied",
  "tools.refine.needs": "Needs a selection",
  "tools.refine.cleanUp": "Clean Up",
  "tools.refine.cleanUp.title": "Remove specks, fill pinholes, smooth the edge — one undo step",
  "tools.refine.operation": "Refine operation",
  "tools.refine.islands": "Islands",
  "tools.refine.islands.title": "Islands — drop specks smaller than this",
  "tools.refine.holes": "Holes",
  "tools.refine.holes.title": "Holes — fill pinholes smaller than this",
  "tools.refine.smooth": "Smooth",
  "tools.refine.smooth.title": "Smooth — round off jagged edges",
  "tools.refine.feather": "Feather",
  "tools.refine.feather.title": "Feather — soften the edge of a mask made from the selection",
  "tools.refine.expand": "Expand",
  "tools.refine.expand.title": "Expand — grow or shrink the edge",
  "tools.refine.feather.body":
    "Feather softens a mask made from this selection (Layers → Add mask). The selection itself stays as it is.",
  "tools.refine.noop": "Set Islands, Holes, Smooth or Expand above 0 to refine.",
  "tools.refine.apply": "Apply refine",
  "tools.refine.empty":
    "Select something to refine it. Delete, Cut and Remove above happen right away, no Apply.",
  "tools.refine.working": "Refining selection…",

  // Perspective, Distort and Skew.
  "tools.perspective.perspective": "Perspective",
  "tools.perspective.perspective.info":
    "Drag a corner and its neighbour mirrors it, so the edge narrows about its center. This is the keystone — the gesture that makes a flat thing sit on a receding surface.",
  "tools.perspective.distort": "Distort",
  "tools.perspective.distort.info":
    "Drag any corner anywhere. The other three stay put — full freedom, and the only mode that reaches shapes the other two can't.",
  "tools.perspective.skew": "Skew",
  "tools.perspective.skew.info":
    "Slide a whole edge along its own axis. Opposite edges stay parallel, so this shears rather than adding depth.",

  // Follows one of the three explanations above.
  "tools.perspective.info":
    "<em>Layer</em> moves everything on the active layer as one: the pixels are resampled, and text and shapes keep their words and styles. <em>Object</em> moves one square, circle or piece of text — click it on the canvas. Drag the corner handles to shape it, or an edge handle to move a whole side. <kbd>Esc</kbd> cancels and takes the box off the canvas. Apply adds one <em>Perspective</em> step to Review → History, where you can re-select it to pick the quad back up.",
  "tools.perspective.perspective.gesture": "Drag a corner: its neighbour mirrors it.",
  "tools.perspective.distort.gesture": "Drag any corner anywhere.",
  "tools.perspective.skew.gesture": "Drag an edge: opposite edges stay parallel.",

  // What the box moves.
  "tools.perspective.target": "Target",
  "tools.perspective.target.info":
    "Layer warps everything on the active layer — pick the layer in Edit → Layers or Review → Layers. Object warps one text or shape: click it on the canvas. Text and shapes stay editable either way.",
  "tools.perspective.layer": "Layer",
  "tools.perspective.layer.title": "Warp everything on the active layer — text and shapes stay editable",
  "tools.perspective.layer.menu": "Transform layer",
  "tools.perspective.layer.already": "Already the whole layer",
  "tools.perspective.object": "Object",
  "tools.perspective.object.title": "Warp one text or shape — click it on the canvas",
  "tools.perspective.object.menu": "Transform object",
  "tools.perspective.object.already": "Already one object — click another to switch",
  "tools.perspective.notReady": "Not ready yet",

  // The status line.
  "tools.perspective.status.none": "No box on the canvas — place one to start",
  "tools.perspective.status.crossed": "The corners cross — untangle them or Reset",
  "tools.perspective.status.layer": "Warping layer <b>{name}</b> — text & shapes stay editable",
  "tools.perspective.status.layerVector": "Warping layer <b>{name}</b> — stays editable",
  "tools.perspective.status.layerTitle": "Warping layer {name}",
  "tools.perspective.status.object": "Warping <b>{name}</b> — stays editable",
  "tools.perspective.status.objectTitle": "Warping {name}",

  // The buttons, their tooltips, and why one is off.
  "tools.perspective.place": "Place box",
  "tools.perspective.place.title": "Put the perspective box back on the canvas",
  "tools.perspective.apply": "Apply",
  "tools.perspective.apply.title": "Apply the perspective transform",
  "tools.perspective.apply.nothing": "Nothing to apply",
  "tools.perspective.apply.crossed": "The corners cross",
  "tools.perspective.apply.untangle": "The corners cross — untangle the quad first",
  "tools.perspective.reset": "Reset",
  "tools.perspective.reset.title": "Reset the quad to a rectangle",
  "tools.perspective.reset.already": "Already a rectangle",
  "tools.perspective.cancel": "Cancel",
  "tools.perspective.cancel.title": "Cancel — take the box off the canvas (Esc)",

  // Layers.
  "tools.layers.title": "Layers",
  "tools.layers.info":
    "Pick a layer, then every control below acts on it. <b>Move</b> drags its content on the canvas. <b>Resize</b> opens a draggable bounding box to scale/reposition it, then Enter or click away to bake it in (Escape cancels). Both are non-destructive until committed. <kbd>Ctrl+M</kbd> toggles Move.",
  "tools.layers.layer": "Layer",
  "tools.layers.layer.title": "Layer these controls act on",

  // After a layer's name in that list, joined by " · ".
  "tools.layers.hidden": "(hidden)",
  "tools.layers.masked": "masked",
  "tools.layers.tinted": "tinted",
  "tools.layers.shapes": { one: "{count} shape", other: "{count} shapes" },
  "tools.layers.texts": "{count} text",
  "tools.layers.move": "Move",
  "tools.layers.move.on": "Move: on",
  "tools.layers.resize": "Resize",
  "tools.layers.resize.menu": "Resize layer",
  "tools.layers.resize.off": "Not available",

  // Add mask: what the new mask starts from.
  "tools.mask.add": "Add mask",
  "tools.mask.add.title": "Add a mask — choose what it starts from",
  "tools.mask.add.info":
    "Start the mask white (everything shows) or black (everything hidden), or from the selection: Reveal shows only what is selected, Hide hides it. Refine's Feather softens the selection's edge. Either way the mask brush opens so you can keep painting.",
  "tools.mask.showAll": "Show entire layer",
  "tools.mask.showAll.title": "A white mask — paint black to hide",
  "tools.mask.hideAll": "Hide entire layer",
  "tools.mask.hideAll.title": "A black mask — paint white to reveal",
  "tools.mask.revealSelection": "Reveal selection",
  "tools.mask.revealSelection.title": "Show only what is selected",
  "tools.mask.hideSelection": "Hide selection",
  "tools.mask.hideSelection.title": "Hide what is selected",
  "tools.mask.needsSelection": "The selection choices need a selection (Select tool).",
  "tools.mask.subject": "Select subject…",
  "tools.mask.subject.title": "Opens Background Removal — runs on a server, needs sign-in and Pro",

  // The layer's mask, once it has one.
  "tools.mask.title": "Layer Mask",
  "tools.mask.on": "Painting",
  "tools.mask.off": "Not painting",
  "tools.mask.info":
    "Non-destructive hide/reveal for the selected layer. Switch on <b>Paint mask</b> and brush on the image — black hides, white reveals, and <b>X</b> swaps between them, like Photoshop; <kbd>Ctrl+[</kbd> / <kbd>]</kbd> resize the brush. Invert flips what shows. Apply bakes the mask into the pixels permanently; Remove discards it and the layer shows whole again.",
  "tools.mask.paint": "Paint mask",
  "tools.mask.paint.on": "Painting mask",
  "tools.mask.paint.stop": "Stop painting mask",
  "tools.mask.paint.title": "Brush strokes paint this layer's mask instead of pixels",
  "tools.mask.brushPaints": "Brush paints",
  "tools.mask.hide": "Hide",
  "tools.mask.reveal": "Reveal",
  "tools.mask.keys": "<kbd>X</kbd> swaps · <kbd>Ctrl+[</kbd> / <kbd>]</kbd> size",
  "tools.mask.brush": "Mask brush",
  "tools.mask.feather": "Feather",
  "tools.mask.feather.info":
    "How soft the stroke's edge is: 0% is a hard rim, 100% fades all the way to the center.",
  "tools.mask.invert": "Invert",
  "tools.mask.invert.title": "Invert mask",

  // Bakes the mask into the pixels.
  "tools.mask.apply": "Apply",
  "tools.mask.apply.menu": "Apply mask",
  "tools.mask.apply.title": "Apply mask (bake in, permanent)",

  // Throws the mask away; the pixels stay.
  "tools.mask.remove": "Remove",
  "tools.mask.remove.title": "Remove mask",

  // Color Overlay: a tint over one layer.
  "tools.overlay.title": "Color Overlay",
  "tools.overlay.off": "Off",
  "tools.overlay.info":
    "Tints the selected layer with a solid colour — clipped to what the layer actually contains, so transparent areas stay transparent. Pick a colour to switch it on, drag <b>Strength</b> to blend it back toward the true colours. <b>Apply</b> bakes it into the pixels permanently; <b>Remove</b> discards it. Undo reverses the whole overlay in one step.",
  "tools.overlay.color": "Overlay Color",
  "tools.overlay.empty":
    "This layer has no pixels yet, so there is nothing to tint. Paint or paste something onto it first.",
  "tools.overlay.strength": "Strength",
  "tools.overlay.strength.name": "Color overlay strength",
  "tools.overlay.apply": "Apply",
  "tools.overlay.apply.title": "Apply color overlay (bake in, permanent)",
  "tools.overlay.remove": "Remove",
  "tools.overlay.remove.title": "Remove color overlay",

  // Guides. H and V are horizontal and vertical.
  "tools.guides.title": "Guides",
  "tools.guides.locked": "Locked",
  "tools.guides.info":
    "Add evenly-spaced horizontal/vertical guides, then drag them on the canvas to reposition. Lock prevents moving; <kbd>Delete</kbd>/<kbd>Backspace</kbd> removes the selected guide.",
  "tools.guides.h": "H",
  "tools.guides.h.title": "Add horizontal guide",
  "tools.guides.v": "V",
  "tools.guides.v.title": "Add vertical guide",
  "tools.guides.clear": "Clear",
  "tools.guides.clear.title": "Remove all guides",
  "tools.guides.clear.menu": "Clear guides",
  "tools.guides.none": "No guides",
  "tools.guides.lock": "Lock",
  "tools.guides.lock.title": "Prevent guides from being moved",
  "tools.guides.lock.menu": "Lock guides",
  "tools.guides.unlock.menu": "Unlock guides",
  "tools.guides.color": "Guide Color",
  "tools.guides.list": "Guides · {count}",
  "tools.guides.rowH": "H · {position}px",
  "tools.guides.rowV": "V · {position}px",
  "tools.guides.reselect": "Reselect guide",
  "tools.guides.delete": "Delete guide",

  // Canvas Size.
  "tools.canvas.title": "Canvas Size",
  "tools.canvas.info":
    "Resizes the backing canvas, not the photo — content keeps its native resolution, centered; new area uses the backing color. Nothing is resampled. Remove deletes the artboard's background layer.",
  "tools.canvas.remove": "Remove",
  "tools.canvas.remove.name": "Remove canvas",
  "tools.canvas.remove.none": "No canvas to remove",
  "tools.canvas.resize": "Resize",
  "tools.canvas.resize.name": "Resize canvas",
  "tools.canvas.resize.nameTo": "Resize canvas to {width}×{height}",

  // A pasted image waiting to be placed.
  "tools.paste.title": "Pasted image",
  "tools.paste.titleSize": "Pasted image · {width} × {height}",
  "tools.paste.info":
    "Drag the box to move it, its handles to resize, the knob to rotate. Place bakes it into the layer (Enter); Delete removes it (Esc).",
  "tools.paste.compress": "Resize & Compress",
  "tools.paste.compress.title": "Resize & Compress — keep only the pixels you need",

  // Fit shows the whole image; Fill covers the canvas.
  "tools.paste.fit": "Fit",
  "tools.paste.fit.title": "Fit — show the whole image inside the canvas",
  "tools.paste.fill": "Fill",
  "tools.paste.fill.title": "Fill — cover the canvas edge to edge",
  "tools.paste.newImage": "New image",
  "tools.paste.newImage.title": "New image — add it to the gallery as its own photo instead",
  "tools.paste.delete": "Delete",
  "tools.paste.delete.title": "Delete — remove the pasted image (Esc)",
  "tools.paste.place": "Place",
  "tools.paste.place.title": "Place — bake it into the layer (Enter)",

  // Crop, Transform and Color Picker.
  "tools.crop.title": "Crop",
  "tools.crop.info":
    "Pick a ratio (or Free), drag the crop box on the canvas, then Apply Crop to bake it in. With a ratio picked, the box starts centered at that ratio and every drag snaps to it; Free drags without a constraint. Picking a ratio changes no pixels.",
  "tools.crop.ratio": "Ratio",

  // No fixed ratio.
  "tools.crop.free": "Free",
  "tools.crop.locked": "{ratio} · locked",
  "tools.crop.apply": "Apply Crop",
  "tools.crop.dragFirst": "Drag a crop box first",
  "tools.crop.noImage": "Open an image to crop it.",
  "tools.crop.needsBox": "Drag a crop box on the canvas, or pick a ratio.",
  "tools.transform.title": "Transform",
  "tools.transform.info":
    "Flip or rotate the active layer in place. Rotate −90° is three 90° turns, so undo steps back one quarter-turn at a time.",

  // Narrow tiles: H is horizontal, V vertical.
  "tools.transform.flipH": "Flip H",
  "tools.transform.flipH.title": "Flip horizontal",
  "tools.transform.flipV": "Flip V",
  "tools.transform.flipV.title": "Flip vertical",
  "tools.transform.cw": "Rotate 90°",
  "tools.transform.cw.title": "Rotate 90° clockwise",
  "tools.transform.ccw": "Rotate −90°",
  "tools.transform.ccw.title": "Rotate 90° counter-clockwise (three clockwise turns, three undo steps)",
  "tools.eyedropper.title": "Color Picker",
  "tools.eyedropper.info":
    "Activate the eyedropper, then hover over the image: a magnifier follows the cursor. Click to pick — the color becomes your brush and text color. Esc stops picking. Recent Colors re-applies a pick; ✕ forgets one.",
  "tools.eyedropper.start": "Activate Eyedropper",
  "tools.eyedropper.stop": "Stop picking",
  "tools.eyedropper.picking": "Click image to pick",
  "tools.eyedropper.copy": "Copy {hex}",
  "tools.eyedropper.hint": "Hover to magnify · click to pick",

  // What the picked color is now used for.
  "tools.eyedropper.usedFor": "brush & text color",
  "tools.eyedropper.recent": "Recent Colors",
  "tools.eyedropper.clear": "Clear",
  "tools.eyedropper.reapply": "Re-apply this color",
  "tools.eyedropper.forget": "Forget this color",

  // What an object on the canvas is called, in lists: "Square #2".
  "tools.object.numbered": "{name} #{number}",
  "tools.object.square": "Square",
  "tools.object.circle": "Circle",
  "tools.object.line": "Line",
  "tools.object.handDrawn": "Hand-drawn",
  "tools.object.arrow": "Arrow",
  "tools.object.pin": "Pin",
  "tools.object.pen": "Pen",
  "tools.object.penPath": "Pen Path",
  "tools.object.shape": "Shape",

  // Why Perspective's Apply is off
  "tools.perspective.blocked.hidden": "The layer is hidden",
  "tools.perspective.blocked.empty": "Nothing on this layer",
  "tools.perspective.blocked.noObject": "Pick an object on this layer",
} as const;
