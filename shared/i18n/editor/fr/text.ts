import type { Overlay } from "../../t";
import type { text as source } from "../en-US/text";

// Text, AI, Presets, Effects, Levels and Resize panels, and every Batch panel.

export const text = {
  // File sizes and the file-savings line. KB and MB are 1,000-based; `size` and
  // `number` arrive formatted.
  // The short form, on badges and in the status bar.
  "size.b": "{size} o",
  "size.gb": "{size} Go",
  "size.bytes": { one: "{size} octet", other: "{size} octets" },
  "size.kb": "{size} Ko",
  "size.mb": "{size} Mo",
  "savings.images": { one: "{number} image", other: "{number} images" },
  "savings.same": "même poids",
  "savings.larger": "{percent} % plus lourd",
  "savings.smaller": "{percent} % plus léger",
  "savings.smallerUnder": "moins de {percent} % plus léger",
  "savings.smallerOver": "plus de {percent} % plus léger",
  "savings.overLimit": {
    one: "{number} au-dessus de sa limite",
    other: "{number} au-dessus de leur limite",
  },
  // `list` is the next three, joined by commas.
  "savings.leftOut": "Non comptées : {list}",
  "savings.failed": { one: "{number} en échec", other: "{number} en échec" },
  "savings.notProcessed": { one: "{number} non traitée", other: "{number} non traitées" },
  "savings.unknownSize": { one: "{number} de poids inconnu", other: "{number} de poids inconnu" },

  // How much the selection covers. MP is megapixels.
  "coverage.readout": "Sélection {percent} % · {area}",
  "coverage.megapixels": "{megapixels} Mpx",
  "coverage.pixels": { one: "{pixels} px", other: "{pixels} px" },

  // Select: how the gesture works, for the modes with no setting.
  "selectHint.lasso":
    "Cliquez pour poser des ancres ; le fil suit le bord entre elles. Un double-clic ferme, Échap annule.",
  "selectHint.ellipse":
    "Appuyez, faites glisser et relâchez : l'ellipse remplit le cadre tracé. Un simple clic ne sélectionne rien.",
  "selectHint.rectangle":
    "Appuyez, faites glisser et relâchez pour tracer le rectangle. Un simple clic ne sélectionne rien.",

  // Create › Select objects.
  "selectObjects.title": "Sélectionner des objets",
  "selectObjects.count": { one: "{count} sélectionné", other: "{count} sélectionnés" },
  "selectObjects.info":
    "Cliquez sur une forme, une flèche, un repère numéroté ou un texte pour le choisir. Maj + clic en ajoute ou en retire un, et un cadre tracé sur une zone vide du canevas prend tout ce qu'il contient entièrement. Ctrl+A les prend tous. Faites ensuite glisser pour les déplacer ensemble, ou utilisez la barre du canevas pour les aligner, les répartir ou les supprimer.",

  // Why a panel's action is off, in the canvas right-click menu.
  "panelAction.working": "En cours…",
  "panelAction.noImage": "Aucune image",

  // The Text tool: its modes, then the panel from the top.
  "textTool.mode.text": "Texte",
  "textTool.mode.text.info": "La police, la graisse et la couleur du texte lui-même.",
  "textTool.mode.background": "Arrière-plan",
  "textTool.mode.background.info":
    "Un remplissage derrière le texte, simple cadre ou bulle, avec marge interne et coins, plus un trait autour des lettres et une ombre portée.",
  "textTool.mode.ocr": "OCR",
  "textTool.mode.ocr.info": "Lit le texte de la photo (avec Replicate) : extrayez-le, puis copiez-le.",
  "textTool.mode.stamps": "Tampons",
  "textTool.mode.stamps.info":
    "Choisissez un tampon ou tapez un mot, puis cliquez sur la photo pour le placer. Un tampon est un texte : cliquez dessus pour changer le mot, faites-le glisser pour le déplacer, ou pivotez-le avec la poignée de rotation.",
  "textTool.color": "Couleur du texte",
  "textTool.fontSize": "Taille du texte",
  "textTool.fontFamily": "Police",
  "textTool.fontFamily.info":
    "Le texte est dessiné par le moteur, pas par le navigateur. Ces polices sont fournies avec l'application et transmises au moteur sous forme de fichiers : ce que vous tapez est ce que vous obtenez. L'aperçu, le cadre et les pixels exportés utilisent la même police. Rien n'est téléchargé chez Google.",
  "textTool.fontWeight": "Graisse",
  "textTool.fontWeight.normal": "Normal",
  "textTool.fontWeight.bold": "Gras",
  "textTool.bg": "Arrière-plan",
  "textTool.bg.info":
    "Un remplissage derrière le texte, simple cadre ou bulle, avec sa propre couleur, sa marge interne, ses coins et son opacité.",
  "textTool.bg.style": "Style",
  "textTool.bg.none": "Aucun",
  // BG is short for background: a plain box behind the text.
  "textTool.bg.rect": "Cadre",
  "textTool.bg.bubble": "Bulle",
  "textTool.bg.color": "Couleur d'arrière-plan",
  "textTool.bg.padding": "Marge interne",
  "textTool.bg.tail": "Direction de la pointe",
  "textTool.bg.opacity": "Opacité",
  "textTool.bg.opacity.name": "Opacité de l'arrière-plan",
  "textTool.border": "Bordure",
  "textTool.border.color": "Couleur de la bordure",
  "textTool.border.opacity": "Opacité de la bordure",
  "textTool.stroke": "Trait",
  "textTool.stroke.off": "Non",
  "textTool.stroke.info":
    "Un contour autour des lettres. Il est tracé à l'extérieur : un trait épais n'amincit jamais les lettres.",
  "textTool.stroke.width": "Épaisseur du trait",
  "textTool.stroke.color": "Couleur du trait",
  "textTool.stroke.opacity": "Opacité du trait",
  "textTool.shadow": "Ombre portée",
  "textTool.shadow.info":
    "Une ombre douce projetée par le cadre, le texte ou les deux, avec sa couleur, son opacité, son décalage et son flou.",
  "textTool.shadow.from": "Projetée par",
  "textTool.shadow.off": "Non",
  "textTool.shadow.box": "Cadre",
  "textTool.shadow.text": "Texte",
  "textTool.shadow.both": "Les deux",
  "textTool.shadow.color": "Couleur de l'ombre",
  "textTool.shadow.opacity": "Opacité de l'ombre",
  "textTool.shadow.offsetX": "Décalage X",
  "textTool.shadow.offsetY": "Décalage Y",
  "textTool.shadow.blur": "Flou",
  "textTool.ocr.offline": "L'OCR envoie l'image à un serveur pour lire le texte.",
  "textTool.ocr.uploading": "Envoi…",
  "textTool.ocr.reading": "Lecture du texte…",
  "textTool.ocr.extract": "Extraire le texte",
  "textTool.ocr.extract.title": "Lire le texte de l'image (Pro)",
  "textTool.ocr.result": "Texte extrait",
  "textTool.ocr.copy": "Copier",
  "textTool.ocr.copied": "Copié",
  "textTool.ocr.copied.said": "Copié dans le presse-papiers",
  "textTool.ocr.none": "Aucun texte détecté.",
  "textTool.inBox": "Texte dans le cadre",
  "textTool.inBox.info":
    "La place du texte dans son cadre. Gauche, centre ou droite aligne les lignes ; haut, milieu ou bas se voit dans un cadre étiré plus haut que le texte.",
  "textTool.inBox.topLeft": "En haut à gauche",
  "textTool.inBox.topCenter": "En haut au centre",
  "textTool.inBox.topRight": "En haut à droite",
  "textTool.inBox.middleLeft": "Au milieu à gauche",
  "textTool.inBox.center": "Au centre",
  "textTool.inBox.middleRight": "Au milieu à droite",
  "textTool.inBox.bottomLeft": "En bas à gauche",
  "textTool.inBox.bottomCenter": "En bas au centre",
  "textTool.inBox.bottomRight": "En bas à droite",
  "textTool.placement": "Position",
  "textTool.placement.info":
    "Les touches 1 à 9 du pavé numérique marchent aussi, disposées comme la grille.",
  "textTool.placement.selectFirst": "Sélectionnez un texte pour le placer sur le canevas.",

  // The Eraser, the Magic Eraser and Enhance › AI (one panel).
  "aiTool.eraser": "Gomme",
  "aiTool.eraser.info":
    "Faites glisser sur le canevas pour rendre le calque actif transparent et révéler ce qui se trouve dessous. Une opacité plus basse efface peu à peu. Le stabilisateur de trait lisse les gestes tremblants. Sur votre appareil, gratuit, sans connexion.",
  "aiTool.eraser.size": "Taille de la gomme",
  "aiTool.opacity": "Opacité",
  "aiTool.hardness": "Dureté",
  "aiTool.brushSize": "Taille du pinceau",
  "aiTool.magic": "Gomme magique",
  "aiTool.magic.info":
    "Peignez sur tout l'objet indésirable et relâchez : il est sélectionné puis remplacé à partir du reste de la photo, en un seul trait, sur votre appareil, sans connexion. Couvrez-le entièrement : sinon, le remplissage reconstruit l'objet à partir de ce qu'il en reste. Un trait le long de presque tout le bord de la photo est pris pour un arrière-plan, et devient blanc.",
  "aiTool.magic.soon.info":
    "Suppression d'objets sur l'appareil (PatchMatch) : gratuite, sans connexion. Bientôt disponible.",
  "aiTool.magic.soon": "Bientôt disponible",
  "aiTool.title": "IA",
  "aiTool.info":
    "Tourne sur Replicate : il faut se connecter et avoir un forfait payant. Supprimer l'arrière-plan détoure le sujet ; Supprimer un objet vous donne un pinceau, vous peignez sur ce qui doit disparaître et le modèle comble la zone.",
  "aiTool.removeBackground": "Supprimer l'arrière-plan",
  "aiTool.removeBackground.title": "Supprimer l'arrière-plan (Pro)",
  "aiTool.removeBackground.done": "Arrière-plan supprimé, canevas mis à jour.",
  "aiTool.removeObject": "Supprimer un objet",
  "aiTool.removeObject.title": "Supprimer un objet (Pro)",
  "aiTool.removeObject.done": "Objet supprimé, canevas mis à jour.",
  "aiTool.uploading": "Envoi…",
  "aiTool.removing": "Suppression…",
  "aiTool.retry": "Réessayer",
  "aiTool.mask": "Masque de Supprimer un objet",
  "aiTool.mask.help":
    "<lead>Supprimer un objet · </lead>Peignez sur l'objet dans le canevas, puis choisissez Supprimer un objet. Appuyez sur <key>Échap</key> pour annuler.",
  "aiTool.mask.locked": "Verrouillé pendant la suppression de l'objet.",
  "aiTool.mask.undo": "Annuler le trait",
  "aiTool.mask.undo.title": "Annuler le dernier trait de pinceau",
  "aiTool.mask.clear": "Effacer le masque",
  "aiTool.mask.clear.title": "Effacer tout le masque",
  "aiTool.mask.hide": "Cacher le masque",
  "aiTool.mask.cancel": "Annuler",

  // Enhance › Adjustments.
  "adjustments.title": "Réglages",
  "adjustments.info":
    "La photo change pendant que vous faites glisser, et chaque relâchement est une étape d'annulation. Faites glisser une valeur sur le côté ou cliquez dessus pour la taper ; Entrée ou quitter le champ la valide, Échap la rétablit. Le ↺ d'un curseur remet exactement celui-là ; Réinitialiser les remet tous. Auto règle Luminosité, Contraste, Ombres et Hautes lumières d'après l'histogramme de la photo, en une étape d'annulation.",
  "adjustments.brightness": "Luminosité",
  "adjustments.brightness.info": "Plus clair ou plus sombre, de façon égale sur tous les tons.",
  "adjustments.contrast": "Contraste",
  "adjustments.contrast.info": "100 laisse la photo telle quelle. Plus haut, les sombres et les clairs s'écartent.",
  "adjustments.saturation": "Saturation",
  "adjustments.saturation.info": "100 laisse la photo telle quelle. 0 donne du noir et blanc.",
  "adjustments.shadows": "Ombres",
  "adjustments.shadows.info": "Éclaircit ou assombrit seulement les tons sombres.",
  "adjustments.highlights": "Hautes lumières",
  "adjustments.highlights.info": "Récupère ou éclaircit seulement les tons clairs.",
  "adjustments.blur": "Flou",
  "adjustments.blur.info": "Adoucit toute la photo.",
  "adjustments.sharpen": "Netteté",
  "adjustments.sharpen.info": "Accentue les bords dans toute la photo.",
  "adjustments.reset": "Réinitialiser",
  "adjustments.auto": "Auto",
  "adjustments.menu.reset": "Réinitialiser les réglages",
  "adjustments.menu.nothing": "Rien à réinitialiser",

  // Enhance › Levels.
  "levels.title": "Niveaux",
  "levels.info":
    "Rapprochez Point noir et Point blanc pour fixer les tons les plus sombres et les plus clairs, et utilisez Tons moyens pour éclaircir ou assombrir tout ce qui est entre les deux. La photo change pendant que vous faites glisser. Appliquer en fait une étape d'annulation ; si vous quittez le panneau sans appliquer, la photo revient comme avant.",
  "levels.black": "Point noir",
  "levels.black.info": "Tout ce qui est aussi sombre ou plus sombre devient noir.",
  "levels.midtones": "Tons moyens",
  "levels.midtones.info":
    "Au-dessus de 1,00, éclaircit les tons entre le noir et le blanc ; en dessous de 1,00, les assombrit.",
  "levels.white": "Point blanc",
  "levels.white.info": "Tout ce qui est aussi clair ou plus clair devient blanc.",
  "levels.reset": "Réinitialiser",
  "levels.apply": "Appliquer",
  "levels.menu.apply": "Appliquer les niveaux",
  "levels.menu.reset": "Réinitialiser les niveaux",
  "levels.menu.unchanged": "Les niveaux n'ont pas changé",

  // Enhance › Presets: ready-made looks, each a short name on a tile.
  "presets.title": "Préréglages",
  "presets.info":
    "Survolez un préréglage pour le voir sur votre photo ; cliquez pour le garder. Chacun est une étape que vous pouvez annuler, et ils s'ajoutent les uns aux autres.",
  "presets.enhance": "Améliorer",
  "presets.enhance.info": "Renforce un peu le contraste et ouvre les ombres",
  "presets.vivid": "Vif",
  "presets.vivid.info": "Pousse fort le contraste et la couleur",
  "presets.fade": "Délavé",
  "presets.fade.info": "Aplatit le contraste pour un rendu doux et mat",
  "presets.dark": "Sombre",
  "presets.dark.info": "Assombrit les ombres et retient les hautes lumières",
  "presets.warm": "Chaud",
  "presets.warm.info": "Plus clair et plus saturé, avec des hautes lumières plus douces",
  "presets.cool": "Froid",
  "presets.cool.info": "Retient la couleur pour une image plus nette et plus froide",
  "presets.mono": "Mono",
  "presets.mono.info": "Noir et blanc, sans toucher aux tons",
  "presets.noir": "Noir",
  "presets.noir.info": "Noir et blanc très contrasté, avec des noirs profonds",
  "presets.airy": "Aérien",
  "presets.airy.info": "Rend l'image claire et légère",
  "presets.moody": "Intense",
  "presets.moody.info": "Sombre et saturé, avec des ombres fermées",
  "presets.recover": "Récupérer",
  "presets.recover.info": "Retrouve du détail dans un ciel brûlé",
  "presets.lift": "Déboucher",
  "presets.lift.info": "Ouvre les ombres profondes d'une photo sombre ou à contre-jour",
  "presets.apply": "Appliquer {preset} — {info}",
  "presets.status.applied": "{preset} : préréglage appliqué — {shortcut} l'annule.",
  "presets.status.previewing": "Aperçu : {preset}. Cliquez pour le garder.",
  "presets.status.ready": "Survolez un préréglage pour l'essayer sur votre photo.",
  "presets.status.noPhoto": "Ouvrez une photo pour utiliser les préréglages.",

  // Enhance › Resize & Compress.
  "resize.title": "Redimensionner et compresser",
  "resize.info":
    "Largeur et hauteur donnent la nouvelle taille en pixels ; le cadenas garde les proportions de la photo, et Échelle règle les deux côtés en pourcentage. La qualité est relative à celle de la photo stockée : plus bas, le fichier est plus léger. Rien n'est enregistré ni ajouté à l'historique avant Appliquer. Redimensionner l'image et Compresser l'image sont différents : ils agissent tout de suite, comme Compresser l'image dans la galerie. Rééchantillonnage contient la méthode ; dans une fenêtre haute, des valeurs rapides s'affichent au-dessus d'Échelle et de Qualité.",
  "resize.scale": "Échelle",
  "resize.quality": "Qualité",
  "resize.quality.info":
    "Plus bas, le fichier est plus léger. Relative à la qualité de la photo stockée. Tapez une valeur de 10 à 100 dans le champ.",
  // The two ways to see the quick values, in a tall window.
  "resize.view": "Valeurs rapides",
  "resize.view.sliders": "Curseurs",
  "resize.view.grid": "Grille",
  "resize.grid": "Échelle et qualité",
  // One cell, as a screen reader says it.
  "resize.grid.cell": "Échelle {scale} pour cent, qualité {quality}, {width} sur {height} pixels",
  // One short line under the grid.
  "resize.grid.readout": "{dimensions} · Qualité {quality} %",
  "resize.grid.weight.title": "Ce qu'Appliquer enregistrerait, au format de cette photo ({format})",
  "resize.resampling": "Rééchantillonnage",
  "resize.resampling.info":
    "La méthode est la façon de recalculer les pixels quand la taille change : Lanczos3 est la plus nette, Catmull-Rom un peu plus douce et plus rapide, Au plus proche garde les bords francs du pixel art. Seule, elle ne change rien : elle sert au prochain redimensionnement.",
  "resize.method": "Méthode",
  "resize.method.nearest": "Au plus proche",
  "resize.method.lanczos3.info": "La plus nette. La meilleure pour réduire, et celle par défaut.",
  "resize.method.catmullRom.info": "Un peu plus douce que Lanczos3, un peu plus rapide.",
  "resize.method.nearest.info": "Bords de pixels francs. Pour le pixel art et les aplats.",
  "resize.format": "Aperçu du format",
  "resize.format.info":
    "Un aperçu, pas une conversion : la ligne du dessous montre ce que pèserait la photo exportée dans ce format. Appliquer garde le format d'origine de la photo. WebP et AVIF sont les plus légers pour les photos, JPEG marche partout, PNG est sans perte et le plus lourd. La fenêtre d'export s'ouvre sur le format choisi ici.",
  "resize.format.exportAs": "Exporter en {format} : environ {size}",
  "resize.format.noAvif": "Ce navigateur ne peut pas encoder en AVIF : le fichier serait enregistré en PNG.",
  // The two meters. Weight is the file's size against Google's limit.
  "resize.weight": "Poids de l'image",
  // `limit` is a size, or `limitRule` while the photo's own limit is not known.
  "resize.weight.info":
    "Ce qu'Appliquer enregistrerait : cette photo dans son propre format, avec la taille et la qualité ci-dessus. Le poids est mesuré en l'encodant (« ≈ » pendant la mesure ; un PNG sous Qualité 100 attend la mesure, car le gain dû à la réduction des couleurs dépend de l'image). Le contrôle d'images de Google autorise {limit} pour {dimensions} ; au-delà, PageSpeed la signale dans « Improve image delivery ». La barre compare ce poids à la limite.",
  "resize.weight.limitRule": "un octet pour six pixels plus 4 Ko",
  "resize.weight.pass": "{size} / {limit} · Conforme",
  "resize.weight.over": "{size} / {limit} · Trop lourd",
  "resize.weight.pass.said": "Poids de l'image : {percent} % de la limite de Google, conforme",
  "resize.weight.over.said": "Poids de l'image : {percent} % de la limite de Google, trop lourd",
  "resize.weight.title": "Poids de l'image par rapport à la limite de Google",
  // Read with its value: "Than upload: 40% smaller".
  "resize.upload": "Que l'import",
  "resize.upload.info":
    "De combien le fichier de l'aperçu est plus léger (ou plus lourd) que la photo importée. La barre montre le gain : pleine, il ne resterait rien. Verte à partir de 50 % de gain, ambre en dessous, rouge si le fichier ne devient pas plus léger. Un nouveau canevas n'a jamais été importé : il n'a rien à quoi se comparer.",
  "resize.upload.smaller": "{percent} % plus léger",
  "resize.upload.bigger": "{percent} % plus lourd",
  "resize.upload.smaller.said": "{percent} % plus léger que l'import",
  "resize.upload.bigger.said": "{percent} % plus lourd que l'import",
  "resize.upload.smaller.title": "Gain par rapport à l'import",
  "resize.upload.bigger.title": "Hausse par rapport à l'import",
  "resize.quick": "Actions rapides, appliquées tout de suite",
  "resize.quick.resize": "Redimensionner l'image",
  "resize.quick.resize.title": "Redimensionner l'image : {px} px maximum par côté, appliqué tout de suite",
  "resize.quick.resize.fits": "Tient déjà dans {px} px",
  "resize.quick.compress": "Compresser l'image",
  "resize.quick.compress.title":
    "Compresser l'image : une taille et une qualité sous la limite de Google, appliquées tout de suite",
  "resize.apply": "Appliquer",
  "resize.apply.resize": "Appliquer la taille",
  "resize.apply.compression": "Appliquer la compression",
  "resize.apply.both": "Appliquer taille et compression",
  "resize.apply.nothing": "Changez d'abord la taille ou la qualité.",
  "resize.apply.resize.info": "Ne change que la taille. Garde le format et la qualité de cette photo.",
  "resize.apply.compression.info": "Réenregistre à la qualité choisie, dans le format de cette photo.",
  "resize.apply.both.info":
    "Change la taille et réenregistre à la qualité choisie, dans le format de cette photo.",

  // Batch: what every tool there shares. Main is every photo except the ones
  // ticked in the gallery, which are the Exceptions.
  "batch.groups": "Quelles photos",
  "batch.main": "Principal",
  "batch.exceptions": "Exceptions",
  "batch.groups.empty": "Cochez des photos dans la galerie pour en faire des exceptions.",
  "batch.processing": "Traitement {done}/{total}…",
  "batch.applied": { one: "✓ Appliqué à {count} image", other: "✓ Appliqué à {count} images" },
  "batch.error": "Un problème est survenu.",
  "batch.opacity": "Opacité",
  "batch.margin": "Marge",
  "batch.margin.centered": "Au centre : pas de marge.",
  "batch.placement": "Position",
  // A width slider whose left end changes nothing: Keep the photo's own width.
  "batch.width.keep": "Garder",
  "batch.width.keep.label": "{label} · Garder",
  // Why one photo was skipped or failed, in the results.
  "batch.note.svg": "SVG — reste vectoriel",
  "batch.note.unreadable": "fichier stocké illisible",
  "batch.note.failed": "échec",
  "batch.preview": "Aperçu",
  "batch.preview.names": "Noms proposés",
  // Said by a screen reader between the old name and the new one.
  "batch.preview.becomes": "devient",
  "batch.preview.empty": "Aucune image.",
  "batch.preview.all": "Tout afficher : {total} ({more} de plus)",
  "batch.preview.fewer": "Afficher moins",

  // Batch › Logo.
  "batch.logo.title": "Logo",
  "batch.logo.info":
    "Choisissez l'image du logo, sa position et sa taille, puis appliquez-le à toutes les photos du groupe affiché. L'appliquer à nouveau remplace le logo au lieu d'en ajouter un second. La photo ouverte reçoit une étape d'annulation ; pour les autres, le fichier stocké est remplacé.",
  "batch.logo.pick": "Choisir l'image du logo",
  "batch.logo.drop": "Déposez un logo ou cliquez pour choisir",
  "batch.logo.alt": "aperçu du logo",
  "batch.logo.replace": "Remplacer",
  "batch.logo.remove": "Retirer le logo",
  "batch.logo.size": "Taille du logo",
  "batch.logo.size.info":
    "Une part de la largeur de chaque photo : le logo garde la même taille relative partout. Le curseur passe par 5, 15, 25 et 40 % ; tapez une autre valeur dans le champ.",
  "batch.logo.placement.info": "Le coin (ou le centre) de chaque photo où le logo est placé.",
  "batch.logo.pickFirst": "Choisissez d'abord un logo.",
  "batch.logo.applyAll": "Appliquer le logo à toutes les images",
  "batch.logo.apply": {
    one: "Appliquer le logo à {count} image",
    other: "Appliquer le logo à {count} images",
  },
  "batch.logo.notImage": "Choisissez un fichier image (PNG, JPG, WebP, SVG).",
  "batch.logo.unreadable": "Impossible de décoder ce fichier",

  // Batch › Text.
  "batch.text.title": "Texte",
  "batch.text.info":
    "Dessiné par le moteur, pas par le navigateur. La police et la graisse ci-dessous sont celles qui sont intégrées à toutes les photos du groupe affiché. L'appliquer à nouveau remplace le texte au lieu d'ajouter une seconde ligne. La photo ouverte reçoit une étape d'annulation ; pour les autres, le fichier stocké est remplacé.",
  "batch.text.field": "Texte à ajouter",
  "batch.text.placeholder": "Tapez le texte à ajouter…",
  "batch.text.fontSize": "Taille du texte",
  "batch.text.fontFamily": "Police",
  "batch.text.fontFamily.name": "Police",
  "batch.text.fontFamily.default": "Par défaut",
  "batch.text.fontFamily.bold": "{font} · Gras",
  "batch.text.fontWeight": "Graisse",
  "batch.text.fontWeight.normal": "Normal",
  "batch.text.fontWeight.bold": "Gras",
  "batch.text.color": "Couleur",
  "batch.text.bg": "Arrière-plan",
  "batch.text.bg.info":
    "Un cadre uni derrière le texte. La marge interne l'agrandit vers l'extérieur sans déplacer le texte.",
  "batch.text.bg.on": "Oui · {percent} %",
  "batch.text.bg.box": "Cadre",
  "batch.text.bg.none": "Aucun",
  "batch.text.bg.background": "Arrière-plan",
  "batch.text.bg.color": "Couleur d'arrière-plan",
  "batch.text.bg.padding": "Marge interne",
  "batch.text.placement.info": "Le coin (ou le centre) de chaque photo où le texte est placé.",
  "batch.text.typeFirst": "Tapez d'abord le texte.",
  "batch.text.applyAll": "Appliquer le texte à toutes les images",
  "batch.text.apply": {
    one: "Appliquer le texte à {count} image",
    other: "Appliquer le texte à {count} images",
  },

  // Batch › Crop. `ratio` is a shape such as 4:5; `size` is 1080×1350.
  "batch.crop.title": "Recadrer",
  "batch.crop.info":
    "Toutes les photos sont recadrées aux mêmes proportions : les vues d'un carrousel s'alignent. Il en faut quelques-unes de différentes ? Cochez-les dans la galerie (ou « Exception » sur le canevas) et donnez aux Exceptions leur propre recadrage. Faites glisser sur l'aperçu pour cadrer ; au relâchement, le reste du groupe suit. Maintenez Maj pour changer les proportions. Entrée les recadre toutes, Principal et Exceptions en une fois.",
  "batch.crop.ratio": "Proportions",
  "batch.crop.ratio.custom": "Personnalisées {ratio}, obtenues avec Maj. Choisissez des proportions pour revenir.",
  "batch.crop.output": "Largeur finale",
  "batch.crop.output.info":
    "1080 est la norme des carrousels (1080×1080, 1080×1350). Garder laisse chaque recadrage à sa propre résolution : mêmes proportions, tailles parfois différentes.",
  "batch.crop.width": "Largeur",
  "batch.crop.note.everyKeeps": {
    one: "Chaque photo garde sa propre résolution en {ratio}.",
    other: "Chaque photo garde sa propre résolution en {ratio}.",
  },
  "batch.crop.note.everySize": "Chaque photo sort en {size}.",
  "batch.crop.note.groupKeeps": {
    one: "Cette photo garde sa propre résolution en {ratio}.",
    other: "Ces {count} photos gardent leur propre résolution en {ratio}.",
  },
  "batch.crop.note.groupSize": {
    one: "Cette photo sort en {size}.",
    other: "Ces {count} photos sortent en {size}.",
  },
  // Which part of the photo to keep.
  "batch.crop.anchor": "Garder",
  "batch.crop.anchor.info":
    "La partie de chaque photo qui reste après le recadrage : le centre coupe également des deux côtés, le haut garde le haut d'une photo verticale. En choisir une réinitialise les cadres déplacés à la main.",
  "batch.crop.framed": {
    one: "{count} sur {total} cadrée à la main",
    other: "{count} sur {total} cadrées à la main",
  },
  "batch.crop.framed.rest": {
    one: "{count} sur {total} cadrée à la main · les autres suivent le dernier cadre",
    other: "{count} sur {total} cadrées à la main · les autres suivent le dernier cadre",
  },
  "batch.crop.framed.reset": "Réinitialiser ce cadre",
  // Beside the button: what each group comes out as. `groups` is one or two of
  // the four below, joined by a comma.
  "batch.crop.out": "{groups}.",
  "batch.crop.out.main": "Principal {ratio} {size}",
  "batch.crop.out.mainKeep": "Principal {ratio} à leur propre taille",
  "batch.crop.out.exceptions": "Exceptions {ratio} {size}",
  "batch.crop.out.exceptionsKeep": "Exceptions {ratio} à leur propre taille",
  "batch.crop.applyAll": "Recadrer toutes les images en {ratio}",
  // "Crop 3 to 1:1 · 2 to 4:5": `groups` is one `applyGroup` per group.
  "batch.crop.applyGroups": "Recadrer {groups}",
  "batch.crop.applyGroup": "{photos} en {ratio}",
  "batch.crop.done": { one: "✓ {count} image recadrée", other: "✓ {count} images recadrées" },

  // Batch › Resize & Compress.
  "batch.resize.title": "Redimensionner et compresser",
  "batch.resize.info":
    "Toutes les photos à la fois, à partir de l'original stocké en pleine taille. Une photo déjà plus étroite que la taille choisie garde la sienne et n'est que réencodée. « Moins de » essaie plusieurs qualités pour chaque photo, garde la meilleure qui convient et vous prévient si aucune ne convient. Un résultat plus lourd que le fichier stocké n'est jamais écrit. Ici, Format est le format écrit, pas un aperçu. Cochez des photos dans la galerie pour leur donner leurs propres réglages d'Exceptions ; Principal et Exceptions se font en une fois.",
  "batch.resize.fit": "Ajuster",
  "batch.resize.fit.width": "Largeur",
  "batch.resize.fit.long": "Grand côté",
  "batch.resize.size": "Taille",
  "batch.resize.size.name": "Taille finale",
  "batch.resize.format": "Format",
  "batch.resize.format.keep": "Idem",
  "batch.resize.quality": "Qualité",
  "batch.resize.under": "Moins de (Ko, facultatif)",
  "batch.resize.under.none": "Aucun",
  // `look` is what the photos become: "1600 WEBP", "2048 long edge", "same size JPEG".
  "batch.resize.applyAll": "Redimensionner toutes les images : {look}",
  "batch.resize.applyGroups": "Redimensionner {groups}",
  "batch.resize.applyGroup": "{photos} : {look}",
  "batch.resize.look.same": "même taille",
  "batch.resize.look.long": "grand côté {px}",
  "batch.resize.look.format": "{size} {format}",
  "batch.resize.running": "Redimensionnement : {photo} sur {total}…",
  "batch.resize.stop": "Arrêter après cette photo",
  "batch.resize.results": "Résultats du redimensionnement",
  "batch.resize.stopped": "Arrêt après {done} sur {total}",
  "batch.resize.count.resized": { one: "{count} redimensionnée", other: "{count} redimensionnées" },
  "batch.resize.count.kept": {
    one: "{count} gardée (elle aurait grossi)",
    other: "{count} gardées (elles auraient grossi)",
  },
  "batch.resize.count.skipped": { one: "{count} ignorée", other: "{count} ignorées" },
  "batch.resize.count.failed": { one: "{count} en échec", other: "{count} en échec" },
  "batch.resize.row.resized": "redimensionnée",
  "batch.resize.row.kept": "{size} gardés",
  "batch.resize.row.skipped": "ignorée",
  "batch.resize.row.failed": "échec",
  "batch.resize.note.kept": "aurait grossi — original gardé",
  "batch.resize.note.keptOver": "aurait grossi — original gardé, plus de {limit} Ko",
  "batch.resize.note.missed": "impossible d'atteindre {limit} Ko",
  "batch.resize.note.workingSize": "ouverte en taille de travail ({size}) — changez de photo et relancez",
  "batch.resize.savings": "<label>Gain de poids : </label>{savings}",
  "batch.resize.savings.none": "<label>Gain de poids : </label>rien à compter",

  // Batch › Redact: boxes that hide part of every photo.
  "batch.redact.title": "Caviarder",
  "batch.redact.info":
    "Tracez des zones sur la photo pour cacher ce qui ne doit pas être vu, comme une adresse e-mail dans une barre de navigation ou un numéro de compte : toutes les photos les reçoivent au même endroit. {max} au maximum. Cochez des photos dans la galerie pour leur donner leurs propres zones d'Exceptions ; un groupe sans zone n'est pas modifié. Principal et Exceptions se font en une fois. Flou et Pixelisé cachent les détails sans garantie : pour tout ce qui est privé, utilisez Uni et vérifiez le fichier exporté.",
  "batch.redact.style": "Style",
  "batch.redact.style.pixelate": "Pixelisé",
  "batch.redact.style.blur": "Flou",
  "batch.redact.style.solid": "Uni",
  "batch.redact.blockSize": "Taille des blocs",
  "batch.redact.blurStrength": "Intensité du flou",
  "batch.redact.position": "Position",
  "batch.redact.position.pinned": "Fixée · {corner}",
  "batch.redact.where": "Où, sur les autres photos",
  "batch.redact.where.relative": "Même endroit",
  "batch.redact.where.relative.title":
    "La même partie de chaque photo, à la même échelle (une capture 2x reçoit une zone 2x)",
  "batch.redact.where.anchored": "Fixée à un coin",
  "batch.redact.where.anchored.title":
    "La même taille en pixels et la même distance du coin choisi",
  "batch.redact.corner": "Coin",
  "batch.redact.corner.topLeft": "En haut à gauche",
  "batch.redact.corner.top": "En haut",
  "batch.redact.corner.topRight": "En haut à droite",
  "batch.redact.corner.left": "À gauche",
  "batch.redact.corner.center": "Au centre",
  "batch.redact.corner.right": "À droite",
  "batch.redact.corner.bottomLeft": "En bas à gauche",
  "batch.redact.corner.bottom": "En bas",
  "batch.redact.corner.bottomRight": "En bas à droite",
  "batch.redact.boxes.none": "Aucune zone — faites glisser sur la photo.",
  "batch.redact.boxes": { one: "{count} zone sur {max}", other: "{count} zones sur {max}" },
  "batch.redact.boxes.full": {
    one: "{count} zone sur {max} — le maximum",
    other: "{count} zones sur {max} — le maximum",
  },
  "batch.redact.boxes.clear": "Effacer les zones",
  "batch.redact.warning":
    "Le caviardage est irréversible sur les photos qui ne sont pas ouvertes ({photos} ici). Leurs fichiers stockés sont remplacés. Pour la photo ouverte, c'est une étape d'annulation.",
  "batch.redact.skipped.main": "Principal n'a pas de zone : ce groupe est ignoré.",
  "batch.redact.skipped.exceptions": "Exceptions n'a pas de zone : ce groupe est ignoré.",
  "batch.redact.running": "Caviardage : {photo} sur {total}…",
  "batch.redact.drawFirst": "Tracez d'abord une zone sur la photo",
  "batch.redact.applyAll.pixelate": {
    one: "Pixeliser {count} zone sur toutes les images",
    other: "Pixeliser {count} zones sur toutes les images",
  },
  "batch.redact.applyAll.blur": {
    one: "Flouter {count} zone sur toutes les images",
    other: "Flouter {count} zones sur toutes les images",
  },
  "batch.redact.applyAll.solid": {
    one: "Couvrir {count} zone sur toutes les images",
    other: "Couvrir {count} zones sur toutes les images",
  },
  // One per group on the same button: `photos` is how many photos get the boxes.
  "batch.redact.apply.pixelate": {
    one: "Pixeliser {count} zone sur {photos}",
    other: "Pixeliser {count} zones sur {photos}",
  },
  "batch.redact.apply.blur": {
    one: "Flouter {count} zone sur {photos}",
    other: "Flouter {count} zones sur {photos}",
  },
  "batch.redact.apply.solid": {
    one: "Couvrir {count} zone sur {photos}",
    other: "Couvrir {count} zones sur {photos}",
  },
  "batch.redact.results": "Résultats du caviardage",
  "batch.redact.count.redacted": { one: "{count} caviardée", other: "{count} caviardées" },
  "batch.redact.count.skipped": { one: "{count} ignorée", other: "{count} ignorées" },
  "batch.redact.count.failed": { one: "{count} en échec", other: "{count} en échec" },
  "batch.redact.row.redacted": "caviardée",
  "batch.redact.row.skipped": "ignorée",
  "batch.redact.row.failed": "échec",
  "batch.redact.note.noBoxes": "aucune zone pour ce groupe",
  "batch.redact.note.ownEdits": "a ses propres modifications — ouvrez-la et caviardez-la",
  "batch.redact.note.offPhoto": "aucune zone ne tombe sur cette photo",
  "batch.redact.note.layers": {
    one: "a {count} calque — aplatissez-la, puis caviardez",
    other: "a {count} calques — aplatissez-la, puis caviardez",
  },
  "batch.redact.note.noLayer": "aucun calque photo",

  // Batch › Strip info: remove what the camera wrote into the file.
  "batch.strip.title": "Supprimer les infos",
  "batch.strip.info":
    "Supprime les infos de prise de vue du fichier stocké de chaque photo : tous les téléchargements, enregistrements sur téléphone et envois suivants utilisent la copie nettoyée. L'image elle-même ne change pas. Une photo pivotée garde la seule donnée qui l'affiche dans le bon sens. Les copies déjà téléchargées ou envoyées ne sont pas touchées. Cochez des photos dans la galerie pour leur donner leur propre choix d'Exceptions ; Principal et Exceptions se font en une fois.",
  "batch.strip.choice": "Infos de prise de vue",
  "batch.strip.choice.location": "Supprimer le lieu",
  "batch.strip.choice.all": "Tout supprimer",
  "batch.strip.choice.keep": "Ne rien changer",
  "batch.strip.warning":
    "Remplace les fichiers stockés, sans annulation possible. Une confirmation est demandée avant toute suppression.",
  "batch.strip.keeps.main": "Principal est sur Ne rien changer.",
  "batch.strip.keeps.exceptions": "Exceptions est sur Ne rien changer.",
  "batch.strip.keeps.both": "Principal et Exceptions sont sur Ne rien changer.",
  "batch.strip.nothing": "Rien à supprimer : toutes les photos sont sur Ne rien changer.",
  "batch.strip.running": "Suppression : {photo} sur {total}…",
  "batch.strip.applyAll.location": "Supprimer le lieu de toutes les images",
  "batch.strip.applyAll.all": "Tout supprimer de toutes les images",
  // Never pressable: with this choice there is nothing to do.
  "batch.strip.applyAll.keep": "Ne rien changer aux images",
  "batch.strip.applyGroup": "{choice} : {photos}",
  "batch.strip.confirm.title": "Supprimer les infos de prise de vue ?",
  "batch.strip.confirm.yes": "Supprimer",
  "batch.strip.confirm.location": {
    one: "Le lieu sera supprimé de {count} photo. Cette action est irréversible.",
    other: "Le lieu sera supprimé de {count} photos. Cette action est irréversible.",
  },
  "batch.strip.confirm.all": {
    one: "Toutes les infos de prise de vue seront supprimées de {count} photo. Cette action est irréversible.",
    other: "Toutes les infos de prise de vue seront supprimées de {count} photos. Cette action est irréversible.",
  },
  // `location` and `all` are the two phrases below.
  "batch.strip.confirm.both": "À supprimer : {location} et {all}. Cette action est irréversible.",
  "batch.strip.confirm.both.location": { one: "le lieu de {count} photo", other: "le lieu de {count} photos" },
  "batch.strip.confirm.both.all": {
    one: "toutes les infos de prise de vue de {count} photo",
    other: "toutes les infos de prise de vue de {count} photos",
  },
  "batch.strip.confirm.body":
    "Les fichiers stockés sont remplacés ; les images ne changent pas, et une photo pivotée garde son orientation.",
  "batch.strip.results": "Résultats de la suppression des infos",
  "batch.strip.count.stripped": { one: "{count} nettoyée", other: "{count} nettoyées" },
  "batch.strip.count.clean": { one: "{count} sans rien à supprimer", other: "{count} sans rien à supprimer" },
  "batch.strip.count.skipped": { one: "{count} ignorée", other: "{count} ignorées" },
  "batch.strip.count.failed": { one: "{count} en échec", other: "{count} en échec" },
  "batch.strip.row.stripped": "nettoyée",
  "batch.strip.row.clean": "rien à supprimer",
  "batch.strip.row.skipped": "ignorée",
  "batch.strip.row.failed": "échec",
  "batch.strip.note.keep": "inchangée",
  "batch.strip.note.svg": "SVG — aucune info de prise de vue",
  "batch.strip.note.unsupported": "{format} — infos de prise de vue pas encore lisibles",

  // Batch › Rename and AI Rename. A token such as {date} is typed as it is, in
  // every language; it arrives in a variable. `<tokens></tokens>` is where the
  // list of tokens goes, each with its `nameToken.*` words in brackets.
  "batch.rename.title": "Renommer",
  "batch.rename.info":
    "Renomme les photos du groupe affiché. Codes : <tokens></tokens>. Rechercher et Remplacer ne changent que <code>{token}</code>. L'extension est gardée.",
  "batch.rename.pattern": "Modèle de nom",
  "batch.rename.start": "Premier nº",
  "batch.rename.pad": "Nombre de chiffres",
  "batch.rename.findReplace": "Rechercher et remplacer",
  "batch.rename.findReplace.off": "Non",
  "batch.rename.findReplace.on": "{find} → {replace}",
  "batch.rename.findReplace.onRegex": "{find} → {replace} · Regex",
  "batch.rename.findReplace.nothing": "rien",
  "batch.rename.find": "Rechercher",
  "batch.rename.replace": "Remplacer",
  "batch.rename.regex": ".* Regex",
  "batch.rename.regex.title": "Traiter Rechercher comme une expression régulière",
  "batch.rename.reading": "Lecture des dates et des noms…",
  "batch.rename.apply": { one: "Renommer {count} image", other: "Renommer {count} images" },
  "batch.rename.done": { one: "✓ {count} image renommée", other: "✓ {count} images renommées" },

  "batch.aiRename.title": "Renommer par IA",
  "batch.aiRename.info":
    "Le moteur Rust analyse chaque photo du groupe affiché et la nomme d'après ce qu'il voit : couleur dominante, ton, type (photo, graphisme ou capture d'écran) et sujet approximatif (portrait, nature, ciel). Fonctionne hors ligne sur cet appareil, sans compte ; rien n'est envoyé. Il décrit l'image sans reconnaître les objets : attendez-vous à <code>{expect}</code>, pas à <code>{not}</code>. Rien n'est renommé avant que vous cliquiez sur Renommer. Codes : <tokens></tokens>. Les mots des noms sont en anglais.",
  "batch.aiRename.scan": { one: "Analyser {count} image", other: "Analyser {count} images" },
  "batch.aiRename.rescan": { one: "Réanalyser {count} image", other: "Réanalyser {count} images" },
  "batch.aiRename.scanning": "Analyse {done}/{total}…",
  // A small mark on the button: it runs on this device.
  "batch.aiRename.local": "Local",
  "batch.aiRename.scanFailed": "Impossible de lire les images.",
  "batch.aiRename.added": {
    one: "{count} image ajoutée depuis l'analyse — relancez-la pour la nommer aussi",
    other: "{count} images ajoutées depuis l'analyse — relancez-la pour les nommer aussi",
  },
  "batch.aiRename.seenAs": "{from} → {to} — vu : {description}",
  // `value` is the English word that goes into the file name.
  "batch.aiRename.seen.kind": "type {value}",
  "batch.aiRename.seen.subject": "sujet {value}",
  "batch.aiRename.seen.color": "couleur {value}",
  "batch.aiRename.seen.tone": "ton {value}",
  "batch.aiRename.seen.palette": "palette {value}",
  "batch.aiRename.seen.contrast": "contraste {value}",
  "batch.aiRename.seen.orientation": "orientation {value}",
  "batch.aiRename.seen.detail": "détail {value}",

  // What each name token stands for, in brackets after it. YYYY, MM, DD, HH and
  // mm are typed as they are.
  "nameToken.name": "le nom actuel",
  "nameToken.original": "le nom à l'import",
  "nameToken.n": "numéro d'ordre",
  "nameToken.date": "date de prise de vue (EXIF), sinon celle du fichier, sinon aujourd'hui, au format YYYY-MM-DD",
  // `example` is a token to type.
  "nameToken.dateFormat": "cette date à votre façon avec YYYY MM DD HH mm, p. ex. {example}",
  "nameToken.width": "largeur en pixels",
  "nameToken.height": "hauteur en pixels",
  "nameToken.ext": "type de fichier, p. ex. jpg",
  // The example is a name the app makes: always English.
  "nameToken.desc": "ce que le moteur a vu, p. ex. dark-blue-portrait",
  "nameToken.color": "couleur dominante",
  "nameToken.contrast": "flat (faible) / punchy (fort)",

  // Which photos a Batch run takes, beside its button. Main and Exceptions are
  // the two groups' names. {all} is the size of the whole gallery.
  "batch.scope.mainEmpty": {
    one: "Principal n'a pas de photo. Passez à Exceptions pour traiter sa {count} photo.",
    other: "Principal n'a pas de photo. Passez à Exceptions pour traiter ses {count} photos.",
  },
  "batch.scope.exceptionsEmpty": {
    one: "Exceptions n'a pas de photo. Passez à Principal pour traiter sa {count} photo.",
    other: "Exceptions n'a pas de photo. Passez à Principal pour traiter ses {count} photos.",
  },
  "batch.scope.mainAll": {
    one: "Principal seulement : {count} photo, soit toute la galerie.",
    other: "Principal seulement : les {count} photos.",
  },
  "batch.scope.exceptionsAll": {
    one: "Exceptions seulement : {count} photo, soit toute la galerie.",
    other: "Exceptions seulement : les {count} photos.",
  },
  // {count} is how many are left out.
  "batch.scope.mainSome": {
    one: "Principal seulement : {shown} photos sur {all}. Celle d'Exceptions ({count}) ne change pas.",
    other: "Principal seulement : {shown} photos sur {all}. Les {count} d'Exceptions ne changent pas.",
  },
  "batch.scope.exceptionsSome": {
    one: "Exceptions seulement : {shown} photos sur {all}. Celle de Principal ({count}) ne change pas.",
    other: "Exceptions seulement : {shown} photos sur {all}. Les {count} de Principal ne changent pas.",
  },
  "batch.scope.bothExceptions": {
    one: "En une fois : {count} photo, dans Exceptions, avec les réglages d'Exceptions.",
    other: "En une fois : les {count} photos sont dans Exceptions et utilisent ses réglages.",
  },
  "batch.scope.both":
    "En une fois : Principal {main} et Exceptions {exceptions}, chacun avec ses propres réglages.",
} as const satisfies Overlay<typeof source>;
