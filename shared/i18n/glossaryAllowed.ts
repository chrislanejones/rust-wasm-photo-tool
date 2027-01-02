// Lines that don't use the glossary's word, and why (`pnpm i18n:glossary`).
//
// With `says`: the line uses that other word for the same thing. These are the
// dictionaries disagreeing with themselves, and which word is right is a
// native reader's call. The check counts and lists them.
// With `because`: nothing to settle. Another sense of the English word, or a
// sentence that says it without the word.
//
// A line that starts using the glossary's word must leave this list: the check
// fails on an entry nobody needs, so the list only shrinks by itself.
import type { TermName } from "./glossary";

interface Allowed {
  readonly term: TermName;
  readonly locale: "es" | "fr";
  readonly says?: string;
  readonly because?: string;
  /** `<surface>/<file>/<key>`, as the check prints them. */
  readonly lines: readonly string[];
}

const REWORDED = "Reworded: the sentence says it without the word.";
const SHORT = "A search result's title or description, cut to the length one shows.";

export const GLOSSARY_ALLOWED: readonly Allowed[] = [
  // ── Another word for the same thing ──
  {
    term: "background",
    locale: "fr",
    says: "fond",
    lines: [
      "editor/commands/commands.tool.edit.canvasSize.body",
      "site/designSystem/colorGroup.backgroundsAndSurfaces.title",
      "site/seo//blur-image.title",
    ],
  },
  {
    term: "sample",
    locale: "es",
    says: "ejemplo",
    lines: [
      "editor/account/account.export.project.sample",
      "editor/account/account.export.project.sampleFailed",
      "editor/chrome/new.samples",
      "site/designSystem/site.principles.row.1.text",
      "site/featureNotes/upload.detail",
    ],
  },
  {
    term: "font",
    locale: "fr",
    says: "texte",
    lines: [
      "editor/text/textTool.fontSize",
      "editor/text/batch.text.fontSize",
      "editor/canvas/canvas.menu.row.fontSize",
      "site/designSystem/create.text.menu",
      "site/designSystem/batch.text.control.2",
    ],
  },
  {
    term: "stroke",
    locale: "fr",
    says: "épaisseur",
    lines: [
      "editor/canvas/canvas.menu.row.strokeWidth",
    ],
  },
  {
    term: "stroke",
    locale: "fr",
    says: "contour",
    lines: [
      "editor/files/files.psd.style.stroke",
      "site/formats/said.psd.styles",
      "site/featureCards/text-stroke.title",
      "site/featureCards/text-background-stroke-and-drop-shadow-dropdowns.plain",
    ],
  },
  {
    term: "swatch",
    locale: "fr",
    says: "échantillon",
    lines: [
      "site/designSystem/editor.tokens.intro",
      "site/designSystem/siteRadius.radius-sm.use",
    ],
  },
  {
    term: "crop",
    locale: "fr",
    says: "cadre",
    lines: [
      "editor/tools/tools.crop.dragFirst",
      "editor/tools/tools.crop.needsBox",
    ],
  },
  {
    term: "resize",
    locale: "fr",
    says: "taille",
    lines: [
      "editor/tools/tools.layers.resize",
      "editor/tools/tools.mask.info",
      "editor/text/resize.apply.resize",
      "editor/text/resize.apply.both",
      "editor/voice/voice.size.notSaved",
      "editor/voice/voice.does.scale",
      "site/architecture/store.batchResize",
      "site/designSystem/editor.theGallery.intro",
      "site/designSystem/editor.theReviewPanel.intro",
      "site/designSystem/editor.theReviewPanel.row.4.text",
      "site/home/op.adjust.op",
      "site/site/nav.menu.resize",
      "site/toolPages/resize-image.does.5",
    ],
  },
  {
    term: "resize",
    locale: "es",
    says: "tamaño",
    lines: [
      "editor/tools/tools.paste.compress",
      "editor/tools/tools.paste.compress.title",
      "editor/text/resize.title",
      "editor/text/resize.apply.resize",
      "editor/text/resize.apply.both",
      "editor/text/batch.resize.title",
      "editor/canvas/canvas.step.resizeLayer",
      "editor/canvas/canvas.paste.compress",
      "editor/canvas/canvas.paste.compress.title",
      "editor/gallery/upload.ai.consent.references",
      "editor/commands/commands.tool.enhance.compress",
      "editor/commands/commands.tool.batch.resize",
      "editor/files/files.status.size.previewed",
      "editor/files/files.status.size.stale",
      "site/architecture/store.batchResize",
      "site/designSystem/editor.type.text.2",
      "site/designSystem/component.collapsibleSection.what",
      "site/designSystem/component.weightMeter.what",
      "site/designSystem/band.disclosuresThatOpenWhen.comfortable",
      "site/designSystem/enhance.resize.name",
      "site/designSystem/batch.resize.name",
      "site/designSystem/gap.resizeCompressAt1280.what",
      "site/home/tool.resize.name",
      "site/home/tool.resize.alt",
      "site/home/tool.batch.alt",
      "site/home/op.adjust.op",
      "site/home/shot.batch.alt",
      "site/site/nav.menu.resize",
      "site/toolPages/image-compressor.image",
      "site/toolPages/batch-image-editor.part.2.body",
      "site/toolPages/batch-image-editor.image",
      "site/toolPages/resize-image.h1",
      "site/toolPages/resize-image.does.5",
      "site/toolPages/resize-image.part.2.title",
      "site/toolPages/resize-image.part.3.body",
      "site/featureCards/resize-compress.title",
      "site/featureCards/batch-resize-compress.title",
      "site/featureNotes/batch-resize-compress.detail",
      "site/featureNotes/compare-qualities.detail",
      "site/featureNotes/v10.18.3",
      "site/comingItems/pagespeed.body",
      "site/comingItems/pagespeed.catch",
    ],
  },
  {
    term: "resize",
    locale: "es",
    says: "redimensionar",
    lines: [
      "editor/voice/voice.size.whichIt",
      "editor/voice/voice.size.stretch",
      "site/designSystem/numberField.hover.looks",
    ],
  },
  {
    term: "preset",
    locale: "es",
    says: "valores rápidos",
    lines: [
      "editor/commands/commands.ui.presets",
    ],
  },
  {
    term: "preset",
    locale: "fr",
    says: "valeurs rapides",
    lines: [
      "editor/commands/commands.ui.presets",
    ],
  },
  {
    term: "undo",
    locale: "es",
    says: "paso",
    lines: [
      "site/designSystem/enhance.resize.commits",
      "site/designSystem/enhance.adjustments.commits",
      "site/designSystem/enhance.levels.commits",
      "site/designSystem/enhance.presets.commits",
      "site/designSystem/enhance.presets.menu.1",
      "site/designSystem/edit.transform.parts",
      "site/designSystem/batch.logo.after",
      "site/designSystem/batch.text.after",
      "site/posts/warp-the-layer-keep-the-words.description",
      "site/featureNotes/pins-and-smart-callouts.detail",
      "site/featureNotes/placement-grid.detail",
      "site/featureNotes/adjustments.detail",
      "site/featureNotes/levels.detail",
      "site/featureNotes/copy-look-paste-look.detail",
      "site/featureNotes/batch-redact.detail",
      "site/featureNotes/v10.13.3",
    ],
  },
  {
    term: "undo",
    locale: "fr",
    says: "étape",
    lines: [
      "site/designSystem/enhance.resize.commits",
      "site/designSystem/enhance.adjustments.commits",
      "site/designSystem/enhance.levels.commits",
      "site/designSystem/enhance.presets.commits",
      "site/designSystem/enhance.presets.menu.1",
      "site/designSystem/edit.transform.parts",
      "site/designSystem/batch.logo.after",
      "site/designSystem/batch.text.after",
      "site/posts/warp-the-layer-keep-the-words.description",
      "site/featureNotes/pins-and-smart-callouts.detail",
      "site/featureNotes/placement-grid.detail",
      "site/featureNotes/adjustments.detail",
      "site/featureNotes/levels.detail",
      "site/featureNotes/copy-look-paste-look.detail",
      "site/featureNotes/batch-redact.detail",
      "site/featureNotes/v10.13.3",
    ],
  },
  {
    term: "export",
    locale: "es",
    says: "archivo",
    lines: [
      "editor/chrome/exportLimit.error",
      "editor/chrome/exportCompare.status.error",
      "editor/chrome/exportCompare.status.measuring",
      "editor/chrome/exportCompare.status.decoding",
    ],
  },
  {
    term: "upload",
    locale: "es",
    says: "original",
    lines: [
      "editor/account/account.image.originalHash.body",
      "editor/account/account.storage.body",
      "editor/account/account.storage.signIn",
      "editor/account/account.storage.pro.body",
      "editor/text/resize.upload",
      "site/designSystem/component.weightMeter.what",
      "site/designSystem/enhance.resize.control.7",
    ],
  },
  {
    term: "upload",
    locale: "fr",
    says: "original",
    lines: [
      "editor/account/account.storage.body",
      "editor/account/account.storage.signIn",
      "editor/account/account.storage.pro.body",
    ],
  },
  {
    term: "sign in",
    locale: "es",
    says: "con sesión",
    lines: [
      "editor/account/account.connections.checking",
      "site/pricing/tier.free.tag",
    ],
  },
  {
    term: "sign in",
    locale: "es",
    says: "cuenta",
    lines: [
      "site/home/runs.off.cap",
      "site/featureNotes/mcp-connections-preview-beta-settings-beta.detail",
    ],
  },
  {
    term: "sign in",
    locale: "fr",
    says: "compte",
    lines: [
      "site/home/runs.off.cap",
      "site/pricing/row.pair.sub",
    ],
  },

  // ── Nothing to settle ──
  {
    term: "layer",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/featureNotes/a-b-compare-slider.detail",
    ],
  },
  {
    term: "mask",
    locale: "es",
    because: REWORDED,
    lines: [
      "site/features/group.select.short",
    ],
  },
  {
    term: "mask",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/featureCards/layers.plain",
    ],
  },
  {
    term: "canvas",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/text/aiTool.info",
    ],
  },
  {
    term: "canvas",
    locale: "es",
    because: "The browser's own canvas, by its technical name.",
    lines: [
      "editor/files/files.psd.needsCanvas",
      "site/faq/ihorse.6.a",
    ],
  },
  {
    term: "canvas",
    locale: "fr",
    because: "The browser's own canvas, by its technical name.",
    lines: [
      "site/faq/ihorse.6.a",
    ],
  },
  {
    term: "background",
    locale: "fr",
    because: SHORT,
    lines: [
      "site/seo//pricing.description",
    ],
  },
  {
    term: "sample",
    locale: "es",
    because: REWORDED,
    lines: [
      "site/featureNotes/copy-paste-regions.detail",
    ],
  },
  {
    term: "sample",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/featureNotes/copy-paste-regions.detail",
    ],
  },
  {
    term: "brush",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/text/aiTool.magic.info",
      "editor/text/aiTool.info",
      "site/site/nav.blur-image.detail",
      "site/toolPages/blur-image.does.1",
    ],
  },
  {
    term: "brush",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/text/aiTool.magic.info",
    ],
  },
  {
    term: "brush",
    locale: "es",
    because: SHORT,
    lines: [
      "site/seo//blur-image.description",
    ],
  },
  {
    term: "Clone Stamp",
    locale: "fr",
    because: "A narrow menu label.",
    lines: [
      "site/site/nav.clone-stamp.short",
    ],
  },
  {
    term: "stamp",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/commands/commands.tool.create.body",
      "site/featureCards/emoji-stamp.title",
    ],
  },
  {
    term: "stamp",
    locale: "es",
    because: "The Clone Stamp, said short: tampón.",
    lines: [
      "editor/commands/commands.shortcuts.brushSize",
      "editor/commands/commands.shortcuts.clone",
      "site/toolPages/clone-stamp.part.1.body",
    ],
  },
  {
    term: "stamp",
    locale: "es",
    because: REWORDED,
    lines: [
      "site/featureCards/emoji-stamp.title",
    ],
  },
  {
    term: "sticker",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/commands/commands.tool.create.emoji.body",
    ],
  },
  {
    term: "sticker",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/commands/commands.tool.create.emoji.body",
    ],
  },
  {
    term: "shape",
    locale: "es",
    because: "“Shape” here is a photo's proportions: proporción.",
    lines: [
      "editor/chrome/recipe.note.keepsShape",
      "editor/text/resize.info",
      "editor/text/batch.crop.info",
      "editor/text/batch.crop.output.info",
      "editor/gallery/upload.svg.status.drawnAt",
      "editor/gallery/celebration.feature.batchCrop",
      "editor/voice/voice.size.sameShape",
      "editor/voice/voice.does.cropShape",
      "site/seo//crop-image.description",
    ],
  },
  {
    term: "shape",
    locale: "fr",
    because: "“Shape” here is a photo's proportions: proportions.",
    lines: [
      "editor/chrome/recipe.note.keepsShape",
      "editor/text/resize.info",
      "editor/text/batch.crop.info",
      "editor/text/batch.crop.output.info",
      "editor/gallery/upload.svg.status.drawnAt",
      "editor/gallery/celebration.feature.batchCrop",
      "editor/voice/voice.size.sameShape",
      "site/seo//crop-image.description",
    ],
  },
  {
    term: "shape",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/tools/tools.shapes.arrows",
      "editor/commands/commands.tool.create.arrow",
      "site/designSystem/create.arrow.name",
      "site/site/nav.batch-image-editor.desc",
      "site/toolPages/annotate-image.part.2.body",
      "site/featureNotes/arrows-diagram-shapes.detail",
    ],
  },
  {
    term: "shape",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/tools/tools.shapes.arrows",
      "editor/commands/commands.tool.create.arrow",
      "site/architecture/why.deck",
      "site/designSystem/create.arrow.name",
      "site/site/nav.batch-image-editor.desc",
      "site/toolPages/annotate-image.part.2.body",
      "site/featureNotes/arrows-diagram-shapes.detail",
    ],
  },
  {
    term: "shape",
    locale: "fr",
    because: "“Shape” here is a photo's proportions: format.",
    lines: [
      "editor/voice/voice.does.cropShape",
    ],
  },
  {
    term: "arrow",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/featureNotes/shape-action-bar.detail",
    ],
  },
  {
    term: "callout",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/tools/tools.shapes.pins.info",
      "editor/commands/commands.tool.create.pins.body",
      "site/designSystem/gap.createOcrInfoBox.detail",
    ],
  },
  {
    term: "callout",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/tools/tools.shapes.pins.info",
      "site/designSystem/gap.createOcrInfoBox.detail",
    ],
  },
  {
    term: "callout",
    locale: "fr",
    because: "The speech-bubble shape, not the numbered pin's callout: bulle.",
    lines: [
      "editor/tools/tools.diagram.callout",
      "site/home/tool.shapes.text",
      "site/featureCards/arrows-diagram-shapes.plain",
    ],
  },
  {
    term: "text",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/text/textTool.bg.rect",
      "site/designSystem/editor.type.row.1.text",
    ],
  },
  {
    term: "text",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/text/textTool.bg.rect",
      "site/designSystem/editor.type.row.1.text",
    ],
  },
  {
    term: "font",
    locale: "fr",
    because: "“Font weight” is one word in French: graisse.",
    lines: [
      "editor/text/textTool.fontWeight",
      "editor/text/batch.text.fontWeight",
      "site/home/shot.yetAnother.alt",
    ],
  },
  {
    term: "font",
    locale: "es",
    because: REWORDED,
    lines: [
      "site/home/shot.yetAnother.alt",
    ],
  },
  {
    term: "stroke",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/tools/tools.mask.paint.title",
    ],
  },
  {
    term: "stroke",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/tools/tools.mask.paint.title",
    ],
  },
  {
    term: "stroke",
    locale: "fr",
    because: SHORT,
    lines: [
      "site/seo//clone-stamp.description",
    ],
  },
  {
    term: "fill",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/tools/tools.select.threshold.info",
      "editor/commands/commands.tool.select.magicWand.body",
      "editor/commands/commands.tool.select.edgeAware.body",
      "site/posts/narrow-windows.description",
    ],
  },
  {
    term: "fill",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/tools/tools.select.threshold.info",
      "editor/commands/commands.tool.select.magicWand.body",
      "editor/commands/commands.tool.select.edgeAware.body",
      "site/posts/narrow-windows.description",
    ],
  },
  {
    term: "fill",
    locale: "fr",
    because: "Filling pinholes: boucher.",
    lines: [
      "editor/tools/tools.refine.info",
      "editor/tools/tools.refine.cleanUp.title",
      "editor/tools/tools.refine.holes.title",
    ],
  },
  {
    term: "fill",
    locale: "fr",
    because: "Filling a removed object from its surroundings: combler (GLOSSARY.md, Remove).",
    lines: [
      "editor/text/aiTool.info",
      "editor/commands/commands.tool.create.magicEraser.body",
      "site/home/job.cleanup.body",
      "site/seo//remove-object-from-photo.description",
      "site/toolPages/remove-object-from-photo.does.2",
      "site/featureCards/erasers-and-ai-removal.plain",
    ],
  },
  {
    term: "border",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/designSystem/editor.theReviewPanel.row.7.text",
    ],
  },
  {
    term: "border",
    locale: "fr",
    because: "The edge a tab sits on, not a drawn border: bord.",
    lines: [
      "site/designSystem/site.theTab.row.2.text",
    ],
  },
  {
    term: "eyedropper",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/commands/commands.tool.edit.colorPicker.body",
    ],
  },
  {
    term: "eyedropper",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/commands/commands.tool.edit.colorPicker.body",
    ],
  },
  {
    term: "resize",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/toasts/toast.svg.beyondCrop",
      "editor/text/batch.resize.applyAll",
      "editor/text/batch.resize.applyGroups",
      "editor/text/batch.resize.count.resized",
      "editor/text/batch.resize.row.resized",
      "editor/gallery/upload.ai.references.info",
      "site/toolPages/annotate-image.part.1.body",
    ],
  },
  {
    term: "resize",
    locale: "es",
    because: SHORT,
    lines: [
      "site/seo//resize-image.description",
    ],
  },
  {
    term: "resize",
    locale: "fr",
    because: SHORT,
    lines: [
      "site/seo//resize-image.description",
    ],
  },
  {
    term: "quality",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/text/batch.resize.info",
    ],
  },
  {
    term: "preset",
    locale: "es",
    because: "“Size preset”, as an adjective: predefinido.",
    lines: [
      "site/featureCards/blank-canvas.plain",
    ],
  },
  {
    term: "preset",
    locale: "fr",
    because: "“Size preset”, as an adjective: prédéfinie.",
    lines: [
      "site/featureCards/blank-canvas.plain",
    ],
  },
  {
    term: "blur",
    locale: "es",
    because: REWORDED,
    lines: [
      "site/features/find.placeholder",
    ],
  },
  {
    term: "blur",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/features/find.placeholder",
    ],
  },
  {
    term: "rotate",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/text/textTool.mode.stamps.info",
    ],
  },
  {
    term: "flip",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/tools/tools.mask.info",
      "site/designSystem/editor.theGallery.row.8.text",
      "site/toolPages/image-compressor.part.3.body",
    ],
  },
  {
    term: "flip",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/tools/tools.mask.info",
      "site/designSystem/editor.theGallery.row.8.text",
      "site/toolPages/image-compressor.part.3.body",
    ],
  },
  {
    term: "guides",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/tools/tools.guides.none",
      "site/featureNotes/edit-group-crop-transform-perspective-color-picker-layers-canvas-size-guides-rulers-and-grid.detail",
    ],
  },
  {
    term: "guides",
    locale: "fr",
    because: SHORT,
    lines: [
      "site/seo//sitemap.description",
    ],
  },
  {
    term: "grid",
    locale: "es",
    because: "The panel names its columns and rows instead: Col. × filas.",
    lines: [
      "editor/settings/settings.rulers.layout.info",
      "editor/settings/settings.rulers.layout.grid",
    ],
  },
  {
    term: "grid",
    locale: "es",
    because: SHORT,
    lines: [
      "site/seo//annotate-image.description",
    ],
  },
  {
    term: "grid",
    locale: "fr",
    because: SHORT,
    lines: [
      "site/seo//annotate-image.description",
    ],
  },
  {
    term: "grid",
    locale: "es",
    because: REWORDED,
    lines: [
      "site/featureNotes/batch-crop.detail",
    ],
  },
  {
    term: "grid",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/featureNotes/batch-crop.detail",
    ],
  },
  {
    term: "undo",
    locale: "es",
    because: REWORDED,
    lines: [
      "site/posts/save-the-work-not-the-picture.description",
    ],
  },
  {
    term: "undo",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/posts/save-the-work-not-the-picture.description",
    ],
  },
  {
    term: "history",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/settings/settings.general.history.depth",
      "site/formats/whatIsOra.guide.long",
    ],
  },
  {
    term: "history",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/formats/whatIsOra.guide.long",
    ],
  },
  {
    term: "download",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/featureCards/svg-svg.plain",
    ],
  },
  {
    term: "upload",
    locale: "es",
    because: "A photo opened in the editor, which sends nothing: abrir.",
    lines: [
      "editor/settings/settings.general.return.body",
      "site/toolPages/image-compressor.does.3",
      "site/toolPages/crop-image.does.7",
    ],
  },
  {
    term: "upload",
    locale: "fr",
    because: "A photo coming into the editor, which sends nothing: importer (GLOSSARY.md).",
    lines: [
      "editor/settings/settings.general.return.body",
      "editor/account/account.image.originalHash.body",
      "editor/chrome/download.format.svg.unavailable",
      "editor/chrome/download.svgOnly",
      "editor/chrome/shell.batch.empty.body",
      "editor/text/resize.upload",
      "editor/text/resize.upload.info",
      "editor/text/resize.upload.smaller.said",
      "editor/text/resize.upload.bigger.said",
      "editor/text/resize.upload.smaller.title",
      "editor/text/resize.upload.bigger.title",
      "editor/text/nameToken.original",
      "editor/gallery/gallery.thumb.larger",
      "editor/gallery/gallery.thumb.smaller",
      "editor/gallery/mobile.header.subtitle",
      "editor/gallery/notice.mobile.body",
      "editor/commands/commands.toolbar.batchNeedsMore",
      "editor/files/files.status.original.title",
      "site/designSystem/component.weightMeter.what",
      "site/designSystem/enhance.resize.control.7",
      "site/home/files.upload",
      "site/home/files.error.sample",
      "site/featureCards/upload.title",
      "site/featureCards/svg-svg.plain",
      "site/featureNotes/export.detail",
      "site/featureNotes/export-formats.detail",
      "site/comingItems/typeface.body",
    ],
  },
  {
    term: "upload",
    locale: "fr",
    because: SHORT,
    lines: [
      "site/seo//ora-to-psd.title",
      "site/seo//resize-image.description",
    ],
  },
  {
    term: "upload",
    locale: "es",
    because: SHORT,
    lines: [
      "site/seo//ora-to-psd.description",
      "site/seo//resize-image.description",
    ],
  },
  {
    term: "upload",
    locale: "fr",
    because: "A photo opened in the editor, which sends nothing: ouvrir.",
    lines: [
      "site/toolPages/image-compressor.does.3",
      "site/toolPages/crop-image.does.7",
    ],
  },
  {
    term: "upload",
    locale: "es",
    because: REWORDED,
    lines: [
      "site/toolPages/image-compressor.part.3.body",
      "site/featureCards/export-under-a-file-size-limit.plain",
    ],
  },
  {
    term: "upload",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/featureCards/export-under-a-file-size-limit.plain",
    ],
  },
  {
    term: "clipboard",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/canvas/canvas.menu.copy",
    ],
  },
  {
    term: "account",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/canvas/canvas.layers.add.locked",
    ],
  },
  {
    term: "account",
    locale: "fr",
    because: SHORT,
    lines: [
      "site/seo//photo-editor.description",
      "site/seo//crop-image.title",
      "site/seo//offline-photo-editor.description",
      "site/seo//tools.description",
    ],
  },
  {
    term: "account",
    locale: "es",
    because: SHORT,
    lines: [
      "site/seo//crop-image.title",
      "site/seo//tools.description",
    ],
  },
  {
    term: "Settings",
    locale: "es",
    because: REWORDED,
    lines: [
      "editor/canvas/canvas.combine.info",
    ],
  },
  {
    term: "Settings",
    locale: "fr",
    because: REWORDED,
    lines: [
      "editor/canvas/canvas.combine.info",
    ],
  },
  {
    term: "Settings",
    locale: "es",
    because: "A panel's own settings, not the Settings window: ajustes.",
    lines: [
      "site/designSystem/head.settings",
      "site/designSystem/editor.height.row.3.name",
      "site/designSystem/component.collapsibleSection.what",
      "site/designSystem/panelPart.settingsBody.part",
      "site/designSystem/panelPart.settingsMostPeopleSkip.part",
      "site/designSystem/band.settingsBodyHeight.aspect",
    ],
  },
  {
    term: "Settings",
    locale: "fr",
    because: "A panel's own settings, not the Settings window: réglages.",
    lines: [
      "site/designSystem/head.settings",
      "site/designSystem/editor.height.row.3.name",
      "site/designSystem/component.collapsibleSection.what",
      "site/designSystem/panelPart.settingsBody.part",
      "site/designSystem/panelPart.settingsMostPeopleSkip.part",
      "site/designSystem/band.settingsBodyHeight.aspect",
    ],
  },
  {
    term: "browser",
    locale: "es",
    because: SHORT,
    lines: [
      "site/seo//blog.title",
      "site/seo//ihorse.description",
      "site/seo//privacy-policy.description",
      "site/seo//tools.description",
      "site/seo//photopea-alternative.title",
    ],
  },
  {
    term: "browser",
    locale: "fr",
    because: SHORT,
    lines: [
      "site/seo//blog.title",
      "site/seo//ihorse.title",
      "site/seo//ihorse.description",
      "site/seo//privacy-policy.description",
      "site/seo//remove-object-from-photo.title",
      "site/seo//tools.description",
      "site/seo//photopea-alternative.title",
    ],
  },
  {
    term: "browser",
    locale: "fr",
    because: REWORDED,
    lines: [
      "site/toolPages/background-remover.part.1.body",
    ],
  },
];
