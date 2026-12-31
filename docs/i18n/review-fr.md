# Image Horse in French: for a native reader

Every French line in the editor and on the website: 7,495 of them, drafted and not yet
read by a native speaker. **To send a correction**, edit the French column on GitHub (the pencil on
this page) and open a pull request, or use **Send a correction** in the editor (Settings › General ›
Language) or at the foot of any French page of [the website](https://imagehorse.app/fr): it opens a
form with the page already filled in. One line is as welcome as a hundred. Leave
`{words in braces}` and `<tags>` as they are; `one | other` is a line's singular and plural. The voice we
aim for is in [GLOSSARY.md](../../shared/i18n/GLOSSARY.md).

The lines people see most are on this page. The rest:

- [Part 2](review-fr-2.md): Editor: settings (80), Editor: account (130), Editor: top bar and shell (101), Editor: toasts (121), Editor: tools (152), Editor: text, shapes and pins (257), Editor: canvas (123), Editor: gallery (139), Editor: tool names and the command palette (79)
- [Part 3](review-fr-3.md): Editor: files, sync and storage (296), Editor: voice (117), Website: about (17), Website: architecture (218), Website: blog (9), Website: What's Coming (34), Website: contact (102)
- [Part 4](review-fr-4.md): Website: design system (1004), Website: faq (60), Website: features (55)
- [Part 5](review-fr-5.md): Website: formats (286), Website: ihorse (217), Website: legal pages (54), Website: palette (28), Website: photopea (81), Website: blog posts' frame (23), Website: blog titles and summaries (63), Website: pricing (142), Website: search results (106), Website: sitemap (26), Website: tool pages (207), Website: tools (37), Website: trail (42)
- [Part 6](review-fr-6.md): Website: Features page cards (192), Website: Features page notes (99), Website: What's Coming items (147), Editor: what Voice listens for, spoken and not shown (315)

## Words to settle

These lines say one thing two ways. Which word is right?

| English | Most lines say | These say | Lines |
| --- | --- | --- | --- |
| background | arrière-plan | fond | 3: `editor/commands/commands.tool.edit.canvasSize.body`, `site/designSystem/colorGroup.backgroundsAndSurfaces.title`, `site/seo//blur-image.title` |
| font | police | texte | 5: `editor/text/textTool.fontSize`, `editor/text/batch.text.fontSize`, `editor/canvas/canvas.menu.row.fontSize`, … |
| stroke | trait | épaisseur | 1: `editor/canvas/canvas.menu.row.strokeWidth` |
| stroke | trait | contour | 4: `editor/files/files.psd.style.stroke`, `site/formats/said.psd.styles`, `site/featureCards/text-stroke.title`, … |
| swatch | nuancier, couleur | échantillon | 2: `site/designSystem/editor.tokens.intro`, `site/designSystem/siteRadius.radius-sm.use` |
| crop | recadrer, recadrage | cadre | 2: `editor/tools/tools.crop.dragFirst`, `editor/tools/tools.crop.needsBox` |
| resize | redimensionner | taille | 13: `editor/tools/tools.layers.resize`, `editor/tools/tools.mask.info`, `editor/text/resize.apply.resize`, … |
| preset | préréglage | valeurs rapides | 1: `editor/commands/commands.ui.presets` |
| undo | annuler | étape | 16: `site/designSystem/enhance.resize.commits`, `site/designSystem/enhance.adjustments.commits`, `site/designSystem/enhance.levels.commits`, … |
| upload | envoyer | original | 3: `editor/account/account.storage.body`, `editor/account/account.storage.signIn`, `editor/account/account.storage.pro.body` |
| sign in | se connecter | compte | 2: `site/home/runs.off.cap`, `site/pricing/row.pair.sub` |

## The top bar (12)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `editor/chrome/topbar.controls` | Editor controls | Commandes de l'éditeur | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/topbar.tools` | Tools | Outils | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/topbar.gallery` | Gallery | Galerie | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/topbar.review` | Review | Vérifier | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/topbar.zoom` | Zoom | Zoom | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/chrome/topbar.new` | New | Nouveau | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/topbar.compare` | Compare | Comparer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/topbar.compare.show` | A/B Compare | Comparer A/B | Editor: top bar and shell |
| `editor/chrome/topbar.compare.hide` | Hide A/B Compare | Masquer Comparer A/B | Editor: top bar and shell |
| `editor/chrome/topbar.comparePhotos` | Compare two photos | Comparer deux photos | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/topbar.comparePhotos.stop` | Stop comparing | Arrêter la comparaison | Editor: top bar and shell |
| `editor/chrome/topbar.export` | Export | Exporter | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |

## Tool names (96)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `editor/commands/commands.tool.enhance` | Enhance | Améliorer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.body` | Shrink it, resize it, adjust the pixels, or hand it to a model | Compresser, redimensionner, régler les pixels ou confier la photo à un modèle | Editor: tool names and the command palette |
| `editor/commands/commands.tool.enhance.compress` | Resize & Compress | Redimensionner et compresser | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.compress.body` | Set new dimensions and shrink the file — one panel, both scores | Donner de nouvelles dimensions et alléger le fichier — un seul panneau, les deux scores | Editor: tool names and the command palette |
| `editor/commands/commands.tool.enhance.adjustments` | Adjustments | Réglages | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.adjustments.body` | Brightness, contrast, saturation, shadows and sharpen | Luminosité, contraste, saturation, ombres et netteté | Editor: tool names and the command palette |
| `editor/commands/commands.tool.enhance.levels` | Levels | Niveaux | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.levels.body` | Set the black point, white point and midtones, with a live preview | Fixer le point noir, le point blanc et les tons moyens, avec un aperçu en direct | Editor: tool names and the command palette |
| `editor/commands/commands.tool.enhance.presets` | Presets | Préréglages | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.presets.body` | One-click color looks, previewed on your photo before you commit | Des styles de couleur en un clic, avec un aperçu sur votre photo avant de valider | Editor: tool names and the command palette |
| `editor/commands/commands.tool.enhance.ai` | AI | IA | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.enhance.ai.body` | Background removal and object removal, run on a model | Suppression de l'arrière-plan et d'objets, par un modèle | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select` | Select | Sélectionner | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.select.body` | Wand, edge-aware, lasso, color range or marquee | Baguette, contours, lasso, plage de couleurs ou cadre | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.magicWand` | Magic Wand | Baguette magique | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.magicWand.body` | Flood-fill a region within a color tolerance | Prendre une zone continue selon une tolérance de couleur | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.edgeAware` | Edge-aware | Contours | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.edgeAware.body` | Same fill, walled in by the edge map so it stops at the outline | La même zone, retenue par les contours détectés pour s'arrêter au bord de l'objet | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.magneticLasso` | Magnetic Lasso | Lasso magnétique | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.magneticLasso.body` | Click anchors and the wire path-finds along the edges | Posez des ancres et le fil suit les bords | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.colorRange` | Color Range | Plage de couleurs | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.colorRange.body` | Every pixel near the clicked color, anywhere in the image | Tous les pixels proches de la couleur cliquée, partout dans l'image | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.rectangle` | Rectangle | Rectangle | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.rectangle.body` | Drag out a rectangular marquee | Tracer une sélection rectangulaire | Editor: tool names and the command palette |
| `editor/commands/commands.tool.select.ellipse` | Ellipse | Ellipse | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/commands/commands.tool.select.ellipse.body` | Drag out the ellipse inscribed in that rectangle | Tracer l'ellipse inscrite dans ce rectangle | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create` | Create | Créer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.create.body` | Paint, draw, stamp, annotate and type onto the image | Peindre, dessiner, tamponner, annoter et écrire sur l'image | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.brush` | Brush | Pinceau | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.brush.body` | Freehand paint straight onto the canvas | Peindre à main levée directement sur le canevas | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.pen` | Pen | Plume | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.pen.body` | Bézier paths — click anchors, drag to curve | Tracés de Bézier — cliquez pour les ancres, faites glisser pour courber | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.cloneStamp` | Clone Stamp | Tampon de duplication | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.cloneStamp.body` | Alt+click a source point, then paint pixels from it | Alt+clic sur un point source, puis peignez avec ses pixels | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.blurBrush` | Blur Brush | Pinceau flou | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.blurBrush.body` | Soften whatever you drag across | Adoucir tout ce que vous survolez en glissant | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.eraser` | Eraser | Gomme | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.eraser.body` | Rub pixels out by hand | Effacer des pixels à la main | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.magicEraser` | Magic Eraser | Gomme magique | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.magicEraser.body` | Paint over something and let PatchMatch fill it in | Peignez sur un élément et PatchMatch comble la zone | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.text` | Text | Texte | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.text.body` | Add a caption, with an optional plate or bubble behind it | Ajouter une légende, avec un cadre ou une bulle derrière si vous voulez | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.ocr` | OCR | OCR | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.ocr.body` | Read the text out of the image | Lire le texte de l'image | [Editor: create/ocr](shots/fr/editor-create-ocr.webp) |
| `editor/commands/commands.tool.create.shapes` | Shapes | Formes | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.shapes.body` | Rectangles, circles, hand-drawn outlines and lines | Rectangles, cercles, contours à main levée et lignes | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.pins` | Pins | Repères numérotés | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.pins.body` | Drop numbered or lettered markers for callouts | Poser des repères à chiffres ou à lettres pour les légendes | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.selectObjects` | Select objects | Sélectionner des objets | [Editor: create/select-objects](shots/fr/editor-create-select-objects.webp) |
| `editor/commands/commands.tool.create.selectObjects.body` | Pick several annotations — click, Shift-click or drag a box — then move, align or delete them together | Choisir plusieurs annotations — clic, Maj + clic ou cadre — puis les déplacer, les aligner ou les supprimer ensemble | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.arrow` | Arrows & Diagram Shapes | Flèches et diagrammes | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.arrow.body` | Arrows, plus 30 flowchart, basic and block-arrow diagram shapes | Des flèches, plus 30 formes de diagramme : organigramme, formes de base et flèches pleines | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.emoji` | Emoji | Emoji | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.emoji.body` | Drop an emoji sticker anywhere on the image | Poser un emoji n'importe où sur l'image | Editor: tool names and the command palette |
| `editor/commands/commands.tool.create.stamps` | Stamps | Tampons | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.create.stamps.body` | Approved, rejected or any word — a bordered stamp you can move, retype and recolor | Approuvé, rejeté ou le mot de votre choix — un tampon encadré à déplacer, réécrire et recolorer | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit` | Edit | Modifier | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.edit.body` | Crop, transform, pick colors, and size the layer or canvas | Recadrer, transformer, prélever des couleurs, dimensionner le calque ou le canevas | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.crop` | Crop | Recadrer | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.crop.body` | Pick a ratio, drag the box, then apply | Choisissez des proportions, faites glisser le cadre, puis appliquez | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.transform` | Transform | Transformer | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.transform.body` | Flip or rotate the active layer in place | Retourner ou pivoter le calque actif sur place | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.perspective` | Perspective | Perspective | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.perspective.body` | Keystone — drag a corner and its neighbour mirrors it | Effet trapèze — faites glisser un coin et son voisin le suit en miroir | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.distort` | Distort | Distorsion | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.distort.body` | Drag any corner freely — full four-point projective warp | Déplacer librement chaque coin — déformation projective à quatre points | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.skew` | Skew | Inclinaison | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.skew.body` | Shear — slide a whole edge along its own axis | Cisaillement — faire glisser un bord entier le long de son axe | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.colorPicker` | Color Picker | Pipette | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.colorPicker.body` | Eyedropper — sample a pixel into the brush and text color | Prélever un pixel comme couleur du pinceau et du texte | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.resizeLayer` | Layers | Calques | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.resizeLayer.body` | Pick a layer, then move, scale or mask it | Choisir un calque, puis le déplacer, le redimensionner ou le masquer | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.canvasSize` | Canvas Size | Taille du canevas | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.canvasSize.body` | Grow or shrink the background canvas without resampling | Agrandir ou réduire le canevas de fond sans rééchantillonner | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.guides` | Guides | Repères | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.guides.body` | Draggable horizontal and vertical alignment lines | Des lignes d'alignement horizontales et verticales à faire glisser | Editor: tool names and the command palette |
| `editor/commands/commands.tool.edit.rulers` | Rulers and Grid | Règles et grille | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.edit.rulers.body` | Top and left rulers, plus a grid overlay for composition | Règles en haut et à gauche, plus une grille pour la composition | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch` | Batch | Lot | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.batch.body` | Stamp a logo, add text, crop or rename every loaded photo at once — tick exceptions to treat a few differently | Placer un logo, ajouter du texte, recadrer ou renommer toutes les photos chargées en une fois — cochez des exceptions pour en traiter quelques-unes différemment | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.logo` | Logo | Logo | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/commands/commands.tool.batch.logo.body` | Stamp a logo onto every loaded photo at once | Placer un logo sur toutes les photos chargées en une fois | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.text` | Text | Texte | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.tool.batch.text.body` | Add the same caption to every loaded photo | Ajouter le même texte à toutes les photos chargées | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.crop` | Crop | Recadrer | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.tool.batch.crop.body` | Crop every loaded photo to the same ratio and size — exceptions get their own crop | Recadrer toutes les photos chargées aux mêmes proportions et à la même taille — les exceptions ont leur propre recadrage | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.rename` | Rename | Renommer | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/commands/commands.tool.batch.rename.body` | Rename the whole gallery from a pattern | Renommer toute la galerie selon un modèle | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.aiRename` | AI Rename | Renommer par IA | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/commands/commands.tool.batch.aiRename.body` | Name every photo from what the engine sees in it | Nommer chaque photo d'après ce que le moteur y voit | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.stripinfo` | Strip info | Supprimer les infos | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/commands/commands.tool.batch.stripinfo.body` | Remove the location, or all camera info, from every photo's stored file | Supprimer le lieu, ou toutes les infos de prise de vue, du fichier stocké de chaque photo | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.resize` | Resize & Compress | Redimensionner et compresser | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.tool.batch.resize.body` | Resize and re-encode every photo at once, never making a file bigger | Redimensionner et réencoder toutes les photos en une fois, sans jamais alourdir un fichier | Editor: tool names and the command palette |
| `editor/commands/commands.tool.batch.redact` | Redact | Caviarder | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/commands/commands.tool.batch.redact.body` | Hide the same spot on every photo — an email, an account number, a face | Cacher le même endroit sur toutes les photos — un e-mail, un numéro de compte, un visage | Editor: tool names and the command palette |

## Buttons (1768)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `editor/settings/settings.general.history.title` | Undo history | Historique d'annulation | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.history.depth` | History depth | Taille de l'historique | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.history.steps` |  steps |  étapes | Editor: settings |
| `editor/settings/settings.general.review.title` | Review | Vérifier | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/settings/badgeField.available` | Available | Disponibles | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.idle.title` | Idle screen | Écran de veille | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.idle.never` | Never | Jamais | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.return.title` | When you return | À votre retour | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.return.reopen` | Reopen last session | Rouvrir la dernière session | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.return.fresh` | Start fresh | Repartir de zéro | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.language.title` | Language | Langue | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.language.auto` | Match browser | Celle du navigateur | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.language.suggest` | Suggest a better word | Proposer un meilleur mot | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/settings/settings.general.install.title` | Install | Installer | Editor: settings |
| `editor/settings/settings.general.install.button` | Install Image Horse | Installer Image Horse | Editor: settings |
| `editor/settings/settings.title` | Settings | Paramètres | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/settings/settings.sections` | Settings sections | Sections des paramètres | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.general` | General | Général | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.appearance` | Appearance | Apparence | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.canvas` | Layers and Canvas | Calques et canevas | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.security` | Security | Sécurité | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.sync` | Sync | Synchronisation | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.shared` | Shared | Partages | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.export` | Import / Export | Import / Export | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.plugins` | Plugins | Plugins | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.storage` | S3 / Image Hosting | S3 / Hébergement d'images | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.billing` | Plan & Billing | Forfait et facturation | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.aiusage` | AI Usage | Utilisation de l'IA | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.connections` | Connections | Connexions | Editor: settings |
| `editor/settings/settings.tab.beta` | Beta | Beta | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/settings/settings.tab.flags` | Feature Flags | Indicateurs | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.image` | Current Image | Image actuelle | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.tab.superuser` | Super User | Super utilisateur | Editor: settings |
| `editor/settings/settings.restore.open` | Restore Settings | Réinitialiser les paramètres | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/settings/settings.apply` | Apply | Appliquer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/settings/settings.restore.title` | Restore settings? | Réinitialiser les paramètres ? | Editor: settings |
| `editor/settings/settings.restore.confirm` | Restore | Réinitialiser | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/settings/settings.cancel` | Cancel | Annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/settings/settings.applied` | Settings applied | Paramètres appliqués | Editor: settings |
| `editor/settings/settings.changes.review.none` | Review → Nothing open | Vérifier → Rien d'ouvert | Editor: settings |
| `editor/settings/settings.changes.idle.never` | Idle screen → Never | Écran de veille → Jamais | Editor: settings |
| `editor/settings/settings.changes.theme.system` | Theme → System | Thème → Système | Editor: settings |
| `editor/settings/settings.changes.theme.dark` | Theme → Dark mode | Thème → Mode sombre | Editor: settings |
| `editor/settings/settings.changes.theme.light` | Theme → Light mode | Thème → Mode clair | Editor: settings |
| `editor/settings/settings.changes.rulers.on` | Rulers → On | Règles → Oui | Editor: settings |
| `editor/settings/settings.changes.rulers.off` | Rulers → Off | Règles → Non | Editor: settings |
| `editor/settings/settings.changes.grid.on` | Grid → On | Grille → Oui | Editor: settings |
| `editor/settings/settings.changes.grid.off` | Grid → Off | Grille → Non | Editor: settings |
| `editor/settings/settings.changes.gridLayout.square` | Grid layout → square | Type de grille → Carrés | Editor: settings |
| `editor/settings/settings.changes.gridLayout.golden` | Grid layout → golden | Type de grille → Nombre d'or | Editor: settings |
| `editor/settings/settings.changes.gridLayout.grid` | Grid layout → grid | Type de grille → Grille | Editor: settings |
| `editor/settings/settings.changes.motion.reduced` | Motion → Reduced | Animations → Réduites | Editor: settings |
| `editor/settings/settings.changes.motion.full` | Motion → Full | Animations → Toutes | Editor: settings |
| `editor/settings/settings.billing.loading` | Loading your plan… | Chargement de votre forfait… | [Editor: settings/billing](shots/fr/editor-settings-billing.webp) |
| `editor/settings/settings.billing.current` | Current plan | Forfait actuel | Editor: settings |
| `editor/settings/settings.billing.price` | $10\<unit>/mo\</unit> | 10 $ US\<unit>/mois\</unit> | Editor: settings |
| `editor/settings/settings.billing.pro.images` | 100 images per session | 100 images par session | Editor: settings |
| `editor/settings/settings.billing.pro.storage` | 5 GB persistent storage | 5 Go de stockage permanent | Editor: settings |
| `editor/settings/settings.billing.pro.shareLinks` | Unlimited share links | Liens de partage illimités | Editor: settings |
| `editor/settings/settings.billing.manage` | Manage subscription | Gérer l'abonnement | Editor: settings |
| `editor/settings/settings.billing.upgrade` | Upgrade to Pro | Passer à Pro | Editor: settings |
| `editor/settings/settings.appearance.theme.title` | Theme | Thème | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.theme.system` | System setting | Système | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.theme.dark` | Dark mode | Mode sombre | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.theme.light` | Light mode | Mode clair | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.motion.title` | Motion | Mouvement | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.motion.full` | Animations | Avec animations | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/settings/settings.appearance.motion.reduced` | Reduce motion | Réduire | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/settings/settings.canvas.import.canvas` | Canvas + photo | Canevas + photo | [Editor: settings/canvas](shots/fr/editor-settings-canvas.webp) |
| `editor/settings/settings.canvas.photoOnly` | Photo only | Photo seule | [Editor: settings/canvas](shots/fr/editor-settings-canvas.webp) |
| `editor/settings/settings.canvas.border` | Canvas border | Bordure du canevas | [Editor: settings/canvas](shots/fr/editor-settings-canvas.webp) |
| `editor/settings/settings.canvas.backing.title` | Backing canvas | Canevas de fond | [Editor: settings/canvas](shots/fr/editor-settings-canvas.webp) |
| `editor/settings/settings.canvas.export.include` | Include canvas | Inclure le canevas | [Editor: settings/canvas](shots/fr/editor-settings-canvas.webp) |
| `editor/settings/settings.rulers.title` | Rulers and Grid | Règles et grille | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/settings/settings.rulers.rulers` | Rulers | Règles | [Editor: edit/rulers](shots/fr/editor-edit-rulers.webp) |
| `editor/settings/settings.rulers.grid` | Grid | Grille | [Editor: edit/rulers](shots/fr/editor-edit-rulers.webp) |
| `editor/settings/settings.rulers.menu.rulers.hide` | Hide rulers | Masquer les règles | Editor: settings |
| `editor/settings/settings.rulers.menu.rulers.show` | Show rulers | Afficher les règles | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/settings/settings.rulers.menu.grid.hide` | Hide grid | Masquer la grille | Editor: settings |
| `editor/settings/settings.rulers.menu.grid.show` | Show grid | Afficher la grille | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/settings/settings.rulers.units.title` | Units | Unités | Editor: settings |
| `editor/settings/settings.rulers.units.px` | Pixels | Pixels | Editor: settings |
| `editor/settings/settings.rulers.units.in` | Inches | Pouces | Editor: settings |
| `editor/settings/settings.rulers.units.cm` | Cm | cm | Editor: settings |
| `editor/settings/settings.rulers.layout.title` | Layout | Type | Editor: settings |
| `editor/settings/settings.rulers.layout.square` | Square | Carrés | Editor: settings |
| `editor/settings/settings.rulers.layout.golden` | Golden | Nombre d'or | Editor: settings |
| `editor/settings/settings.rulers.layout.grid` | Grid | Grille | [Editor: edit/rulers](shots/fr/editor-edit-rulers.webp) |
| `editor/settings/settings.rulers.spacing` | Spacing | Espacement | Editor: settings |
| `editor/settings/settings.rulers.columns` | Columns | Colonnes | Editor: settings |
| `editor/settings/settings.rulers.rows` | Rows | Lignes | Editor: settings |
| `editor/settings/settings.rulers.opacity` | Opacity | Opacité | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/settings/settings.rulers.color` | Color | Couleur | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/settings/settings.security.online.local` | In your browser | Dans votre navigateur | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.online.online` | Online features | Fonctions en ligne | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/settings/settings.security.covers.title` | What "on" turns on | Ce que les fonctions en ligne activent | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.notCovered.title` | What it does not cover | Ce que ce choix ne couvre pas | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.voice.title` | Voice commands | Commandes vocales | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/settings/settings.security.voice.on` | On | Oui | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/settings/settings.security.voice.off` | Off | Non | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/settings/settings.security.voice.where.title` | Use on this device only | Utiliser sur cet appareil seulement | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.voice.where.browser` | Browser's choice | Au choix du navigateur | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.voice.where.device` | This device only | Cet appareil seulement | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.voice.status.checking` | Asking your browser… | Vérification auprès du navigateur… | Editor: settings |
| `editor/settings/settings.security.exif.title` | Export metadata (EXIF) | Métadonnées à l'export (EXIF) | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.exif.keep` | Keep EXIF | Garder l'EXIF | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.exif.strip` | Strip EXIF | Supprimer l'EXIF | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.exif.scope.title` | Strip scope | À supprimer | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.exif.scope.location` | Location only | Lieu seulement | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.security.exif.scope.all` | All metadata | Toutes les métadonnées | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.sync.title` | Sync | Synchronisation | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.sync.on` | Sync on | Synchro activée | [Editor: settings/sync](shots/fr/editor-settings-sync.webp) |
| `editor/settings/settings.sync.off` | Sync off | Synchro désactivée | [Editor: settings/sync](shots/fr/editor-settings-sync.webp) |
| `editor/settings/settings.sync.state.disabled.title` | Tabs only | Onglets seulement | Editor: settings |
| `editor/settings/settings.sync.state.local.title` | This device only | Cet appareil seulement | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.sync.state.connecting.title` | Connecting | Connexion | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/settings/settings.sync.state.standby.title` | Syncing in another tab | Synchronisation dans un autre onglet | Editor: settings |
| `editor/settings/settings.sync.state.syncing.title` | Syncing | Synchronisation | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/settings/settings.sync.state.synced.title` | Up to date | À jour | Editor: settings |
| `editor/settings/settings.sync.send.title` | Your account is empty | Votre compte est vide | Editor: settings |
| `editor/settings/settings.sync.send.action` | Send current settings | Envoyer les paramètres actuels | Editor: settings |
| `editor/settings/settings.sync.send.busy` | Sending… | Envoi… | Editor: settings |
| `editor/settings/settings.sync.send.here` | Use here | Utiliser ici | Editor: settings |
| `editor/settings/settings.sync.forget.title` | Forget the synced copy | Oublier la copie synchronisée | Editor: settings |
| `editor/settings/settings.sync.forget.busy` | Forgetting… | Suppression… | Editor: settings |
| `editor/account/account.switch.on` | On | Oui | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/account/account.switch.off` | Off | Non | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/account/account.shared.title` | Shared | Partages | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/account/account.shared.loading` | Loading your share links | Chargement de vos liens de partage | Editor: account |
| `editor/account/account.shared.untitled` | Untitled | Sans titre | Editor: account |
| `editor/account/account.shared.status.live` | Live | Actif | Editor: account |
| `editor/account/account.shared.status.paused` | Paused | En pause | Editor: account |
| `editor/account/account.shared.status.views` | Hit its view limit | Limite de vues atteinte | Editor: account |
| `editor/account/account.shared.status.expired` | Expired | Expiré | Editor: account |
| `editor/account/account.shared.link.noPreview` | Preview unavailable | Aperçu indisponible | Editor: account |
| `editor/account/account.shared.link.openedNow` | last opened just now | ouvert à l'instant | Editor: account |
| `editor/account/account.shared.toast.resumed` | Link is live again | Le lien est de nouveau actif | Editor: account |
| `editor/account/account.shared.toast.paused` | Link paused | Lien mis en pause | Editor: account |
| `editor/account/account.shared.toast.limitsSaved` | Limits saved | Limites enregistrées | Editor: account |
| `editor/account/account.shared.toast.trashed` | Moved to the trash | Placé dans la corbeille | Editor: account |
| `editor/account/account.shared.toast.deleted` | Share link deleted | Lien de partage supprimé | Editor: account |
| `editor/account/account.shared.limits.views` | Stop after views | Nombre de vues maximal | Editor: account |
| `editor/account/account.shared.limits.none` | No limit | Sans limite | Editor: account |
| `editor/account/account.shared.limits.date` | Stop on | Arrêter le | Editor: account |
| `editor/account/account.shared.limits.save` | Save limits | Enregistrer les limites | Editor: account |
| `editor/account/account.shared.limits.saving` | Saving… | Enregistrement… | Editor: account |
| `editor/account/account.shared.confirm.cancel` | Cancel | Annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/account/account.shared.confirm.trash` | Move to trash | Placer dans la corbeille | Editor: account |
| `editor/account/account.shared.confirm.deleteTitle` | Delete this share link? | Supprimer ce lien de partage ? | Editor: account |
| `editor/account/account.shared.confirm.delete` | Delete | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/account/account.shared.trash.restored` | Share link restored | Lien de partage restauré | Editor: account |
| `editor/account/account.shared.trash.emptied` | Trash emptied | Corbeille vidée | Editor: account |
| `editor/account/account.export.importing` | Importing… | Import… | Editor: account |
| `editor/account/account.export.exporting` | Exporting… | Export… | Editor: account |
| `editor/account/account.export.retry` | Try again | Réessayer | Editor: account |
| `editor/account/account.export.project.save` | Save project | Enregistrer le projet | [Editor: settings/export](shots/fr/editor-settings-export.webp) |
| `editor/account/account.export.project.saving` | Saving… | Enregistrement… | Editor: account |
| `editor/account/account.export.project.open` | Open project | Ouvrir un projet | [Editor: settings/export](shots/fr/editor-settings-export.webp) |
| `editor/account/account.export.project.opening` | Opening… | Ouverture… | Editor: account |
| `editor/account/account.export.project.sample` | Explore a sample project | Découvrir un exemple de projet | [Editor: settings/export](shots/fr/editor-settings-export.webp) |
| `editor/account/account.export.project.sampleLoading` | Loading… | Chargement… | Editor: account |
| `editor/account/account.export.import.title` | Import | Importer | [Editor: settings/export](shots/fr/editor-settings-export.webp) |
| `editor/account/account.export.export.title` | Export | Exporter | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/account/account.export.more.title` | More formats | Autres formats | [Editor: settings/export](shots/fr/editor-settings-export.webp) |
| `editor/account/account.export.more.open` | Open Plugins | Ouvrir Plugins | [Editor: settings/export](shots/fr/editor-settings-export.webp) |
| `editor/account/account.plugins.title` | Plugins | Plugins | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/account/account.plugins.allow.title` | Allow plugins | Autoriser les plugins | [Editor: settings/plugins](shots/fr/editor-settings-plugins.webp) |
| `editor/account/account.plugins.add.title` | Add a plugin | Ajouter un plugin | [Editor: settings/plugins](shots/fr/editor-settings-plugins.webp) |
| `editor/account/account.plugins.add.file` | Add from file | Ajouter un fichier | [Editor: settings/plugins](shots/fr/editor-settings-plugins.webp) |
| `editor/account/account.plugins.add.adding` | Adding… | Ajout… | Editor: account |
| `editor/account/account.plugins.add.fileInput` | Plugin file | Fichier du plugin | [Editor: settings/plugins](shots/fr/editor-settings-plugins.webp) |
| `editor/account/account.plugins.add.linkLabel` | Or add from a link | Ou ajouter depuis un lien | [Editor: settings/plugins](shots/fr/editor-settings-plugins.webp) |
| `editor/account/account.plugins.add.link` | Add from link | Ajouter le lien | [Editor: settings/plugins](shots/fr/editor-settings-plugins.webp) |
| `editor/account/account.plugins.yours.title` | Your plugins | Vos plugins | [Editor: settings/plugins](shots/fr/editor-settings-plugins.webp) |
| `editor/account/account.plugins.row.fromFile` | added from a file | ajouté depuis un fichier | Editor: account |
| `editor/account/account.plugins.row.homepage` | homepage | site du projet | Editor: account |
| `editor/account/account.plugins.row.remove` | Remove | Retirer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/account/account.connections.checking` | Checking sign-in… | Vérification de la connexion… | Editor: account |
| `editor/account/account.connections.title` | Connect an AI app · Beta | Relier une appli d'IA · Beta | Editor: account |
| `editor/account/account.connections.url.title` | Connection URL | URL de connexion | Editor: account |
| `editor/account/account.connections.url.copy` | Copy URL | Copier l'URL | Editor: account |
| `editor/account/account.connections.url.copied` | URL copied | URL copiée | Editor: account |
| `editor/account/account.connections.can.title` | What an AI app can do | Ce qu'une appli d'IA peut faire | Editor: account |
| `editor/account/account.connections.prompts.title` | Try after connecting | À essayer une fois la connexion établie | Editor: account |
| `editor/account/account.connections.prompts.copy` | Copy prompt | Copier la demande | Editor: account |
| `editor/account/account.connections.prompts.copied` | Prompt copied | Demande copiée | Editor: account |
| `editor/account/account.connections.activity.title` | Recent activity | Activité récente | Editor: account |
| `editor/account/account.connections.activity.loading` | Loading activity… | Chargement de l'activité… | Editor: account |
| `editor/account/account.connections.activity.app` | App | Appli | Editor: account |
| `editor/account/account.connections.activity.tool` | Tool | Outil | Editor: account |
| `editor/account/account.connections.activity.time` | Time | Heure | Editor: account |
| `editor/account/account.connections.activity.result` | Result | Résultat | Editor: account |
| `editor/account/account.connections.activity.ok` | OK | OK | [Editor: color picker](shots/fr/editor-color-picker.webp) |
| `editor/account/account.connections.activity.error` | Error | Erreur | Editor: account |
| `editor/account/account.beta.title` | Beta features | Fonctions en Beta | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/account/account.beta.invite.copy` | Copy invite link | Copier le lien d'invitation | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/account/account.beta.invite.copied` | Invite link copied | Lien d'invitation copié | Editor: account |
| `editor/account/account.beta.voice.title` | Voice commands | Commandes vocales | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/account/account.beta.voice.open` | Open Voice settings | Ouvrir les réglages vocaux | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/account/account.flags.column.flag` | Feature flag | Indicateur de fonctionnalité | [Editor: settings/flags](shots/fr/editor-settings-flags.webp) |
| `editor/account/account.flags.column.change` | Change | Modifier | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/account/account.flags.on` | ON | OUI | [Editor: settings/flags](shots/fr/editor-settings-flags.webp) |
| `editor/account/account.flags.off` | OFF | NON | [Editor: settings/flags](shots/fr/editor-settings-flags.webp) |
| `editor/account/account.flags.overridden` | OVERRIDDEN | FORCÉ | Editor: account |
| `editor/account/account.flags.defaultOn` | default ON, "0" kills | OUI par défaut, « 0 » désactive | [Editor: settings/flags](shots/fr/editor-settings-flags.webp) |
| `editor/account/account.flags.defaultOff` | default OFF, "1" enables | NON par défaut, « 1 » active | [Editor: settings/flags](shots/fr/editor-settings-flags.webp) |
| `editor/account/account.flags.unset` | unset | non défini | [Editor: settings/flags](shots/fr/editor-settings-flags.webp) |
| `editor/account/account.flags.reset` | Reset to default | Rétablir la valeur par défaut | Editor: account |
| `editor/account/account.flags.disable` | Disable | Désactiver | [Editor: settings/flags](shots/fr/editor-settings-flags.webp) |
| `editor/account/account.flags.enable` | Enable | Activer | [Editor: settings/flags](shots/fr/editor-settings-flags.webp) |
| `editor/account/account.image.copy` | Copy | Copier | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/account/account.image.recompute` | Recompute | Recalculer | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.computing` | computing… | calcul… | Editor: account |
| `editor/account/account.image.canvasHash.title` | Current canvas SHA-256 | SHA-256 du canevas actuel | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.originalHash.title` | Original SHA-256 | SHA-256 de l'original | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.name` | Name | Nom | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.mimeType` | MIME type | Type MIME | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.photoKey` | Photo key | Clé de la photo | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.originalSize` | Original size | Taille d'origine | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/account/account.image.currentSize` | Current size | Taille actuelle | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.originalBytes` | Original bytes | Poids d'origine | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.currentBytes` | Current bytes | Poids actuel | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.canvasBytes` | Canvas PNG bytes | Poids du canevas PNG | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.exif.title` | Capture metadata (EXIF) | Métadonnées de prise de vue (EXIF) | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.exif.camera` | Camera | Appareil | Editor: account |
| `editor/account/account.image.exif.lens` | Lens | Objectif | Editor: account |
| `editor/account/account.image.exif.taken` | Taken | Prise le | Editor: account |
| `editor/account/account.image.exif.exposure` | Exposure | Exposition | Editor: account |
| `editor/account/account.image.exif.orientation` | Orientation | Orientation | Editor: account |
| `editor/account/account.image.exif.software` | Software | Logiciel | Editor: account |
| `editor/account/account.image.exif.noGps` | none | aucun | Editor: account |
| `editor/account/account.image.undoSteps` | Undo steps | Étapes à annuler | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.redoSteps` | Redo steps | Étapes à rétablir | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.modified` | Modified | Modifiée | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.image.modifiedYes` | yes — pending sync | oui — synchro en attente | Editor: account |
| `editor/account/account.image.modifiedNo` | no | non | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/account/account.storage.title` | S3 / Image Hosting | S3 / Hébergement d'images | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/account/account.storage.loading` | Loading your plan… | Chargement de votre forfait… | [Editor: settings/billing](shots/fr/editor-settings-billing.webp) |
| `editor/account/account.storage.pro.title` | Pro feature | Fonction Pro | [Editor: enhance/ai](shots/fr/editor-enhance-ai.webp) |
| `editor/account/account.storage.connect` | Connect | Relier | Editor: account |
| `editor/account/account.storage.comingSoon` | Coming soon | Bientôt disponible | Editor: account |
| `editor/account/account.usage.title` | AI Usage | Utilisation de l'IA | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/account/account.usage.loading` | Loading your usage… | Chargement de votre utilisation… | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/account/account.usage.limits.title` | Usage limits | Limites d'utilisation | Editor: account |
| `editor/account/account.usage.today` | Today | Aujourd'hui | Editor: account |
| `editor/account/account.usage.month` | This month | Ce mois-ci | Editor: account |
| `editor/account/account.usage.time.underMinute` | under a minute | moins d'une minute | Editor: account |
| `editor/account/account.superUser.title` | Super User | Super utilisateur | Editor: account |
| `editor/account/account.superUser.tier.demo` | No Login | Sans compte | Editor: account |
| `editor/account/account.superUser.tier.loggedIn` | Logged In | Connecté | Editor: account |
| `editor/account/account.superUser.tier.paid` | Paid | Payant | Editor: account |
| `editor/account/account.superUser.gets.gallery` | Gallery / session | Galerie / session | Editor: account |
| `editor/account/account.superUser.gets.storage` | File storage | Stockage de fichiers | Editor: account |
| `editor/account/account.superUser.gets.layers` | Layers / image | Calques / image | Editor: account |
| `editor/account/account.superUser.gets.ai` | Replicate AI | IA Replicate | Editor: account |
| `editor/account/account.superUser.gets.yes` | yes | oui | Editor: account |
| `editor/account/account.superUser.testUsername` | Test username | Identifiant de test | Editor: account |
| `editor/account/account.superUser.testPassword` | Test password | Mot de passe de test | Editor: account |
| `editor/account/account.trash.title` | Trash | Corbeille | Editor: account |
| `editor/account/account.trash.empty` | Empty trash | Vider la corbeille | Editor: account |
| `editor/account/account.trash.list` | Items in the trash | Éléments dans la corbeille | Editor: account |
| `editor/account/account.trash.restore` | Restore | Restaurer | Editor: account |
| `editor/account/account.trash.delete` | Delete now | Supprimer maintenant | Editor: account |
| `editor/account/account.trash.confirm.title` | Empty the trash? | Vider la corbeille ? | Editor: account |
| `editor/chrome/dialog.close` | Close | Fermer | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/dialog.back` | Back | Retour | Editor: top bar and shell |
| `editor/chrome/dialog.cancel` | Cancel | Annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/userMenu.signIn` | Sign in | Se connecter | Editor: top bar and shell |
| `editor/chrome/new.title` | New image | Nouvelle image | Editor: top bar and shell |
| `editor/chrome/new.browse` | Browse Files | Parcourir | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.paste` | Paste (Ctrl+V) | Coller (Ctrl+V) | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.canvas` | New Canvas | Nouveau canevas | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.canvas.tooltip` | Start with a new canvas | Commencer avec un nouveau canevas | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.samples` | Sample Images | Exemples | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.ai` | Create AI Image | Créer une image IA | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.svg` | Paste SVG | Coller du SVG | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.link.website` | Image Horse website | Site web d'Image Horse | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.link.website.tooltip` | Image Horse Website | Site web d'Image Horse | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.link.github` | View source on GitHub | Voir le code source sur GitHub | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.link.codeberg` | View source on Codeberg | Voir le code source sur Codeberg | [Editor: topbar.new](shots/fr/editor-new.webp) |
| `editor/chrome/new.online.on` | Online features on | Fonctions en ligne activées | Editor: top bar and shell |
| `editor/chrome/new.canvas.width` | width | largeur | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/new.canvas.height` | height | hauteur | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/new.canvas.type` | Canvas type | Type de canevas | Editor: top bar and shell |
| `editor/chrome/new.canvas.type.social` | Social | Réseaux | Editor: top bar and shell |
| `editor/chrome/new.canvas.type.web` | Web | Web | Editor: top bar and shell |
| `editor/chrome/new.canvas.type.video` | Video | Vidéo | Editor: top bar and shell |
| `editor/chrome/new.canvas.type.paper` | Paper | Papier | Editor: top bar and shell |
| `editor/chrome/new.canvas.pageSize` | Page size | Format de page | Editor: top bar and shell |
| `editor/chrome/new.canvas.background` | Background | Arrière-plan | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/chrome/new.canvas.transparent` | Transparent background | Arrière-plan transparent | Editor: top bar and shell |
| `editor/chrome/new.canvas.create` | Create Canvas | Créer le canevas | Editor: top bar and shell |
| `editor/chrome/new.size.igPortrait` | IG Portrait | Portrait IG | Editor: top bar and shell |
| `editor/chrome/new.size.igStory` | Story / Reel | Story / Reel | Editor: top bar and shell |
| `editor/chrome/new.size.fbCover` | FB Cover | Couverture FB | Editor: top bar and shell |
| `editor/chrome/new.size.liCover` | LI Banner | Bannière LI | Editor: top bar and shell |
| `editor/chrome/new.size.og` | OG / Share | OG / Partage | Editor: top bar and shell |
| `editor/chrome/new.size.leaderboard` | Leaderboard | Mégabannière | Editor: top bar and shell |
| `editor/chrome/new.size.billboard` | Billboard | Billboard | Editor: top bar and shell |
| `editor/chrome/new.size.favicon` | Favicon | Favicon | Editor: top bar and shell |
| `editor/chrome/new.size.ytThumb` | YT Thumb | Vignette YT | Editor: top bar and shell |
| `editor/chrome/new.size.ytBanner` | YT Banner | Bannière YT | Editor: top bar and shell |
| `editor/chrome/new.size.vertical` | Vertical | Vertical | Editor: top bar and shell |
| `editor/chrome/new.size.square` | Square | Carré | Editor: top bar and shell |
| `editor/chrome/new.size.letter` | Letter | Lettre | Editor: top bar and shell |
| `editor/chrome/new.size.legal` | Legal | Légal | Editor: top bar and shell |
| `editor/chrome/download.title` | Export | Exporter | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/download.what` | What to export | À exporter | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/download.what.selected` | Selected image | Image sélectionnée | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/download.fileName` | File Name | Nom du fichier | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/download.format` | Format | Format | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/download.notCompressed` | Not compressed | Sans compression | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/download.clipboard` | Clipboard | Presse-papiers | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/download.button.project` | Save Project | Enregistrer le projet | [Editor: settings/export](shots/fr/editor-settings-export.webp) |
| `editor/chrome/download.shareAll` | Share All · Soon | Tout partager · Bientôt | Editor: top bar and shell |
| `editor/chrome/share.button` | Share link | Créer un lien | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/share.button.busy` | Creating… | Création… | Editor: top bar and shell |
| `editor/chrome/share.tooltip.signIn` | Sign in to share | Se connecter pour partager | Editor: top bar and shell |
| `editor/chrome/share.toast.onlineOff.settings` | Settings | Paramètres | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/share.toast.created` | Share link created | Lien de partage créé | Editor: top bar and shell |
| `editor/chrome/recipe.label` | Recipe | Recette | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/recipe.group.builtIn` | Built in | Intégrées | Editor: top bar and shell |
| `editor/chrome/recipe.group.saved` | Saved | Enregistrées | Editor: top bar and shell |
| `editor/chrome/recipe.edit` | Edit recipe | Modifier la recette | Editor: top bar and shell |
| `editor/chrome/recipe.delete` | Delete recipe | Supprimer la recette | Editor: top bar and shell |
| `editor/chrome/recipe.save` | Save recipe | Enregistrer la recette | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/recipe.settings.image` | Image settings | Réglages de l'image | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/recipe.settings.batch` | Batch settings | Réglages du lot | Editor: top bar and shell |
| `editor/chrome/recipe.size` | Size | Taille | [Editor: create/emoji](shots/fr/editor-create-emoji.webp) |
| `editor/chrome/recipe.size.original` | Original size | Taille d'origine | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/recipe.naming` | Naming | Noms | Editor: top bar and shell |
| `editor/chrome/recipe.naming.original` | Original file names | Noms de fichier d'origine | Editor: top bar and shell |
| `editor/chrome/recipe.cameraInfo` | Camera info | Infos de prise de vue | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/recipe.form.new` | New recipe | Nouvelle recette | Editor: top bar and shell |
| `editor/chrome/recipe.form.name` | Recipe name | Nom de la recette | Editor: top bar and shell |
| `editor/chrome/recipe.form.name.placeholder` | Blog 1200 | Blog 1200 | Editor: top bar and shell |
| `editor/chrome/recipe.form.format` | Recipe format | Format de la recette | Editor: top bar and shell |
| `editor/chrome/recipe.fit.exact` | Exact | Exacte | Editor: top bar and shell |
| `editor/chrome/recipe.fit.long` | Long edge | Grand côté | [Editor: batch/resize](shots/fr/editor-batch-resize.webp) |
| `editor/chrome/recipe.fit.width` | Width | Largeur | [Editor: batch/crop](shots/fr/editor-batch-crop.webp) |
| `editor/chrome/recipe.fit.keep` | Keep | Garder | [Editor: batch/crop](shots/fr/editor-batch-crop.webp) |
| `editor/chrome/recipe.form.widthPx` | Width (px) | Largeur (px) | Editor: top bar and shell |
| `editor/chrome/recipe.form.sizePx` | Size (px) | Taille (px) | Editor: top bar and shell |
| `editor/chrome/recipe.form.heightPx` | Height (px) | Hauteur (px) | Editor: top bar and shell |
| `editor/chrome/recipe.form.quality` | Quality | Qualité | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/recipe.form.pattern` | Name pattern | Modèle de nom | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/chrome/recipe.form.update` | Update recipe | Mettre à jour la recette | Editor: top bar and shell |
| `editor/chrome/exportLimit.label` | Limit file size | Limiter le poids du fichier | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/exportLimit.under` | Under | Moins de | Editor: top bar and shell |
| `editor/chrome/exportLimit.unit` | KB | Ko | Editor: top bar and shell |
| `editor/chrome/exportLimit.unit.note` | (1 KB = 1,000 bytes) | (1 Ko = 1 000 octets) | Editor: top bar and shell |
| `editor/chrome/exportLimit.resize` | Resize… | Redimensionner… | Editor: top bar and shell |
| `editor/chrome/exportLimit.compare` | Compare… | Comparer… | Editor: top bar and shell |
| `editor/chrome/exportCompare.show` | Show | Afficher | Editor: top bar and shell |
| `editor/chrome/exportCompare.split` | Split | Divisé | Editor: top bar and shell |
| `editor/chrome/exportCompare.edited` | Edited | Modifiée | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/chrome/exportCompare.export` | Export | Exportée | Editor: top bar and shell |
| `editor/chrome/exportCompare.difference` | Difference | Différence | Editor: top bar and shell |
| `editor/chrome/exportCompare.zoom` | Zoom | Zoom | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/chrome/exportCompare.fit` | Fit | Ajuster | [Editor: batch/resize](shots/fr/editor-batch-resize.webp) |
| `editor/chrome/exportCompare.status.decoding` | Decoding the export… | Décodage de l'export… | Editor: top bar and shell |
| `editor/chrome/camera.section` | Privacy & Metadata | Vie privée et métadonnées | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/camera.label` | Camera Info | Infos de prise de vue | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/camera.keep` | Keep all | Tout garder | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/camera.keep.summary` | Keep All Metadata | Garder toutes les métadonnées | Editor: top bar and shell |
| `editor/chrome/camera.location` | Remove location | Supprimer le lieu | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/camera.location.summary` | Remove Location Metadata | Supprimer les métadonnées de lieu | Editor: top bar and shell |
| `editor/chrome/camera.all` | Remove all | Tout supprimer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/camera.all.summary` | Remove All Metadata | Supprimer toutes les métadonnées | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/chrome/deleteAll.button` | Delete All | Tout supprimer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/deleteAll.button.tooltip` | Delete all images | Supprimer toutes les images | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/deleteAll.title` | Delete all images? | Supprimer toutes les images ? | Editor: top bar and shell |
| `editor/chrome/deleteAll.confirm` | Delete all | Tout supprimer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/deleteImage.title` | Delete this image? | Supprimer cette image ? | Editor: top bar and shell |
| `editor/chrome/deleteImage.confirm` | Delete image | Supprimer l'image | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/chrome/deleteSelected.title` | Delete selected images? | Supprimer les images sélectionnées ? | Editor: top bar and shell |
| `editor/chrome/deleteSelected.confirm` | Delete selected | Supprimer la sélection | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/chrome/shell.skipToCanvas` | Skip to canvas | Aller au canevas | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/shell.canvas` | Image canvas | Canevas de l'image | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/shell.batch.empty` | No photos loaded | Aucune photo chargée | Editor: top bar and shell |
| `editor/chrome/shell.batch.selected` | Selected | Sélectionnée | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/chrome/shell.hint.flip` | flip | retourner | [Editor: edit/color-picker](shots/fr/editor-edit-color-picker.webp) |
| `editor/chrome/shell.hint.brushSize` | brush size | taille du pinceau | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/chrome/shell.hint.move` | move | déplacer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/chrome/shell.hint.place` | place / cancel | placer / annuler | Editor: top bar and shell |
| `editor/chrome/shell.toast.unknownError` | Unknown error | Erreur inconnue | Editor: top bar and shell |
| `editor/chrome/shell.toast.compressing` | Compressing… | Compression… | Editor: top bar and shell |
| `editor/chrome/shell.toast.compressingResizing` | Compressing & resizing… | Compression et redimensionnement… | Editor: top bar and shell |
| `editor/toasts/toast.tryAgain` | Try again | Réessayer | Editor: toasts |
| `editor/toasts/toast.unknownError` | Unknown error | Erreur inconnue | Editor: toasts |
| `editor/toasts/toast.project.saveAs` | Save As… | Enregistrer sous… | Editor: toasts |
| `editor/toasts/toast.copy.noImage` | No image to copy | Aucune image à copier | Editor: toasts |
| `editor/toasts/toast.copy.done` | Copied to clipboard | Copié dans le presse-papiers | Editor: toasts |
| `editor/toasts/toast.zip.packaging` | Packaging ZIP… | Création du ZIP… | Editor: toasts |
| `editor/toasts/toast.zip.exifRemoved` | EXIF + GPS removed | EXIF et GPS supprimés | Editor: toasts |
| `editor/toasts/toast.inbox.open` | Open Inbox | Ouvrir la boîte de réception | Editor: toasts |
| `editor/toasts/toast.mobile.saveFailed` | Couldn't save this image | Impossible d'enregistrer cette image | Editor: toasts |
| `editor/toasts/toast.link.copied` | Link copied | Lien copié | Editor: toasts |
| `editor/toasts/toast.link.shareCopied` | Link copied to clipboard | Lien copié dans le presse-papiers | Editor: toasts |
| `editor/toasts/toast.install.yes` | Install | Installer | Editor: toasts |
| `editor/toasts/toast.install.notNow` | Not now | Pas maintenant | Editor: toasts |
| `editor/toasts/toast.voice.notReady.setUp` | Set up | Configurer | Editor: toasts |
| `editor/toasts/toast.voice.micBlocked` | Microphone blocked | Micro bloqué | Editor: toasts |
| `editor/toasts/toast.voice.diagnosticsCopyFailed` | Couldn't copy | Impossible de copier | Editor: toasts |
| `editor/tools/tools.noImage` | No image | Aucune image | Editor: tools |
| `editor/tools/tools.color` | Color | Couleur | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/tools/tools.size` | Size | Taille | [Editor: create/emoji](shots/fr/editor-create-emoji.webp) |
| `editor/tools/tools.brushSize` | Brush Size | Taille du pinceau | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.opacity` | Opacity | Opacité | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/tools/tools.hardness` | Hardness | Dureté | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/tools/tools.strokeWidth` | Stroke Width | Épaisseur du trait | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.strokeColor` | Stroke Color | Couleur du trait | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.fillColor` | Fill Color | Couleur de remplissage | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.blockSize` | Block Size | Taille des blocs | [Editor: batch/redact](shots/fr/editor-batch-redact.webp) |
| `editor/tools/tools.swatches.transparent` | Transparent | Transparente | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.swatches.edit` | Edit swatches | Modifier le nuancier | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.swatches.custom` | Pick a custom color | Choisir une autre couleur | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.swatches.tints` | Tints & Shades | Nuances | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.picker.title` | Pick a color | Choisir une couleur | [Editor: color picker](shots/fr/editor-color-picker.webp) |
| `editor/tools/tools.picker.shape` | Picker shape | Forme du sélecteur | [Editor: color picker](shots/fr/editor-color-picker.webp) |
| `editor/tools/tools.picker.wheel` | Wheel | Roue | [Editor: color picker](shots/fr/editor-color-picker.webp) |
| `editor/tools/tools.picker.rect` | Rectangle | Rectangle | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.picker.brightness` | Brightness | Luminosité | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/tools/tools.picker.hue` | Hue | Teinte | Editor: tools |
| `editor/tools/tools.picker.palette` | Palette | Palette | [Editor: color picker](shots/fr/editor-color-picker.webp) |
| `editor/tools/tools.picker.saved` | Saved colors | Couleurs enregistrées | Editor: tools |
| `editor/tools/tools.picker.reset` | Reset | Réinitialiser | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/tools/tools.picker.ok` | OK | OK | [Editor: color picker](shots/fr/editor-color-picker.webp) |
| `editor/tools/tools.dimensions.scale` | Scale | Échelle | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.width` | width | largeur | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.widthShort` | W | L | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.height` | height | hauteur | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.heightShort` | H | H | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.lock` | Lock aspect ratio | Verrouiller les proportions | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.dimensions.unlock` | Unlock aspect ratio | Déverrouiller les proportions | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.placement.name` | Placement | Position | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.placement.topLeft` | Top left | En haut à gauche | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.placement.topCenter` | Top center | En haut au centre | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.placement.topRight` | Top right | En haut à droite | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.placement.middleLeft` | Middle left | Au milieu à gauche | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.placement.center` | Center | Au centre | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.placement.middleRight` | Middle right | Au milieu à droite | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.placement.bottomLeft` | Bottom left | En bas à gauche | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.placement.bottomCenter` | Bottom center | En bas au centre | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.placement.bottomRight` | Bottom right | En bas à droite | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.paint.brush` | Brush | Pinceau | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.paint.blur` | Blur Brush | Pinceau flou | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.paint.pen` | Pen | Plume | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.paint.smart` | Smart Brush | Pinceau intelligent | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/tools/tools.paint.smart.strength` | Edge strength | Force des contours | Editor: tools |
| `editor/tools/tools.paint.blurMode` | Blur mode | Mode de flou | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.blurMode.blur` | Blur | Flou | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/tools/tools.paint.blurMode.pixelate` | Pixelate | Pixelisé | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.blurMode.solid` | Solid | Uni | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.blurIntensity` | Blur Intensity | Intensité du flou | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.background` | Background | Arrière-plan | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/tools/tools.paint.background.none` | None | Aucun | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/tools/tools.paint.background.solid` | Solid | Uni | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.paint.backgroundColor` | Background Color | Couleur d'arrière-plan | Editor: tools |
| `editor/tools/tools.stabilizer` | Stroke Stabilizer | Stabilisateur de trait | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.stabilizer.short` | Stabilizer | Stabilisateur | Editor: tools |
| `editor/tools/tools.stabilizer.off` | Off | Non | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.stabilizer.low` | Low | Faible | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.stabilizer.med` | Med | Moyen | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.stabilizer.high` | High | Fort | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.stamp.clone` | Clone Stamp | Tampon de duplication | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.stamp.emoji` | Emoji | Emoji | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.stamp.emoji.size` | Emoji size | Taille de l'emoji | [Editor: create/emoji](shots/fr/editor-create-emoji.webp) |
| `editor/tools/tools.stamps.approved` | Approved | Approuvé | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.rejected` | Rejected | Rejeté | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.draft` | Draft | Brouillon | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.confidential` | Confidential | Confidentiel | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.review` | Under Review | En révision | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.pick` | Stamp | Tampon | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.word` | Word | Mot | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.placeholder` | PAID | PAYÉ | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/tools/tools.stamps.size` | Stamp size | Taille du tampon | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/tools/tools.corner.label` | Corner Radius | Rayon des coins | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.corner.topLeft` | Top Left | Haut gauche | Editor: tools |
| `editor/tools/tools.corner.topRight` | Top Right | Haut droite | Editor: tools |
| `editor/tools/tools.corner.bottomRight` | Bottom Right | Bas droite | Editor: tools |
| `editor/tools/tools.corner.bottomLeft` | Bottom Left | Bas gauche | Editor: tools |
| `editor/tools/tools.corner.top` | Top | Haut | Editor: tools |
| `editor/tools/tools.corner.right` | Right | Droite | Editor: tools |
| `editor/tools/tools.corner.bottom` | Bottom | Bas | Editor: tools |
| `editor/tools/tools.corner.left` | Left | Gauche | Editor: tools |
| `editor/tools/tools.corner.square` | Square | Droits | Editor: tools |
| `editor/tools/tools.corner.rounded` | Rounded | Arrondis | Editor: tools |
| `editor/tools/tools.corner.round` | Round | Ronds | Editor: tools |
| `editor/tools/tools.corner.pill` | Pill | Pilule | Editor: tools |
| `editor/tools/tools.corner.group` | Corner | Coin | Editor: tools |
| `editor/tools/tools.corner.all` | All | Tous | Editor: tools |
| `editor/tools/tools.corner.allCorners` | All corners | Tous les coins | Editor: tools |
| `editor/tools/tools.corner.mixed` | Mixed | Mixte | Editor: tools |
| `editor/tools/tools.corner.one` | One corner | Un coin | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.title` | Shapes | Formes | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.pins` | Pins | Repères numérotés | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.arrows` | Arrows & Diagram Shapes | Flèches et diagrammes | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.shape` | Shape | Forme | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.rect` | Rectangle | Rectangle | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.shapes.circle` | Circle | Cercle | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.line` | Line | Ligne | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.diamond` | Diamond | Losange | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.star` | Star | Étoile | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.triangle` | Triangle | Triangle | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.points` | Points | Branches | Editor: tools |
| `editor/tools/tools.shapes.sloppiness` | Sloppiness | Irrégularité | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.pinLabel` | Pin label style | Style des repères numérotés | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.shapes.pinLabel.numbers` | Numbers | Chiffres | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.shapes.pinLabel.letters` | Letters | Lettres | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.shapes.pinLabel.roman` | Roman | Romains | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.shapes.arrowStyle` | Arrows | Flèches | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.arrowStyle.single` | Single | Simple | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.arrowStyle.double` | Double | Double | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.shapes.stroke` | Stroke | Trait | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.shapes.stroke.none` | None | Aucun | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/tools/tools.shapes.fill` | Fill | Remplissage | Editor: tools |
| `editor/tools/tools.shapes.fill.none` | None | Aucun | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/tools/tools.shapes.fill.solid` | Solid | Uni | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.shapes.fill.gradient` | Gradient | Dégradé | Editor: tools |
| `editor/tools/tools.shapes.fill.pixelate` | Pixelate | Pixelisé | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.shapes.from` | From | De | Editor: tools |
| `editor/tools/tools.shapes.to` | To | À | Editor: tools |
| `editor/tools/tools.shapes.direction` | Direction | Direction | Editor: tools |
| `editor/tools/tools.diagram.flowchart` | Flowchart | Organigramme | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.basic` | Basic | Formes de base | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.blockArrows` | Block arrows | Flèches pleines | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.terminator` | Terminator | Début / Fin | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.data` | Data | Données | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.document` | Document | Document | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.multiDocument` | Documents | Documents | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.predefinedProcess` | Subprocess | Sous-processus | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.manualInput` | Manual Input | Saisie manuelle | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.manualOperation` | Manual Op | Opération manuelle | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.preparation` | Preparation | Préparation | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.database` | Database | Base de données | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.internalStorage` | Storage | Stockage | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.offPageConnector` | Off-page | Renvoi | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.delay` | Delay | Délai | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.display` | Display | Affichage | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.storedData` | Stored Data | Données stockées | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.merge` | Merge | Fusion | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.card` | Card | Carte | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.punchedTape` | Tape | Bande | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.summingJunction` | Junction | Jonction | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.pentagon` | Pentagon | Pentagone | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.octagon` | Octagon | Octogone | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.cloud` | Cloud | Nuage | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.callout` | Callout | Bulle | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.cross` | Cross | Croix | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.cube` | Cube | Cube | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.note` | Note | Note | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.blockArrow` | Block Arrow | Flèche pleine | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.doubleBlockArrow` | Double | Double | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.quadArrow` | Four-way | Quadruple | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.chevron` | Chevron | Chevron | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.diagram.stepArrow` | Step | Étape | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.pins.steps` | Steps | Étapes | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.pins.drop` | Drop | Ajouter | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.pins.drop.pin` | Pin | Repère | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.pins.drop.callout` | Callout | Légende | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.pins.leader` | Leader | Liaison | Editor: tools |
| `editor/tools/tools.pins.leader.line` | Line | Ligne | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.pins.leader.arrow` | Arrow | Flèche | Editor: tools |
| `editor/tools/tools.pins.next` | Next | Suivant | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.pins.renumber` | Renumber | Renuméroter | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.select.wand` | Magic Wand | Baguette magique | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.edge` | Edge-aware | Contours | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.lasso` | Magnetic Lasso | Lasso magnétique | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.colorRange` | Color Range | Plage de couleurs | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.rect` | Rectangle | Rectangle | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.ellipse` | Ellipse | Ellipse | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.nothing` | Nothing selected | Rien de sélectionné | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.tolerance` | Tolerance | Tolérance | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.threshold` | Edge threshold | Seuil des contours | [Editor: select/edge-aware](shots/fr/editor-select-edge-aware.webp) |
| `editor/tools/tools.select.actions` | Selection actions | Actions sur la sélection | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.all` | All | Tout | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.all.title` | Select all (Alt+A) | Tout sélectionner (Alt+A) | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.all.menu` | Select all | Tout sélectionner | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.deselect` | Deselect | Rien | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.deselect.title` | Deselect (Alt+D) | Ne rien sélectionner (Alt+D) | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.deselect.menu` | Deselect | Désélectionner | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/tools/tools.select.copy` | Copy | Copier | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.copy.menu` | Copy to new layer | Copier vers un nouveau calque | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/tools/tools.select.cut` | Cut | Couper | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.cut.menu` | Cut to new layer | Couper vers un nouveau calque | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/tools/tools.select.delete` | Delete | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.delete.menu` | Delete selection | Supprimer la sélection | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.remove` | Remove | Combler | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.select.remove.menu` | Remove object | Supprimer l'objet | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/tools/tools.refine.title` | Refine | Affiner | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.refine.busy` | Refining… | Affinage… | Editor: tools |
| `editor/tools/tools.refine.pending` | Preview not applied | Aperçu non appliqué | Editor: tools |
| `editor/tools/tools.refine.needs` | Needs a selection | Sélection requise | Editor: tools |
| `editor/tools/tools.refine.cleanUp` | Clean Up | Nettoyer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.refine.operation` | Refine operation | Opération d'affinage | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.refine.islands` | Islands | Îlots | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.refine.holes` | Holes | Trous | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.refine.smooth` | Smooth | Lisser | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.refine.feather` | Feather | Progressif | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.refine.expand` | Expand | Étendre | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.refine.apply` | Apply refine | Appliquer l'affinage | Editor: tools |
| `editor/tools/tools.refine.working` | Refining selection… | Affinage de la sélection… | Editor: tools |
| `editor/tools/tools.perspective.perspective` | Perspective | Perspective | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.perspective.distort` | Distort | Distorsion | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.perspective.skew` | Skew | Inclinaison | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.perspective.target` | Target | Cible | [Editor: edit/distort](shots/fr/editor-edit-distort.webp) |
| `editor/tools/tools.perspective.layer` | Layer | Calque | [Editor: edit/distort](shots/fr/editor-edit-distort.webp) |
| `editor/tools/tools.perspective.layer.menu` | Transform layer | Transformer le calque | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/tools/tools.perspective.layer.already` | Already the whole layer | Le calque entier est déjà choisi | Editor: tools |
| `editor/tools/tools.perspective.object` | Object | Objet | [Editor: edit/distort](shots/fr/editor-edit-distort.webp) |
| `editor/tools/tools.perspective.object.menu` | Transform object | Transformer l'objet | Editor: tools |
| `editor/tools/tools.perspective.notReady` | Not ready yet | Pas encore prêt | Editor: tools |
| `editor/tools/tools.perspective.place` | Place box | Placer le cadre | Editor: tools |
| `editor/tools/tools.perspective.apply` | Apply | Appliquer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.perspective.apply.nothing` | Nothing to apply | Rien à appliquer | Editor: tools |
| `editor/tools/tools.perspective.apply.crossed` | The corners cross | Les coins se croisent | Editor: tools |
| `editor/tools/tools.perspective.reset` | Reset | Réinitialiser | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/tools/tools.perspective.reset.already` | Already a rectangle | Déjà un rectangle | Editor: tools |
| `editor/tools/tools.perspective.cancel` | Cancel | Annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.layers.title` | Layers | Calques | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.layers.layer` | Layer | Calque | [Editor: edit/distort](shots/fr/editor-edit-distort.webp) |
| `editor/tools/tools.layers.hidden` | (hidden) | (masqué) | Editor: tools |
| `editor/tools/tools.layers.masked` | masked | avec masque | Editor: tools |
| `editor/tools/tools.layers.tinted` | tinted | teinté | Editor: tools |
| `editor/tools/tools.layers.move` | Move | Déplacer | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/tools/tools.layers.resize` | Resize | Taille | [Editor: create/emoji](shots/fr/editor-create-emoji.webp) |
| `editor/tools/tools.layers.resize.menu` | Resize layer | Redimensionner le calque | Editor: tools |
| `editor/tools/tools.layers.resize.off` | Not available | Non disponible | Editor: tools |
| `editor/tools/tools.mask.add` | Add mask | Ajouter un masque | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.showAll` | Show entire layer | Afficher tout le calque | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.hideAll` | Hide entire layer | Masquer tout le calque | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.revealSelection` | Reveal selection | Révéler la sélection | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.hideSelection` | Hide selection | Masquer la sélection | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.hideSelection.title` | Hide what is selected | Masquer ce qui est sélectionné | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.subject` | Select subject… | Sélectionner le sujet… | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/tools/tools.mask.title` | Layer Mask | Masque de calque | Editor: tools |
| `editor/tools/tools.mask.on` | Painting | Peinture active | Editor: tools |
| `editor/tools/tools.mask.off` | Not painting | Peinture inactive | Editor: tools |
| `editor/tools/tools.mask.paint` | Paint mask | Peindre le masque | Editor: tools |
| `editor/tools/tools.mask.paint.on` | Painting mask | Peinture du masque | Editor: tools |
| `editor/tools/tools.mask.paint.stop` | Stop painting mask | Arrêter de peindre le masque | Editor: tools |
| `editor/tools/tools.mask.brushPaints` | Brush paints | Le pinceau sert à | Editor: tools |
| `editor/tools/tools.mask.hide` | Hide | Masquer | Editor: tools |
| `editor/tools/tools.mask.reveal` | Reveal | Révéler | Editor: tools |
| `editor/tools/tools.mask.brush` | Mask brush | Pinceau de masque | Editor: tools |
| `editor/tools/tools.mask.feather` | Feather | Contour progressif | Editor: tools |
| `editor/tools/tools.mask.invert` | Invert | Inverser | Editor: tools |
| `editor/tools/tools.mask.invert.title` | Invert mask | Inverser le masque | Editor: tools |
| `editor/tools/tools.mask.apply` | Apply | Appliquer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.mask.apply.menu` | Apply mask | Appliquer le masque | Editor: tools |
| `editor/tools/tools.mask.remove` | Remove | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.mask.remove.title` | Remove mask | Supprimer le masque | Editor: tools |
| `editor/tools/tools.overlay.title` | Color Overlay | Superposition de couleur | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/tools/tools.overlay.off` | Off | Non | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/tools/tools.overlay.color` | Overlay Color | Couleur de superposition | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/tools/tools.overlay.strength` | Strength | Intensité | Editor: tools |
| `editor/tools/tools.overlay.strength.name` | Color overlay strength | Intensité de la superposition de couleur | Editor: tools |
| `editor/tools/tools.overlay.apply` | Apply | Appliquer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.overlay.remove` | Remove | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.overlay.remove.title` | Remove color overlay | Supprimer la superposition de couleur | Editor: tools |
| `editor/tools/tools.guides.title` | Guides | Repères | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.guides.locked` | Locked | Verrouillés | Editor: tools |
| `editor/tools/tools.guides.h` | H | H | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.guides.h.title` | Add horizontal guide | Ajouter un repère horizontal | [Editor: edit/guides](shots/fr/editor-edit-guides.webp) |
| `editor/tools/tools.guides.v` | V | V | [Editor: edit/guides](shots/fr/editor-edit-guides.webp) |
| `editor/tools/tools.guides.v.title` | Add vertical guide | Ajouter un repère vertical | [Editor: edit/guides](shots/fr/editor-edit-guides.webp) |
| `editor/tools/tools.guides.clear` | Clear | Effacer | [Editor: edit/guides](shots/fr/editor-edit-guides.webp) |
| `editor/tools/tools.guides.clear.title` | Remove all guides | Supprimer tous les repères | [Editor: edit/guides](shots/fr/editor-edit-guides.webp) |
| `editor/tools/tools.guides.clear.menu` | Clear guides | Effacer les repères | Editor: tools |
| `editor/tools/tools.guides.none` | No guides | Aucun repère | Editor: tools |
| `editor/tools/tools.guides.lock` | Lock | Verrouiller | [Editor: edit/guides](shots/fr/editor-edit-guides.webp) |
| `editor/tools/tools.guides.lock.menu` | Lock guides | Verrouiller les repères | Editor: tools |
| `editor/tools/tools.guides.unlock.menu` | Unlock guides | Déverrouiller les repères | Editor: tools |
| `editor/tools/tools.guides.color` | Guide Color | Couleur des repères | [Editor: edit/guides](shots/fr/editor-edit-guides.webp) |
| `editor/tools/tools.guides.reselect` | Reselect guide | Resélectionner le repère | Editor: tools |
| `editor/tools/tools.guides.delete` | Delete guide | Supprimer le repère | Editor: tools |
| `editor/tools/tools.canvas.title` | Canvas Size | Taille du canevas | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.canvas.remove` | Remove | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.canvas.remove.name` | Remove canvas | Supprimer le canevas | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.canvas.remove.none` | No canvas to remove | Aucun canevas à supprimer | Editor: tools |
| `editor/tools/tools.canvas.resize` | Resize | Redimensionner | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.canvas.resize.name` | Resize canvas | Redimensionner le canevas | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.paste.title` | Pasted image | Image collée | Editor: tools |
| `editor/tools/tools.paste.compress` | Resize & Compress | Redimensionner et compresser | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/tools/tools.paste.fit` | Fit | Ajuster | [Editor: batch/resize](shots/fr/editor-batch-resize.webp) |
| `editor/tools/tools.paste.fill` | Fill | Remplir | Editor: tools |
| `editor/tools/tools.paste.newImage` | New image | Nouvelle image | Editor: tools |
| `editor/tools/tools.paste.delete` | Delete | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/tools/tools.paste.place` | Place | Placer | Editor: tools |
| `editor/tools/tools.crop.title` | Crop | Recadrer | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.crop.ratio` | Ratio | Proportions | [Editor: edit/crop](shots/fr/editor-edit-crop.webp) |
| `editor/tools/tools.crop.free` | Free | Libre | [Editor: edit/crop](shots/fr/editor-edit-crop.webp) |
| `editor/tools/tools.crop.apply` | Apply Crop | Appliquer le recadrage | [Editor: edit/crop](shots/fr/editor-edit-crop.webp) |
| `editor/tools/tools.crop.dragFirst` | Drag a crop box first | Tracez d'abord un cadre | Editor: tools |
| `editor/tools/tools.transform.title` | Transform | Transformer | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.transform.flipH` | Flip H | Retourner H | [Editor: edit/transform](shots/fr/editor-edit-transform.webp) |
| `editor/tools/tools.transform.flipH.title` | Flip horizontal | Retourner horizontalement | [Editor: edit/transform](shots/fr/editor-edit-transform.webp) |
| `editor/tools/tools.transform.flipV` | Flip V | Retourner V | [Editor: edit/transform](shots/fr/editor-edit-transform.webp) |
| `editor/tools/tools.transform.flipV.title` | Flip vertical | Retourner verticalement | [Editor: edit/transform](shots/fr/editor-edit-transform.webp) |
| `editor/tools/tools.transform.cw` | Rotate 90° | Pivoter 90° | [Editor: edit/transform](shots/fr/editor-edit-transform.webp) |
| `editor/tools/tools.transform.cw.title` | Rotate 90° clockwise | Pivoter de 90° dans le sens horaire | [Editor: edit/transform](shots/fr/editor-edit-transform.webp) |
| `editor/tools/tools.transform.ccw` | Rotate −90° | Pivoter −90° | [Editor: edit/transform](shots/fr/editor-edit-transform.webp) |
| `editor/tools/tools.eyedropper.title` | Color Picker | Pipette | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/tools/tools.eyedropper.start` | Activate Eyedropper | Activer la pipette | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/tools/tools.eyedropper.stop` | Stop picking | Arrêter la pipette | Editor: tools |
| `editor/tools/tools.eyedropper.picking` | Click image to pick | Cliquez sur l'image | [Editor: edit/color-picker](shots/fr/editor-edit-color-picker.webp) |
| `editor/tools/tools.eyedropper.usedFor` | brush & text color | couleur du pinceau et du texte | Editor: tools |
| `editor/tools/tools.eyedropper.recent` | Recent Colors | Couleurs récentes | Editor: tools |
| `editor/tools/tools.eyedropper.clear` | Clear | Effacer | [Editor: edit/guides](shots/fr/editor-edit-guides.webp) |
| `editor/tools/tools.eyedropper.reapply` | Re-apply this color | Reprendre cette couleur | Editor: tools |
| `editor/tools/tools.eyedropper.forget` | Forget this color | Oublier cette couleur | Editor: tools |
| `editor/tools/tools.object.square` | Square | Carré | Editor: tools |
| `editor/tools/tools.object.circle` | Circle | Cercle | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.object.line` | Line | Ligne | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.object.handDrawn` | Hand-drawn | Main levée | Editor: tools |
| `editor/tools/tools.object.arrow` | Arrow | Flèche | Editor: tools |
| `editor/tools/tools.object.pin` | Pin | Repère | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/tools/tools.object.pen` | Pen | Plume | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/tools/tools.object.penPath` | Pen Path | Tracé à la plume | Editor: tools |
| `editor/tools/tools.object.shape` | Shape | Forme | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/tools/tools.perspective.blocked.hidden` | The layer is hidden | Le calque est masqué | Editor: tools |
| `editor/tools/tools.perspective.blocked.empty` | Nothing on this layer | Rien sur ce calque | Editor: tools |
| `editor/text/savings.same` | same size | même poids | Editor: text, shapes and pins |
| `editor/text/selectObjects.title` | Select objects | Sélectionner des objets | [Editor: create/select-objects](shots/fr/editor-create-select-objects.webp) |
| `editor/text/panelAction.working` | Working… | En cours… | Editor: text, shapes and pins |
| `editor/text/panelAction.noImage` | No image | Aucune image | Editor: text, shapes and pins |
| `editor/text/textTool.mode.text` | Text | Texte | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.mode.background` | Background | Arrière-plan | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/text/textTool.mode.ocr` | OCR | OCR | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.mode.stamps` | Stamps | Tampons | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.color` | Text Color | Couleur du texte | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.fontSize` | Font Size | Taille du texte | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.fontFamily` | Font Family | Police | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.fontWeight` | Font Weight | Graisse | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.fontWeight.normal` | Normal | Normal | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.fontWeight.bold` | Bold | Gras | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.bg` | Background | Arrière-plan | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/text/textTool.bg.style` | Style | Style | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.bg.none` | None | Aucun | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/text/textTool.bg.rect` | Text BG | Cadre | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.bg.bubble` | Bubble | Bulle | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.bg.color` | Background Color | Couleur d'arrière-plan | Editor: text, shapes and pins |
| `editor/text/textTool.bg.padding` | Padding | Marge interne | Editor: text, shapes and pins |
| `editor/text/textTool.bg.tail` | Tail Direction | Direction de la pointe | Editor: text, shapes and pins |
| `editor/text/textTool.bg.opacity` | Opacity | Opacité | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/text/textTool.bg.opacity.name` | Background opacity | Opacité de l'arrière-plan | Editor: text, shapes and pins |
| `editor/text/textTool.border` | Border | Bordure | Editor: text, shapes and pins |
| `editor/text/textTool.border.color` | Border Color | Couleur de la bordure | Editor: text, shapes and pins |
| `editor/text/textTool.border.opacity` | Border Opacity | Opacité de la bordure | Editor: text, shapes and pins |
| `editor/text/textTool.stroke` | Stroke | Trait | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/text/textTool.stroke.off` | Off | Non | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/text/textTool.stroke.width` | Stroke Width | Épaisseur du trait | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.stroke.color` | Stroke Color | Couleur du trait | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.stroke.opacity` | Stroke Opacity | Opacité du trait | Editor: text, shapes and pins |
| `editor/text/textTool.shadow` | Drop Shadow | Ombre portée | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.shadow.from` | Cast From | Projetée par | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.shadow.off` | Off | Non | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/text/textTool.shadow.box` | Box | Cadre | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.shadow.text` | Text | Texte | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.shadow.both` | Both | Les deux | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.shadow.color` | Shadow Color | Couleur de l'ombre | Editor: text, shapes and pins |
| `editor/text/textTool.shadow.opacity` | Shadow Opacity | Opacité de l'ombre | Editor: text, shapes and pins |
| `editor/text/textTool.shadow.offsetX` | Offset X | Décalage X | Editor: text, shapes and pins |
| `editor/text/textTool.shadow.offsetY` | Offset Y | Décalage Y | Editor: text, shapes and pins |
| `editor/text/textTool.shadow.blur` | Blur | Flou | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/textTool.ocr.extract` | Extract Text | Extraire le texte | [Editor: create/ocr](shots/fr/editor-create-ocr.webp) |
| `editor/text/textTool.ocr.result` | Extracted text | Texte extrait | Editor: text, shapes and pins |
| `editor/text/textTool.ocr.copy` | Copy | Copier | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/text/textTool.ocr.copied` | Copied | Copié | Editor: text, shapes and pins |
| `editor/text/textTool.ocr.copied.said` | Copied to clipboard | Copié dans le presse-papiers | Editor: text, shapes and pins |
| `editor/text/textTool.inBox` | Text in Box | Texte dans le cadre | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/textTool.inBox.topLeft` | Top left | En haut à gauche | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.topCenter` | Top center | En haut au centre | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.topRight` | Top right | En haut à droite | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.middleLeft` | Middle left | Au milieu à gauche | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.center` | Center | Au centre | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.middleRight` | Middle right | Au milieu à droite | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.bottomLeft` | Bottom left | En bas à gauche | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.bottomCenter` | Bottom center | En bas au centre | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.inBox.bottomRight` | Bottom right | En bas à droite | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/textTool.placement` | Placement | Position | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/aiTool.eraser` | Eraser | Gomme | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/aiTool.eraser.size` | Eraser Size | Taille de la gomme | [Editor: create/eraser](shots/fr/editor-create-eraser.webp) |
| `editor/text/aiTool.opacity` | Opacity | Opacité | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/text/aiTool.hardness` | Hardness | Dureté | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/text/aiTool.brushSize` | Brush Size | Taille du pinceau | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/text/aiTool.magic` | Magic Eraser | Gomme magique | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/aiTool.magic.soon` | Coming Soon | Bientôt disponible | Editor: text, shapes and pins |
| `editor/text/aiTool.title` | AI | IA | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/aiTool.removeBackground` | Remove Background | Supprimer l'arrière-plan | [Editor: enhance/ai](shots/fr/editor-enhance-ai.webp) |
| `editor/text/aiTool.removeObject` | Remove Object | Supprimer un objet | [Editor: enhance/ai](shots/fr/editor-enhance-ai.webp) |
| `editor/text/aiTool.removeObject.title` | Remove an object (Pro) | Supprimer un objet (Pro) | [Editor: enhance/ai](shots/fr/editor-enhance-ai.webp) |
| `editor/text/aiTool.retry` | Try again | Réessayer | Editor: text, shapes and pins |
| `editor/text/aiTool.mask` | Remove Object mask | Masque de Supprimer un objet | Editor: text, shapes and pins |
| `editor/text/aiTool.mask.undo` | Undo Stroke | Annuler le trait | Editor: text, shapes and pins |
| `editor/text/aiTool.mask.clear` | Clear Mask | Effacer le masque | Editor: text, shapes and pins |
| `editor/text/aiTool.mask.clear.title` | Clear the whole mask | Effacer tout le masque | Editor: text, shapes and pins |
| `editor/text/aiTool.mask.hide` | Hide Mask | Cacher le masque | Editor: text, shapes and pins |
| `editor/text/aiTool.mask.cancel` | Cancel | Annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/adjustments.title` | Adjustments | Réglages | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/adjustments.brightness` | Brightness | Luminosité | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.contrast` | Contrast | Contraste | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.saturation` | Saturation | Saturation | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.shadows` | Shadows | Ombres | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.highlights` | Highlights | Hautes lumières | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.blur` | Blur | Flou | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.sharpen` | Sharpen | Netteté | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.reset` | Reset | Réinitialiser | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.auto` | Auto | Auto | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/adjustments.menu.reset` | Reset adjustments | Réinitialiser les réglages | Editor: text, shapes and pins |
| `editor/text/adjustments.menu.nothing` | Nothing to reset | Rien à réinitialiser | Editor: text, shapes and pins |
| `editor/text/levels.title` | Levels | Niveaux | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/levels.black` | Black point | Point noir | [Editor: enhance/levels](shots/fr/editor-enhance-levels.webp) |
| `editor/text/levels.midtones` | Midtones | Tons moyens | [Editor: enhance/levels](shots/fr/editor-enhance-levels.webp) |
| `editor/text/levels.white` | White point | Point blanc | [Editor: enhance/levels](shots/fr/editor-enhance-levels.webp) |
| `editor/text/levels.reset` | Reset | Réinitialiser | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/levels.apply` | Apply | Appliquer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/levels.menu.apply` | Apply levels | Appliquer les niveaux | Editor: text, shapes and pins |
| `editor/text/levels.menu.reset` | Reset levels | Réinitialiser les niveaux | Editor: text, shapes and pins |
| `editor/text/levels.menu.unchanged` | Levels are unchanged | Les niveaux n'ont pas changé | Editor: text, shapes and pins |
| `editor/text/presets.title` | Presets | Préréglages | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/presets.enhance` | Enhance | Améliorer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/presets.vivid` | Vivid | Vif | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/presets.fade` | Fade | Délavé | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/presets.dark` | Dark | Sombre | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/presets.warm` | Warm | Chaud | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/presets.cool` | Cool | Froid | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/presets.mono` | Mono | Mono | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/presets.noir` | Noir | Noir | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/presets.airy` | Airy | Aérien | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/presets.moody` | Moody | Intense | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/presets.recover` | Recover | Récupérer | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/presets.lift` | Lift | Déboucher | [Editor: enhance/presets](shots/fr/editor-enhance-presets.webp) |
| `editor/text/resize.title` | Resize & Compress | Redimensionner et compresser | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.scale` | Scale | Échelle | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.quality` | Quality | Qualité | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.resampling` | Resampling | Rééchantillonnage | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.method` | Method | Méthode | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.method.nearest` | Nearest | Au plus proche | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.format` | Format preview | Aperçu du format | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.weight` | Image weight | Poids de l'image | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.upload` | Than upload | Que l'import | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.quick.resize` | Resize Image | Redimensionner l'image | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.quick.compress` | Compress Image | Compresser l'image | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.apply` | Apply | Appliquer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/resize.apply.resize` | Apply Resize | Appliquer la taille | Editor: text, shapes and pins |
| `editor/text/resize.apply.compression` | Apply Compression | Appliquer la compression | Editor: text, shapes and pins |
| `editor/text/batch.groups` | Which photos | Quelles photos | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/text/batch.main` | Main | Principal | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/text/batch.exceptions` | Exceptions | Exceptions | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/text/batch.opacity` | Opacity | Opacité | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/text/batch.margin` | Margin | Marge | [Editor: batch/logo](shots/fr/editor-batch-logo.webp) |
| `editor/text/batch.placement` | Placement | Position | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/batch.width.keep` | Keep | Garder | [Editor: batch/crop](shots/fr/editor-batch-crop.webp) |
| `editor/text/batch.note.svg` | SVG — kept as a vector | SVG — reste vectoriel | Editor: text, shapes and pins |
| `editor/text/batch.note.failed` | failed | échec | Editor: text, shapes and pins |
| `editor/text/batch.preview` | Preview | Aperçu | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/text/batch.preview.names` | Proposed names | Noms proposés | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/text/batch.preview.becomes` | becomes | devient | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/text/batch.preview.fewer` | Show fewer | Afficher moins | Editor: text, shapes and pins |
| `editor/text/batch.logo.title` | Logo | Logo | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/text/batch.logo.pick` | Pick a logo image | Choisir l'image du logo | [Editor: batch/logo](shots/fr/editor-batch-logo.webp) |
| `editor/text/batch.logo.alt` | logo preview | aperçu du logo | Editor: text, shapes and pins |
| `editor/text/batch.logo.replace` | Replace | Remplacer | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/text/batch.logo.remove` | Remove logo | Retirer le logo | Editor: text, shapes and pins |
| `editor/text/batch.logo.size` | Logo size | Taille du logo | [Editor: batch/logo](shots/fr/editor-batch-logo.webp) |
| `editor/text/batch.logo.applyAll` | Apply Logo to All Images | Appliquer le logo à toutes les images | [Editor: batch/logo](shots/fr/editor-batch-logo.webp) |
| `editor/text/batch.text.title` | Text | Texte | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/batch.text.field` | Overlay text | Texte à ajouter | [Editor: batch/text](shots/fr/editor-batch-text.webp) |
| `editor/text/batch.text.placeholder` | Enter overlay text… | Tapez le texte à ajouter… | [Editor: batch/text](shots/fr/editor-batch-text.webp) |
| `editor/text/batch.text.fontSize` | Font size | Taille du texte | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/batch.text.fontFamily` | Font Family | Police | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/batch.text.fontFamily.name` | Font family | Police | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/batch.text.fontFamily.default` | Default | Par défaut | Editor: text, shapes and pins |
| `editor/text/batch.text.fontWeight` | Font weight | Graisse | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/batch.text.fontWeight.normal` | Normal | Normal | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/batch.text.fontWeight.bold` | Bold | Gras | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/batch.text.color` | Color | Couleur | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/text/batch.text.bg` | Background | Arrière-plan | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/text/batch.text.bg.box` | Box | Cadre | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/batch.text.bg.none` | None | Aucun | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/text/batch.text.bg.background` | Background | Arrière-plan | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/text/batch.text.bg.color` | Background Color | Couleur d'arrière-plan | Editor: text, shapes and pins |
| `editor/text/batch.text.bg.padding` | Padding | Marge interne | Editor: text, shapes and pins |
| `editor/text/batch.text.applyAll` | Apply Text to All Images | Appliquer le texte à toutes les images | [Editor: batch/text](shots/fr/editor-batch-text.webp) |
| `editor/text/batch.crop.title` | Crop | Recadrer | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/text/batch.crop.ratio` | Ratio | Proportions | [Editor: edit/crop](shots/fr/editor-edit-crop.webp) |
| `editor/text/batch.crop.output` | Output width | Largeur finale | [Editor: batch/crop](shots/fr/editor-batch-crop.webp) |
| `editor/text/batch.crop.width` | Width | Largeur | [Editor: batch/crop](shots/fr/editor-batch-crop.webp) |
| `editor/text/batch.crop.anchor` | Keep | Garder | [Editor: batch/crop](shots/fr/editor-batch-crop.webp) |
| `editor/text/batch.crop.framed.reset` | Reset this frame | Réinitialiser ce cadre | Editor: text, shapes and pins |
| `editor/text/batch.resize.title` | Resize & Compress | Redimensionner et compresser | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/batch.resize.fit` | Fit | Ajuster | [Editor: batch/resize](shots/fr/editor-batch-resize.webp) |
| `editor/text/batch.resize.fit.width` | Width | Largeur | [Editor: batch/crop](shots/fr/editor-batch-crop.webp) |
| `editor/text/batch.resize.fit.long` | Long edge | Grand côté | [Editor: batch/resize](shots/fr/editor-batch-resize.webp) |
| `editor/text/batch.resize.size` | Size | Taille | [Editor: create/emoji](shots/fr/editor-create-emoji.webp) |
| `editor/text/batch.resize.size.name` | Output size | Taille finale | [Editor: batch/resize](shots/fr/editor-batch-resize.webp) |
| `editor/text/batch.resize.format` | Format | Format | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/text/batch.resize.format.keep` | Keep | Idem | [Editor: batch/resize](shots/fr/editor-batch-resize.webp) |
| `editor/text/batch.resize.quality` | Quality | Qualité | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/batch.resize.under` | Under (KB, optional) | Moins de (Ko, facultatif) | [Editor: batch/resize](shots/fr/editor-batch-resize.webp) |
| `editor/text/batch.resize.under.none` | No target | Aucun | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/text/batch.resize.look.same` | same size | même taille | Editor: text, shapes and pins |
| `editor/text/batch.resize.stop` | Stop after this photo | Arrêter après cette photo | Editor: text, shapes and pins |
| `editor/text/batch.resize.results` | Resize results | Résultats du redimensionnement | Editor: text, shapes and pins |
| `editor/text/batch.resize.row.resized` | resized | redimensionnée | Editor: text, shapes and pins |
| `editor/text/batch.resize.row.skipped` | skipped | ignorée | Editor: text, shapes and pins |
| `editor/text/batch.resize.row.failed` | failed | échec | Editor: text, shapes and pins |
| `editor/text/batch.redact.title` | Redact | Caviarder | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/text/batch.redact.style` | Style | Style | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/text/batch.redact.style.pixelate` | Pixelate | Pixelisé | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/text/batch.redact.style.blur` | Blur | Flou | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/text/batch.redact.style.solid` | Solid | Uni | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/text/batch.redact.blockSize` | Block Size | Taille des blocs | [Editor: batch/redact](shots/fr/editor-batch-redact.webp) |
| `editor/text/batch.redact.blurStrength` | Blur Strength | Intensité du flou | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/text/batch.redact.position` | Position | Position | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/batch.redact.where.relative` | Same spot | Même endroit | [Editor: batch/redact](shots/fr/editor-batch-redact.webp) |
| `editor/text/batch.redact.where.anchored` | Pinned to a corner | Fixée à un coin | [Editor: batch/redact](shots/fr/editor-batch-redact.webp) |
| `editor/text/batch.redact.corner` | Corner | Coin | Editor: text, shapes and pins |
| `editor/text/batch.redact.corner.topLeft` | Top left | En haut à gauche | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/batch.redact.corner.top` | Top | En haut | Editor: text, shapes and pins |
| `editor/text/batch.redact.corner.topRight` | Top right | En haut à droite | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/batch.redact.corner.left` | Left | À gauche | Editor: text, shapes and pins |
| `editor/text/batch.redact.corner.center` | Center | Au centre | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/batch.redact.corner.right` | Right | À droite | Editor: text, shapes and pins |
| `editor/text/batch.redact.corner.bottomLeft` | Bottom left | En bas à gauche | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/batch.redact.corner.bottom` | Bottom | En bas | Editor: text, shapes and pins |
| `editor/text/batch.redact.corner.bottomRight` | Bottom right | En bas à droite | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/text/batch.redact.boxes.clear` | Clear boxes | Effacer les zones | Editor: text, shapes and pins |
| `editor/text/batch.redact.results` | Redact results | Résultats du caviardage | Editor: text, shapes and pins |
| `editor/text/batch.redact.row.redacted` | redacted | caviardée | Editor: text, shapes and pins |
| `editor/text/batch.redact.row.skipped` | skipped | ignorée | Editor: text, shapes and pins |
| `editor/text/batch.redact.row.failed` | failed | échec | Editor: text, shapes and pins |
| `editor/text/batch.redact.note.noBoxes` | no boxes for this group | aucune zone pour ce groupe | Editor: text, shapes and pins |
| `editor/text/batch.redact.note.noLayer` | no photo layer | aucun calque photo | Editor: text, shapes and pins |
| `editor/text/batch.strip.title` | Strip info | Supprimer les infos | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/text/batch.strip.choice` | Camera info | Infos de prise de vue | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/text/batch.strip.choice.location` | Remove location | Supprimer le lieu | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/text/batch.strip.choice.all` | Remove all | Tout supprimer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/text/batch.strip.choice.keep` | Leave as is | Ne rien changer | [Editor: batch/stripinfo](shots/fr/editor-batch-stripinfo.webp) |
| `editor/text/batch.strip.confirm.title` | Remove camera info? | Supprimer les infos de prise de vue ? | Editor: text, shapes and pins |
| `editor/text/batch.strip.confirm.yes` | Remove | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/text/batch.strip.results` | Strip info results | Résultats de la suppression des infos | Editor: text, shapes and pins |
| `editor/text/batch.strip.row.stripped` | removed | nettoyée | Editor: text, shapes and pins |
| `editor/text/batch.strip.row.clean` | nothing to remove | rien à supprimer | Editor: text, shapes and pins |
| `editor/text/batch.strip.row.skipped` | skipped | ignorée | Editor: text, shapes and pins |
| `editor/text/batch.strip.row.failed` | failed | échec | Editor: text, shapes and pins |
| `editor/text/batch.strip.note.keep` | left as is | inchangée | Editor: text, shapes and pins |
| `editor/text/batch.strip.note.svg` | SVG — no camera info | SVG — aucune info de prise de vue | Editor: text, shapes and pins |
| `editor/text/batch.rename.title` | Rename | Renommer | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/text/batch.rename.pattern` | Name pattern | Modèle de nom | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/text/batch.rename.start` | Start # | Premier nº | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/text/batch.rename.pad` | Pad digits | Nombre de chiffres | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/text/batch.rename.findReplace` | Find & Replace | Rechercher et remplacer | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/text/batch.rename.findReplace.off` | Off | Non | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/text/batch.rename.findReplace.nothing` | nothing | rien | Editor: text, shapes and pins |
| `editor/text/batch.rename.find` | Find | Rechercher | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/text/batch.rename.replace` | Replace | Remplacer | [Editor: batch/rename](shots/fr/editor-batch-rename.webp) |
| `editor/text/batch.rename.reading` | Reading dates and names… | Lecture des dates et des noms… | Editor: text, shapes and pins |
| `editor/text/batch.aiRename.title` | AI Rename | Renommer par IA | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/text/batch.aiRename.local` | Local | Local | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/text/nameToken.name` | the current name | le nom actuel | Editor: text, shapes and pins |
| `editor/text/nameToken.n` | sequence number | numéro d'ordre | Editor: text, shapes and pins |
| `editor/text/nameToken.width` | width in pixels | largeur en pixels | Editor: text, shapes and pins |
| `editor/text/nameToken.height` | height in pixels | hauteur en pixels | Editor: text, shapes and pins |
| `editor/text/nameToken.color` | dominant color | couleur dominante | Editor: text, shapes and pins |
| `editor/text/nameToken.contrast` | flat / punchy | flat (faible) / punchy (fort) | Editor: text, shapes and pins |
| `editor/canvas/canvas.command.undo` | Undo | Annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.command.redo` | Redo | Rétablir | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.command.zoomIn` | Zoom in | Zoom avant | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.command.zoomOut` | Zoom out | Zoom arrière | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.review.title` | Review | Vérifier | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.review.closePanel` | Close Review | Fermer Vérifier | Editor: canvas |
| `editor/canvas/canvas.review.section.history` | History | Historique | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/canvas/canvas.review.section.layers` | Layers | Calques | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/canvas/canvas.review.section.reselect` | Reselect | Resélectionner | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/canvas/canvas.review.section.histogram` | Histogram | Histogramme | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.review.section.combine` | Combine | Combiner | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/canvas/canvas.review.add` | Add section | Ajouter une section | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/canvas/canvas.review.picker.title` | Choose a section | Choisir une section | Editor: canvas |
| `editor/canvas/canvas.review.picker.cancel` | Cancel adding a section | Annuler l'ajout d'une section | Editor: canvas |
| `editor/canvas/canvas.history.empty` | No history yet | Aucun historique | Editor: canvas |
| `editor/canvas/canvas.history.delete` | Delete entry | Supprimer l'entrée | Editor: canvas |
| `editor/canvas/canvas.history.current` | Current state | État actuel | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/canvas/canvas.branches.title` | Time Machine | Voyage dans le temps | Editor: canvas |
| `editor/canvas/canvas.branches.drops.title` | Take this branch? | Aller à cette branche ? | Editor: canvas |
| `editor/canvas/canvas.branches.drops.take` | Take it | Y aller | Editor: canvas |
| `editor/canvas/canvas.branches.drops.cancel` | Cancel | Annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.layers.openTool` | Open the Layers tool | Ouvrir l'outil Calques | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/canvas/canvas.layers.add` | Add layer | Ajouter un calque | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/canvas/canvas.layers.add.checking` | Checking your plan… | Vérification de votre forfait… | Editor: canvas |
| `editor/canvas/canvas.layers.flatten` | Flatten all layers | Aplatir tous les calques | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/canvas/canvas.layers.locked` | Log in to unlock layers | Connectez-vous pour débloquer les calques | Editor: canvas |
| `editor/canvas/canvas.layers.list` | Layers | Calques | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/canvas/canvas.layers.summary.empty` | no shapes or text | ni forme ni texte | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/canvas/canvas.reselect.pick` | Select objects | Sélectionner des objets | [Editor: create/select-objects](shots/fr/editor-create-select-objects.webp) |
| `editor/canvas/canvas.histogram.empty` | No image to analyze | Aucune image à analyser | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.histogram.channels` | Histogram channels | Canaux de l'histogramme | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.histogram.luma` | Luma | Luminance | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.combine.title` | Combine | Combiner | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/canvas/canvas.combine.new` | New selection | Nouvelle sélection | Editor: canvas |
| `editor/canvas/canvas.combine.newShort` | New | Nouvelle | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.combine.add` | Add | Ajouter | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/canvas/canvas.combine.subtract` | Subtract | Soustraire | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.combine.intersect` | Intersect | Intersection | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.combine.mode` | Combine mode | Mode de combinaison | Editor: canvas |
| `editor/canvas/canvas.combine.nothing` | Nothing selected | Rien de sélectionné | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.step.current` | Current State | État actuel | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/canvas/canvas.step.addArrow` | Add Arrow | Ajout de flèche | Editor: canvas |
| `editor/canvas/canvas.step.addLayer` | Add Layer | Ajout de calque | Editor: canvas |
| `editor/canvas/canvas.step.addMask` | Add Mask | Ajout de masque | Editor: canvas |
| `editor/canvas/canvas.step.addPenPath` | Add Pen Path | Ajout de tracé | Editor: canvas |
| `editor/canvas/canvas.step.addPin` | Add Pin | Ajout de repère numéroté | Editor: canvas |
| `editor/canvas/canvas.step.addSelection` | Add Selection | Ajout à la sélection | Editor: canvas |
| `editor/canvas/canvas.step.addShape` | Add Shape | Ajout de forme | Editor: canvas |
| `editor/canvas/canvas.step.addText` | Add Text | Ajout de texte | Editor: canvas |
| `editor/canvas/canvas.step.adjustments` | Adjustments | Réglages | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.step.align` | Align | Alignement | Editor: canvas |
| `editor/canvas/canvas.step.applyColorOverlay` | Apply Color Overlay | Application de la superposition | Editor: canvas |
| `editor/canvas/canvas.step.applyMask` | Apply Mask | Application du masque | Editor: canvas |
| `editor/canvas/canvas.step.blur` | Blur | Flou | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.brightness` | Brightness | Luminosité | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.canvasBorder` | Canvas Border | Bordure du canevas | [Editor: settings/canvas](shots/fr/editor-settings-canvas.webp) |
| `editor/canvas/canvas.step.canvasSize` | Canvas Size | Taille du canevas | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/canvas/canvas.step.colorOverlay` | Color Overlay | Superposition de couleur | [Editor: edit/resize-layer](shots/fr/editor-edit-resize-layer.webp) |
| `editor/canvas/canvas.step.colorRange` | Color Range | Plage de couleurs | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.step.compress` | Compress | Compression | Editor: canvas |
| `editor/canvas/canvas.step.contrast` | Contrast | Contraste | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.crop` | Crop | Recadrage | Editor: canvas |
| `editor/canvas/canvas.step.delete` | Delete | Suppression | Editor: canvas |
| `editor/canvas/canvas.step.deleteLayer` | Delete Layer | Suppression de calque | Editor: canvas |
| `editor/canvas/canvas.step.deletePin` | Delete Pin | Suppression de repère | Editor: canvas |
| `editor/canvas/canvas.step.deleteSelection` | Delete Selection | Suppression de la sélection | Editor: canvas |
| `editor/canvas/canvas.step.deleteShape` | Delete Shape | Suppression de forme | Editor: canvas |
| `editor/canvas/canvas.step.deleteText` | Delete Text | Suppression de texte | Editor: canvas |
| `editor/canvas/canvas.step.deselect` | Deselect | Désélection | Editor: canvas |
| `editor/canvas/canvas.step.distribute` | Distribute | Répartition | Editor: canvas |
| `editor/canvas/canvas.step.duplicate` | Duplicate | Duplication | Editor: canvas |
| `editor/canvas/canvas.step.duplicateLayer` | Duplicate Layer | Duplication de calque | Editor: canvas |
| `editor/canvas/canvas.step.duplicateShape` | Duplicate Shape | Duplication de forme | Editor: canvas |
| `editor/canvas/canvas.step.duplicateText` | Duplicate Text | Duplication de texte | Editor: canvas |
| `editor/canvas/canvas.step.edgeSelect` | Edge Select | Sélection par contours | Editor: canvas |
| `editor/canvas/canvas.step.edit` | Edit | Modification | Editor: canvas |
| `editor/canvas/canvas.step.editPenPath` | Edit Pen Path | Modification de tracé | Editor: canvas |
| `editor/canvas/canvas.step.editShape` | Edit Shape | Modification de forme | Editor: canvas |
| `editor/canvas/canvas.step.editText` | Edit Text | Modification de texte | Editor: canvas |
| `editor/canvas/canvas.step.ellipseMarquee` | Ellipse Marquee | Sélection en ellipse | Editor: canvas |
| `editor/canvas/canvas.step.emoji` | Emoji | Emoji | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/canvas/canvas.step.erase` | Erase | Effacement | Editor: canvas |
| `editor/canvas/canvas.step.fill` | Fill | Remplissage | Editor: canvas |
| `editor/canvas/canvas.step.flatten` | Flatten | Aplatissement | Editor: canvas |
| `editor/canvas/canvas.step.flattenImage` | Flatten Image | Aplatissement de l'image | Editor: canvas |
| `editor/canvas/canvas.step.flipH` | Flip H | Retournement H | Editor: canvas |
| `editor/canvas/canvas.step.flipV` | Flip V | Retournement V | Editor: canvas |
| `editor/canvas/canvas.step.highlights` | Highlights | Hautes lumières | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.intersectSelection` | Intersect Selection | Intersection de sélection | Editor: canvas |
| `editor/canvas/canvas.step.invertMask` | Invert Mask | Inversion du masque | Editor: canvas |
| `editor/canvas/canvas.step.levels` | Levels | Niveaux | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.step.magicWand` | Magic Wand | Baguette magique | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.step.magneticLasso` | Magnetic Lasso | Lasso magnétique | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.step.markChanges` | Mark Changes | Marquage des différences | Editor: canvas |
| `editor/canvas/canvas.step.marquee` | Marquee | Sélection en rectangle | Editor: canvas |
| `editor/canvas/canvas.step.mask` | Mask | Masque | Editor: canvas |
| `editor/canvas/canvas.step.mergeDown` | Merge Down | Fusion vers le bas | Editor: canvas |
| `editor/canvas/canvas.step.move` | Move | Déplacement | Editor: canvas |
| `editor/canvas/canvas.step.moveLayer` | Move Layer | Déplacement de calque | Editor: canvas |
| `editor/canvas/canvas.step.paint` | Paint | Peinture | Editor: canvas |
| `editor/canvas/canvas.step.paste` | Paste | Collage | Editor: canvas |
| `editor/canvas/canvas.step.perspective` | Perspective | Perspective | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/canvas/canvas.step.pixelate` | Pixelate | Pixelisation | Editor: canvas |
| `editor/canvas/canvas.step.place` | Place | Placement | Editor: canvas |
| `editor/canvas/canvas.step.preset` | Preset | Préréglage | Editor: canvas |
| `editor/canvas/canvas.step.quality` | Quality | Qualité | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.step.redact` | Redact | Caviardage | Editor: canvas |
| `editor/canvas/canvas.step.refineSelection` | Refine Selection | Affinage de la sélection | Editor: canvas |
| `editor/canvas/canvas.step.removeBackground` | Remove Background | Suppression de l'arrière-plan | Editor: canvas |
| `editor/canvas/canvas.step.removeColorOverlay` | Remove Color Overlay | Suppression de la superposition | Editor: canvas |
| `editor/canvas/canvas.step.removeMask` | Remove Mask | Suppression du masque | Editor: canvas |
| `editor/canvas/canvas.step.removeObject` | Remove Object | Suppression d'objet | Editor: canvas |
| `editor/canvas/canvas.step.renumberPins` | Renumber Pins | Renumérotation des repères | Editor: canvas |
| `editor/canvas/canvas.step.reorderLayer` | Reorder Layer | Ordre des calques | Editor: canvas |
| `editor/canvas/canvas.step.reorderShape` | Reorder Shape | Ordre des formes | Editor: canvas |
| `editor/canvas/canvas.step.resize` | Resize | Redimensionnement | Editor: canvas |
| `editor/canvas/canvas.step.resizeLayer` | Resize Layer | Redimensionnement de calque | Editor: canvas |
| `editor/canvas/canvas.step.rotateCw` | Rotate 90° CW | Rotation 90° horaire | Editor: canvas |
| `editor/canvas/canvas.step.rotateCcw` | Rotate 90° CCW | Rotation 90° antihoraire | Editor: canvas |
| `editor/canvas/canvas.step.rotateLayer` | Rotate Layer | Rotation de calque | Editor: canvas |
| `editor/canvas/canvas.step.rotateShape` | Rotate Shape | Rotation de forme | Editor: canvas |
| `editor/canvas/canvas.step.saturation` | Saturation | Saturation | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.selectAll` | Select All | Tout sélectionner | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.step.selectionToLayer` | Selection to Layer | Sélection vers calque | Editor: canvas |
| `editor/canvas/canvas.step.selectionToLayerCut` | Selection to Layer (Cut) | Sélection vers calque (coupée) | Editor: canvas |
| `editor/canvas/canvas.step.shadows` | Shadows | Ombres | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.sharpen` | Sharpen | Netteté | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.step.subtractSelection` | Subtract Selection | Soustraction de sélection | Editor: canvas |
| `editor/canvas/canvas.step.text` | Text | Texte | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/canvas/canvas.step.textAlign` | Text Align | Alignement du texte | Editor: canvas |
| `editor/canvas/canvas.step.textBorder` | Text Border | Bordure du texte | Editor: canvas |
| `editor/canvas/canvas.step.textColor` | Text Color | Couleur du texte | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/canvas/canvas.step.textFont` | Text Font | Police du texte | Editor: canvas |
| `editor/canvas/canvas.step.textShadow` | Text Shadow | Ombre du texte | Editor: canvas |
| `editor/canvas/canvas.step.textStroke` | Text Stroke | Trait du texte | Editor: canvas |
| `editor/canvas/canvas.menu.status.brush` | Canvas · paint ready | Canevas · prêt à peindre | Editor: canvas |
| `editor/canvas/canvas.menu.status.penEditing` | Editing path | Modification du tracé | Editor: canvas |
| `editor/canvas/canvas.menu.status.penDrawing` | Path in progress | Tracé en cours | Editor: canvas |
| `editor/canvas/canvas.menu.status.sourceSet` | Source set | Source définie | Editor: canvas |
| `editor/canvas/canvas.menu.status.sourceNotSet` | Source not set | Source non définie | Editor: canvas |
| `editor/canvas/canvas.menu.status.blur` | Canvas · blur ready | Canevas · prêt à flouter | Editor: canvas |
| `editor/canvas/canvas.menu.status.eraser` | Canvas · erase ready | Canevas · prêt à effacer | Editor: canvas |
| `editor/canvas/canvas.menu.status.magicEraser` | Canvas · removal ready | Canevas · prêt à supprimer | Editor: canvas |
| `editor/canvas/canvas.menu.status.ocrOffline` | Online features off | Fonctions en ligne désactivées | Editor: canvas |
| `editor/canvas/canvas.menu.status.ocrChecking` | Checking your plan | Vérification de votre forfait | Editor: canvas |
| `editor/canvas/canvas.menu.status.ocrBusy` | Reading text… | Lecture du texte… | Editor: canvas |
| `editor/canvas/canvas.menu.status.ocrReady` | Ready to read text | Prêt à lire le texte | Editor: canvas |
| `editor/canvas/canvas.menu.status.noEmoji` | No emoji chosen yet | Aucun emoji choisi | Editor: canvas |
| `editor/canvas/canvas.menu.status.nothingSelected` | Nothing selected | Rien de sélectionné | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.menu.status.shape` | Shape under pointer | Forme sous le pointeur | Editor: canvas |
| `editor/canvas/canvas.menu.sampleColor` | Sample color here | Prélever la couleur ici | Editor: canvas |
| `editor/canvas/canvas.menu.resetBrush` | Reset brush settings | Réinitialiser le pinceau | Editor: canvas |
| `editor/canvas/canvas.menu.penFinish` | Finish path | Terminer le tracé | Editor: canvas |
| `editor/canvas/canvas.menu.penClose` | Close path | Fermer le tracé | Editor: canvas |
| `editor/canvas/canvas.menu.penCancelEdit` | Cancel edit | Annuler la modification | Editor: canvas |
| `editor/canvas/canvas.menu.penCancel` | Cancel path | Annuler le tracé | Editor: canvas |
| `editor/canvas/canvas.menu.setSource` | Set clone source here | Définir la source ici | Editor: canvas |
| `editor/canvas/canvas.menu.clearSource` | Clear clone source | Effacer la source | Editor: canvas |
| `editor/canvas/canvas.menu.resetBlur` | Reset blur settings | Réinitialiser le flou | Editor: canvas |
| `editor/canvas/canvas.menu.resetEraser` | Reset eraser settings | Réinitialiser la gomme | Editor: canvas |
| `editor/canvas/canvas.menu.switchToBrush` | Switch to Brush | Passer au pinceau | Editor: canvas |
| `editor/canvas/canvas.menu.resetText` | Reset text style | Réinitialiser le style du texte | Editor: canvas |
| `editor/canvas/canvas.menu.extractText` | Extract Text | Extraire le texte | [Editor: create/ocr](shots/fr/editor-create-ocr.webp) |
| `editor/canvas/canvas.menu.openOcr` | Open OCR settings | Ouvrir les réglages OCR | Editor: canvas |
| `editor/canvas/canvas.menu.resetShape` | Reset fill and stroke | Réinitialiser remplissage et trait | Editor: canvas |
| `editor/canvas/canvas.menu.renumberPins` | Renumber pins | Renuméroter les repères | Editor: canvas |
| `editor/canvas/canvas.menu.openShapes` | Open shape library | Ouvrir la bibliothèque de formes | Editor: canvas |
| `editor/canvas/canvas.menu.chooseEmoji` | Choose emoji | Choisir un emoji | Editor: canvas |
| `editor/canvas/canvas.menu.resetStamp` | Reset stamp | Réinitialiser le tampon | Editor: canvas |
| `editor/canvas/canvas.menu.unknownTool` | tool | outil | Editor: canvas |
| `editor/canvas/canvas.menu.why.twoPoints` | A path needs two points | Un tracé demande deux points | Editor: canvas |
| `editor/canvas/canvas.menu.why.noSource` | No source is set | Aucune source définie | Editor: canvas |
| `editor/canvas/canvas.menu.why.ocrClosed` | Open OCR settings first | Ouvrez d'abord les réglages OCR | Editor: canvas |
| `editor/canvas/canvas.menu.why.ocrBusy` | Reading text… | Lecture du texte… | Editor: canvas |
| `editor/canvas/canvas.menu.why.noGaps` | No gaps to close | Aucun trou à combler | Editor: canvas |
| `editor/canvas/canvas.menu.why.noImage` | No image | Aucune image | Editor: canvas |
| `editor/canvas/canvas.menu.why.nothingSelected` | Nothing selected | Rien de sélectionné | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.menu.shape` | Shape | Forme | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/canvas/canvas.stack.front` | Bring to Front | Mettre au premier plan | Editor: canvas |
| `editor/canvas/canvas.stack.forward` | Bring Forward | Avancer | Editor: canvas |
| `editor/canvas/canvas.stack.backward` | Send Backward | Reculer | Editor: canvas |
| `editor/canvas/canvas.stack.back` | Send to Back | Mettre à l'arrière-plan | Editor: canvas |
| `editor/canvas/canvas.stack.atFront` | Already at the front | Déjà au premier plan | Editor: canvas |
| `editor/canvas/canvas.stack.atBack` | Already at the back | Déjà à l'arrière-plan | Editor: canvas |
| `editor/canvas/canvas.menu.transformObject` | Transform object | Transformer l'objet | Editor: canvas |
| `editor/canvas/canvas.menu.row.color` | Color | Couleur | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/canvas/canvas.menu.row.size` | Size | Taille | [Editor: create/emoji](shots/fr/editor-create-emoji.webp) |
| `editor/canvas/canvas.menu.row.opacity` | Opacity | Opacité | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/canvas/canvas.menu.row.hardness` | Hardness | Dureté | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/canvas/canvas.menu.row.strokeColor` | Stroke color | Couleur du trait | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/canvas/canvas.menu.row.strokeWidth` | Stroke width | Épaisseur | Editor: canvas |
| `editor/canvas/canvas.menu.row.fill` | Fill | Remplissage | Editor: canvas |
| `editor/canvas/canvas.menu.fill.none` | None | Aucun | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/canvas/canvas.menu.fill.solid` | Solid | Uni | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/canvas/canvas.menu.row.fillColor` | Fill color | Remplissage | Editor: canvas |
| `editor/canvas/canvas.menu.row.intensity` | Intensity | Intensité | Editor: canvas |
| `editor/canvas/canvas.menu.row.blockSize` | Block size | Taille des blocs | [Editor: batch/redact](shots/fr/editor-batch-redact.webp) |
| `editor/canvas/canvas.menu.row.effect` | Effect | Effet | Editor: canvas |
| `editor/canvas/canvas.menu.effect.blur` | Blur | Flou | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.menu.effect.pixelate` | Pixelate | Pixelisé | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/canvas/canvas.menu.effect.solid` | Solid | Uni | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/canvas/canvas.menu.row.brushSize` | Brush size | Pinceau | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/canvas/canvas.menu.row.font` | Font | Police | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/canvas/canvas.menu.row.fontSize` | Font size | Taille du texte | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/canvas/canvas.menu.row.textColor` | Text color | Couleur du texte | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/canvas/canvas.menu.row.weight` | Weight | Graisse | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/canvas/canvas.menu.weight.regular` | Regular | Normal | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/canvas/canvas.menu.weight.bold` | Bold | Gras | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/canvas/canvas.menu.row.background` | Background | Arrière-plan | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/canvas/canvas.menu.background.none` | None | Aucun | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/canvas/canvas.menu.background.plate` | Plate | Cadre | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/canvas/canvas.menu.background.bubble` | Bubble | Bulle | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/canvas/canvas.menu.row.shape` | Shape | Forme | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/canvas/canvas.menu.shape.rectangle` | Rectangle | Rectangle | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.menu.shape.arrow` | Arrow | Flèche | Editor: canvas |
| `editor/canvas/canvas.menu.shape.doubleArrow` | Double arrow | Double flèche | Editor: canvas |
| `editor/canvas/canvas.menu.row.stroke` | Stroke | Trait | [Editor: create/shapes](shots/fr/editor-create-shapes.webp) |
| `editor/canvas/canvas.menu.stroke.none` | None | Aucun | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/canvas/canvas.menu.row.width` | Width | Épaisseur | Editor: canvas |
| `editor/canvas/canvas.menu.row.nextLabel` | Next label | Suivant | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/canvas/canvas.menu.row.labels` | Labels | Numérotation | Editor: canvas |
| `editor/canvas/canvas.menu.labels.numbers` | Numbers | Chiffres | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/canvas/canvas.menu.labels.letters` | Letters | Lettres | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/canvas/canvas.menu.labels.roman` | Roman | Romains | [Editor: create/pins](shots/fr/editor-create-pins.webp) |
| `editor/canvas/canvas.menu.row.emoji` | Emoji | Emoji | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/canvas/canvas.menu.emoji.none` | None | Aucun | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/canvas/canvas.menu.row.stamp` | Stamp | Tampon | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/canvas/canvas.menu.stamp.custom` | Custom | Personnalisé | Editor: canvas |
| `editor/canvas/canvas.menu.row.word` | Word | Mot | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/canvas/canvas.menu.word.example` | PAID | PAYÉ | [Editor: create/stamps](shots/fr/editor-create-stamps.webp) |
| `editor/canvas/canvas.menu.precision` | Precision sliders | Curseurs de précision | Editor: canvas |
| `editor/canvas/canvas.menu.precision.on` | On | Oui | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/canvas/canvas.menu.pro` | Pro feature | Fonction Pro | [Editor: enhance/ai](shots/fr/editor-enhance-ai.webp) |
| `editor/canvas/canvas.menu.appWide` | App-wide | Application | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.history` | History | Historique | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/canvas/canvas.menu.zoom` | Zoom | Zoom | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.copy` | Copy to Clipboard | Copier l'image | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.selectObjects` | Select Objects | Sélectionner des objets | [Editor: create/select-objects](shots/fr/editor-create-select-objects.webp) |
| `editor/canvas/canvas.menu.palette` | Command Palette | Palette de commandes | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.more` | More actions | Autres actions | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.copySelection` | Copy Selection | Copier la sélection | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.menu.exportAll` | Export All (ZIP) | Tout exporter (ZIP) | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.eyedropper` | Activate Eyedropper | Activer la pipette | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.flipHorizontal` | Flip Horizontal | Retourner horizontalement | [Editor: edit/transform](shots/fr/editor-edit-transform.webp) |
| `editor/canvas/canvas.menu.transformLayer` | Transform Layer | Transformer le calque | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.deleteImage` | Delete image… | Supprimer l'image… | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.menu.deleteImage.plain` | Delete image | Supprimer l'image | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/canvas/canvas.shape.bar` | Shape actions | Actions sur la forme | Editor: canvas |
| `editor/canvas/canvas.shape.apply` | Apply | Appliquer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.shape.apply.title` | Apply (Enter) | Appliquer (Entrée) | Editor: canvas |
| `editor/canvas/canvas.shape.cancel` | Cancel | Annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.shape.cancel.title` | Cancel (Esc) | Annuler (Échap) | Editor: canvas |
| `editor/canvas/canvas.shape.duplicate` | Duplicate | Dupliquer | Editor: canvas |
| `editor/canvas/canvas.shape.duplicate.on` | Stop duplicating | Arrêter de dupliquer | Editor: canvas |
| `editor/canvas/canvas.shape.connect` | Connect | Relier | Editor: canvas |
| `editor/canvas/canvas.shape.connect.on` | Stop connecting | Arrêter de relier | Editor: canvas |
| `editor/canvas/canvas.shape.disconnect` | Disconnect | Délier | Editor: canvas |
| `editor/canvas/canvas.shape.disconnect.on` | Stop disconnecting | Arrêter de délier | Editor: canvas |
| `editor/canvas/canvas.objects.bar` | Selected objects | Objets sélectionnés | Editor: canvas |
| `editor/canvas/canvas.objects.align` | Align | Aligner | Editor: canvas |
| `editor/canvas/canvas.objects.distribute` | Distribute | Répartir | Editor: canvas |
| `editor/canvas/canvas.objects.duplicate` | Duplicate | Dupliquer | Editor: canvas |
| `editor/canvas/canvas.objects.delete` | Delete | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.objects.align.left` | Align left | Aligner à gauche | Editor: canvas |
| `editor/canvas/canvas.objects.align.centerH` | Align centers | Aligner au centre | Editor: canvas |
| `editor/canvas/canvas.objects.align.right` | Align right | Aligner à droite | Editor: canvas |
| `editor/canvas/canvas.objects.align.top` | Align top | Aligner en haut | Editor: canvas |
| `editor/canvas/canvas.objects.align.middleV` | Align middles | Aligner au milieu | Editor: canvas |
| `editor/canvas/canvas.objects.align.bottom` | Align bottom | Aligner en bas | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.left` | left | à gauche | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.centerH` | centers | au centre | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.right` | right | à droite | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.top` | top | en haut | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.middleV` | middles | au milieu | Editor: canvas |
| `editor/canvas/canvas.objects.alignShort.bottom` | bottom | en bas | Editor: canvas |
| `editor/canvas/canvas.objects.distribute.h.title` | Distribute horizontally | Répartir horizontalement | Editor: canvas |
| `editor/canvas/canvas.objects.distribute.h` | Horizontally | Horizontalement | Editor: canvas |
| `editor/canvas/canvas.objects.distribute.v.title` | Distribute vertically | Répartir verticalement | Editor: canvas |
| `editor/canvas/canvas.objects.distribute.v` | Vertically | Verticalement | Editor: canvas |
| `editor/canvas/canvas.objects.toCanvas` | to the canvas | sur le canevas | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.text.box` | Text | Texte | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/canvas/canvas.text.placeholder` | Type text… | Tapez du texte… | Editor: canvas |
| `editor/canvas/canvas.callout.label` | Callout label | Étiquette de la légende | Editor: canvas |
| `editor/canvas/canvas.callout.placeholder` | Label, then Enter | Étiquette, puis Entrée | Editor: canvas |
| `editor/canvas/canvas.paste.bar` | Pasted image actions | Actions sur l'image collée | Editor: canvas |
| `editor/canvas/canvas.paste.compress` | Resize & Compress | Redimensionner et compresser | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.paste.fit` | Fit | Ajuster | [Editor: batch/resize](shots/fr/editor-batch-resize.webp) |
| `editor/canvas/canvas.paste.fill` | Fill | Remplir | Editor: canvas |
| `editor/canvas/canvas.paste.newImage` | New image | Nouvelle image | Editor: canvas |
| `editor/canvas/canvas.paste.delete` | Delete | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/canvas/canvas.paste.place` | Place | Placer | Editor: canvas |
| `editor/canvas/canvas.perspective.bar` | Perspective actions | Actions de perspective | [Editor: edit/distort](shots/fr/editor-edit-distort.webp) |
| `editor/canvas/canvas.perspective.apply` | Apply | Appliquer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.perspective.reset` | Reset | Réinitialiser | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/canvas/canvas.perspective.cancel` | Cancel | Annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.perspective.text` | Text | Texte | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/canvas/canvas.perspective.layer` | Layer | Calque | [Editor: edit/distort](shots/fr/editor-edit-distort.webp) |
| `editor/canvas/canvas.compare.original` | Original | Originale | Editor: canvas |
| `editor/canvas/canvas.compare.edited` | Edited | Modifiée | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/canvas/canvas.compare.unavailable` | Original unavailable | Originale indisponible | Editor: canvas |
| `editor/canvas/canvas.compare.bar` | Compare | Comparer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/canvas/canvas.compare.view` | View | Affichage | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/canvas/canvas.compare.view.overlay` | Overlay | Superposition | Editor: canvas |
| `editor/canvas/canvas.compare.view.side` | Side by side | Côte à côte | Editor: canvas |
| `editor/canvas/canvas.compare.view.blink` | Blink | Alternance | Editor: canvas |
| `editor/canvas/canvas.compare.view.slider` | Slider | Curseur | Editor: canvas |
| `editor/canvas/canvas.compare.showA` | Show A | Afficher A | Editor: canvas |
| `editor/canvas/canvas.compare.showB` | Show B | Afficher B | Editor: canvas |
| `editor/canvas/canvas.compare.showingA` | Showing A | A affichée | Editor: canvas |
| `editor/canvas/canvas.compare.showingB` | Showing B | B affichée | Editor: canvas |
| `editor/canvas/canvas.compare.sideA.unnamed` | A · other photo | A · autre photo | Editor: canvas |
| `editor/canvas/canvas.compare.sideB` | B · this photo | B · cette photo | Editor: canvas |
| `editor/canvas/canvas.compare.sensitivity` | Sensitivity | Sensibilité | Editor: canvas |
| `editor/canvas/canvas.compare.working` | Comparing… | Comparaison… | Editor: canvas |
| `editor/canvas/canvas.compare.mark` | Mark changes | Marquer les différences | Editor: canvas |
| `editor/canvas/canvas.compare.done` | Done | Terminé | Editor: canvas |
| `editor/canvas/canvas.compare.sizeNote` | Size note | Note sur les tailles | Editor: canvas |
| `editor/canvas/canvas.compare.changes` | Changes | Différences | Editor: canvas |
| `editor/canvas/canvas.batch.bar` | Batch photos | Photos du lot | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.layout` | Layout | Disposition | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.layout.grid` | Grid | Grille | [Editor: edit/rulers](shots/fr/editor-edit-rulers.webp) |
| `editor/canvas/canvas.batch.layout.grid.title` | Grid view | Affichage en grille | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.layout.masonry` | Masonry | Mosaïque | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.layout.masonry.title` | Masonry view | Affichage en mosaïque | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.previous` | Previous photos | Photos précédentes | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.next` | Next photos | Photos suivantes | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.batch.exception` | Exception | Exception | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/canvas/canvas.compare.count.none` | No changes | Aucune différence | Editor: canvas |
| `editor/gallery/gallery.photo.previous` | Previous photo | Photo précédente | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.photo.next` | Next photo | Photo suivante | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.bar.close` | Close Gallery | Fermer la galerie | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.bar.scrollUp` | Scroll up | Défiler vers le haut | Editor: gallery |
| `editor/gallery/gallery.bar.scrollDown` | Scroll down | Défiler vers le bas | Editor: gallery |
| `editor/gallery/gallery.bar.scrollLeft` | Scroll left | Défiler vers la gauche | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.bar.scrollRight` | Scroll right | Défiler vers la droite | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.count.limit` | Gallery limit | Limite de la galerie | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.count.limit.loggedOut` | Logged out | Sans compte | Editor: gallery |
| `editor/gallery/gallery.count.limit.loggedIn` | Logged in | Avec un compte | Editor: gallery |
| `editor/gallery/gallery.nav.photo` | Photo | Photo | [Editor: edit/distort](shots/fr/editor-edit-distort.webp) |
| `editor/gallery/gallery.nav.ticked` | selected \| selected | cochée \| cochées | Editor: gallery |
| `editor/gallery/gallery.nav.first` | This is the first photo | C'est la première photo | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.nav.last` | This is the last photo | C'est la dernière photo | Editor: gallery |
| `editor/gallery/gallery.nav.group` | Photo navigation | Navigation entre les photos | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.action.unselect` | Unselect | Désélectionner | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/gallery/gallery.action.unselect.tooltip` | Clear selection | Effacer la sélection | Editor: gallery |
| `editor/gallery/gallery.action.export` | Export | Exporter | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.action.export.long` | Export or Share Image | Exporter ou partager | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.action.export.tooltip` | Export or share image | Exporter ou partager l'image | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.compress` | Compress | Compresser | Editor: gallery |
| `editor/gallery/gallery.compress.selected` | Compress Selected | Compresser la sélection | Editor: gallery |
| `editor/gallery/gallery.compress.image` | Compress Image | Compresser l'image | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.compress.all` | Compress All | Tout compresser | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.compare` | Compare | Comparer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.compare.name` | Compare two photos | Comparer deux photos | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.compare.stop` | Stop comparing | Arrêter la comparaison | Editor: gallery |
| `editor/gallery/gallery.selectBy` | Select | Sélectionner | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.selectBy.name` | Select by | Sélectionner par critère | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.selectBy.portrait` | Portrait | Portrait | Editor: gallery |
| `editor/gallery/gallery.selectBy.landscape` | Landscape | Paysage | Editor: gallery |
| `editor/gallery/gallery.selectBy.square` | Square | Carré | Editor: gallery |
| `editor/gallery/gallery.selectBy.larger` | Larger than… | Plus lourdes que… | Editor: gallery |
| `editor/gallery/gallery.selectBy.larger.size` | File size | Poids du fichier | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/gallery/gallery.selectBy.larger.apply` | Tick | Cocher | Editor: gallery |
| `editor/gallery/gallery.selectBy.edited` | Edited | Modifiées | Editor: gallery |
| `editor/gallery/gallery.selectBy.unedited` | Unedited | Non modifiées | Editor: gallery |
| `editor/gallery/gallery.selectBy.invert` | Invert | Inverser | Editor: gallery |
| `editor/gallery/gallery.selectBy.duplicates` | Find duplicates… | Trouver les doublons… | Editor: gallery |
| `editor/gallery/gallery.duplicates.title` | Find duplicates | Trouver les doublons | Editor: gallery |
| `editor/gallery/gallery.duplicates.keep` | Keep | Garder | [Editor: batch/crop](shots/fr/editor-batch-crop.webp) |
| `editor/gallery/gallery.duplicates.sizeUnknown` | Size unknown | Poids inconnu | Editor: gallery |
| `editor/gallery/gallery.duplicates.edited` | Edited | Modifiée | [Editor: settings/image](shots/fr/editor-settings-image.webp) |
| `editor/gallery/gallery.duplicates.notEdited` | Not edited | Non modifiée | Editor: gallery |
| `editor/gallery/gallery.duplicates.tick` | Tick | Cocher | Editor: gallery |
| `editor/gallery/gallery.thumb.remove` | Remove | Retirer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.thumb.remove.name` | Remove image | Retirer l'image | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.thumb.select` | Select | Sélectionner | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.thumb.select.name` | Select image | Sélectionner l'image | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.thumb.deselect` | Deselect | Désélectionner | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/gallery/gallery.thumb.compareWith` | Compare with this | Comparer avec celle-ci | Editor: gallery |
| `editor/gallery/gallery.thumb.pick` | Pick to compare | Choisir pour comparer | Editor: gallery |
| `editor/gallery/gallery.thumb.unpick` | Unpick | Ne plus choisir | Editor: gallery |
| `editor/gallery/gallery.thumb.exception` | Exception | Exception | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/gallery/gallery.thumb.exception.back` | Back to Main | Remettre dans Principal | Editor: gallery |
| `editor/gallery/gallery.mark.working` | Uploading | Envoi en cours | Editor: gallery |
| `editor/gallery/gallery.mark.backedUp` | Backed up | Sauvegardée | Editor: gallery |
| `editor/gallery/gallery.mark.resolve` | Resolve the conflict | Résoudre le conflit | Editor: gallery |
| `editor/gallery/gallery.mark.resolve.keepThis` | Keep this one | Garder celle-ci | Editor: gallery |
| `editor/gallery/gallery.mark.resolve.useOther` | Use the other version | Utiliser l'autre version | Editor: gallery |
| `editor/gallery/gallery.mark.resolve.keepBoth` | Keep both | Garder les deux | Editor: gallery |
| `editor/gallery/gallery.fullscreen` | Full-screen gallery | Galerie plein écran | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.fullscreen.short` | Full Screen | Plein écran | Editor: gallery |
| `editor/gallery/gallery.grid.title` | Gallery | Galerie | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.grid.show` | Show | Afficher | Editor: gallery |
| `editor/gallery/gallery.grid.show.all` | All | Toutes | Editor: gallery |
| `editor/gallery/gallery.grid.size` | Preview size | Taille des aperçus | Editor: gallery |
| `editor/gallery/gallery.grid.size.small` | Small previews | Petits aperçus | Editor: gallery |
| `editor/gallery/gallery.grid.size.medium` | Medium previews | Aperçus moyens | Editor: gallery |
| `editor/gallery/gallery.grid.size.large` | Large previews | Grands aperçus | Editor: gallery |
| `editor/gallery/gallery.grid.clear` | Clear selection | Effacer la sélection | Editor: gallery |
| `editor/gallery/gallery.grid.all` | All photos | Toutes les photos | Editor: gallery |
| `editor/gallery/gallery.grid.selected` | Selected photos | Photos sélectionnées | Editor: gallery |
| `editor/gallery/gallery.grid.open` | Open | Ouverte | Editor: gallery |
| `editor/gallery/gallery.single.back.all` | All Photos | Toutes les photos | Editor: gallery |
| `editor/gallery/gallery.single.back.all.tooltip` | Back to all photos (Esc) | Revenir à toutes les photos (Échap) | Editor: gallery |
| `editor/gallery/gallery.single.back.selected` | Selected Photos | Photos sélectionnées | Editor: gallery |
| `editor/gallery/gallery.single.stored` | Stored image | Image stockée | Editor: gallery |
| `editor/gallery/gallery.single.select` | Select | Sélectionner | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.single.select.tooltip` | Tick this photo | Cocher cette photo | Editor: gallery |
| `editor/gallery/gallery.single.selected` | Selected | Sélectionnée | [Editor: batch/ai-rename](shots/fr/editor-batch-ai-rename.webp) |
| `editor/gallery/gallery.single.selected.tooltip` | Untick this photo | Décocher cette photo | Editor: gallery |
| `editor/gallery/gallery.single.openInEditor` | Open in Editor | Ouvrir dans l'éditeur | Editor: gallery |
| `editor/gallery/gallery.single.previous.tooltip` | Previous (←) | Précédente (←) | Editor: gallery |
| `editor/gallery/gallery.single.next.tooltip` | Next (→) | Suivante (→) | Editor: gallery |
| `editor/gallery/gallery.single.filmstrip` | Photos | Photos | Editor: gallery |
| `editor/gallery/gallery.single.filmstrip.hide` | Hide filmstrip | Masquer la pellicule | Editor: gallery |
| `editor/gallery/gallery.single.filmstrip.show` | Show filmstrip | Afficher la pellicule | Editor: gallery |
| `editor/gallery/gallery.single.filmstrip.show.tooltip` | Show the filmstrip | Afficher la pellicule | Editor: gallery |
| `editor/gallery/gallery.single.zoom` | Zoom | Zoom | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/gallery/gallery.single.zoom.out` | Zoom out | Zoom arrière | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.single.zoom.in` | Zoom in | Zoom avant | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/gallery/gallery.single.zoom.fit` | Fit | Ajuster | [Editor: batch/resize](shots/fr/editor-batch-resize.webp) |
| `editor/gallery/gallery.look.copy` | Copy look | Copier le style | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/gallery/gallery.look.paste` | Paste look to selected… | Coller le style sur la sélection… | Editor: gallery |
| `editor/gallery/gallery.look.paste.tooltip.empty` | Copy a look first | Copiez d'abord un style | Editor: gallery |
| `editor/gallery/gallery.look.title` | Paste look | Coller le style | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/gallery/gallery.look.kinds` | Paste | À coller | Editor: gallery |
| `editor/gallery/gallery.look.note.svg` | SVG — kept as a vector | SVG — reste vectoriel | Editor: gallery |
| `editor/gallery/gallery.look.note.failed` | failed | échec | Editor: gallery |
| `editor/gallery/upload.overlay.title` | Drop image to import | Déposez l'image pour l'importer | Editor: gallery |
| `editor/gallery/upload.import.title` | Add this image | Ajouter cette image | [Editor: add an image](shots/fr/editor-add-an-image.webp) |
| `editor/gallery/upload.import.preview` | Image to import | Image à importer | Editor: gallery |
| `editor/gallery/upload.import.preview.none` | Preview unavailable | Aperçu indisponible | Editor: gallery |
| `editor/gallery/upload.import.layer` | Add to Layer | Ajouter comme calque | [Editor: add an image](shots/fr/editor-add-an-image.webp) |
| `editor/gallery/upload.import.layer.tooltip.noPhoto` | Open an image first | Ouvrez d'abord une image | Editor: gallery |
| `editor/gallery/upload.import.layer.tooltip.logIn` | Log in to use layers | Connectez-vous pour utiliser les calques | Editor: gallery |
| `editor/gallery/upload.import.gallery` | Add Image to Gallery | Ajouter à la galerie | [Editor: add an image](shots/fr/editor-add-an-image.webp) |
| `editor/gallery/upload.start.loading` | Loading Image Horse | Chargement d'Image Horse | Editor: gallery |
| `editor/gallery/upload.start.ready` | Get started | Commencer | Editor: gallery |
| `editor/gallery/upload.resume.title` | Welcome back | Heureux de vous revoir | Editor: gallery |
| `editor/gallery/upload.resume.continue` | Resume editing | Reprendre | Editor: gallery |
| `editor/gallery/upload.resume.fresh` | Start fresh | Repartir de zéro | [Editor: settings/connections](shots/fr/editor-settings-connections.webp) |
| `editor/gallery/upload.svg.code` | SVG code | Code SVG | Editor: gallery |
| `editor/gallery/upload.ai.model` | Model | Modèle | Editor: gallery |
| `editor/gallery/upload.ai.prompt` | Prompt | Description | Editor: gallery |
| `editor/gallery/upload.ai.references` | Reference Images | Images de référence | Editor: gallery |
| `editor/gallery/upload.ai.references.add` | Add a reference image | Ajouter une image de référence | Editor: gallery |
| `editor/gallery/upload.ai.ratio` | Aspect Ratio | Proportions | [Editor: edit/crop](shots/fr/editor-edit-crop.webp) |
| `editor/gallery/upload.ai.sending` | Sending your prompt… | Envoi de votre description… | Editor: gallery |
| `editor/gallery/upload.ai.generate` | Generate Image | Générer une image | Editor: gallery |
| `editor/gallery/upload.ai.generate.busy` | Generating… | Génération… | Editor: gallery |
| `editor/gallery/mobile.header.subtitle` | Mobile — upload & view | Mobile — importer et voir | [Editor: settings](shots/fr/phone-settings.webp) |
| `editor/gallery/mobile.header.settings.tooltip` | Theme and motion | Thème et animations | [Editor: settings](shots/fr/phone-settings.webp) |
| `editor/gallery/mobile.add` | Add Images | Ajouter des images | [Editor: settings](shots/fr/phone-settings.webp) |
| `editor/gallery/mobile.photo.download` | Download image | Télécharger l'image | [Editor: one photo](shots/fr/phone-one-photo.webp) |
| `editor/gallery/mobile.photo.delete` | Delete image | Supprimer l'image | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/gallery/notice.compact.title` | Compact version | Version compacte | Editor: gallery |
| `editor/gallery/notice.compact.confirm` | Continue | Continuer | Editor: gallery |
| `editor/gallery/notice.mobile.title` | Mobile version | Version mobile | [Editor: notice](shots/fr/phone-notice.webp) |
| `editor/gallery/notice.mobile.confirm` | Got it | Compris | [Editor: notice](shots/fr/phone-notice.webp) |
| `editor/gallery/celebration.stat.releases` | releases | versions | Editor: gallery |
| `editor/gallery/celebration.stat.allTime` | all-time | au total | Editor: gallery |
| `editor/gallery/celebration.stat.thisMonth` | this month | ce mois-ci | Editor: gallery |
| `editor/gallery/celebration.close` | Keep shipping | On continue | Editor: gallery |
| `editor/commands/commands.mode.textBackground` | Background | Arrière-plan | [Editor: create/pen](shots/fr/editor-create-pen.webp) |
| `editor/commands/commands.mode.backgroundRemoval` | Background Removal | Supprimer l'arrière-plan | [Editor: enhance/ai](shots/fr/editor-enhance-ai.webp) |
| `editor/commands/commands.mode.objectRemoval` | Object Removal | Supprimer un objet | [Editor: enhance/ai](shots/fr/editor-enhance-ai.webp) |
| `editor/commands/commands.module.paint` | Paint | Peindre | Editor: tool names and the command palette |
| `editor/commands/commands.module.adjust` | Adjust | Régler | Editor: tool names and the command palette |
| `editor/commands/commands.toolbar.options` | Tool options | Options de l'outil | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.toolbar.close` | Close Tools | Fermer Outils | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.toolbar.groups` | Select tool group | Choisir un groupe d'outils | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.toolbar.scrollMore` | Scroll for more | Faites défiler pour en voir plus | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.toolbar.histogram` | Histogram | Histogramme | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/commands/commands.masterBar.name` | Master bar | Barre principale | [Editor: settings](shots/fr/phone-settings.webp) |
| `editor/commands/commands.palette.title` | Command Palette | Palette de commandes | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/commands/commands.palette.search` | Search commands | Rechercher une commande | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.palette.groups` | Command groups | Groupes de commandes | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.palette.all` | All | Tout | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/commands/commands.palette.tools` | Tools | Outils | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.palette.settings` | Settings | Paramètres | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.palette.actions` | Actions | Actions | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.palette.goTo` | Go to | Aller à | Editor: tool names and the command palette |
| `editor/commands/commands.palette.mostUsed` | Most used | Les plus utilisées | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.openSettings` | Open Settings | Ouvrir les paramètres | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.security` | Security & EXIF | Sécurité et EXIF | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.sync` | Sync Settings | Synchroniser les paramètres | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.shared` | Shared Links | Liens de partage | [Editor: settings/security](shots/fr/editor-settings-security.webp) |
| `editor/commands/commands.command.beta` | Beta Features | Fonctions en Beta | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/commands/commands.command.plugins` | Plugins | Plugins | [Editor: settings/aiusage](shots/fr/editor-settings-aiusage.webp) |
| `editor/commands/commands.command.rulers.hide` | Hide Rulers | Masquer les règles | Editor: tool names and the command palette |
| `editor/commands/commands.command.rulers.show` | Show Rulers | Afficher les règles | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.grid.hide` | Hide Grid | Masquer la grille | Editor: tool names and the command palette |
| `editor/commands/commands.command.grid.show` | Show Grid | Afficher la grille | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.new` | New / Import Photos | Nouveau / Importer des photos | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.export` | Export Photo… | Exporter la photo… | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.openPsd` | Open PSD… | Ouvrir un PSD… | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.exportPsd` | Export as PSD | Exporter en PSD | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.toggleTools` | Toggle Tools Sidebar | Afficher/masquer Outils | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.toggleGallery` | Toggle Gallery | Afficher/masquer Galerie | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.toggleHistory` | Toggle Edit History | Afficher/masquer l'historique | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.copyLink` | Copy link to this view | Copier le lien vers cette vue | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.goto` | Go to route… | Aller à une adresse… | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.shortcuts` | Keyboard Shortcuts | Raccourcis clavier | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.command.currentImage` | Current image info | Infos sur l'image actuelle | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.title` | Keyboard Shortcuts | Raccourcis clavier | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.groups` | Tool groups (bare keys) | Groupes d'outils (touche seule) | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.nav` | Navigation | Navigation | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.nav.pan` | Hold to Pan (drag image) | Maintenir pour déplacer la vue (en glissant) | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.nav.previousPhoto` | Previous Photo | Photo précédente | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.nav.nextPhoto` | Next Photo | Photo suivante | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.panels` | Panels | Panneaux | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.panels.commandPalette` | Command Palette | Palette de commandes | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/commands/commands.shortcuts.panels.toggleNew` | Toggle New | Afficher/masquer Nouveau | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.panels.toggleTools` | Toggle Tools | Afficher/masquer Outils | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.panels.toggleGallery` | Toggle Gallery | Afficher/masquer Galerie | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.panels.toggleReview` | Toggle Review | Afficher/masquer Vérifier | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.panels.compare` | Toggle A/B Compare | Activer/arrêter Comparer A/B | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.panels.voiceCommand` | Voice Command | Commande vocale | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.panels.help` | Toggle This Modal | Afficher/masquer cette fenêtre | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.edit` | Edit | Modifier | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.edit.undo` | Undo | Annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.edit.redo` | Redo | Rétablir | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.edit.copySelection` | Copy Selection / Canvas | Copier la sélection / le canevas | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.edit.copyToClipboard` | Copy to Clipboard | Copier dans le presse-papiers | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.edit.deleteAllImages` | Delete All Images | Supprimer toutes les images | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.edit.copyLook` | Copy Look | Copier le style | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.edit.pasteLookToSelected` | Paste Look to Selected | Coller le style sur la sélection | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.edit.saveProjectAs` | Save Project As… | Enregistrer le projet sous… | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.layers` | Layers | Calques | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.shortcuts.layers.toggleMoveLayer` | Toggle Move Layer | Activer/arrêter Déplacer le calque | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.layers.newLayerViaCopy` | New Layer via Copy | Copier vers un nouveau calque | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/commands/commands.shortcuts.layers.newLayerViaCut` | New Layer via Cut | Couper vers un nouveau calque | [Editor: canvas menu](shots/fr/editor-canvas-menu.webp) |
| `editor/commands/commands.shortcuts.layers.layerToFront` | Layer to Front | Mettre le calque au premier plan | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.layers.layerToBack` | Layer to Back | Mettre le calque à l'arrière-plan | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.shapes` | Shapes (selected shape) | Formes (forme sélectionnée) | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.shapes.selectObjects` | Select Objects | Sélectionner des objets | [Editor: create/select-objects](shots/fr/editor-create-select-objects.webp) |
| `editor/commands/commands.shortcuts.shapes.bringShapeForward` | Bring Shape Forward | Avancer la forme | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.shapes.sendShapeBackward` | Send Shape Backward | Reculer la forme | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.shapes.bringShapeToFront` | Bring Shape to Front | Mettre la forme au premier plan | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.shapes.sendShapeToBack` | Send Shape to Back | Mettre la forme à l'arrière-plan | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.transform` | Transform | Transformer | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/commands/commands.shortcuts.transform.flipHorizontal` | Flip Horizontal | Retourner horizontalement | [Editor: edit/transform](shots/fr/editor-edit-transform.webp) |
| `editor/commands/commands.shortcuts.transform.flipVertical` | Flip Vertical | Retourner verticalement | [Editor: edit/transform](shots/fr/editor-edit-transform.webp) |
| `editor/commands/commands.shortcuts.transform.openSettings` | Open Settings | Ouvrir les paramètres | [Editor: command palette](shots/fr/editor-command-palette.webp) |
| `editor/commands/commands.shortcuts.brushSize.decreaseBrushSize` | Decrease Brush Size | Réduire le pinceau | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.brushSize.increaseBrushSize` | Increase Brush Size | Agrandir le pinceau | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.clone` | Stamps (Clone) | Tampon de duplication | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.shortcuts.clone.setSourcePoint` | Set Source Point | Définir le point source | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.view` | View | Affichage | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.shortcuts.view.zoom` | Zoom In / Out | Zoom avant / arrière | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.view.zoomIn` | Zoom In | Zoom avant | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.view.zoomOut` | Zoom Out | Zoom arrière | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.export` | Export | Exporter | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.shortcuts.export.open` | Open Export | Ouvrir Exporter | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.export.all` | Export all images (ZIP) | Exporter toutes les images (ZIP) | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.dev` | Dev Tools | Outils de développement | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.dev.celebration` | Shipping celebration | Fête des nouveautés | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.space` | Space | Espace | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.click` | Click | Clic | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.scroll` | Scroll | Molette | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.shift` | Shift | Maj | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.enter` | Enter | Entrée | Editor: tool names and the command palette |
| `editor/commands/commands.shortcuts.key.esc` | Esc | Échap | Editor: tool names and the command palette |
| `editor/commands/commands.shortcuts.key.delete` | Delete | Suppr | [Editor: shortcuts](shots/fr/editor-shortcuts.webp) |
| `editor/commands/commands.shortcuts.key.backspace` | Backspace | Retour arrière | Editor: tool names and the command palette |
| `editor/commands/commands.voice.button` | Voice | Voix | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.voice.listening` | Listening… click to stop | Écoute… cliquez pour arrêter | Editor: tool names and the command palette |
| `editor/commands/commands.ui.working` | Working… | En cours… | Editor: tool names and the command palette |
| `editor/commands/commands.ui.saved` | Saved | Enregistré | Editor: tool names and the command palette |
| `editor/commands/commands.ui.loading` | Loading… | Chargement… | Editor: tool names and the command palette |
| `editor/commands/commands.ui.spinner` | Loading | Chargement | Editor: tool names and the command palette |
| `editor/commands/commands.ui.changed` | Changed on this photo | Modifié sur cette photo | Editor: tool names and the command palette |
| `editor/commands/commands.ui.mode` | Mode | Mode | Editor: tool names and the command palette |
| `editor/commands/commands.ui.pro` | Pro feature | Fonction Pro | [Editor: enhance/ai](shots/fr/editor-enhance-ai.webp) |
| `editor/commands/commands.ui.beta` | Beta | Beta | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/commands/commands.ui.image.loading` | Loading image preview | Chargement de l'aperçu | Editor: tool names and the command palette |
| `editor/commands/commands.ui.row.selected` | , selected | , sélection actuelle | Editor: tool names and the command palette |
| `editor/commands/commands.ui.row.forward` | Bring forward | Avancer | Editor: tool names and the command palette |
| `editor/commands/commands.ui.row.backward` | Send backward | Reculer | Editor: tool names and the command palette |
| `editor/commands/commands.ui.row.duplicate` | Duplicate | Dupliquer | Editor: tool names and the command palette |
| `editor/commands/commands.ui.row.delete` | Delete | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/commands/commands.ui.quota.title` | Storage | Stockage | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/commands/commands.ui.toasts` | Notifications | Notifications | Editor: tool names and the command palette |
| `editor/commands/commands.ui.toasts.close` | Close toast | Fermer la notification | Editor: tool names and the command palette |
| `editor/files/files.psd.mode.bitmap` | bitmap | bitmap (1 bit) | Editor: files, sync and storage |
| `editor/files/files.psd.mode.grayscale` | grayscale | niveaux de gris | Editor: files, sync and storage |
| `editor/files/files.psd.mode.indexed` | indexed color | couleurs indexées | Editor: files, sync and storage |
| `editor/files/files.psd.mode.cmyk` | CMYK | CMJN | Editor: files, sync and storage |
| `editor/files/files.psd.mode.multichannel` | multichannel | multicouche | Editor: files, sync and storage |
| `editor/files/files.psd.mode.duotone` | duotone | bichromie | Editor: files, sync and storage |
| `editor/files/files.psd.mode.lab` | Lab | Lab | Editor: files, sync and storage |
| `editor/files/files.psd.mode.notRgb` | not RGB | autre que RVB | Editor: files, sync and storage |
| `editor/files/files.psd.style.dropShadow` | Drop Shadow | Ombre portée | [Editor: create/text](shots/fr/editor-create-text.webp) |
| `editor/files/files.psd.style.innerShadow` | Inner Shadow | Ombre interne | Editor: files, sync and storage |
| `editor/files/files.psd.style.outerGlow` | Outer Glow | Lueur externe | Editor: files, sync and storage |
| `editor/files/files.psd.style.innerGlow` | Inner Glow | Lueur interne | Editor: files, sync and storage |
| `editor/files/files.psd.style.bevel` | Bevel & Emboss | Biseautage et estampage | Editor: files, sync and storage |
| `editor/files/files.psd.style.satin` | Satin | Satin | Editor: files, sync and storage |
| `editor/files/files.psd.style.stroke` | Stroke | Contour | Editor: files, sync and storage |
| `editor/files/files.psd.style.gradientOverlay` | Gradient Overlay | Incrustation en dégradé | Editor: files, sync and storage |
| `editor/files/files.psd.style.patternOverlay` | Pattern Overlay | Incrustation de motif | Editor: files, sync and storage |
| `editor/files/files.psd.style.colorOverlay` | Color Overlay | Incrustation de couleur | Editor: files, sync and storage |
| `editor/files/files.psd.style.colorOverlayGroup` | Color Overlay on a group | Incrustation de couleur sur un groupe | Editor: files, sync and storage |
| `editor/files/files.project.pickerType` | Image Horse project | Projet Image Horse | [Editor: settings/export](shots/fr/editor-settings-export.webp) |
| `editor/files/files.recipe.article` | Article image | Image d'article | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.recipe.product` | Product photo | Photo de produit | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.recipe.social` | Social card | Carte sociale | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.recipe.web` | Web 1600 | Web 1600 | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.recipe.email` | Email small | Petit e-mail | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.recipe.term.format` | Format | Format | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.recipe.term.crop` | Crop | Recadrage | Editor: files, sync and storage |
| `editor/files/files.recipe.term.quality` | Quality | Qualité | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.format.jpeg` | Small · no transparency | Léger · sans transparence | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.format.png` | Lossless · transparency | Sans perte · transparence | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.format.webp` | Small · transparency | Léger · transparence | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.format.avif` | Smallest · modern | Le plus léger · moderne | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/files/files.boot.loading` | Loading your workspace… | Chargement de votre espace de travail… | Editor: files, sync and storage |
| `editor/files/files.loadingImage` | Loading image | Chargement de l'image | Editor: files, sync and storage |
| `editor/files/files.idle.title` | Paused to save power | En pause pour économiser l'énergie | Editor: files, sync and storage |
| `editor/files/files.otherTab.title` | Use Image Horse here? | Utiliser Image Horse ici ? | Editor: files, sync and storage |
| `editor/files/files.otherTab.useHere` | Use here | Utiliser ici | Editor: files, sync and storage |
| `editor/files/files.update.no` | No | Non | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/files/files.update.yes` | Yes | Oui | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.tile.alt` | Photo preview | Aperçu de la photo | Editor: files, sync and storage |
| `editor/files/files.status.hint.undo` | undo | annuler | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.redo` | redo | rétablir | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.pan.keys` | H or Space | H ou Espace | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.pan` | pan | déplacer | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.photos` | photos | photos | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.zoom` | zoom | zoom | Editor: files, sync and storage |
| `editor/files/files.status.hint.share.keys` | Alt+, → copy link | Alt+, → copier le lien | Editor: files, sync and storage |
| `editor/files/files.status.hint.share` | share this view | partager cette vue | Editor: files, sync and storage |
| `editor/files/files.status.hint.shortcuts` | shortcuts | raccourcis | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.hint.commands` | commands | commandes | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.status.saveFailed` | Couldn’t save changes | Impossible d'enregistrer les modifications | Editor: files, sync and storage |
| `editor/files/files.status.syncRetry` | Retry | Réessayer | Editor: files, sync and storage |
| `editor/files/files.status.loading` | Loading | Chargement | Editor: files, sync and storage |
| `editor/files/files.status.loading.title` | Loading… | Chargement… | Editor: files, sync and storage |
| `editor/files/files.status.size` | Size of the saved file | Poids du fichier enregistré | [Editor: enhance/adjustments](shots/fr/editor-enhance-adjustments.webp) |
| `editor/files/files.share.heading` | Shared image | Image partagée | Editor: files, sync and storage |
| `editor/files/files.share.loading` | Loading shared image | Chargement de l'image partagée | Editor: files, sync and storage |
| `editor/files/files.share.openEditor` | Open the editor | Ouvrir l'éditeur | Editor: files, sync and storage |
| `editor/files/files.share.download` | Download | Télécharger | Editor: files, sync and storage |
| `editor/files/files.share.copyLink` | Copy link | Copier le lien | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.share.retry` | Try again | Réessayer | Editor: files, sync and storage |
| `editor/files/files.device.androidPhone` | Android phone | Téléphone Android | Editor: files, sync and storage |
| `editor/files/files.device.androidTablet` | Android tablet | Tablette Android | Editor: files, sync and storage |
| `editor/files/files.device.phone` | Phone | Téléphone | Editor: files, sync and storage |
| `editor/files/files.device.computer` | Computer | Ordinateur | Editor: files, sync and storage |
| `editor/files/files.transfer.send.title` | Send to computer | Envoyer vers l'ordinateur | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.transfer.send.choose` | Choose photos | Choisir des photos | Editor: files, sync and storage |
| `editor/files/files.transfer.send.list` | Photos being sent | Photos en cours d'envoi | Editor: files, sync and storage |
| `editor/files/files.transfer.status.waiting` | Waiting | En attente | Editor: files, sync and storage |
| `editor/files/files.transfer.status.sending` | Sending… | Envoi… | Editor: files, sync and storage |
| `editor/files/files.transfer.status.sent` | Sent | Envoyée | Editor: files, sync and storage |
| `editor/files/files.transfer.status.failed` | Not sent | Non envoyée | Editor: files, sync and storage |
| `editor/files/files.transfer.status.canceled` | Canceled | Annulée | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.title` | Inbox | Boîte de réception | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.expiresToday` | Expires today | Expire aujourd'hui | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.expired` | Expired, removed soon | Expirée, bientôt supprimée | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.add` | Add to gallery | Ajouter à la galerie | [Editor: add an image](shots/fr/editor-add-an-image.webp) |
| `editor/files/files.transfer.inbox.adding` | Adding… | Ajout… | Editor: files, sync and storage |
| `editor/files/files.transfer.inbox.delete` | Delete | Supprimer | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/files/files.transfer.inbox.addAll` | Add all | Tout ajouter | Editor: files, sync and storage |
| `editor/files/files.pair.title` | Pair a phone | Associer un téléphone | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.pair.button.connected` | Paired with a phone | Associé à un téléphone | Editor: files, sync and storage |
| `editor/files/files.pair.button.paired` | Paired | Associé | Editor: files, sync and storage |
| `editor/files/files.pair.copyLink` | Copy link | Copier le lien | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.pair.newCode` | New code | Nouveau code | Editor: files, sync and storage |
| `editor/files/files.pair.disconnect` | Disconnect | Déconnecter | Editor: files, sync and storage |
| `editor/files/files.pair.connected` | Connected | Connecté | Editor: files, sync and storage |
| `editor/files/files.pair.cannotStart.title` | Pairing couldn't start | Impossible de commencer l'association | Editor: files, sync and storage |
| `editor/files/files.pair.computer.starting` | Making a code… | Création d'un code… | Editor: files, sync and storage |
| `editor/files/files.pair.computer.expired.title` | This code expired | Ce code a expiré | Editor: files, sync and storage |
| `editor/files/files.pair.computer.disconnected` | The phone disconnected | Le téléphone s'est déconnecté | Editor: files, sync and storage |
| `editor/files/files.pair.phone.title` | Pair with your computer | Associer à votre ordinateur | Editor: files, sync and storage |
| `editor/files/files.pair.phone.close` | Close pairing | Fermer l'association | Editor: files, sync and storage |
| `editor/files/files.pair.phone.connecting` | Pairing with computer… | Association à l'ordinateur… | Editor: files, sync and storage |
| `editor/files/files.pair.phone.send` | Send photos to computer | Envoyer des photos vers l'ordinateur | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.pair.send` | Send to phone | Envoyer vers le téléphone | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.pair.decline` | Decline | Refuser | Editor: files, sync and storage |
| `editor/files/files.pair.accept` | Accept | Accepter | Editor: files, sync and storage |
| `editor/files/files.pair.done` | Done | Terminé | Editor: files, sync and storage |
| `editor/files/files.pair.canceled` | Canceled | Annulé | Editor: files, sync and storage |
| `editor/files/files.pair.disconnected` | Disconnected | Déconnecté | Editor: files, sync and storage |
| `editor/files/files.pair.peer.phone` | Your phone | Votre téléphone | Editor: files, sync and storage |
| `editor/files/files.pair.peer.computer` | Your computer | Votre ordinateur | Editor: files, sync and storage |
| `editor/files/files.pair.in.nothing` | Nothing was added | Rien n'a été ajouté | Editor: files, sync and storage |
| `editor/files/files.pair.out.sending.phone` | Sending to your phone | Envoi vers votre téléphone | Editor: files, sync and storage |
| `editor/files/files.pair.out.sending.computer` | Sending to your computer | Envoi vers votre ordinateur | Editor: files, sync and storage |
| `editor/files/files.pair.out.canceled.phone` | Your phone canceled | Annulé sur votre téléphone | Editor: files, sync and storage |
| `editor/files/files.pair.out.canceled.computer` | Your computer canceled | Annulé sur votre ordinateur | Editor: files, sync and storage |
| `editor/files/files.pair.reason.empty` | empty | fichier vide | Editor: files, sync and storage |
| `editor/files/files.beta.connections.label` | MCP Connections preview | Aperçu des connexions MCP | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.trash.label` | Trash for share links | Corbeille des liens de partage | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.pair.label` | Pair a phone | Associer un téléphone | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.smartBrush.label` | Smart Brush | Pinceau intelligent | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.pageSpeed.label` | PageSpeed budget | Budget PageSpeed | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.beta.branches.label` | Keep the steps you undo | Garder les étapes annulées | [Editor: settings/beta](shots/fr/editor-settings-beta.webp) |
| `editor/files/files.look.adjustments` | Adjustments | Réglages | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.look.preset` | Preset | Préréglage | Editor: files, sync and storage |
| `editor/files/files.look.levels` | Levels | Niveaux | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/files/files.ai.failed` | AI job failed | Échec du traitement IA | Editor: files, sync and storage |
| `editor/files/files.ai.generationFailed` | Generation failed | Échec de la génération | Editor: files, sync and storage |
| `editor/files/files.tier.anonymous` | anonymous | anonyme | Editor: files, sync and storage |
| `editor/files/files.tier.free` | free | gratuit | Editor: files, sync and storage |
| `editor/files/files.tier.price` | $10/mo | 10 $ US/mois | Editor: files, sync and storage |
| `editor/files/files.switch.currentPhoto` | current photo | photo actuelle | [Editor: settings/export](shots/fr/editor-settings-export.webp) |
| `editor/voice/voice.title` | Voice | Voix | [Editor: enhance/compress](shots/fr/editor-enhance-compress.webp) |
| `editor/voice/voice.close` | Close voice | Fermer la voix | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/voice/voice.close.title` | Close (Esc) | Fermer (Échap) | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/voice/voice.starting` | Starting the microphone… | Démarrage du micro… | Editor: voice |
| `editor/voice/voice.listening` | Listening… say a command | J'écoute… dites une commande | Editor: voice |
| `editor/voice/voice.confirm.spoken` | Say yes or press Enter | Dites oui ou appuyez sur Entrée | Editor: voice |
| `editor/voice/voice.cancelled` | Cancelled | Annulé | Editor: voice |
| `editor/voice/voice.yes` | yes | oui | Editor: voice |
| `editor/voice/voice.editWords` | Edit the words | Modifier les mots | Editor: voice |
| `editor/voice/voice.stop` | Stop | Arrêter | Editor: voice |
| `editor/voice/voice.field.label` | Voice command words | Mots de la commande vocale | Editor: voice |
| `editor/voice/voice.run` | Run | Exécuter | Editor: voice |
| `editor/voice/voice.miss` | Didn't match a command | Aucune commande ne correspond | Editor: voice |
| `editor/voice/voice.miss.side` | Wide or tall? Pick one | En largeur ou en hauteur ? Choisissez | Editor: voice |
| `editor/voice/voice.repeat.nothing` | Nothing to repeat | Rien à répéter | Editor: voice |
| `editor/voice/voice.log.negated` | negated | négation | Editor: voice |
| `editor/voice/voice.log.two` | two commands heard | deux commandes entendues | Editor: voice |
| `editor/voice/voice.log.none` | no match | aucune commande | Editor: voice |
| `editor/voice/voice.log.number` | unconfirmed number | nombre non confirmé | Editor: voice |
| `editor/voice/voice.value.brushSize` | Brush size | Taille du pinceau | [Editor: create/blur-brush](shots/fr/editor-create-blur-brush.webp) |
| `editor/voice/voice.value.eraserSize` | Eraser size | Taille de la gomme | [Editor: create/eraser](shots/fr/editor-create-eraser.webp) |
| `editor/voice/voice.value.opacity` | Opacity | Opacité | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/voice/voice.value.brushOpacity` | Brush opacity | Opacité du pinceau | Editor: voice |
| `editor/voice/voice.value.eraserOpacity` | Eraser opacity | Opacité de la gomme | Editor: voice |
| `editor/voice/voice.value.hardness` | Hardness | Dureté | [Editor: create/brush](shots/fr/editor-create-brush.webp) |
| `editor/voice/voice.value.brushHardness` | Brush hardness | Dureté du pinceau | Editor: voice |
| `editor/voice/voice.value.eraserHardness` | Eraser hardness | Dureté de la gomme | Editor: voice |
| `editor/voice/voice.pick.any` | Pick a brush first | Choisissez d'abord un pinceau | Editor: voice |
| `editor/voice/voice.rotate.left` | Rotate left | Pivote à gauche | Editor: voice |
| `editor/voice/voice.rotate.right` | Rotate right | Pivote à droite | Editor: voice |
| `editor/voice/voice.rotate.half` | Rotate 180° | Pivote de 180° | Editor: voice |
| `editor/voice/voice.flip.h` | Flip horizontal | Retourne horizontalement | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.flip.v` | Flip vertical | Retourne verticalement | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.flip` | Flip | Retourner | Editor: voice |
| `editor/voice/voice.noun.text` | text | texte | Editor: voice |
| `editor/voice/voice.noun.shape` | shape | forme | Editor: voice |
| `editor/voice/voice.noun.any` | shape or text | forme ni texte | [Editor: topbar.export](shots/fr/editor-export.webp) |
| `editor/voice/voice.edit.nonePicked` | Nothing is selected | Rien n'est sélectionné | Editor: voice |
| `editor/voice/voice.edit.noTurn` | That one can't be turned | Celle-là ne peut pas pivoter | Editor: voice |
| `editor/voice/voice.edit.unchanged` | Nothing changed | Rien n'a changé | Editor: voice |
| `editor/voice/voice.edit.atBack` | It's already at the back | C'est déjà à l'arrière-plan | Editor: voice |
| `editor/voice/voice.edit.noMove` | It didn't move | Rien n'a bougé | Editor: voice |
| `editor/voice/voice.edit.already` | It's already there | C'est déjà là | Editor: voice |
| `editor/voice/voice.edit.noDelete` | Nothing was deleted | Rien n'a été supprimé | Editor: voice |
| `editor/voice/voice.edit.noCopy` | Nothing was copied | Rien n'a été copié | Editor: voice |
| `editor/voice/voice.layer.noneOn` | No layer is on | Aucun calque n'est actif | Editor: voice |
| `editor/voice/voice.layer.only` | It's the only layer | C'est le seul calque | Editor: voice |
| `editor/voice/voice.layer.noneBelow` | There's no layer below | Il n'y a pas de calque en dessous | Editor: voice |
| `editor/voice/voice.help.title` | What you can say | Ce que vous pouvez dire | [Editor: settings/appearance](shots/fr/editor-settings-appearance.webp) |
| `editor/voice/voice.help.or` | or | ou | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.recent` | Recently heard | Entendu récemment | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.copy` | Copy | Copier | [Editor: select/color-range](shots/fr/editor-select-color-range.webp) |
| `editor/voice/voice.help.diagnostics.copy` | Copy diagnostics | Copier le diagnostic | Editor: voice |
| `editor/voice/voice.help.draw` | Draw and edit | Dessiner et modifier | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.photo` | The whole photo | Toute la photo | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.size` | Crop, resize and export | Recadrer, redimensionner et exporter | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.layers` | Layers | Calques | [Editor: edit/canvas-size](shots/fr/editor-edit-canvas-size.webp) |
| `editor/voice/voice.help.navigate` | Find your way | Se repérer | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.canvas` | The canvas | Le canevas | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.help.brush` | Brush | Pinceau | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/voice/voice.help.eraser` | Eraser | Gomme | [Editor: create/arrow](shots/fr/editor-create-arrow.webp) |
| `editor/voice/voice.help.again` | Once more | Encore une fois | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.arrow` | Left, right, up or down | Gauche, droite, haut ou bas | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.drawOutline` | No fill, only the edge | Sans remplissage, seulement le contour | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.recolor` | Recolor it | Change sa couleur | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.outline` | The line around it | La ligne autour | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.fill` | The inside | L'intérieur | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.scale` | Resize it | Change sa taille | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.turn` | Turn it | La fait pivoter | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.move` | Nudge it | La déplace un peu | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.place` | Place it on the photo | La place sur la photo | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.duplicate` | A copy beside it | Une copie à côté | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.select` | Choose what “it” is | Choisit ce que vous modifiez | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.join` | Join them with “and” | Reliez-les avec « et » | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.more` | Contrast or saturation | Contraste ou saturation | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.by` | Exactly that far | Exactement de cette valeur | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.tones` | Dark or light tones only | Seulement les tons sombres ou clairs | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.sharpen` | The whole photo | La photo entière | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.gray` | Takes the color out | Enlève la couleur | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.auto` | Auto, from Adjustments | Auto, dans Réglages | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.preset` | Any preset, by name | N'importe quel préréglage, par son nom | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.cropBox` | Crop to the box you drew | Recadre selon le cadre tracé | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.resizeSide` | The other side follows | L'autre côté suit | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.resizeBy` | By how much | De combien | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.sizeJoin` | Both, in order | Les deux, dans l'ordre | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.exportAfter` | Edit, then open Export | Modifie, puis ouvre l'exportation | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.layerHide` | Hide or show | Masquer ou afficher | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.layerPick` | Change which layer is on | Change de calque actif | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.layerMove` | Restack or combine | Réordonner ou fusionner | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.layerDelete` | Asks first | Demande avant | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.zoom` | Any zoom, 10 to 1000 % | N'importe quel zoom, de 10 à 1000 % | [Editor: voice help](shots/fr/editor-voice-help.webp) |
| `editor/voice/voice.does.eraserOpacity` | How strongly it erases | La force de la gomme | [Editor: voice help](shots/fr/editor-voice-help.webp) |

## The website's home page (238)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `site/home/of` | {n} of {total} | {n} sur {total} | Website: home |
| `site/home/play` | Play | Lecture | [Website: /in-the-works](shots/fr/site-in-the-works.webp) |
| `site/home/pause` | Pause | Pause | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.eyebrow` | Browser-based image annotation and photo editing | Annotation d’images et retouche photo dans le navigateur | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.circle` | Circle it. | Entourez. | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.crop` | Crop it. | Recadrez. | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.shrink` | Shrink it. | Réduisez. | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.send` | Send it. | Envoyez. | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.trust.free` | $0, forever | 0 $, pour toujours | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.trust.signup` | No signup | Sans inscription | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.trust.network` | Keeps working if the network drops | Marche même si le réseau tombe | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.trust.upload` | No upload to edit | Aucun envoi pour retoucher | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.local` | How local editing works | Comment marche la retouche locale | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.loose` | The prints and the note are loose. Drag them. | Les tirages et la note sont mobiles. Faites-les glisser. | Website: home |
| `site/home/hero.loose.stickers` | The prints, the note, the horse and the barn are loose. Drag them. | Les tirages, la note, le cheval et la grange sont mobiles. Faites-les glisser. | [Website: /](shots/fr/site-home.webp) |
| `site/home/hero.reset` | Put them back | Tout remettre en place | Website: home |
| `site/home/hero.movable` | {name} Movable: drag it, or use the arrow keys. | {name} Déplaçable : faites glisser, ou utilisez les flèches du clavier. | Website: home |
| `site/home/hero.note` | Point out a problem with an arrow, number the steps in a screenshot or resize a whole set of photos. Edit right in your browser without uploading your images or creating an account. | Signalez un problème d’une flèche, numérotez les étapes sur une capture d’écran ou redimensionnez toute une série de photos. Tout se fait dans votre navigateur, sans envoyer vos images ni créer de compte. | [Website: /](shots/fr/site-home.webp) |
| `site/home/print.circle.name` | Print one, Circle it. | Premier tirage, Entourez. | Website: home |
| `site/home/print.circle.line` | Loop the problem and label it. | Encerclez le problème et nommez-le. | [Website: /](shots/fr/site-home.webp) |
| `site/home/print.circle.alt` | A white Fiat 500 parked on a stone street, with a red loop drawn around its windscreen and a yellow label reading Window Repair. | Une Fiat 500 blanche garée dans une rue pavée, avec un trait rouge autour du pare-brise et une étiquette jaune où on lit Window Repair. | [Website: /](shots/fr/site-home.webp) |
| `site/home/print.crop.name` | Print two, Crop it. | Deuxième tirage, Recadrez. | Website: home |
| `site/home/print.crop.line` | Drag to the shape you need. | Faites glisser jusqu’à la bonne forme. | [Website: /](shots/fr/site-home.webp) |
| `site/home/print.crop.alt` | Naji, a chestnut horse, with a 4 by 5 crop frame over his head and shoulders. | Naji, un cheval alezan, avec un cadre de recadrage 4 par 5 sur la tête et les épaules. | [Website: /](shots/fr/site-home.webp) |
| `site/home/print.shrink.name` | Print three, Shrink it. | Troisième tirage, Réduisez. | Website: home |
| `site/home/print.shrink.line` | 1168 × 784 down to 866 × 570, and 92% lighter. | De 1168 × 784 à 866 × 570, et 92 % plus légère. | [Website: /](shots/fr/site-home.webp) |
| `site/home/print.shrink.alt` | A red sports car by the beach, split down the middle between Original and Edited. | Une voiture de sport rouge près de la plage, coupée en deux entre Originale et Modifiée. | [Website: /](shots/fr/site-home.webp) |
| `site/home/print.shrink.chip` | −92% · 21 KB | −92 % · 21 Ko | [Website: /](shots/fr/site-home.webp) |
| `site/home/print.note.name` | Sticky note. | Pense-bête. | Website: home |
| `site/home/print.horse.name` | Sticker, the Image Horse horse holding a candy cane. | Autocollant, le cheval d’Image Horse avec un sucre d’orge. | Website: home |
| `site/home/print.horse.alt` | A cartoon horse head holding a red and white candy cane in its mouth. | Une tête de cheval dessinée, un sucre d’orge rouge et blanc dans la bouche. | Website: home |
| `site/home/print.barn.name` | Sticker, a red barn with Christmas lights and a horse in the doorway. | Autocollant, une grange rouge avec des guirlandes de Noël et un cheval à la porte. | Website: home |
| `site/home/print.barn.alt` | A red barn with snow on the roof and Christmas lights along the eaves, doors open on a chestnut horse inside. | Une grange rouge, de la neige sur le toit et des guirlandes de Noël le long de l’avant-toit, portes ouvertes sur un cheval alezan. | Website: home |
| `site/home/print.winterhorse.name` | Sticker, the Image Horse horse in a blue scarf. | Autocollant, le cheval d’Image Horse avec une écharpe bleue. | Website: home |
| `site/home/print.winterhorse.alt` | A cartoon horse head in a blue and cream striped scarf, snowflakes in its mane and a carrot in its mouth. | Une tête de cheval dessinée, une écharpe à rayures bleues et crème, des flocons dans la crinière et une carotte dans la bouche. | [Website: /](shots/fr/site-home.webp) |
| `site/home/print.winterbarn.name` | Sticker, a snowed-in red stable with a horse at the door. | Autocollant, une écurie rouge sous la neige avec un cheval à la porte. | Website: home |
| `site/home/print.winterbarn.alt` | A red stable deep in snow with icicles on the eaves and lamps lit, a horse in a blue scarf looking out over the half door and a small snowman beside it. | Une écurie rouge sous la neige, des glaçons au bord du toit et les lanternes allumées ; un cheval en écharpe bleue regarde par-dessus la demi-porte, à côté d’un petit bonhomme de neige. | [Website: /](shots/fr/site-home.webp) |
| `site/home/send.line` | Export it, or copy a share link. | Exportez, ou copiez un lien de partage. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tag.share` | Share link | Lien de partage | [Website: /](shots/fr/site-home.webp) |
| `site/home/tag.arrows` | Arrows | Flèches | [Website: /](shots/fr/site-home.webp) |
| `site/home/tag.pins` | Numbered pins | Repères numérotés | [Website: /](shots/fr/site-home.webp) |
| `site/home/tag.labels` | Text labels | Étiquettes de texte | [Website: /](shots/fr/site-home.webp) |
| `site/home/tag.blur` | Blur | Flou | [Website: /](shots/fr/site-home.webp) |
| `site/home/tag.bubbles` | Text bubbles | Bulles de texte | Website: home |
| `site/home/tag.freehand` | Freehand | Main levée | Website: home |
| `site/home/tag.emoji` | Emoji | Emojis | [Website: /features](shots/fr/site-features.webp) |
| `site/home/tag.crop` | Crop | Recadrage | [Website: /design-system](shots/fr/site-design-system.webp) |
| `site/home/tag.autoTone` | Auto tone | Tons automatiques | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/home/tag.eraser` | Magic Eraser | Gomme magique | [Website: /design-system](shots/fr/site-design-system.webp) |
| `site/home/tag.presets` | Presets | Préréglages | [Website: /](shots/fr/site-home.webp) |
| `site/home/tag.pixelate` | Pixelate | Pixelliser | Website: home |
| `site/home/tag.blackBox` | Black box | Rectangle noir | Website: home |
| `site/home/tag.gps` | Strip GPS | Supprimer le GPS | Website: home |
| `site/home/tag.batch` | Batch resize | Redimensionner par lot | Website: home |
| `site/home/tag.logo` | Logo stamp | Logo en tampon | Website: home |
| `site/home/jobs.title` | Made for the jobs in between. | Fait pour les petites tâches du quotidien. | [Website: /](shots/fr/site-home.webp) |
| `site/home/jobs.deck` | Not a darkroom. Not a design suite. Image Horse is for the five-minute picture job that keeps landing on your desk. Here are five, start to finish. | Ni une chambre noire, ni une suite de design. Image Horse est là pour la retouche de cinq minutes qui atterrit sans cesse sur votre bureau. En voici cinq, du début à la fin. | [Website: /](shots/fr/site-home.webp) |
| `site/home/jobs.label` | Five jobs | Cinq tâches | [Website: /](shots/fr/site-home.webp) |
| `site/home/jobs.tray` | DEVELOPER | RÉVÉLATEUR | [Website: /](shots/fr/site-home.webp) |
| `site/home/link.annotate` | See annotation tools | Voir les outils d’annotation | [Website: /](shots/fr/site-home.webp) |
| `site/home/link.photo` | See the photo editor | Voir l’éditeur de photos | Website: home |
| `site/home/link.blur` | See blur and redaction | Voir le flou et le caviardage | Website: home |
| `site/home/link.batch` | See the batch editor | Voir l’éditeur par lot | Website: home |
| `site/home/job.steps.who` | Support walkthrough | Guide d’assistance | [Website: /](shots/fr/site-home.webp) |
| `site/home/job.steps.title` | Number the steps on a screenshot. | Numérotez les étapes sur une capture. | [Website: /](shots/fr/site-home.webp) |
| `site/home/job.steps.body` | Drop an arrow on the button to press, a numbered pin on each step and a short label beside it. Blur the email address in the corner, then export it straight into the help article. | Posez une flèche sur le bouton à presser, un repère numéroté sur chaque étape et une courte étiquette à côté. Floutez l’adresse e-mail dans le coin, puis exportez le tout directement dans l’article d’aide. | [Website: /](shots/fr/site-home.webp) |
| `site/home/job.steps.alt` | The Image Horse editor with three numbered pins on it and the address bar blurred. | L’éditeur Image Horse avec trois repères numérotés et la barre d’adresse floutée. | [Website: /](shots/fr/site-home.webp) |
| `site/home/job.note.who` | Photo note | Mot sur une photo | [Website: /](shots/fr/site-home.webp) |
| `site/home/job.note.title` | Say it right on the photo. | Dites-le directement sur la photo. | Website: home |
| `site/home/job.note.body` | Drop a text bubble, pick one of three typefaces and draw straight on the picture. Add an emoji if the moment calls for it. | Posez une bulle de texte, choisissez l’une des trois polices et dessinez à même l’image. Ajoutez un emoji si le moment s’y prête. | Website: home |
| `site/home/job.note.alt` | Naji, a chestnut horse, under a tree in his pasture, with a text bubble reading Meet Naji!, a red arrow drawn to his face and a heart emoji. | Naji, un cheval alezan, sous un arbre dans son pré, avec une bulle de texte où on lit Meet Naji!, une flèche rouge dessinée vers sa tête et un emoji cœur. | Website: home |
| `site/home/job.cleanup.who` | Photo cleanup | Nettoyage d’une photo | [Website: /](shots/fr/site-home.webp) |
| `site/home/job.cleanup.title` | Crop it, brighten it, erase the stray sign. | Recadrez, éclaircissez, effacez le panneau de trop. | Website: home |
| `site/home/job.cleanup.body` | Crop to the shape you need, press Auto for a starting point, then paint over the bin in the background and the Magic Eraser fills it in from the pixels around it. | Recadrez à la forme voulue, appuyez sur Auto pour un point de départ, puis peignez sur la poubelle à l’arrière-plan : la Gomme magique comble la zone avec les pixels voisins. | Website: home |
| `site/home/job.cleanup.alt` | A green Porsche under palm trees, split between Original on the left and Edited on the right. | Une Porsche verte sous des palmiers, partagée entre Originale à gauche et Modifiée à droite. | Website: home |
| `site/home/job.cleanup.chip` | Preset: Warm | Préréglage : Chaud | Website: home |
| `site/home/job.redact.who` | Redaction | Caviardage | [Website: /](shots/fr/site-home.webp) |
| `site/home/job.redact.title` | Hide what shouldn’t be seen. | Cachez ce qui ne doit pas être vu. | Website: home |
| `site/home/job.redact.body` | Blur a face, pixelate a number plate or put a black box over an address. Then keep the camera data, strip it, or drop just the GPS. | Floutez un visage, pixellisez une plaque d’immatriculation ou posez un rectangle noir sur une adresse. Puis gardez les infos de prise de vue, supprimez-les ou n’enlevez que le GPS. | Website: home |
| `site/home/job.redact.alt` | A grey SUV in a car park, with its number plate covered by a black box and the building behind it blurred. | Un SUV gris sur un parking, la plaque d’immatriculation couverte d’un rectangle noir et le bâtiment derrière lui flouté. | Website: home |
| `site/home/job.batch.who` | Batch resize | Redimensionnement par lot | [Website: /](shots/fr/site-home.webp) |
| `site/home/job.batch.title` | Forty product photos, one pass. | Quarante photos de produits, une passe. | Website: home |
| `site/home/job.batch.body` | Resize and compress a whole folder at once, crop them all to one shape, stamp your logo on every frame and export to WebP or AVIF for a faster page. | Redimensionnez et compressez tout un dossier d’un coup, recadrez toutes les photos à la même forme, apposez votre logo sur chacune et exportez en WebP ou AVIF pour une page plus rapide. | Website: home |
| `site/home/job.batch.alt` | Six car photos in a grid | Six photos de voitures dans une grille | Website: home |
| `site/home/job.batch.chip` | 6 photos · one pass | 6 photos · une passe | Website: home |
| `site/home/tools.title` | Every tool you’d reach for. None you’d have to learn. | Tous les outils que vous cherchez. Aucun à apprendre. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tools.deck` | All of it is free, and with a photo open it keeps working if the network drops. Your edits are kept in this browser between visits; sign in only if you want them on another machine, a share link, or the AI tools. | Tout est gratuit et, avec une photo ouverte, tout continue de marcher si le réseau tombe. Vos retouches restent dans ce navigateur d’une visite à l’autre ; connectez-vous seulement si vous les voulez sur une autre machine, ou pour un lien de partage ou les outils IA. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tools.label` | {total} tools | {total} outils | Website: home |
| `site/home/tool.presets.name` | Presets | Préréglages | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.presets.text` | Twelve looks. Preview one on the photo before you keep it. | Douze styles. Voyez-en un sur la photo avant de le garder. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.presets.alt` | The editor in a Chrome window, open to Presets: a red Viper split between the original and a Mono preview. | L’éditeur dans une fenêtre Chrome, ouvert sur Préréglages : une Viper rouge partagée entre l’originale et un aperçu de Mono. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.wand.name` | Magic wand | Baguette magique | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.wand.text` | One click and the selection hugs the edge. Everything you do next stays inside it. | Un clic et la sélection épouse le bord. Tout ce que vous faites ensuite reste à l’intérieur. | Website: home |
| `site/home/tool.wand.alt` | The editor open to Magic Wand, with the sky selected right up to the roof and hood of a white Grand Wagoneer. | L’éditeur ouvert sur Baguette magique, avec le ciel sélectionné jusqu’au ras du toit et du capot d’un Grand Wagoneer blanc. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.brush.name` | Brush | Pinceau | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.brush.text` | Paint on the photo. Stroke Stabilizer smooths a shaky hand or a trackpad. | Peignez sur la photo. Le Stabilisateur de trait lisse une main qui tremble ou un trackpad. | Website: home |
| `site/home/tool.brush.alt` | The editor open to Brush, with a red circle and arrow painted around the headlight of a silver Porsche 911. | L’éditeur ouvert sur Pinceau, avec un cercle et une flèche rouges peints autour du phare d’une Porsche 911 argentée. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.shapes.name` | Shapes | Formes | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.shapes.text` | Boxes and callouts, with a corner radius and a sloppiness slider. | Des cadres et des bulles, avec un rayon des coins et un curseur d’irrégularité. | Website: home |
| `site/home/tool.shapes.alt` | The editor open to Shapes, with an orange rounded box around the front of a black Rivian and a circle around its back wheel. | L’éditeur ouvert sur Formes, avec un cadre orange arrondi autour de l’avant d’un Rivian noir et un cercle autour de sa roue arrière. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.pins.name` | Pins | Repères | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.pins.text` | Numbered or lettered pins, one on each step. | Des repères à chiffres ou à lettres, un par étape. | Website: home |
| `site/home/tool.pins.alt` | The editor open to Pins, with pins 1, 2 and 3 on the headlight, grille and wheel of a blue Buick Envision. | L’éditeur ouvert sur Repères, avec les repères 1, 2 et 3 sur le phare, la calandre et la roue d’un Buick Envision bleu. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.layers.name` | Layers | Calques | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.layers.text` | Move, resize or mask a layer. Real layers, so you can undo any of it. | Déplacez un calque, redimensionnez-le, ajoutez-lui un masque. De vrais calques : tout peut s’annuler. | Website: home |
| `site/home/tool.layers.alt` | The editor open to Layers, with the words Grand Wagoneer on their own layer over a photo of a black one, and the layer list on the right. | L’éditeur ouvert sur Calques, avec les mots Grand Wagoneer sur leur propre calque au-dessus de la photo d’un modèle noir, et la liste des calques à droite. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.resize.name` | Resize & Compress | Redimen&shy;sionner et compresser | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.resize.text` | One click to resize, one to compress, with the image weight shown against Google’s PageSpeed limit. | Un clic pour redimensionner, un autre pour compresser, avec le poids de l’image face à la limite PageSpeed de Google. | Website: home |
| `site/home/tool.resize.alt` | The editor open to Resize and Compress, with a gray Buick Envision scaled to 80 percent and its weight passing Google’s PageSpeed limit. | L’éditeur ouvert sur Redimensionner et compresser, avec un Buick Envision gris réduit à 80 pour cent et son poids sous la limite PageSpeed de Google. | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.batch.name` | Batch | Lot | [Website: /](shots/fr/site-home.webp) |
| `site/home/tool.batch.text` | Resize and compress a whole folder in one pass. | Redimensionnez et compressez tout un dossier en une passe. | Website: home |
| `site/home/tool.batch.alt` | The editor open to Batch Resize and Compress, with all eight car photos in the run, set to 800 pixels wide and WebP. | L’éditeur ouvert sur Redimensionner et compresser, dans Lot, avec les huit photos de voitures du lot, réglées sur 800 pixels de large et WebP. | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.off.cap` | Browser only · No sign-in | Navigateur seul · Sans compte | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.off.title` | Your photos stay on your computer. | Vos photos restent sur votre ordinateur. | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.off.lead` | Most online editors upload your picture the moment you open it. Image Horse crops, annotates and exports it inside this tab instead, with no upload and no account. | La plupart des éditeurs en ligne envoient votre image dès que vous l’ouvrez. Image Horse la recadre, l’annote et l’exporte dans cet onglet, sans envoi et sans compte. | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.off.hint` | Switch on to see what reaches a server. | Activez pour voir ce qui atteint un serveur. | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.on.cap` | Online features · Only if you use them | Fonctions en ligne · Seulement si vous les utilisez | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.on.title` | You choose what goes online. | Vous choisissez ce qui part en ligne. | Website: home |
| `site/home/runs.on.lead` | Everyday edits still run in your browser. The AI tools, sync and share links send images to a server, and only once you sign in and use them. | Les retouches de tous les jours restent dans votre navigateur. Les outils IA, la synchronisation et les liens de partage envoient des images à un serveur, et seulement une fois que vous vous connectez et que vous les utilisez. | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.on.hint` | Switch off for editing that never leaves the tab. | Désactivez pour une retouche qui ne quitte jamais l’onglet. | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.switch` | Online features | Fonctions en ligne | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.switch.off` | Browser only | Navigateur uniquement | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.switch.on` | Online tools | Outils en ligne | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.word.on` | ON | OUI | Website: home |
| `site/home/runs.word.off` | OFF | NON | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.disclaim` | Preview only · Your settings won’t change | Simple aperçu · Vos paramètres ne changent pas | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.filter` | Filter by where it runs | Filtrer selon l’endroit où ça tourne | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.filter.all` | Everything | Tout | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.filter.local` | On your computer | Sur votre ordinateur | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.filter.server` | On a server | Sur un serveur | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.table` | Every operation, and where it runs | Chaque opération, et où elle tourne | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.tag.local` | In your browser | Dans le navigateur | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.tag.optional` | Online · optional | En ligne · en option | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.tag.off` | Online · off | En ligne · inactif | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.weight` | \<b>1 MB\</b> is the whole editor to download, smaller than most photos you’ll open in it. After that, your computer does the work. | \<b>1 Mo\</b>, c’est tout l’éditeur à télécharger, moins que la plupart des photos que vous y ouvrirez. Ensuite, c’est votre ordinateur qui travaille. | [Website: /](shots/fr/site-home.webp) |
| `site/home/runs.voice` | One more, with no sign-in: \<b>Voice commands\</b> (Beta). Your browser sends what you say to its maker to turn it into text. Never a photo, and nothing to us. | Encore une, sans se connecter : \<b>Commandes vocales\</b> (Beta). Votre navigateur envoie ce que vous dites à l’entreprise qui le développe pour en faire du texte. Jamais une photo, et rien chez nous. | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.adjust.op` | Crop, resize, filters, presets | Recadrage, taille, filtres, préréglages | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.adjust.detail` | Your processor does the maths, in the page | Votre processeur fait les calculs, dans la page | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.annotate.op` | Arrows, pins, text, blur and redaction | Flèches, repères, texte, flou et caviardage | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.annotate.detail` | Real layers, so you can move or undo any of it | De vrais calques : tout peut se déplacer ou s’annuler | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.shrink.op` | Shrinking to PNG · JPEG · WebP · AVIF | Réduction en PNG · JPEG · WebP · AVIF | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.shrink.detail` | One click to resize, one to compress | Un clic pour redimensionner, un autre pour compresser | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.history.op` | Your originals and edit history | Vos originaux et l’historique des retouches | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.history.detail` | Kept in this browser, undo to 1000 steps | Gardés dans ce navigateur, jusqu’à 1000 étapes à annuler | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.camera.op` | Camera data (location, device) | Infos de prise de vue (lieu, appareil) | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.camera.detail` | Keep it, strip it, or drop just the GPS | Gardez-les, supprimez-les ou n’enlevez que le GPS | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.ai.op` | Remove background, remove object, read text | Supprimer l’arrière-plan, supprimer un objet, lire du texte | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.ai.detail` | AI models that don’t fit in a browser. Sign in first | Des modèles IA trop gros pour un navigateur. Connectez-vous d’abord | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.sync.op` | Sync and share links | Synchronisation et liens de partage | [Website: /](shots/fr/site-home.webp) |
| `site/home/op.sync.detail` | Optional. Local editing needs no upload | Facultatif. La retouche locale n’envoie rien | [Website: /](shots/fr/site-home.webp) |
| `site/home/files.title` | Open a layered file, right here. | Ouvrez un fichier à calques, ici même. | [Website: /](shots/fr/site-home.webp) |
| `site/home/files.deck` | Drop a .psd, .ora or .ihorse anywhere on this panel. It isn’t uploaded. Hide, reorder and save the layers, then export as PNG, layered PSD or .ora. \<a>More about OpenRaster\</a> | Déposez un .psd, .ora ou .ihorse n’importe où sur ce panneau. Il n’est pas envoyé. Cachez, réordonnez et enregistrez les calques, puis exportez en PNG, en PSD à calques ou en .ora. \<a>En savoir plus sur OpenRaster\</a> | [Website: /](shots/fr/site-home.webp) |
| `site/home/files.close` | Close file | Fermer le fichier | Website: home |
| `site/home/files.upload` | Upload file | Importer un fichier | [Website: /](shots/fr/site-home.webp) |
| `site/home/files.drop.title` | Drop a .psd, .ora or .ihorse file here | Déposez ici un fichier .psd, .ora ou .ihorse | [Website: /](shots/fr/site-home.webp) |
| `site/home/files.drop.sub` | The file is opened here, in this tab. | Le fichier s’ouvre ici, dans cet onglet. | [Website: /](shots/fr/site-home.webp) |
| `site/home/files.sample` | Open the sample | Ouvrir l’exemple | [Website: /](shots/fr/site-home.webp) |
| `site/home/files.preview` | Preview of {file}: {showing} of {total} layers showing. | Aperçu de {file} : calques affichés, {showing} sur {total}. | Website: home |
| `site/home/files.layers` | Layers, top first | Calques, de haut en bas | [Website: /openraster](shots/fr/site-openraster.webp) |
| `site/home/files.layers.showing` | Layers, top first · {showing} of {total} showing | Calques, de haut en bas · {showing} sur {total} à l’écran | Website: home |
| `site/home/files.layer.hide` | Hide {name} | Cacher {name} | Website: home |
| `site/home/files.layer.show` | Show {name} | Afficher {name} | Website: home |
| `site/home/files.layer.up` | Move {name} up | Monter {name} | Website: home |
| `site/home/files.layer.down` | Move {name} down | Descendre {name} | Website: home |
| `site/home/files.export` | Export | Exporter | [Website: /design-system](shots/fr/site-design-system.webp) |
| `site/home/files.export.psd` | Layered PSD | PSD à calques | Website: home |
| `site/home/files.note.ora` | .ora is the open layered format shared by Krita, GIMP and MyPaint: a ZIP with one PNG per layer. | .ora est le format ouvert à calques que partagent Krita, GIMP et MyPaint : un ZIP avec un PNG par calque. | Website: home |
| `site/home/files.note.ihorse` | .ihorse is Image Horse’s own project file. Text, arrows and pins stay editable in it; here they are drawn into their layers. \<a>Take one apart on the .ihorse page\</a>. | .ihorse est le fichier de projet propre à Image Horse. Les textes, flèches et repères y restent modifiables ; ici, ils sont dessinés dans leurs calques. \<a>Démontez-en un sur la page .ihorse\</a>. | Website: home |
| `site/home/files.note.psd` | .psd is Photoshop’s layered file. It opens here, no Photoshop needed, and saves as PNG, layered PSD or .ora. PSD in the editor is being built; see \<a>What’s coming\</a>. | .psd est le fichier à calques de Photoshop. Il s’ouvre ici, sans Photoshop, et s’enregistre en PNG, en PSD à calques ou en .ora. Le PSD dans l’éditeur est en chantier ; voir \<a>À venir\</a>. | Website: home |
| `site/home/files.note.psd.editor` | .psd is Photoshop’s layered file. Image Horse opens and saves it without Photoshop. | .psd est le fichier à calques de Photoshop. Image Horse l’ouvre et l’enregistre sans Photoshop. | Website: home |
| `site/home/files.loading` | Loading | Chargement | [Website: /](shots/fr/site-home.webp) |
| `site/home/files.status.opening` | Opening {file}… | Ouverture de {file}… | Website: home |
| `site/home/files.status.writing` | Writing… | Écriture… | Website: home |
| `site/home/files.status.saved` | Saved {file}, {size} | {file} enregistré, {size} | Website: home |
| `site/home/files.status.other` | {file} was not opened: this panel opens .psd, .ora and .ihorse files. | {file} n’a pas été ouvert : ce panneau ouvre les fichiers .psd, .ora et .ihorse. | Website: home |
| `site/home/files.error.type` | That isn't a .psd, .ora or .ihorse file. | Ce n’est pas un fichier .psd, .ora ou .ihorse. | Website: home |
| `site/home/files.error.read` | That file could not be read. | Impossible de lire ce fichier. | Website: home |
| `site/home/files.error.write` | That file could not be written. | Impossible d’écrire ce fichier. | Website: home |
| `site/home/files.error.sample` | The sample couldn't be downloaded. Upload a file instead. | Impossible de télécharger l’exemple. Importez plutôt un fichier. | Website: home |
| `site/home/files.formats` | File formats | Formats de fichier | [Website: /](shots/fr/site-home.webp) |
| `site/home/files.formats.label` | File format pages | Pages des formats de fichier | [Website: /](shots/fr/site-home.webp) |
| `site/home/naji.eyebrow` | The horse | Le cheval | [Website: /](shots/fr/site-home.webp) |
| `site/home/naji.title` | Named after Naji. | Baptisé d’après Naji. | [Website: /](shots/fr/site-home.webp) |
| `site/home/naji.alt` | Naji, a chestnut horse in a blue and patterned halter, standing under a tree in a fenced green pasture and looking straight at the camera. | Naji, un cheval alezan au licol bleu à motifs, debout sous un arbre dans un pré vert clôturé, regarde droit vers l’appareil. | [Website: /](shots/fr/site-home.webp) |
| `site/home/naji.1` | Naji — Arabic for “survivor” — is an Arabian horse. He is the only horse of his herd who survived, which is what the name means. | Naji (« survivant » en arabe) est un pur-sang arabe. Il est le seul cheval de son troupeau à avoir survécu, et c’est ce que dit son nom. | [Website: /](shots/fr/site-home.webp) |
| `site/home/naji.2` | He is why the editor is named after a horse. A workhorse is a tool that does the job and does not fuss. Image Horse. | C’est grâce à lui que l’éditeur porte le nom d’un cheval. Un cheval de trait est un outil qui fait le travail sans faire d’histoires. Image Horse. | [Website: /](shots/fr/site-home.webp) |
| `site/home/naji.more` | Read his story | Lire son histoire | [Website: /](shots/fr/site-home.webp) |
| `site/home/history.title` | How it got here. | Comment on en est arrivé là. | [Website: /](shots/fr/site-home.webp) |
| `site/home/history.deck` | Every frame is a real capture, linked back to the commit it came from. Drag the rail to walk the editor back through its own releases. | Chaque image est une vraie capture, avec un lien vers le commit dont elle vient. Faites glisser le curseur pour remonter les versions de l’éditeur. | [Website: /](shots/fr/site-home.webp) |
| `site/home/history.rail` | Show the editor as it looked at an earlier release | Montrer l’éditeur tel qu’il était dans une version précédente | [Website: /](shots/fr/site-home.webp) |
| `site/home/history.stop` | {date} — {note} | {date} : {note} | Website: home |
| `site/home/history.callouts` | What this screenshot points out | Ce que montre cette capture | [Website: /](shots/fr/site-home.webp) |
| `site/home/shot.tanstack.note` | Before there was an engine, and back when it was blue. A batch compressor on TanStack Start whose whole argument was the Core Web Vitals meter grading what came out. | Avant le moteur, et quand tout était encore bleu. Un compresseur par lot sur TanStack Start dont tout l’argument était la jauge Core Web Vitals qui notait le résultat. | Website: home |
| `site/home/shot.tanstack.alt` | The 2025 app in a navy-blue theme: twelve photo thumbnails across the top, each badged with a compression percentage, a photo of a city at sunset on the canvas, and a Resize & Optimize panel on the right with width and height sliders, an Aggressive compression level, a Core Web Vitals meter reading “Needs Improvement”, and a bulk zip download. | L’application de 2025 dans un thème bleu marine : douze vignettes en haut, chacune avec son pourcentage de compression, la photo d’une ville au coucher du soleil sur le canevas et, à droite, un panneau pour redimensionner et optimiser, avec des curseurs de largeur et de hauteur, un niveau de compression agressif, une jauge Core Web Vitals où on lit “Needs Improvement” et un téléchargement groupé en ZIP. | Website: home |
| `site/home/shot.yetAnother.note` | The rewrite that still called itself Yet Another Image App: ten color-coded tool squares, a text tool with three recent-text slots, and everything in JavaScript. | La réécriture qui s’appelait encore Yet Another Image App : dix carrés d’outils, chacun sa couleur, un outil Texte avec trois emplacements pour les textes récents, et tout en JavaScript. | Website: home |
| `site/home/shot.yetAnother.alt` | An early browser editor: a Tools panel of bright colored squares on the left over Font Size, Font Weight and Text Color controls, a photo captioned “The 90s” on the canvas, and a nine-photo gallery along the bottom. | Un des premiers éditeurs dans le navigateur : à gauche, un panneau d’outils aux carrés de couleurs vives au-dessus des réglages de taille, de graisse et de couleur du texte ; une photo légendée “The 90s” sur le canevas et une galerie de neuf photos en bas. | Website: home |
| `site/home/shot.rustWasm.note` | Three weeks into the Rust engine, on a Netlify subdomain and under the working title Clone Stamp Tool. The tool squares survived the rewrite; almost nothing else did. | Trois semaines après le début du moteur en Rust, sur un sous-domaine Netlify et sous le titre provisoire Clone Stamp Tool. Les carrés d’outils ont survécu à la réécriture ; presque rien d’autre. | Website: home |
| `site/home/shot.rustWasm.alt` | A browser window at rust-wasm-photo-tool.netlify.app: a Tools panel of colored squares with an Arrow & Pointer section — stroke width, arrow style, a ten-swatch color grid — a street photo on the canvas, and a gallery of twelve. | Une fenêtre de navigateur sur rust-wasm-photo-tool.netlify.app : un panneau d’outils aux carrés de couleur avec une section pour les flèches et les pointeurs (épaisseur du trait, style de flèche, grille de dix couleurs), une photo de rue sur le canevas et une galerie de douze. | Website: home |
| `site/home/shot.cloneReview.note` | The Review rail arrives on the right: History lists every step you took, and Layers is still a panel that says “Coming soon”. | Le panneau Vérifier arrive à droite : Historique liste chaque étape, et Calques n’est encore qu’un panneau qui dit « Bientôt ». | Website: home |
| `site/home/shot.cloneReview.alt` | The editor with a Clone, Stamps and Emojis panel on the left — brush size, hardness and opacity — a photo annotated with a drawn heart and a “Touching Grass” speech bubble, and a Review rail on the right listing History entries. | L’éditeur avec, à gauche, un panneau de duplication, de tampons et d’emojis (taille, dureté et opacité du pinceau), une photo annotée d’un cœur dessiné et d’une bulle où on lit “Touching Grass”, et à droite le panneau Vérifier avec les entrées d’Historique. | Website: home |
| `site/home/shot.textBubble.note` | A week later the text tool grows speech bubbles — style, padding, corners, tail direction — and the layer stack goes behind a sign-in. | Une semaine plus tard, l’outil Texte gagne des bulles, avec style, marge interne, coins et direction de la queue, et les calques passent derrière une connexion. | Website: home |
| `site/home/shot.textBubble.alt` | The editor's Text panel open on Background settings — bubble style, color swatches, padding, corners and tail direction — beside a Tokyo street photo carrying two speech-bubble captions. | Le panneau Texte de l’éditeur ouvert sur les réglages d’arrière-plan (style de bulle, nuancier, marge interne, coins et direction de la queue) à côté d’une photo de rue à Tokyo avec deux bulles de texte. | Website: home |
| `site/home/shot.aiTools.note` | The server-side work gets a panel of its own — background removal, text extraction, object removal — and it is the only panel that reaches a server. | Le travail côté serveur a droit à son propre panneau, avec la suppression d’arrière-plan, l’extraction de texte et la suppression d’objets, et c’est le seul panneau qui atteint un serveur. | Website: home |
| `site/home/shot.aiTools.alt` | The editor with an AI Tools panel on the left — Remove Background, Extract Text, Remove Object, and a grayed-out 4× Upscale marked Coming Soon — a white Fiat 500 ringed in red and labeled “Window Repair” on the canvas, with History and Layers on the right. | L’éditeur avec un panneau d’outils IA à gauche (supprimer l’arrière-plan, extraire le texte, supprimer un objet, et un agrandissement 4× grisé, annoncé pour bientôt), une Fiat 500 blanche entourée de rouge avec l’étiquette “Window Repair” sur le canevas, et Historique et Calques à droite. | Website: home |
| `site/home/shot.aiTools.callout.history` | \<b>History\</b> — every step you took, newest last. Click one to jump back to that moment; it survives a reload. | \<b>Historique :\</b> chaque étape, la plus récente en dernier. Cliquez sur l’une d’elles pour revenir à ce moment ; il survit à un rechargement. | Website: home |
| `site/home/shot.stabilizer.note` | The toolbar settles into five groups and stops being a color chart. Paint gains the Stroke Stabilizer; the whole interface goes quiet so the photo can be loud. | La barre d’outils se range en cinq groupes et cesse d’être un nuancier. La peinture gagne le Stabilisateur de trait ; toute l’interface se fait discrète pour laisser parler la photo. | Website: home |
| `site/home/shot.stabilizer.alt` | The editor in its quiet dark palette: a monochrome tool rail, a Paint panel with brush size, opacity, hardness, a color row and Stroke Stabilizer set to Off, a Tokyo crossing on the canvas, and twelve photos in the gallery strip. | L’éditeur dans sa palette sombre et discrète : une barre d’outils monochrome, un panneau de peinture avec taille, opacité et dureté du pinceau, une rangée de couleurs et le Stabilisateur de trait désactivé, un carrefour de Tokyo sur le canevas et douze photos dans la bande de la galerie. | Website: home |
| `site/home/shot.stabilizer.callout.stabilizer` | \<b>Stroke Stabilizer\</b> smooths a shaky hand or trackpad while you draw — the line follows a steadied cursor. Off, Low, Med or High. | \<b>Stabilisateur de trait :\</b> il lisse une main qui tremble ou un trackpad pendant que vous dessinez ; la ligne suit un curseur stabilisé. Non, faible, moyen ou fort. | Website: home |
| `site/home/shot.august.note` | Magic-wand select, real layer stacks, undo to a thousand steps — and a 310 KB engine doing all of it inside the tab. | Sélection à la baguette magique, vrais calques, mille étapes à annuler, et un moteur de 310 Ko qui fait tout cela dans l’onglet. | Website: home |
| `site/home/shot.august.alt` | The Image Horse editor open on a photo of a white Mercedes SUV, a magic-wand selection marching around the bonnet, with the Wand and Selection panels on the left and History and Layers on the right — five photos in the gallery strip below, all held in the browser. | L’éditeur Image Horse ouvert sur la photo d’un SUV Mercedes blanc, une sélection à la baguette magique autour du capot, les panneaux Baguette et Sélection à gauche, Historique et Calques à droite ; en bas, cinq photos dans la bande de la galerie, toutes gardées dans le navigateur. | Website: home |
| `site/home/shot.august.callout.wand` | \<b>Magic wand → mask.\</b> One click on the bonnet and the marching ants hug its edge. Everything you do next — blur, recolor, cut, copy — stays inside it. | \<b>Baguette magique → masque.\</b> Un clic sur le capot et les pointillés épousent son bord. Tout ce que vous faites ensuite (flouter, recolorer, couper, copier) reste à l’intérieur. | Website: home |
| `site/home/shot.september.note` | Presets you preview on the photo before you keep them, an Original / Edited split to see what changed, and a Viper shrunk 92% without leaving the tab. | Des préréglages à voir sur la photo avant de les garder, une vue Originale / Modifiée pour comparer, et une Viper allégée de 92 % sans quitter l’onglet. | Website: home |
| `site/home/shot.september.alt` | The Image Horse editor open on a photo of a red Viper parked by the ocean, split down the middle between Original and Edited, with the Presets panel on the left previewing Enhance and History, Layers and a histogram on the right — eight cars in the gallery strip below, the Viper tagged −92%. | L’éditeur Image Horse ouvert sur la photo d’une Viper rouge garée au bord de l’océan, coupée en deux entre Originale et Modifiée, avec le panneau Préréglages en aperçu à gauche, et Historique, Calques et un histogramme à droite ; en bas, huit voitures dans la bande de la galerie, la Viper marquée −92 %. | Website: home |
| `site/home/shot.september.callout.compare` | \<b>Original ⟷ Edited\</b> side by side. | \<b>Originale ⟷ Modifiée\</b> côte à côte. | Website: home |
| `site/home/shot.september.callout.compress` | \<b>Compress All\</b> — every photo to your target size or smaller, one pass. | \<b>Tout compresser :\</b> chaque photo au poids visé ou en dessous, en une passe. | Website: home |
| `site/home/shot.september.callout.saved` | \<b>−92%\</b> — the thumbnail says what each photo saved. | \<b>−92 % :\</b> la vignette dit ce que chaque photo a gagné. | Website: home |
| `site/home/shot.october.note` | A histogram under the presets that moves while you preview, Select ▾ to tick photos by a rule, and a Cayenne under the palms going warm before you commit to it. | Un histogramme sous les préréglages qui bouge pendant l’aperçu, Sélectionner ▾ pour cocher des photos selon un critère, et une Cayenne sous les palmiers qui se réchauffe avant que vous ne décidiez. | Website: home |
| `site/home/shot.october.alt` | The Image Horse editor open on a photo of a green Porsche Cayenne parked under palm trees beside a cream wall, split down the middle between Original and Edited, with the Presets panel on the left previewing Warm above a histogram, and History and Layers on the right — nine cars in the gallery strip below. | L’éditeur Image Horse ouvert sur la photo d’une Porsche Cayenne verte garée sous des palmiers près d’un mur crème, coupée en deux entre Originale et Modifiée, avec le panneau Préréglages à gauche montrant Chaud au-dessus d’un histogramme, et Historique et Calques à droite ; en bas, neuf voitures dans la bande de la galerie. | Website: home |
| `site/home/shot.october.callout.presets` | \<b>Presets\</b> — preview before you keep. | \<b>Préréglages :\</b> un aperçu avant de garder. | Website: home |
| `site/home/shot.october.callout.histogram` | \<b>Histogram\</b> — pinned under the presets, and it moves while you preview. | \<b>Histogramme :\</b> fixé sous les préréglages, il bouge pendant l’aperçu. | Website: home |
| `site/home/shot.october.callout.select` | \<b>Select ▾\</b> — tick photos by a rule: portrait, landscape, edited, larger than a size. | \<b>Sélectionner ▾\</b> coche des photos selon un critère : portrait, paysage, modifiées, plus lourdes qu’un certain poids. | Website: home |
| `site/home/shot.batch.note` | Batch has two groups now. Set one size for the whole folder, tick the photos that need their own, and one button resizes both. | Lot a maintenant deux groupes. Choisissez une taille pour tout le dossier, cochez les photos qui ont besoin de la leur, et un seul bouton redimensionne les deux. | [Website: /](shots/fr/site-home.webp) |
| `site/home/shot.batch.alt` | The Image Horse editor in a browser window, open to Batch Resize and Compress: eight car photos in the grid, each with an Exception tick box, and the Main and Exceptions switch at the top of the panel. | L’éditeur Image Horse dans une fenêtre de navigateur, ouvert sur Redimensionner et compresser dans Lot : huit photos de voitures dans la grille, chacune avec une case Exception, et le sélecteur Principal et Exceptions en haut du panneau. | [Website: /](shots/fr/site-home.webp) |
| `site/home/shot.batch.callout.groups` | \<b>Main \| Exceptions\</b> — one size for the folder, another for the photos you tick. | \<b>Principal \| Exceptions :\</b> une taille pour le dossier, une autre pour les photos cochées. | [Website: /](shots/fr/site-home.webp) |
| `site/home/shot.batch.callout.exception` | \<b>Exception\</b> — every photo in the grid has its own tick box. | \<b>Exception :\</b> chaque photo de la grille a sa propre case à cocher. | [Website: /](shots/fr/site-home.webp) |
| `site/home/more.label` | More to read | À lire aussi | [Website: /](shots/fr/site-home.webp) |
| `site/home/more.beta.tab` | Beta · behind a flag | Beta · à activer | [Website: /](shots/fr/site-home.webp) |
| `site/home/more.beta.title` | Try what’s still being built. | Essayez ce qui est encore en chantier. | [Website: /](shots/fr/site-home.webp) |
| `site/home/more.beta.body` | Some features are finished enough to use but not switched on yet. Turn one on and it opens in the editor. | Certaines fonctions sont assez abouties pour servir, mais pas encore activées. Activez-en une et elle s’ouvre dans l’éditeur. | [Website: /](shots/fr/site-home.webp) |
| `site/home/more.beta.link` | See what’s coming | Voir ce qui arrive | [Website: /](shots/fr/site-home.webp) |
| `site/home/more.post.tab` | Latest post · {date} | Dernier · {date} | Website: home |
| `site/home/more.post.link` | Read the post | Lire l’article | [Website: /](shots/fr/site-home.webp) |
| `site/home/more.learn.tab` | Learn · Architecture | Découvrir · Architecture | [Website: /](shots/fr/site-home.webp) |
| `site/home/more.learn.title` | One plane is the editor. The other is optional. | Une moitié est l’éditeur. L’autre est facultative. | [Website: /](shots/fr/site-home.webp) |
| `site/home/more.learn.body` | The editor is Rust compiled to WebAssembly, running on your machine. The server handles sign-in, sync and share links, and the editor works with it switched off. | L’éditeur est du Rust compilé en WebAssembly, qui tourne sur votre machine. Le serveur gère la connexion, la synchronisation et les liens de partage, et l’éditeur marche sans lui. | [Website: /](shots/fr/site-home.webp) |
| `site/home/more.learn.link` | Read how it’s built | Lire comment c’est fait | [Website: /](shots/fr/site-home.webp) |
| `site/home/close.title` | Open an image. That’s the whole signup. | Ouvrez une image. L’inscription s’arrête là. | [Website: /](shots/fr/site-home.webp) |
| `site/home/close.license` | MIT licensed · open source | Licence MIT · open source | [Website: /](shots/fr/site-home.webp) |

## The website's header and footer (222)

| Line | English | French | Where |
| --- | --- | --- | --- |
| `site/site/skip` | Skip to content | Aller au contenu | [Website: /](shots/fr/site-home.webp) |
| `site/site/editor.open` | Open the editor | Ouvrir l’éditeur | [Website: /](shots/fr/site-home.webp) |
| `site/site/editor.open.short` | Open editor | Ouvrir l’éditeur | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.main` | Main | Navigation principale | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.home` | Home | Accueil | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.tools` | Tools | Outils | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.learn` | Learn | Découvrir | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.pricing` | Pricing | Tarifs | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.contact` | Contact | Contact | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.search` | Search | Rechercher | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.search.label` | Search this site | Rechercher sur ce site | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.search.keys` | Search this site ({keys}) | Rechercher sur ce site ({keys}) | [Website: /about](shots/fr/site-about.webp) |
| `site/site/header.menu` | Menu | Menu | [Website: /design-system](shots/fr/site-design-system.webp) |
| `site/site/header.menu.open` | Open the menu | Ouvrir le menu | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.menu.close` | Close | Fermer | Website: every page's header and footer |
| `site/site/header.menu.all` | All pages | Toutes les pages | [Website: /sitemap](shots/fr/site-sitemap.webp) |
| `site/site/header.menu.rest` | The rest | Le reste | Website: every page's header and footer |
| `site/site/header.menu.pages` | {count} page \| {count} pages | {count} page \| {count} pages | Website: every page's header and footer |
| `site/site/header.server` | Runs on a server | Tourne sur un serveur | [Website: /background-remover](shots/fr/site-background-remover.webp) |
| `site/site/header.both` | AI pass on a server | Passe IA sur un serveur | Website: every page's header and footer |
| `site/site/header.tools.eye` | The principle | Le principe | [Website: /background-remover](shots/fr/site-background-remover.webp) |
| `site/site/header.tools.title` | An image editor with no upload. | Un éditeur d’images sans aucun envoi. | Website: every page's header and footer |
| `site/site/header.tools.desc` | Your pictures stay on your computer. Point at a tool to see what it does, and whether any part of it needs a server. | Vos images restent sur votre ordinateur. Pointez un outil pour voir ce qu’il fait et si une partie a besoin d’un serveur. | Website: every page's header and footer |
| `site/site/header.tools.foot` | The no-upload page | La page « sans envoi » | Website: every page's header and footer |
| `site/site/header.learn.eye` | Learn | Découvrir | [Website: /](shots/fr/site-home.webp) |
| `site/site/header.learn.title` | How it's built, and why. | Comment c’est fait, et pourquoi. | Website: every page's header and footer |
| `site/site/header.learn.desc` | The architecture, the writing, the release log, the feature list, and the people. Point at anything on the right to see what's behind it. | L’architecture, les articles, le journal des versions, la liste des fonctions et les personnes. Pointez un élément à droite pour voir ce qu’il y a derrière. | Website: every page's header and footer |
| `site/site/header.learn.foot` | Start with Architecture | Commencer par l’architecture | Website: every page's header and footer |
| `site/site/language.label` | Language: {language} | Langue : {language} | Website: every page's header and footer |
| `site/site/language.title` | Language | Langue | [Website: /](shots/fr/site-home.webp) |
| `site/site/language.beta` | Beta | Beta | [Website: /](shots/fr/site-home.webp) |
| `site/site/language.correct` | Send a correction | Envoyer une correction | [Website: /](shots/fr/site-home.webp) |
| `site/site/language.correct.tip` | Select the wrong words first and they come along. | Sélectionnez d’abord les mots en cause : ils seront joints. | [Website: /](shots/fr/site-home.webp) |
| `site/site/banner.label` | Announcement | Annonce | [Website: /](shots/fr/site-home.webp) |
| `site/site/banner.naji` | We’re working on bringing \<b>Naji\</b> — the horse behind the name — home to the First Coast. | Nous préparons le retour à la maison de \<b>Naji\</b>, le cheval qui a donné son nom à l’éditeur, sur la First Coast. | [Website: /](shots/fr/site-home.webp) |
| `site/site/footer.line` | Your pictures, your computer. The cloud only when you ask. | Vos images, votre ordinateur. Le cloud, seulement quand vous le demandez. | [Website: /](shots/fr/site-home.webp) |
| `site/site/footer.about` | Image Horse is a free online photo editor for cropping, resizing, annotating, compressing, retouching and organizing images. Most editing happens directly in your browser, so your photos don’t need to be uploaded just to edit them. | Image Horse est un éditeur de photos en ligne gratuit pour recadrer, redimensionner, annoter, compresser, retoucher et organiser vos images. L’essentiel se passe directement dans votre navigateur : vos photos n’ont pas besoin d’être envoyées pour être modifiées. | [Website: /](shots/fr/site-home.webp) |
| `site/site/footer.tools` | Tools | Outils | [Website: /](shots/fr/site-home.webp) |
| `site/site/footer.formats` | File formats | Formats de fichier | [Website: /](shots/fr/site-home.webp) |
| `site/site/footer.learn` | Learn | Découvrir | [Website: /](shots/fr/site-home.webp) |
| `site/site/footer.seeAll` | {label} · see all | {label} · tout voir | Website: every page's header and footer |
| `site/site/footer.copyright` | © {year} Chris Lane Jones. Made with ♥ from Florida. The source code is MIT licensed. | © {year} Chris Lane Jones. Fait avec ♥ en Floride. Le code source est sous licence MIT. | [Website: /](shots/fr/site-home.webp) |
| `site/site/footer.github` | Source on GitHub | Code sur GitHub | [Website: /](shots/fr/site-home.webp) |
| `site/site/footer.designSystem` | Design System | Design system | [Website: /](shots/fr/site-home.webp) |
| `site/site/take.title` | Take it with you | À emporter | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/site/take.newTab` | (opens in a new tab) | (s’ouvre dans un nouvel onglet) | [Website: /architecture](shots/fr/site-architecture.webp) |
| `site/site/404.title` | Page not found — Image Horse | Page introuvable — Image Horse | Website: every page's header and footer |
| `site/site/404.eye` | Error 404 · page missing | Erreur 404 · page manquante | Website: every page's header and footer |
| `site/site/404.heading` | That trail doesn’t go \<mark>anywhere.\</mark> | Ce sentier ne mène \<mark>nulle part.\</mark> | Website: every page's header and footer |
| `site/site/404.lede` | The page may have moved. Let’s get you back on track. | La page a peut-être été déplacée. Retrouvons le chemin. | Website: every page's header and footer |
| `site/site/404.home` | Go home | Aller à l’accueil | Website: every page's header and footer |
| `site/site/404.map` | Browse the site map | Voir le plan du site | Website: every page's header and footer |
| `site/site/404.art` | A bay horse stepping out through a torn hole in the page, looking back with a folded trail map in its mouth. | Un cheval bai sort par un trou déchiré dans la page et regarde en arrière, une carte des sentiers pliée dans la bouche. | Website: every page's header and footer |
| `site/site/404.popular` | Popular destinations | Destinations populaires | Website: every page's header and footer |
| `site/site/404.popular.tools` | Explore the tools | Découvrir les outils | Website: every page's header and footer |
| `site/site/404.popular.png` | Convert .ora to PNG | Convertir un .ora en PNG | [Website: /ora-to-png](shots/fr/site-ora-to-png.webp) |
| `site/site/404.popular.log` | Trail Log | Trail Log | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.group.enhance` | Enhance | Améliorer | [Website: /annotate-image](shots/fr/site-annotate-image.webp) |
| `site/site/nav.group.select` | Select | Sélectionner | [Website: /background-remover](shots/fr/site-background-remover.webp) |
| `site/site/nav.group.create` | Create | Créer | [Website: /annotate-image](shots/fr/site-annotate-image.webp) |
| `site/site/nav.group.edit` | Edit | Modifier | [Website: /annotate-image](shots/fr/site-annotate-image.webp) |
| `site/site/nav.group.batch` | Batch | Lot | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.photo-editor.title` | Photo editor | Éditeur de photos | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.photo-editor.desc` | Crop, Auto tone, brightness, contrast, twelve presets. | Recadrage, tons automatiques, luminosité, contraste, douze préréglages. | [Website: /annotate-image](shots/fr/site-annotate-image.webp) |
| `site/site/nav.photo-editor.detail` | Crop with rule-of-thirds guides, press Auto for a starting point, then fix brightness, contrast, shadows and highlights, or set levels against a live histogram. Twelve one-click presets preview on your own photo before you keep one. Every step is an undo entry, and nothing leaves your computer. | Recadrez avec les repères de la règle des tiers, appuyez sur Auto pour un point de départ, puis corrigez la luminosité, le contraste, les ombres et les hautes lumières, ou réglez les niveaux sur un histogramme en direct. Douze préréglages en un clic s’affichent sur votre propre photo avant que vous en gardiez un. Chaque étape s’annule, et rien ne quitte votre ordinateur. | [Website: /photo-editor](shots/fr/site-photo-editor.webp) |
| `site/site/nav.image-compressor.title` | Image compressor | Compresseur d’images | [Website: /batch-image-editor](shots/fr/site-batch-image-editor.webp) |
| `site/site/nav.image-compressor.short` | Compress | Compres&shy;ser | Website: every page's header and footer |
| `site/site/nav.image-compressor.desc` | Resize, set the quality, see the weight against Google's limit. | Redimensionnez, réglez la qualité, comparez le poids à la limite de Google. | [Website: /batch-image-editor](shots/fr/site-batch-image-editor.webp) |
| `site/site/nav.image-compressor.detail` | Type a size or drag Scale, set the quality, and the panel shows what the file Apply would write actually weighs — next to the limit Google PageSpeed uses for that many pixels, with Pass or Over. Or skip the sliders: Resize Image and Compress Image each apply in one click. It all runs on your own machine, and Compress All does the whole gallery in one pass. | Tapez une taille ou faites glisser Échelle, réglez la qualité, et le panneau affiche le poids réel du fichier qu’Appliquer écrirait, à côté de la limite que Google PageSpeed retient pour ce nombre de pixels, avec Conforme ou Dépassé. Ou laissez les curseurs : Redimensionner et Compresser s’appliquent chacun en un clic. Tout se passe sur votre machine, et Tout compresser traite la galerie entière en une passe. | [Website: /image-compressor](shots/fr/site-image-compressor.webp) |
| `site/site/nav.crop-image.title` | Crop an image | Recadrer une image | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.crop-image.short` | Crop | Recadrer | Website: every page's header and footer |
| `site/site/nav.crop-image.desc` | A frame with eight handles and thirds guides, free or locked to a ratio. | Un cadre à huit poignées et repères des tiers, libre ou à proportions fixes. | [Website: /crop-image](shots/fr/site-crop-image.webp) |
| `site/site/nav.crop-image.detail` | Drag a frame with eight handles and rule-of-thirds guides, or lock it to a ratio. The crop is done by your own computer, and every crop is a step you can undo. Got a folder to do? Crop every photo to the same shape in one pass. | Faites glisser un cadre à huit poignées avec les repères de la règle des tiers, ou verrouillez-le sur des proportions. C’est votre ordinateur qui recadre, et chaque recadrage est une étape que vous pouvez annuler. Tout un dossier à traiter ? Recadrez toutes les photos à la même forme en une passe. | [Website: /crop-image](shots/fr/site-crop-image.webp) |
| `site/site/nav.resize-image.title` | Resize an image | Redimensionner une image | [Website: /crop-image](shots/fr/site-crop-image.webp) |
| `site/site/nav.resize-image.short` | Resize | Redimen&shy;sionner | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.resize-image.desc` | Type a width and height, or press once to fit within 2500 px. | Tapez une largeur et une hauteur, ou un seul clic pour tenir dans 2500 px. | [Website: /crop-image](shots/fr/site-crop-image.webp) |
| `site/site/nav.resize-image.detail` | Type a width and height, or drag Scale, and the panel shows what the file would actually weigh before you apply. Or press Resize Image once and the photo is fitted within 2500 px a side. It all runs on your own machine. | Tapez une largeur et une hauteur, ou faites glisser Échelle, et le panneau affiche le poids réel du fichier avant que vous appliquiez. Ou appuyez une fois sur Redimensionner et la photo tient dans 2500 px de côté. Tout se passe sur votre machine. | [Website: /resize-image](shots/fr/site-resize-image.webp) |
| `site/site/nav.background-remover.title` | Background remover | Supprimer l’arrière-plan | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.background-remover.short` | Remove back&shy;ground | Suppr. arrière-plan | Website: every page's header and footer |
| `site/site/nav.background-remover.desc` | Cut the subject out cleanly. rembg, on a server. | Détourez le sujet proprement. rembg, sur un serveur. | [Website: /background-remover](shots/fr/site-background-remover.webp) |
| `site/site/nav.background-remover.detail` | One click and the subject is lifted off its background with a clean edge. This one runs on a server we pay for, so it needs a Pro account and online features switched on. The photo goes up and the cut-out comes back. | Un clic et le sujet se détache de son arrière-plan avec un bord net. Cet outil tourne sur un serveur que nous payons : il faut un compte Pro et les fonctions en ligne activées. La photo part et l’image détourée revient. | [Website: /background-remover](shots/fr/site-background-remover.webp) |
| `site/site/nav.remove-object-from-photo.title` | Remove an object | Supprimer un objet | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.remove-object-from-photo.short` | Remove object | Supprimer un objet | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.remove-object-from-photo.desc` | Paint over it. Magic eraser locally; an AI pass on Pro. | Peignez dessus. Gomme magique chez vous ; une passe IA avec Pro. | [Website: /background-remover](shots/fr/site-background-remover.webp) |
| `site/site/nav.remove-object-from-photo.detail` | Paint over the thing you want gone. The Magic Eraser fills it in from the surrounding pixels on your own machine, free. For harder cases, Pro adds an AI pass that runs on a server and sends back a cleaner fill. | Peignez sur ce que vous voulez faire disparaître. La Gomme magique comble la zone avec les pixels voisins sur votre propre machine, gratuitement. Pour les cas plus difficiles, Pro ajoute une passe IA qui tourne sur un serveur et renvoie un remplissage plus propre. | [Website: /remove-object-from-photo](shots/fr/site-remove-object-from-photo.webp) |
| `site/site/nav.annotate-image.title` | Annotate an image | Annoter une image | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.annotate-image.short` | Annotate | Annoter | [Website: /features](shots/fr/site-features.webp) |
| `site/site/nav.annotate-image.desc` | Arrows, boxes, circles, triangles, stars, numbered pins, text bubbles, emoji. | Flèches, cadres, cercles, triangles, étoiles, repères numérotés, bulles de texte, emojis. | [Website: /annotate-image](shots/fr/site-annotate-image.webp) |
| `site/site/nav.annotate-image.detail` | Arrows, boxes, circles, diamonds, triangles, stars, numbered pins, speech bubbles, text in real typefaces, emoji, and stamps with any word (APPROVED, PAID…) that you can retype later. Turn any shape by its handle. Everything stays an object you can move, recolor or delete until you export. Snap to a nine-cell grid to line things up. | Flèches, cadres, cercles, losanges, triangles, étoiles, repères numérotés, bulles, texte dans de vraies polices, emojis et tampons avec le mot de votre choix (APPROUVÉ, PAYÉ…) que vous pouvez retaper ensuite. Faites pivoter une forme par sa poignée. Tout reste un objet à déplacer, recolorer ou supprimer jusqu’à l’export. Aimantez à une grille de neuf cases pour aligner. | [Website: /annotate-image](shots/fr/site-annotate-image.webp) |
| `site/site/nav.clone-stamp.title` | Clone stamp | Tampon de duplication | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.clone-stamp.short` | Clone stamp | Dupli&shy;cation | Website: every page's header and footer |
| `site/site/nav.clone-stamp.desc` | Paint one part of a photo over another. | Peignez une partie de la photo sur une autre. | [Website: /annotate-image](shots/fr/site-annotate-image.webp) |
| `site/site/nav.clone-stamp.detail` | Alt-click a source point, then paint: the pixels from the source follow your brush. Adjustable size, hardness, opacity and spacing, with the Stroke Stabilizer steadying your hand. | Alt-clic sur un point source, puis peignez : les pixels de la source suivent votre pinceau. Taille, dureté, opacité et espacement réglables, avec le stabilisateur de trait pour assurer votre main. | [Website: /clone-stamp](shots/fr/site-clone-stamp.webp) |
| `site/site/nav.pixelate-image.title` | Pixelate an image | Pixelliser une image | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.pixelate-image.short` | Pixelate | Pixel&shy;liser | Website: every page's header and footer |
| `site/site/nav.pixelate-image.desc` | Block out a face, a plate, a password. | Masquez un visage, une plaque, un mot de passe. | [Website: /annotate-image](shots/fr/site-annotate-image.webp) |
| `site/site/nav.pixelate-image.detail` | Paint a region and it turns to blocks; choose the block size. Or use the black-box redaction for a hard cover. It happens on your computer, the original never goes anywhere, and a flat export carries the blocks, not the pixels under them. | Peignez une zone et elle se change en blocs ; vous choisissez leur taille. Ou caviardez avec un rectangle noir pour tout couvrir. Cela se passe sur votre ordinateur, l’original ne va nulle part, et un export aplati contient les blocs, pas les pixels d’en dessous. | [Website: /pixelate-image](shots/fr/site-pixelate-image.webp) |
| `site/site/nav.blur-image.title` | Blur an image | Flouter une image | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.blur-image.short` | Blur | Flouter | Website: every page's header and footer |
| `site/site/nav.blur-image.desc` | Soften a background or hide a detail. | Adoucissez un arrière-plan ou cachez un détail. | [Website: /blur-image](shots/fr/site-blur-image.webp) |
| `site/site/nav.blur-image.detail` | Brush a blur over just the part you want softened, or blur the whole photo with a slider. Radius and strength are yours to set. Runs on your machine, and with a Beta switched on, on the graphics card. | Passez le flou au pinceau sur la seule partie à adoucir, ou floutez toute la photo avec un curseur. Vous réglez le rayon et l’intensité. Tourne sur votre machine et, avec une Beta activée, sur la carte graphique. | [Website: /blur-image](shots/fr/site-blur-image.webp) |
| `site/site/nav.batch-image-editor.title` | Batch image editor | Éditeur d’images par lot | [Website: /batch-image-editor](shots/fr/site-batch-image-editor.webp) |
| `site/site/nav.batch-image-editor.short` | Batch | Lot | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.batch-image-editor.desc` | Resize, compress, crop to one shape, stamp a logo, rename — one pass. | Redimensionner, compresser, recadrer, ajouter un logo, renommer : une passe. | [Website: /batch-image-editor](shots/fr/site-batch-image-editor.webp) |
| `site/site/nav.batch-image-editor.detail` | Load a folder's worth of photos and do one thing to all of them: resize, compress to a size, crop to one shape, stamp a logo or text, hide the same spot on every one, rename by pattern or by what the engine sees. One pass, on your own machine, then export the lot. | Chargez un dossier de photos et faites la même chose à toutes : redimensionner, compresser à un poids donné, recadrer à la même forme, ajouter un logo ou un texte, cacher le même endroit sur chacune, renommer selon un modèle ou selon ce que voit le moteur. Une passe, sur votre machine, puis exportez le tout. | [Website: /batch-image-editor](shots/fr/site-batch-image-editor.webp) |
| `site/site/nav.architecture.title` | Architecture | Architecture | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.architecture.short` | Archi&shy;tecture | Archi&shy;tecture | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.architecture.desc` | One half is the editor. The other half is optional. | Une moitié est l’éditeur. L’autre est facultative. | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.architecture.detail` | Two halves. One is the editor — Rust compiled to WebAssembly, running in a Web Worker on your machine, with your photos in the browser's own database. The other is a server for sign-in, sync, share links and AI passes, and the editor works with it switched off. The page draws where the line is, table by table. | Deux moitiés. L’une est l’éditeur : du Rust compilé en WebAssembly, dans un Web Worker sur votre machine, avec vos photos dans la base de données du navigateur. L’autre est un serveur pour la connexion, la synchronisation, les liens de partage et les passes IA, et l’éditeur marche sans elle. La page montre où passe la limite, table par table. | Website: every page's header and footer |
| `site/site/nav.blog.title` | Blog | Blog | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.blog.desc` | One decision per post, with the measurements. | Une décision par article, mesures à l’appui. | Website: every page's header and footer |
| `site/site/nav.blog.detail` | Longer than a changelog line. Each post takes one engineering decision — moving the engine off the main thread, keeping the editor working with no network — says what it cost, and shows the measurements behind it. | Plus long qu’une ligne de journal des versions. Chaque article prend une décision technique, comme sortir le moteur du fil principal ou faire marcher l’éditeur sans réseau, dit ce qu’elle a coûté et montre les mesures derrière. | Website: every page's header and footer |
| `site/site/nav.trail-log.title` | Trail Log | Trail Log | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.trail-log.desc` | Every release, newest first, and the commits behind them. | Toutes les versions, la plus récente d’abord, et leurs commits. | Website: every page's header and footer |
| `site/site/nav.trail-log.detail` | Every release, newest first, with the commits behind it. Press a month to narrow the log; the year pill brings it all back. Each month opens with what it amounted to. | Toutes les versions, la plus récente d’abord, avec les commits derrière chacune. Appuyez sur un mois pour resserrer le journal ; la pastille de l’année ramène tout. Chaque mois s’ouvre sur son bilan. | Website: every page's header and footer |
| `site/site/nav.features.title` | Features | Fonctions | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.features.desc` | The whole list — engine and interface. | La liste complète : moteur et interface. | Website: every page's header and footer |
| `site/site/nav.features.detail` | All the features from the repo's own list, regrouped by what you're trying to do — annotate, select, enhance, export. Each has a plain line and the engineering line underneath. | Toutes les fonctions de la liste du dépôt, regroupées selon ce que vous voulez faire : annoter, sélectionner, améliorer, exporter. Chacune a une ligne simple et, en dessous, la ligne technique. | Website: every page's header and footer |
| `site/site/nav.openraster.title` | OpenRaster (.ora) | OpenRaster (.ora) | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.openraster.short` | .ora files | Fichiers .ora | Website: every page's header and footer |
| `site/site/nav.openraster.desc` | Open a layered .psd or .ora here. Save it as PNG, PSD or .ora. | Ouvrez ici un .psd ou un .ora à calques. Enregistrez en PNG, PSD ou .ora. | Website: every page's header and footer |
| `site/site/nav.openraster.detail` | OpenRaster is the open layered format Krita, GIMP and MyPaint share. Drop a .ora on the page to see every layer, then save it as PNG, a layered PSD or a fresh .ora — all in the tab, never uploaded. | OpenRaster est le format ouvert à calques que partagent Krita, GIMP et MyPaint. Déposez un .ora sur la page pour voir tous ses calques, puis enregistrez-le en PNG, en PSD à calques ou en nouveau .ora, le tout dans l’onglet, sans aucun envoi. | Website: every page's header and footer |
| `site/site/nav.ihorse.title` | Project file (.ihorse) | Fichier de projet (.ihorse) | [Website: /features](shots/fr/site-features.webp) |
| `site/site/nav.ihorse.short` | .ihorse files | Fichiers .ihorse | Website: every page's header and footer |
| `site/site/nav.ihorse.desc` | Save the work, not just the picture. | Enregistrez le travail, pas seulement l’image. | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.ihorse.detail` | A .ihorse keeps every layer, mask and color overlay, and the text, arrows and pins you added, still editable. Open the sample on the page and take it apart: hide layers, inspect a mask, pick out an object — in the tab, never uploaded. | Un .ihorse garde tous les calques, masques et superpositions de couleur, et les textes, flèches et repères que vous avez ajoutés restent modifiables. Ouvrez l’exemple sur la page et démontez-le : cachez des calques, regardez un masque, choisissez un objet, dans l’onglet, sans aucun envoi. | Website: every page's header and footer |
| `site/site/nav.in-the-works.title` | What's coming | À venir | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.in-the-works.short` | What’s coming | À venir | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.in-the-works.desc` | Being built, decided, or thought about — it says which. | En chantier, décidé ou à l’étude : la page le dit. | Website: every page's header and footer |
| `site/site/nav.in-the-works.detail` | What's being built, what's decided, and what's still just an idea — it says which. No dates. When something lands it moves to the Trail Log. | Ce qui est en chantier, ce qui est décidé et ce qui n’est encore qu’une idée ; la page le dit. Pas de dates. Quand quelque chose sort, il passe au Trail Log. | Website: every page's header and footer |
| `site/site/nav.about.title` | About | À propos | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.about.desc` | Who builds it, and the horse. | Qui le fait, et le cheval. | Website: every page's header and footer |
| `site/site/nav.about.detail` | Image Horse is one person's project, and it is named after a horse. Chris builds it. Naji, an Arabian who survived his herd and later worked as a therapy horse, lent the name. | Image Horse est le projet d’une seule personne et porte le nom d’un cheval. Chris le construit. Naji, un pur-sang arabe, seul survivant de son troupeau puis cheval de thérapie, lui a prêté son nom. | Website: every page's header and footer |
| `site/site/nav.design-system.title` | Design System | Design system | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.design-system.short` | Design | Design | Website: every page's header and footer |
| `site/site/nav.design-system.desc` | The editor's colors, typography, controls, and interaction rules. | Les couleurs, la typographie, les commandes et les règles de l’éditeur. | Website: every page's header and footer |
| `site/site/nav.design-system.detail` | How the editor looks and behaves, and why: both themes with their real color values, the type scale, the spacing, every shared control, how loading and errors show, and the accessibility rules each panel is held to. | À quoi ressemble l’éditeur, comment il se comporte, et pourquoi : les deux thèmes avec leurs vraies couleurs, l’échelle typographique, les espacements, chaque commande partagée, l’affichage des chargements et des erreurs, et les règles d’accessibilité que suit chaque panneau. | Website: every page's header and footer |
| `site/site/nav.menu.edit` | Edit photos | Retoucher des photos | [Website: /features](shots/fr/site-features.webp) |
| `site/site/nav.photo-editor.menu` | Photo editor | Éditeur de photos | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.background-remover.menu` | Remove background | Supprimer l’arrière-plan | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.remove-object-from-photo.menu` | Remove object | Supprimer un objet | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.clone-stamp.menu` | Clone stamp | Tampon de duplication | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.menu.resize` | Resize & export | Taille et export | Website: every page's header and footer |
| `site/site/nav.crop-image.menu` | Crop | Recadrer | Website: every page's header and footer |
| `site/site/nav.resize-image.menu` | Resize | Redimensionner | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.image-compressor.menu` | Compress | Compresser | Website: every page's header and footer |
| `site/site/nav.batch-image-editor.menu` | Batch editor | Éditeur par lot | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.menu.mark` | Mark up & hide | Annoter et cacher | Website: every page's header and footer |
| `site/site/nav.annotate-image.menu` | Annotate | Annoter | [Website: /features](shots/fr/site-features.webp) |
| `site/site/nav.blur-image.menu` | Blur | Flouter | Website: every page's header and footer |
| `site/site/nav.pixelate-image.menu` | Pixelate | Pixelliser | Website: every page's header and footer |
| `site/site/nav.tools.menu` | All tools | Tous les outils | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.tools.title` | All tools | Tous les outils | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.tools.desc` | Every tool on one page, with what it does and where it runs. | Tous les outils sur une page : ce que fait chacun, et où il tourne. | Website: every page's header and footer |
| `site/site/nav.menu.explore` | Explore | Explorer | Website: every page's header and footer |
| `site/site/nav.features.menu` | Features | Fonctions | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.blog.menu` | Blog | Blog | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.in-the-works.menu` | What’s coming | À venir | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.about.menu` | About | À propos | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.menu.inside` | Inside Image Horse | Dans Image Horse | Website: every page's header and footer |
| `site/site/nav.architecture.menu` | Architecture | Architecture | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.design-system.menu` | Design system | Design system | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.trail-log.menu` | Trail Log | Trail Log | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.ihorse.menu` | Project file (.ihorse) | Projet (.ihorse) | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.menu.formats` | File formats | Formats de fichier | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.openraster.menu` | OpenRaster (.ora) | OpenRaster (.ora) | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.psd-viewer.menu` | PSD viewer | Visionneuse PSD | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.psd-viewer.title` | PSD viewer | Visionneuse PSD | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.psd-viewer.desc` | Open a Photoshop file and see its layers. Save a PNG or a .ora. | Ouvrez un fichier Photoshop et voyez ses calques. Enregistrez un PNG ou un .ora. | Website: every page's header and footer |
| `site/site/nav.ora-to-png.menu` | .ora to PNG | .ora en PNG | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.ora-to-png.title` | .ora to PNG | .ora en PNG | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.ora-to-png.desc` | Flatten a .ora to one PNG, or unpack every layer as its own. | Aplatissez un .ora en un seul PNG, ou extrayez chaque calque dans le sien. | Website: every page's header and footer |
| `site/site/nav.ora-to-psd.menu` | .ora to PSD | .ora en PSD | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.ora-to-psd.title` | .ora to PSD | .ora en PSD | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.ora-to-psd.desc` | A .ora into a layered PSD, with names, order and blend modes kept. | Un .ora en PSD à calques, avec noms, ordre et modes de fusion. | Website: every page's header and footer |
| `site/site/nav.photo-editor.footer` | Photo editor | Éditeur de photos | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.image-compressor.footer` | Image compressor | Compresser des images | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.crop-image.footer` | Crop an image | Recadrer une image | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.resize-image.footer` | Resize an image | Redimensionner | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.annotate-image.footer` | Annotate an image | Annoter une image | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.batch-image-editor.footer` | Batch image editor | Éditeur par lot | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.background-remover.footer` | Background remover | Supprimer l’arrière-plan | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.remove-object-from-photo.footer` | Remove an object | Supprimer un objet | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.clone-stamp.footer` | Clone stamp | Tampon de duplication | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.blur-image.footer` | Blur an image | Flouter une image | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.pixelate-image.footer` | Pixelate an image | Pixelliser une image | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.image-editor-no-upload.footer` | No-upload editor | Éditeur sans envoi | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.offline-photo-editor.footer` | Offline editor | Éditeur hors ligne | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.openraster.footer` | OpenRaster (.ora) | OpenRaster (.ora) | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.what-is-ora.footer` | What is a .ora file? | Qu’est-ce qu’un .ora ? | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.ora-to-png.footer` | .ora to PNG | .ora en PNG | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.psd-viewer.footer` | PSD viewer | Visionneuse PSD | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.ora-to-psd.footer` | .ora to PSD | .ora en PSD | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.ihorse.footer` | Project file (.ihorse) | Projet (.ihorse) | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.features.footer` | Features | Fonctions | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.architecture.footer` | Architecture | Architecture | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.trail-log.footer` | Trail Log | Trail Log | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.in-the-works.footer` | What’s coming | À venir | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.blog.footer` | Blog | Blog | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.photopea-alternative.footer` | vs Photopea | Face à Photopea | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.pricing.footer` | Pricing | Tarifs | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.about.footer` | About | À propos | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.contact.footer` | Contact | Contact | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.sitemap.footer` | Site map | Plan du site | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.privacy-policy.footer` | Privacy policy | Confidentialité | [Website: /](shots/fr/site-home.webp) |
| `site/site/nav.terms-of-service.footer` | Terms of service | Conditions d’utilisation | [Website: /](shots/fr/site-home.webp) |
| `site/site/narration.box` | Listen to this post | Écouter cet article | Website: every page's header and footer |
| `site/site/narration.tab` | Listen · narrated · {minutes} min | Écouter · narration en anglais · {minutes} min | Website: every page's header and footer |
| `site/site/narration.play` | Play the narration | Lancer la narration | Website: every page's header and footer |
| `site/site/narration.pause` | Pause the narration | Mettre la narration en pause | Website: every page's header and footer |
| `site/site/narration.stays` | Keeps playing if you go to another page. | La lecture continue si vous changez de page. | Website: every page's header and footer |
| `site/site/narration.now` | Now playing | En cours de lecture | Website: every page's header and footer |
| `site/site/narration.voice` |  · narrated |  · narration en anglais | Website: every page's header and footer |
| `site/site/narration.artist` | Image Horse blog | Blog d’Image Horse | Website: every page's header and footer |
| `site/site/narration.seek` | Seek | Avancer ou reculer | Website: every page's header and footer |
| `site/site/narration.at` | {at} of {length} | {at} sur {length} | Website: every page's header and footer |
| `site/site/narration.volume` | Volume | Volume | Website: every page's header and footer |
| `site/site/narration.level` | Level | Niveau | Website: every page's header and footer |
| `site/site/narration.mute` | Mute | Couper le son | Website: every page's header and footer |
| `site/site/narration.unmute` | Unmute | Rétablir le son | Website: every page's header and footer |
| `site/site/narration.close` | Stop and close the player | Arrêter et fermer le lecteur | Website: every page's header and footer |
| `site/site/narration.untitled` | Narration | Narration | Website: every page's header and footer |
