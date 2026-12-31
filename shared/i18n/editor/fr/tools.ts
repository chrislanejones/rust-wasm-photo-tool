import type { Overlay } from "../../t";
import type { tools as source } from "../en-US/tools";

// The Tools panel: tool groups, tiles and each tool's settings.

export const tools = {
  // Rows that more than one tool shows.
  "tools.noImage": "Aucune image",
  "tools.color": "Couleur",
  "tools.size": "Taille",
  "tools.brushSize": "Taille du pinceau",
  "tools.opacity": "Opacité",
  "tools.hardness": "Dureté",
  "tools.strokeWidth": "Épaisseur du trait",
  "tools.strokeColor": "Couleur du trait",
  "tools.fillColor": "Couleur de remplissage",
  "tools.blockSize": "Taille des blocs",

  // The Color row: swatches, a + that opens the picker, and small print under
  // them. {label} is the row's name ("Fill Color", "Guide Color").
  "tools.swatches.transparent": "Transparente",
  "tools.swatches.edit": "Modifier le nuancier",
  "tools.swatches.editLabel": "Modifier le nuancier : {label}",
  "tools.swatches.custom": "Choisir une autre couleur",
  "tools.swatches.opacity": "Opacité {percent} %",
  "tools.swatches.opacityOriginal": "Opacité {percent} % (d'origine)",
  "tools.swatches.opacityName":
    "{label} : opacité {percent} %. Maintenez Alt (⌥ Option sur Mac) au-dessus du nuancier pour changer l'opacité, ou cliquez ici.",

  // Tint: lighter than the color. Shade: darker.
  "tools.swatches.tint": "Nuance claire {color}",
  "tools.swatches.tintOriginal": "Nuance claire {color} (d'origine)",
  "tools.swatches.shade": "Nuance foncée {color}",
  "tools.swatches.tints": "Nuances",
  "tools.swatches.tintsName": "{label} : nuances claires et foncées",

  // The color picker dialog.
  "tools.picker.title": "Choisir une couleur",
  "tools.picker.titleFor": "Choisir : {label}",
  "tools.picker.introPalette":
    "Choisissez une couleur, puis + l'ajoute au nuancier et × en retire une. OK enregistre le nuancier.",
  "tools.picker.introWheel":
    "Faites glisser sur la roue, ou tapez une valeur. Enregistrez la couleur dans votre palette pour la retrouver dans tous les sélecteurs de couleur.",
  "tools.picker.introSquare":
    "Faites glisser sur le carré, ou tapez une valeur. Enregistrez la couleur dans votre palette pour la retrouver dans tous les sélecteurs de couleur.",
  "tools.picker.shape": "Forme du sélecteur",
  "tools.picker.wheel": "Roue",
  "tools.picker.rect": "Rectangle",
  "tools.picker.wheelName":
    "Roue des couleurs — teinte {hue}°, saturation {saturation} %. Touches fléchées : gauche/droite pour la teinte, haut/bas pour la saturation.",
  "tools.picker.squareName":
    "Carré des couleurs — saturation {saturation} %, luminosité {brightness} %. Touches fléchées : gauche/droite pour la saturation, haut/bas pour la luminosité.",
  "tools.picker.brightness": "Luminosité",
  "tools.picker.hue": "Teinte",

  // The preview's two halves: the color it had, and the one it will get.
  "tools.picker.before": "Actuelle : {color}",
  "tools.picker.beforeName": "Couleur actuelle {color}",
  "tools.picker.after": "Nouvelle : {color}",
  "tools.picker.afterName": "Nouvelle couleur {color}",

  // {name} below is one of these three palette names.
  "tools.picker.palette": "Palette",
  "tools.picker.saved": "Couleurs enregistrées",
  "tools.picker.swatches": "Nuancier : {label}",
  "tools.picker.counted": "{name} ({used} sur {max})",
  "tools.picker.swatchesInfo":
    "Les couleurs de la ligne « {label} ». × en retire une, + ajoute la couleur ci-dessus, Réinitialiser remet les couleurs du site. OK enregistre la palette ; Annuler la laisse telle quelle. Elle reste dans ce navigateur.",
  "tools.picker.savedInfo":
    "Les couleurs enregistrées ici apparaissent dans tous les sélecteurs de l'application : trait, remplissage, repères, texte. Elles restent dans ce navigateur jusqu'à votre connexion, puis suivent votre compte.",
  "tools.picker.unsaved": "OK enregistre ces changements.",
  "tools.picker.savedNote": "Les couleurs enregistrées apparaissent dans tous les sélecteurs.",
  "tools.picker.savedEmpty": "Cliquez sur + pour enregistrer la couleur actuelle.",
  "tools.picker.add": "Enregistrer dans « {name} »",
  "tools.picker.already": "Déjà dans « {name} »",
  "tools.picker.full": "« {name} » contient {max} couleurs au maximum",
  "tools.picker.reset": "Réinitialiser",
  "tools.picker.resetName": "Réinitialiser « {name} » aux couleurs du site",
  "tools.picker.use": "Utiliser {color}",
  "tools.picker.remove": "Retirer {color} de « {name} »",
  "tools.picker.ok": "OK",

  // Width, height and Scale (Resize, Canvas Size). W and H are the short forms.
  "tools.dimensions.scale": "Échelle",
  "tools.dimensions.width": "largeur",
  "tools.dimensions.widthShort": "L",
  "tools.dimensions.height": "hauteur",
  "tools.dimensions.heightShort": "H",
  "tools.dimensions.lock": "Verrouiller les proportions",
  "tools.dimensions.unlock": "Déverrouiller les proportions",

  // The 3×3 placement grid.
  "tools.placement.name": "Position",
  "tools.placement.topLeft": "En haut à gauche",
  "tools.placement.topCenter": "En haut au centre",
  "tools.placement.topRight": "En haut à droite",
  "tools.placement.middleLeft": "Au milieu à gauche",
  "tools.placement.center": "Au centre",
  "tools.placement.middleRight": "Au milieu à droite",
  "tools.placement.bottomLeft": "En bas à gauche",
  "tools.placement.bottomCenter": "En bas au centre",
  "tools.placement.bottomRight": "En bas à droite",

  // Brush, Blur Brush and Pen.
  "tools.paint.brush": "Pinceau",
  "tools.paint.brush.info":
    "Peint à main levée sur le calque actif, dans la couleur choisie. <kbd>Ctrl+]</kbd>/<kbd>Ctrl+[</kbd> agrandit/réduit le pinceau. Le stabilisateur de trait lisse les gestes tremblants.",
  "tools.paint.blur": "Pinceau flou",
  "tools.paint.blur.info":
    "Adoucit (Flou), pixelise (Pixelisé) ou caviarde entièrement (Uni) ce que vous survolez en glissant sur le calque actif. <kbd>Ctrl+]</kbd>/<kbd>Ctrl+[</kbd> agrandit/réduit le pinceau.",
  "tools.paint.pen": "Plume",
  "tools.paint.pen.info":
    "Cliquez pour poser des points, faites glisser pour tirer des poignées de Bézier. L'anneau du premier point montre la jonction : en pointillés tant que le tracé est ouvert, bleu plein quand un clic à cet endroit relierait les extrémités, ou une fois qu'elles le sont. <kbd>Entrée</kbd> ferme le tracé et le garde sélectionné, pour changer son trait et son arrière-plan. <kbd>Échap</kbd> le termine ouvert et le désélectionne, <kbd>Retour arrière</kbd> annule un point.",
  "tools.paint.smart": "Pinceau intelligent",
  "tools.paint.smart.on": "Pinceau intelligent : oui",
  "tools.paint.smart.title": "Empêcher le pinceau de déborder sur les contours des objets",
  "tools.paint.smart.body":
    "Le trait s'arrête aux contours marqués au lieu de déborder, avec la même détection que la baguette Contours.",
  "tools.paint.smart.strength": "Force des contours",
  "tools.paint.blurMode": "Mode de flou",
  "tools.paint.blurMode.blur": "Flou",
  "tools.paint.blurMode.pixelate": "Pixelisé",
  "tools.paint.blurMode.solid": "Uni",
  "tools.paint.blurIntensity": "Intensité du flou",
  "tools.paint.background": "Arrière-plan",
  "tools.paint.background.none": "Aucun",
  "tools.paint.background.solid": "Uni",
  "tools.paint.backgroundColor": "Couleur d'arrière-plan",

  // Stroke Stabilizer: how hard a shaky line is steadied. The short name is for
  // the right-click menu, the levels for narrow tiles.
  "tools.stabilizer": "Stabilisateur de trait",
  "tools.stabilizer.short": "Stabilisateur",
  "tools.stabilizer.off": "Non",
  "tools.stabilizer.low": "Faible",
  "tools.stabilizer.med": "Moyen",
  "tools.stabilizer.high": "Fort",

  // Clone Stamp and Emoji.
  "tools.stamp.clone": "Tampon de duplication",
  "tools.stamp.clone.info":
    "Alt+clic pour définir la source, puis peignez ailleurs sur le canevas pour y reproduire cette zone.",
  "tools.stamp.emoji": "Emoji",
  "tools.stamp.emoji.info": "Choisissez un emoji, puis cliquez sur le canevas pour le placer à la taille choisie.",
  "tools.stamp.emoji.name": "Emoji {emoji}",
  "tools.stamp.emoji.picked": "Sélectionné · cliquez sur le canevas pour le placer",
  "tools.stamp.emoji.none": "Choisissez un emoji, puis cliquez sur le canevas",
  "tools.stamp.emoji.size": "Taille de l'emoji",

  // Stamps: a word in a border. These are the tiles' names; the word itself is
  // stamped in English capitals (APPROVED).
  "tools.stamps.approved": "Approuvé",
  "tools.stamps.rejected": "Rejeté",
  "tools.stamps.draft": "Brouillon",
  "tools.stamps.confidential": "Confidentiel",
  "tools.stamps.review": "En révision",
  "tools.stamps.pick": "Tampon",
  "tools.stamps.word": "Mot",
  "tools.stamps.placeholder": "PAYÉ",
  "tools.stamps.size": "Taille du tampon",

  // Corner Radius. A corner's name also follows the label: "Corner Radius · Top Left".
  "tools.corner.label": "Rayon des coins",
  "tools.corner.labelOne": "Rayon des coins · {corner}",
  "tools.corner.labelPill": "{label} · Pilule",
  "tools.corner.topLeft": "Haut gauche",
  "tools.corner.topRight": "Haut droite",
  "tools.corner.bottomRight": "Bas droite",
  "tools.corner.bottomLeft": "Bas gauche",
  "tools.corner.top": "Haut",
  "tools.corner.right": "Droite",
  "tools.corner.bottom": "Bas",
  "tools.corner.left": "Gauche",

  // A box's corners, from square to fully round.
  "tools.corner.square": "Droits",
  "tools.corner.rounded": "Arrondis",
  "tools.corner.round": "Ronds",
  "tools.corner.pill": "Pilule",

  // One corner at a time, while Alt is held.
  "tools.corner.group": "Coin",
  "tools.corner.all": "Tous",
  "tools.corner.allCorners": "Tous les coins",
  "tools.corner.mixed": "Mixte",
  "tools.corner.tileMixed": "{corner}, mixte",
  "tools.corner.tile": "{corner}, {radius} px",
  "tools.corner.hintAll": "Maintenez Alt (⌥) pour arrondir un coin à la fois",
  "tools.corner.hintOne": "Maintenez Alt (⌥) et choisissez Tous pour arrondir à nouveau tous les coins",

  // The small print, and what a screen reader hears for it. Its name must hold the
  // words shown.
  "tools.corner.one": "Un coin",
  "tools.corner.oneName":
    "Rayon des coins : un coin à la fois. Maintenez Alt (⌥) pour arrondir un coin à la fois, ou cliquez ici.",
  "tools.corner.pickedName":
    "Rayon des coins : {corner}, un coin à la fois. Maintenez Alt (⌥) et choisissez Tous pour arrondir à nouveau tous les coins, ou cliquez ici.",

  // Shapes, Pins, Arrows & Diagram Shapes.
  "tools.shapes.title": "Formes",
  "tools.shapes.info":
    "Choisissez une forme et sa couleur de remplissage, puis cliquez et faites glisser sur le canevas pour la dessiner. Une forme est remplie et n'a pas de contour tant que vous ne lui en donnez pas un dans Trait. Elle reste modifiable jusqu'à sa validation : faites glisser les poignées pour la redimensionner, le crochet sous le cadre pour la pivoter (Maj : par pas de 15°), les points à l'intérieur des coins pour les arrondir (Maj : un seul coin) et, pour un cercle, la poignée ovale à gauche du cadre pour l'étirer en ovale.",
  "tools.shapes.pins": "Repères numérotés",
  "tools.shapes.pins.info":
    "Cliquez sur le canevas pour poser un repère numéroté automatiquement, en chiffres ou en lettres, dans l'ordre où vous les placez.",
  "tools.shapes.arrows": "Flèches et diagrammes",
  "tools.shapes.arrows.info":
    "Une flèche à une ou deux pointes, ou l'une des 30 formes de diagramme : symboles d'organigramme, formes de base et flèches pleines. Faites glisser sur le canevas pour la dessiner. Avec Maj, les extrémités d'une flèche s'alignent sur 0/90/180/270° ; une forme se redimensionne, pivote et se remplit comme les autres.",
  "tools.shapes.shape": "Forme",
  "tools.shapes.rect": "Rectangle",
  "tools.shapes.circle": "Cercle",
  "tools.shapes.line": "Ligne",
  "tools.shapes.diamond": "Losange",
  "tools.shapes.star": "Étoile",
  "tools.shapes.triangle": "Triangle",
  "tools.shapes.points": "Branches",
  "tools.shapes.sloppiness": "Irrégularité",
  "tools.shapes.pinLabel": "Style des repères numérotés",
  "tools.shapes.pinLabel.numbers": "Chiffres",
  "tools.shapes.pinLabel.letters": "Lettres",
  "tools.shapes.pinLabel.roman": "Romains",
  "tools.shapes.arrowStyle": "Flèches",
  "tools.shapes.arrowStyle.single": "Simple",
  "tools.shapes.arrowStyle.double": "Double",
  "tools.shapes.stroke": "Trait",
  "tools.shapes.stroke.none": "Aucun",
  "tools.shapes.fill": "Remplissage",
  "tools.shapes.fill.none": "Aucun",
  "tools.shapes.fill.solid": "Uni",
  "tools.shapes.fill.gradient": "Dégradé",
  "tools.shapes.fill.pixelate": "Pixelisé",
  "tools.shapes.fill.pixelate.body":
    "Pixelise ce qui se trouve sous la forme : un caviardage que vous pouvez resélectionner, déplacer, redimensionner et annuler depuis le panneau Vérifier.",

  // A gradient's first color, its last, and which way it runs.
  "tools.shapes.from": "De",
  "tools.shapes.to": "À",
  "tools.shapes.direction": "Direction",
  "tools.shapes.place.info":
    "Les touches 1 à 9 du pavé numérique marchent aussi, disposées comme la grille.",
  "tools.shapes.place.none": "Sélectionnez une forme pour la placer sur le canevas.",

  // The 30 diagram shapes, in three groups. Narrow tiles: "Double", "Four-way" and
  // "Step" are block arrows, "Junction" and "Tape" are flowchart symbols.
  "tools.diagram.flowchart": "Organigramme",
  "tools.diagram.basic": "Formes de base",
  "tools.diagram.blockArrows": "Flèches pleines",
  "tools.diagram.terminator": "Début / Fin",
  "tools.diagram.data": "Données",
  "tools.diagram.document": "Document",
  "tools.diagram.multiDocument": "Documents",
  "tools.diagram.predefinedProcess": "Sous-processus",
  "tools.diagram.manualInput": "Saisie manuelle",
  "tools.diagram.manualOperation": "Opération manuelle",
  "tools.diagram.preparation": "Préparation",
  "tools.diagram.database": "Base de données",
  "tools.diagram.internalStorage": "Stockage",
  "tools.diagram.offPageConnector": "Renvoi",
  "tools.diagram.delay": "Délai",
  "tools.diagram.display": "Affichage",
  "tools.diagram.storedData": "Données stockées",
  "tools.diagram.merge": "Fusion",
  "tools.diagram.card": "Carte",
  "tools.diagram.punchedTape": "Bande",
  "tools.diagram.summingJunction": "Jonction",
  "tools.diagram.pentagon": "Pentagone",
  "tools.diagram.octagon": "Octogone",
  "tools.diagram.cloud": "Nuage",
  "tools.diagram.callout": "Bulle",
  "tools.diagram.cross": "Croix",
  "tools.diagram.cube": "Cube",
  "tools.diagram.note": "Note",
  "tools.diagram.blockArrow": "Flèche pleine",
  "tools.diagram.doubleBlockArrow": "Double",
  "tools.diagram.quadArrow": "Quadruple",
  "tools.diagram.chevron": "Chevron",
  "tools.diagram.stepArrow": "Étape",

  // Pins: numbered steps and callouts. The leader joins a callout to its label.
  "tools.pins.steps": "Étapes",
  "tools.pins.steps.info":
    "Les étapes se renumérotent toutes seules : supprimez un repère et les autres se resserrent ; dans Suivant, tapez un numéro déjà utilisé pour insérer une étape à cet endroit. Seuls les repères du calque actif forment une même suite ; un repère d'un autre calque garde son numéro. Une légende est un repère relié à une étiquette : tapez l'étiquette et appuyez sur Entrée. Liaison choisit une ligne simple ou une flèche pour la prochaine légende. Faites glisser le repère ou l'étiquette et la liaison suit ; supprimez le repère et les trois disparaissent. L'étiquette reprend la police, la taille et la couleur de l'outil Texte.",

  // What a click drops.
  "tools.pins.drop": "Ajouter",
  "tools.pins.drop.pin": "Repère",
  "tools.pins.drop.callout": "Légende",
  "tools.pins.leader": "Liaison",
  "tools.pins.leader.line": "Ligne",
  "tools.pins.leader.arrow": "Flèche",

  // The next pin's number.
  "tools.pins.next": "Suivant",
  "tools.pins.renumber": "Renuméroter",
  "tools.pins.renumber.title":
    "Numéroter à nouveau les repères 1, 2, 3… dans leur ordre, sans laisser de trou",

  // Select.
  "tools.select.wand": "Baguette magique",
  "tools.select.wand.info": "Sélectionne la zone continue de couleur proche autour de votre clic.",
  "tools.select.edge": "Contours",
  "tools.select.edge.info":
    "La baguette, mais elle s'arrête aux contours des objets au lieu de déborder dans les dégradés doux.",
  "tools.select.lasso": "Lasso magnétique",
  "tools.select.lasso.info":
    "Cliquez autour d'un objet pour poser des ancres ; le fil suit le bord entre elles. Double-cliquez pour fermer, Échap pour annuler.",
  "tools.select.colorRange": "Plage de couleurs",
  "tools.select.colorRange.info":
    "Prend tous les pixels de cette couleur, partout dans l'image, et pas seulement la zone cliquée.",
  "tools.select.rect": "Rectangle",
  "tools.select.rect.info": "Tracez un rectangle. Un simple clic ne fait rien : appuyez, faites glisser, relâchez.",
  "tools.select.ellipse": "Ellipse",
  "tools.select.ellipse.info":
    "Tracez l'ellipse inscrite dans le cadre parcouru. Un simple clic ne fait rien : appuyez, faites glisser, relâchez.",

  // The end of every mode's explanation: the gesture, then the shortcuts.
  "tools.select.howDrag": "Appuyez, faites glisser et relâchez sur le canevas.",
  "tools.select.howClick": "Cliquez sur le canevas pour sélectionner.",
  "tools.select.keys":
    "<kbd>Alt+A</kbd> sélectionne tout, <kbd>Alt+D</kbd> désélectionne, <kbd>Ctrl+J</kbd> copie et <kbd>Ctrl+Maj+J</kbd> coupe la sélection vers un nouveau calque. Combiner (Nouvelle, Ajouter, Soustraire ou Intersection) décide si la prochaine sélection remplace l'actuelle ou s'y ajoute ; vous le trouverez dans le panneau Vérifier (<kbd>Alt+R</kbd>) et dans le menu du clic droit. Quel que soit ce choix, <kbd>Maj</kbd> ajoute et <kbd>Alt</kbd> soustrait le temps d'un geste.",
  "tools.select.nothing": "Rien de sélectionné",
  "tools.select.settings": "Réglages : {mode}",
  "tools.select.tolerance": "Tolérance",
  "tools.select.threshold": "Seuil des contours",
  "tools.select.threshold.info":
    "La netteté qu'un contour doit avoir pour arrêter la sélection. Plus bas, elle s'arrête à des bords plus discrets et prend moins ; plus haut, elle ne s'arrête qu'aux contours marqués.",

  // The six actions: a tile's word, then its tooltip. `menu` is the same action in
  // the right-click menu.
  "tools.select.actions": "Actions sur la sélection",
  "tools.select.all": "Tout",
  "tools.select.all.title": "Tout sélectionner (Alt+A)",
  "tools.select.all.menu": "Tout sélectionner",
  "tools.select.deselect": "Rien",
  "tools.select.deselect.title": "Ne rien sélectionner (Alt+D)",
  "tools.select.deselect.menu": "Désélectionner",
  "tools.select.copy": "Copier",
  "tools.select.copy.title": "Copier la sélection vers un nouveau calque (Ctrl+J)",
  "tools.select.copy.menu": "Copier vers un nouveau calque",
  "tools.select.cut": "Couper",
  "tools.select.cut.title":
    "Couper la sélection vers un nouveau calque — elle disparaît de celui-ci (Ctrl+Maj+J)",
  "tools.select.cut.menu": "Couper vers un nouveau calque",
  "tools.select.delete": "Supprimer",
  "tools.select.delete.title": "Supprimer la sélection — efface les pixels sélectionnés",
  "tools.select.delete.menu": "Supprimer la sélection",
  "tools.select.remove": "Combler",
  "tools.select.remove.title":
    "Combler : efface la sélection et la remplit à partir du reste de la photo. Un arrière-plan entier devient blanc ; utilisez Supprimer pour le rendre transparent.",
  "tools.select.remove.menu": "Supprimer l'objet",

  // Refine the selection's edge.
  "tools.refine.title": "Affiner",
  "tools.refine.info":
    "Nettoyer supprime les îlots de moins de 4 px, bouche les trous de moins de 6 px, lisse le bord et le resserre de 1 px, en une fois. Les cinq opérations font la même chose une par une : choisissez-en une, réglez sa valeur pour voir l'aperçu sur le contour animé et dans la mesure, puis Appliquer. Progressif n'adoucit qu'un masque créé à partir de la sélection (Calques → Ajouter un masque) : il n'y a donc rien à appliquer ici. Appliquer compte pour une étape d'annulation et, comme tout changement de sélection, garde une copie complète de l'image : sur une très grande photo, cela utilise l'une de vos rares étapes. Le compteur d'annulation de la barre d'état l'indique.",
  "tools.refine.busy": "Affinage…",
  "tools.refine.pending": "Aperçu non appliqué",
  "tools.refine.needs": "Sélection requise",
  "tools.refine.cleanUp": "Nettoyer",
  "tools.refine.cleanUp.title": "Supprimer les îlots, boucher les trous, lisser le bord — une seule étape d'annulation",
  "tools.refine.operation": "Opération d'affinage",
  "tools.refine.islands": "Îlots",
  "tools.refine.islands.title": "Îlots — supprimer les points plus petits que cette valeur",
  "tools.refine.holes": "Trous",
  "tools.refine.holes.title": "Trous — boucher les trous plus petits que cette valeur",
  "tools.refine.smooth": "Lisser",
  "tools.refine.smooth.title": "Lisser — arrondir les bords irréguliers",
  "tools.refine.feather": "Progressif",
  "tools.refine.feather.title": "Progressif — adoucir le bord d'un masque créé à partir de la sélection",
  "tools.refine.expand": "Étendre",
  "tools.refine.expand.title": "Étendre — élargir ou resserrer le bord",
  "tools.refine.feather.body":
    "Progressif adoucit un masque créé à partir de cette sélection (Calques → Ajouter un masque). La sélection elle-même ne change pas.",
  "tools.refine.noop": "Réglez Îlots, Trous, Lisser ou Étendre au-dessus de 0 pour affiner.",
  "tools.refine.apply": "Appliquer l'affinage",
  "tools.refine.empty":
    "Sélectionnez quelque chose pour l'affiner. Supprimer, Couper et Combler, ci-dessus, agissent tout de suite, sans Appliquer.",
  "tools.refine.working": "Affinage de la sélection…",

  // Perspective, Distort and Skew.
  "tools.perspective.perspective": "Perspective",
  "tools.perspective.perspective.info":
    "Faites glisser un coin : son voisin le suit en miroir et le bord se resserre autour de son centre. C'est l'effet trapèze, celui qui pose un objet plat sur une surface en fuite.",
  "tools.perspective.distort": "Distorsion",
  "tools.perspective.distort.info":
    "Faites glisser n'importe quel coin où vous voulez. Les trois autres ne bougent pas : liberté totale, et des formes que les deux autres modes ne permettent pas.",
  "tools.perspective.skew": "Inclinaison",
  "tools.perspective.skew.info":
    "Faites glisser un bord entier le long de son axe. Les bords opposés restent parallèles : l'image s'incline sans prendre de profondeur.",

  // Follows one of the three explanations above.
  "tools.perspective.info":
    "<em>Calque</em> déplace d'un bloc tout le contenu du calque actif : les pixels sont recalculés, le texte et les formes gardent leurs mots et leurs styles. <em>Objet</em> ne déplace qu'un carré, un cercle ou un texte : cliquez dessus sur le canevas. Faites glisser les poignées des coins pour le déformer, ou celle d'un bord pour déplacer tout un côté. <kbd>Échap</kbd> annule et retire le cadre du canevas. Appliquer ajoute une étape <em>Perspective</em> dans Vérifier → Historique, où vous pouvez la resélectionner pour reprendre le cadre.",
  "tools.perspective.perspective.gesture": "Faites glisser un coin : son voisin le suit en miroir.",
  "tools.perspective.distort.gesture": "Faites glisser n'importe quel coin où vous voulez.",
  "tools.perspective.skew.gesture": "Faites glisser un bord : les bords opposés restent parallèles.",

  // What the box moves.
  "tools.perspective.target": "Cible",
  "tools.perspective.target.info":
    "Calque déforme tout le contenu du calque actif : choisissez-le dans Modifier → Calques ou Vérifier → Calques. Objet déforme un texte ou une forme : cliquez dessus sur le canevas. Dans les deux cas, le texte et les formes restent modifiables.",
  "tools.perspective.layer": "Calque",
  "tools.perspective.layer.title":
    "Déformer tout le contenu du calque actif — le texte et les formes restent modifiables",
  "tools.perspective.layer.menu": "Transformer le calque",
  "tools.perspective.layer.already": "Le calque entier est déjà choisi",
  "tools.perspective.object": "Objet",
  "tools.perspective.object.title": "Déformer un texte ou une forme — cliquez dessus sur le canevas",
  "tools.perspective.object.menu": "Transformer l'objet",
  "tools.perspective.object.already": "Un objet est déjà choisi — cliquez sur un autre pour changer",
  "tools.perspective.notReady": "Pas encore prêt",

  // The status line.
  "tools.perspective.status.none": "Aucun cadre sur le canevas — placez-en un pour commencer",
  "tools.perspective.status.crossed": "Les coins se croisent — démêlez-les ou réinitialisez",
  "tools.perspective.status.layer":
    "Déformation du calque <b>{name}</b> — texte et formes restent modifiables",
  "tools.perspective.status.layerVector": "Déformation du calque <b>{name}</b> — il reste modifiable",
  "tools.perspective.status.layerTitle": "Déformation du calque {name}",
  "tools.perspective.status.object": "Déformation : <b>{name}</b> — reste modifiable",
  "tools.perspective.status.objectTitle": "Déformation : {name}",

  // The buttons, their tooltips, and why one is off.
  "tools.perspective.place": "Placer le cadre",
  "tools.perspective.place.title": "Remettre le cadre de perspective sur le canevas",
  "tools.perspective.apply": "Appliquer",
  "tools.perspective.apply.title": "Appliquer la transformation de perspective",
  "tools.perspective.apply.nothing": "Rien à appliquer",
  "tools.perspective.apply.crossed": "Les coins se croisent",
  "tools.perspective.apply.untangle": "Les coins se croisent — démêlez-les d'abord",
  "tools.perspective.reset": "Réinitialiser",
  "tools.perspective.reset.title": "Redonner au cadre sa forme rectangulaire",
  "tools.perspective.reset.already": "Déjà un rectangle",
  "tools.perspective.cancel": "Annuler",
  "tools.perspective.cancel.title": "Annuler — retirer le cadre du canevas (Échap)",

  // Layers.
  "tools.layers.title": "Calques",
  "tools.layers.info":
    "Choisissez un calque : toutes les commandes ci-dessous agissent sur lui. <b>Déplacer</b> fait glisser son contenu sur le canevas. <b>Redimensionner</b> affiche un cadre pour changer sa taille et sa position ; Entrée ou un clic à l'extérieur valide (Échap annule). Rien n'est définitif avant la validation. <kbd>Ctrl+M</kbd> active ou désactive Déplacer.",
  "tools.layers.layer": "Calque",
  "tools.layers.layer.title": "Calque sur lequel agissent ces commandes",

  // After a layer's name in that list, joined by " · ".
  "tools.layers.hidden": "(masqué)",
  "tools.layers.masked": "avec masque",
  "tools.layers.tinted": "teinté",
  "tools.layers.shapes": { one: "{count} forme", other: "{count} formes" },
  "tools.layers.texts": "texte : {count}",
  "tools.layers.move": "Déplacer",
  "tools.layers.move.on": "Déplacer : oui",
  "tools.layers.resize": "Taille",
  "tools.layers.resize.menu": "Redimensionner le calque",
  "tools.layers.resize.off": "Non disponible",

  // Add mask: what the new mask starts from.
  "tools.mask.add": "Ajouter un masque",
  "tools.mask.add.title": "Ajouter un masque — choisissez son point de départ",
  "tools.mask.add.info":
    "Partez d'un masque blanc (tout est visible), noir (tout est masqué) ou de la sélection : Révéler ne montre que ce qui est sélectionné, Masquer le cache. Progressif, dans Affiner, adoucit le bord de la sélection. Dans tous les cas, le pinceau de masque s'ouvre pour continuer à peindre.",
  "tools.mask.showAll": "Afficher tout le calque",
  "tools.mask.showAll.title": "Un masque blanc — peignez en noir pour masquer",
  "tools.mask.hideAll": "Masquer tout le calque",
  "tools.mask.hideAll.title": "Un masque noir — peignez en blanc pour révéler",
  "tools.mask.revealSelection": "Révéler la sélection",
  "tools.mask.revealSelection.title": "Ne montrer que ce qui est sélectionné",
  "tools.mask.hideSelection": "Masquer la sélection",
  "tools.mask.hideSelection.title": "Masquer ce qui est sélectionné",
  "tools.mask.needsSelection": "Les choix liés à la sélection en demandent une (outil Sélectionner).",
  "tools.mask.subject": "Sélectionner le sujet…",
  "tools.mask.subject.title":
    "Ouvre la suppression d'arrière-plan — traitement sur un serveur, avec connexion et Pro",

  // The layer's mask, once it has one.
  "tools.mask.title": "Masque de calque",
  "tools.mask.on": "Peinture active",
  "tools.mask.off": "Peinture inactive",
  "tools.mask.info":
    "Masque ou révèle le calque sélectionné sans rien détruire. Activez <b>Peindre le masque</b> et peignez sur l'image : le noir masque, le blanc révèle, et <b>X</b> passe de l'un à l'autre, comme dans Photoshop ; <kbd>Ctrl+[</kbd> / <kbd>]</kbd> change la taille du pinceau. Inverser échange ce qui est visible et masqué. Appliquer intègre définitivement le masque aux pixels ; Supprimer le retire et le calque redevient entier.",
  "tools.mask.paint": "Peindre le masque",
  "tools.mask.paint.on": "Peinture du masque",
  "tools.mask.paint.stop": "Arrêter de peindre le masque",
  "tools.mask.paint.title": "Le pinceau peint le masque de ce calque au lieu des pixels",
  "tools.mask.brushPaints": "Le pinceau sert à",
  "tools.mask.hide": "Masquer",
  "tools.mask.reveal": "Révéler",
  "tools.mask.keys": "<kbd>X</kbd> échange · <kbd>Ctrl+[</kbd> / <kbd>]</kbd> taille",
  "tools.mask.brush": "Pinceau de masque",
  "tools.mask.feather": "Contour progressif",
  "tools.mask.feather.info":
    "La douceur du bord du trait : à 0 % il est net, à 100 % il s'estompe jusqu'au centre.",
  "tools.mask.invert": "Inverser",
  "tools.mask.invert.title": "Inverser le masque",

  // Bakes the mask into the pixels.
  "tools.mask.apply": "Appliquer",
  "tools.mask.apply.menu": "Appliquer le masque",
  "tools.mask.apply.title": "Appliquer le masque (intégré aux pixels, définitif)",

  // Throws the mask away; the pixels stay.
  "tools.mask.remove": "Supprimer",
  "tools.mask.remove.title": "Supprimer le masque",

  // Color Overlay: a tint over one layer.
  "tools.overlay.title": "Superposition de couleur",
  "tools.overlay.off": "Non",
  "tools.overlay.info":
    "Teinte le calque sélectionné d'une couleur unie, limitée à son contenu : les zones transparentes le restent. Choisissez une couleur pour l'activer, et faites glisser <b>Intensité</b> pour revenir vers les vraies couleurs. <b>Appliquer</b> l'intègre définitivement aux pixels ; <b>Supprimer</b> la retire. Annuler enlève toute la superposition en une étape.",
  "tools.overlay.color": "Couleur de superposition",
  "tools.overlay.empty":
    "Ce calque n'a pas encore de pixels : il n'y a rien à teinter. Peignez ou collez d'abord quelque chose dessus.",
  "tools.overlay.strength": "Intensité",
  "tools.overlay.strength.name": "Intensité de la superposition de couleur",
  "tools.overlay.apply": "Appliquer",
  "tools.overlay.apply.title": "Appliquer la superposition de couleur (intégrée aux pixels, définitif)",
  "tools.overlay.remove": "Supprimer",
  "tools.overlay.remove.title": "Supprimer la superposition de couleur",

  // Guides. H and V are horizontal and vertical.
  "tools.guides.title": "Repères",
  "tools.guides.locked": "Verrouillés",
  "tools.guides.info":
    "Ajoutez des repères horizontaux ou verticaux à intervalles réguliers, puis faites-les glisser sur le canevas. Verrouiller les empêche de bouger ; <kbd>Suppr</kbd>/<kbd>Retour arrière</kbd> supprime le repère sélectionné.",
  "tools.guides.h": "H",
  "tools.guides.h.title": "Ajouter un repère horizontal",
  "tools.guides.v": "V",
  "tools.guides.v.title": "Ajouter un repère vertical",
  "tools.guides.clear": "Effacer",
  "tools.guides.clear.title": "Supprimer tous les repères",
  "tools.guides.clear.menu": "Effacer les repères",
  "tools.guides.none": "Aucun repère",
  "tools.guides.lock": "Verrouiller",
  "tools.guides.lock.title": "Empêcher les repères de bouger",
  "tools.guides.lock.menu": "Verrouiller les repères",
  "tools.guides.unlock.menu": "Déverrouiller les repères",
  "tools.guides.color": "Couleur des repères",
  "tools.guides.list": "Repères · {count}",
  "tools.guides.rowH": "H · {position} px",
  "tools.guides.rowV": "V · {position} px",
  "tools.guides.reselect": "Resélectionner le repère",
  "tools.guides.delete": "Supprimer le repère",

  // Canvas Size.
  "tools.canvas.title": "Taille du canevas",
  "tools.canvas.info":
    "Redimensionne le canevas de fond, pas la photo : le contenu garde sa résolution et reste centré ; la zone ajoutée prend la couleur de fond. Aucun pixel n'est recalculé. Supprimer retire le calque d'arrière-plan du plan de travail.",
  "tools.canvas.remove": "Supprimer",
  "tools.canvas.remove.name": "Supprimer le canevas",
  "tools.canvas.remove.none": "Aucun canevas à supprimer",
  "tools.canvas.resize": "Redimensionner",
  "tools.canvas.resize.name": "Redimensionner le canevas",
  "tools.canvas.resize.nameTo": "Redimensionner le canevas à {width}×{height}",

  // A pasted image waiting to be placed.
  "tools.paste.title": "Image collée",
  "tools.paste.titleSize": "Image collée · {width} × {height}",
  "tools.paste.info":
    "Faites glisser le cadre pour le déplacer, ses poignées pour le redimensionner, le bouton rond pour le pivoter. Placer l'intègre au calque (Entrée) ; Supprimer la retire (Échap).",
  "tools.paste.compress": "Redimensionner et compresser",
  "tools.paste.compress.title": "Redimensionner et compresser — ne garder que les pixels utiles",

  // Fit shows the whole image; Fill covers the canvas.
  "tools.paste.fit": "Ajuster",
  "tools.paste.fit.title": "Ajuster — montrer toute l'image dans le canevas",
  "tools.paste.fill": "Remplir",
  "tools.paste.fill.title": "Remplir — couvrir le canevas d'un bord à l'autre",
  "tools.paste.newImage": "Nouvelle image",
  "tools.paste.newImage.title": "Nouvelle image — l'ajouter plutôt à la galerie comme photo à part",
  "tools.paste.delete": "Supprimer",
  "tools.paste.delete.title": "Supprimer — retirer l'image collée (Échap)",
  "tools.paste.place": "Placer",
  "tools.paste.place.title": "Placer — intégrer l'image au calque (Entrée)",

  // Crop, Transform and Color Picker.
  "tools.crop.title": "Recadrer",
  "tools.crop.info":
    "Choisissez des proportions (ou Libre), faites glisser le cadre sur le canevas, puis Appliquer le recadrage. Avec des proportions choisies, le cadre part du centre et les respecte à chaque geste ; Libre n'impose rien. Choisir des proportions ne change aucun pixel.",
  "tools.crop.ratio": "Proportions",

  // No fixed ratio.
  "tools.crop.free": "Libre",
  "tools.crop.locked": "{ratio} · verrouillé",
  "tools.crop.apply": "Appliquer le recadrage",
  "tools.crop.dragFirst": "Tracez d'abord un cadre",
  "tools.crop.noImage": "Ouvrez une image pour la recadrer.",
  "tools.crop.needsBox": "Tracez un cadre sur le canevas, ou choisissez des proportions.",
  "tools.transform.title": "Transformer",
  "tools.transform.info":
    "Retourne ou pivote le calque actif sur place. Pivoter de −90° correspond à trois quarts de tour : l'annulation revient d'un quart de tour à la fois.",

  // Narrow tiles: H is horizontal, V vertical.
  "tools.transform.flipH": "Retourner H",
  "tools.transform.flipH.title": "Retourner horizontalement",
  "tools.transform.flipV": "Retourner V",
  "tools.transform.flipV.title": "Retourner verticalement",
  "tools.transform.cw": "Pivoter 90°",
  "tools.transform.cw.title": "Pivoter de 90° dans le sens horaire",
  "tools.transform.ccw": "Pivoter −90°",
  "tools.transform.ccw.title":
    "Pivoter de 90° dans le sens antihoraire (trois quarts de tour horaires, trois étapes d'annulation)",
  "tools.eyedropper.title": "Pipette",
  "tools.eyedropper.info":
    "Activez la pipette, puis survolez l'image : une loupe suit le curseur. Cliquez pour prélever ; la couleur devient celle du pinceau et du texte. Échap arrête le prélèvement. Couleurs récentes permet de reprendre une couleur ; ✕ en oublie une.",
  "tools.eyedropper.start": "Activer la pipette",
  "tools.eyedropper.stop": "Arrêter la pipette",
  "tools.eyedropper.picking": "Cliquez sur l'image",
  "tools.eyedropper.copy": "Copier {hex}",
  "tools.eyedropper.hint": "Survolez pour agrandir · cliquez pour prélever",

  // What the picked color is now used for.
  "tools.eyedropper.usedFor": "couleur du pinceau et du texte",
  "tools.eyedropper.recent": "Couleurs récentes",
  "tools.eyedropper.clear": "Effacer",
  "tools.eyedropper.reapply": "Reprendre cette couleur",
  "tools.eyedropper.forget": "Oublier cette couleur",

  // What an object on the canvas is called, in lists: "Square #2".
  "tools.object.numbered": "{name} #{number}",
  "tools.object.square": "Carré",
  "tools.object.circle": "Cercle",
  "tools.object.line": "Ligne",
  "tools.object.handDrawn": "Main levée",
  "tools.object.arrow": "Flèche",
  "tools.object.pin": "Repère",
  "tools.object.pen": "Plume",
  "tools.object.penPath": "Tracé à la plume",
  "tools.object.shape": "Forme",

  // Why Perspective's Apply is off
  "tools.perspective.blocked.hidden": "Le calque est masqué",
  "tools.perspective.blocked.empty": "Rien sur ce calque",
  "tools.perspective.blocked.noObject": "Choisissez un objet sur ce calque",
} as const satisfies Overlay<typeof source>;
