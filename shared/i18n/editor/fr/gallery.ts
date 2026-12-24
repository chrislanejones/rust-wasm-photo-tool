import type { Overlay } from "../../t";
import type { gallery as source } from "../en-US/gallery";

// The gallery, New/Upload, the phone screens and Copy look.

export const gallery = {
  // Any photo, wherever it is drawn: the gallery, the full-screen gallery, the phone.
  "gallery.photo.loading": "Chargement de {name}",
  "gallery.photo.notShown": "Impossible d'afficher {name}",
  "gallery.photo.notLoaded": "Impossible de charger cette photo.",
  "gallery.photo.previous": "Photo précédente",
  "gallery.photo.next": "Photo suivante",
  "gallery.photo.position": "{place} sur {total}",
  "gallery.photo.opening": "Ouverture de {name}",

  // The bar itself.
  "gallery.bar.loading": { one: "Chargement de {count} photo…", other: "Chargement de {count} photos…" },
  "gallery.bar.close": "Fermer la galerie",
  "gallery.bar.scrollUp": "Défiler vers le haut",
  "gallery.bar.scrollDown": "Défiler vers le bas",
  "gallery.bar.scrollLeft": "Défiler vers la gauche",
  "gallery.bar.scrollRight": "Défiler vers la droite",

  // The count: "12 photos · 24 max". <n> is a number in a small box.
  "gallery.count.selected": "Sélection : <n>{selected}</n> sur <n>{total}</n>",
  "gallery.count.photos": { one: "<n>{count}</n> photo", other: "<n>{count}</n> photos" },
  "gallery.count.max": "<n>{max}</n> max",
  "gallery.count.limit": "Limite de la galerie",
  "gallery.count.limit.title": "Photos en galerie par session",
  "gallery.count.limit.loggedOut": "Sans compte",
  "gallery.count.limit.loggedIn": "Avec un compte",
  "gallery.count.limit.paid": "Payant · {price}",

  // Previous / Next photo: "5 of 9", and "3 selected" beside it.
  "gallery.nav.photo": "Photo",
  "gallery.nav.position": "<n>{place}</n> sur <n>{total}</n>",
  "gallery.nav.ticked": { one: "cochée", other: "cochées" },
  "gallery.nav.first": "C'est la première photo",
  "gallery.nav.last": "C'est la dernière photo",
  "gallery.nav.comparing": "Terminez la comparaison pour changer de photo",
  "gallery.nav.finishEdit": "Placez ou annulez d'abord ce que vous modifiez",
  "gallery.nav.group": "Navigation entre les photos",

  // The bar's buttons. "({count})" is how many photos are ticked; the `.name`
  // is what a screen reader hears, and starts with the words on the button.
  "gallery.action.unselect": "Désélectionner",
  "gallery.action.unselect.tooltip": "Effacer la sélection",
  "gallery.action.export": "Exporter",
  "gallery.action.export.long": "Exporter ou partager",
  "gallery.action.export.tooltip": "Exporter ou partager l'image",
  "gallery.action.exportSelected": "Exporter ({count})",
  "gallery.action.exportSelected.name": {
    one: "Exporter ({count}) image sélectionnée",
    other: "Exporter ({count}) images sélectionnées",
  },
  "gallery.action.exportSelected.tooltip": {
    one: "Exporter ou partager l'image sélectionnée",
    other: "Exporter ou partager les {count} images sélectionnées",
  },
  "gallery.action.deleteSelected": "Supprimer ({count})",
  "gallery.action.deleteSelected.name": {
    one: "Supprimer ({count}) image sélectionnée",
    other: "Supprimer ({count}) images sélectionnées",
  },
  "gallery.action.deleteSelected.tooltip": {
    one: "Supprimer l'image sélectionnée",
    other: "Supprimer les {count} images sélectionnées",
  },

  // Compress.
  "gallery.compress": "Compresser",
  "gallery.compress.info":
    "Un clic pour obtenir un fichier prêt pour le web (environ 200 Ko) : la photo est réencodée et, si l'un de ses côtés dépasse <b>2500 px</b>, elle est aussi réduite.",
  "gallery.compress.info.limit":
    "La réduction s'arrête à 1280 px sur le grand côté, pour ne jamais abîmer une photo en visant ce poids. Le badge vert sur la vignette montre ce que vous avez gagné.",
  "gallery.compress.selected": "Compresser la sélection",
  "gallery.compress.selected.tooltip": "Compresser les photos sélectionnées",
  "gallery.compress.image": "Compresser l'image",
  "gallery.compress.image.tooltip": "Compresser la photo ouverte sur le canevas",
  "gallery.compress.all": "Tout compresser",
  "gallery.compress.all.tooltip": "Compresser toutes les photos de la galerie",

  // Comparing two photos. <n> is a number in a small box.
  "gallery.compare": "Comparer",
  "gallery.compare.name": "Comparer deux photos",
  "gallery.compare.stop": "Arrêter la comparaison",
  "gallery.compare.pick": "Choisissez {total} photos à comparer",
  "gallery.compare.picked": "<n>{picked}</n> sur <n>{total}</n>",
  "gallery.compare.comparing": "Comparaison de <n>{total}</n> photos",
  "gallery.compare.opening": "Ouverture de la deuxième photo…",
  "gallery.compare.info.pick":
    "Cochez deux photos pour les comparer. La photo ouverte est B ; si aucune des deux n'est ouverte, la deuxième que vous cochez s'ouvre.",
  "gallery.compare.info.modes":
    "La barre Comparer sous la photo montre ce qui a changé, en Superposition, Côte à côte, Alternance ou Curseur. Décochez une photo pour en choisir une autre.",
  "gallery.compare.info.stop":
    "Le X ici, le bouton Comparer de la barre du haut ou un clic hors de la galerie arrête la comparaison.",
  "gallery.compare.info.stop.compact":
    "Le bouton Arrêter la comparaison de cet onglet ou un clic hors de la galerie arrête la comparaison.",

  // Select ▾: tick photos by a rule. Edited and Unedited are photos; Invert is a command.
  "gallery.selectBy": "Sélectionner",
  "gallery.selectBy.name": "Sélectionner par critère",
  "gallery.selectBy.tooltip": "Cocher des photos selon un critère — Shift les ajoute aux photos cochées",
  "gallery.selectBy.portrait": "Portrait",
  "gallery.selectBy.landscape": "Paysage",
  "gallery.selectBy.square": "Carré",
  "gallery.selectBy.larger": "Plus lourdes que…",
  "gallery.selectBy.larger.size": "Poids du fichier",
  "gallery.selectBy.larger.apply": "Cocher",
  "gallery.selectBy.edited": "Modifiées",
  "gallery.selectBy.unedited": "Non modifiées",
  "gallery.selectBy.invert": "Inverser",
  "gallery.selectBy.duplicates": "Trouver les doublons…",
  "gallery.selectBy.duplicates.tooltip": "Regrouper les photos identiques à l'œil et cocher les copies en trop",

  // Find duplicates. "Tick" is ticking a photo's checkbox.
  "gallery.duplicates.title": "Trouver les doublons",
  "gallery.duplicates.working": {
    one: "Comparaison de {count} photo…",
    other: "Comparaison de {count} photos…",
  },
  "gallery.duplicates.failed": "Impossible de comparer les photos.",
  "gallery.duplicates.none": "Aucune photo similaire parmi les {checked} photos.",
  "gallery.duplicates.found": {
    one: "{count} groupe de photos similaires parmi les {checked} photos. Les photos cochées rejoignent la sélection de la galerie ; rien n'est supprimé ici.",
    other:
      "{count} groupes de photos similaires parmi les {checked} photos. Les photos cochées rejoignent la sélection de la galerie ; rien n'est supprimé ici.",
  },
  "gallery.duplicates.group": {
    one: "Groupe {number} : {count} photo",
    other: "Groupe {number} : {count} photos",
  },
  // Shown only when {edited} is 2 or more.
  "gallery.duplicates.group.edited":
    "{edited} de ces photos sont modifiées : aucune n'est cochée. Cochez vous-même celles à supprimer.",
  "gallery.duplicates.keep": "Garder",
  "gallery.duplicates.sizeUnknown": "Poids inconnu",
  "gallery.duplicates.edited": "Modifiée",
  "gallery.duplicates.notEdited": "Non modifiée",
  "gallery.duplicates.tick": "Cocher",
  "gallery.duplicates.tick.name": "Cocher {name}",
  "gallery.duplicates.apply": "Cocher {count} dans la galerie",

  // One thumbnail: its buttons, badge and right-click menu.
  "gallery.thumb.open": "Sélectionner la photo {name}",
  "gallery.thumb.remove": "Retirer",
  "gallery.thumb.remove.name": "Retirer l'image",
  "gallery.thumb.select": "Sélectionner",
  "gallery.thumb.select.name": "Sélectionner l'image",
  "gallery.thumb.deselect": "Désélectionner",
  "gallery.thumb.larger": "{percent} % plus lourd que le fichier importé",
  "gallery.thumb.smaller": "{percent} % plus léger que le fichier importé",
  "gallery.thumb.compareWith": "Comparer avec celle-ci",
  // While comparing, the checkbox picks the two photos.
  "gallery.thumb.pick": "Choisir pour comparer",
  "gallery.thumb.pick.full": "Deux photos sont choisies — décochez-en une d'abord",
  "gallery.thumb.unpick": "Ne plus choisir",
  // In Batch, a ticked photo is an Exception and the others are Main.
  "gallery.thumb.exception": "Exception",
  "gallery.thumb.exception.tooltip": "Exception — traiter cette photo différemment",
  "gallery.thumb.exception.back": "Remettre dans Principal",

  // The mark in a thumbnail's corner: its cloud state.
  "gallery.mark.failed": "Échec de l'envoi : réessayer",
  "gallery.mark.conflict": "Modifiée à deux endroits : choisissez une version",
  "gallery.mark.changedElsewhere": "Modifiée sur un autre appareil",
  "gallery.mark.working": "Envoi en cours",
  "gallery.mark.backedUp": "Sauvegardée",
  "gallery.mark.resolve": "Résoudre le conflit",
  "gallery.mark.resolve.keepThis": "Garder celle-ci",
  "gallery.mark.resolve.useOther": "Utiliser l'autre version",
  "gallery.mark.resolve.keepBoth": "Garder les deux",

  // The button that opens the full-screen gallery.
  "gallery.fullscreen": "Galerie plein écran",
  "gallery.fullscreen.short": "Plein écran",
  "gallery.fullscreen.signIn": "Galerie plein écran : connexion requise",
  "gallery.fullscreen.tooltip": "Ouvrir la galerie en plein écran",
  "gallery.fullscreen.signIn.tooltip": "Se connecter pour ouvrir la galerie en plein écran",

  // The full-screen gallery: both views.
  "gallery.viewer.close": "Fermer la galerie plein écran",
  "gallery.viewer.photo": "{name}, {place} sur {total}",
  "gallery.viewer.photo.selected": "{name}, {place} sur {total}, sélectionnée",

  // The full-screen gallery: the grid.
  "gallery.grid.title": "Galerie",
  "gallery.grid.count": { one: "{count} photo", other: "{count} photos" },
  "gallery.grid.show": "Afficher",
  "gallery.grid.show.all": "Toutes",
  "gallery.grid.show.selected": "Sélectionnées ({count})",
  "gallery.grid.size": "Taille des aperçus",
  "gallery.grid.size.small": "Petits aperçus",
  "gallery.grid.size.medium": "Aperçus moyens",
  "gallery.grid.size.large": "Grands aperçus",
  "gallery.grid.clear": "Effacer la sélection",
  "gallery.grid.clear.tooltip": "Effacer la sélection : décocher toutes les photos",
  "gallery.grid.export.tooltip": {
    one: "Exporter ou partager la photo sélectionnée",
    other: "Exporter ou partager les {count} photos sélectionnées",
  },
  "gallery.grid.all": "Toutes les photos",
  "gallery.grid.selected": "Photos sélectionnées",
  // A badge on the photo that is on the canvas now: "Open" is a state, not a command.
  "gallery.grid.open": "Ouverte",
  "gallery.grid.select": "Sélectionner {name}",
  "gallery.grid.tick.tooltip": "Cocher pour sélectionner (Shift : ajouter une plage)",
  "gallery.grid.untick.tooltip": "Décocher (Shift : ajouter une plage)",

  // The full-screen gallery: one photo.
  "gallery.single.back.all": "Toutes les photos",
  "gallery.single.back.all.tooltip": "Revenir à toutes les photos (Esc)",
  "gallery.single.back.selected": "Photos sélectionnées",
  "gallery.single.back.selected.tooltip": "Revenir aux photos sélectionnées (Esc)",
  "gallery.single.stored": "Image stockée",
  "gallery.single.stored.tooltip":
    "Le fichier stocké. Les modifications faites sur le canevas n'apparaissent pas ici : cliquez sur Ouvrir dans l'éditeur pour les voir.",
  "gallery.single.select": "Sélectionner",
  "gallery.single.select.tooltip": "Cocher cette photo",
  "gallery.single.selected": "Sélectionnée",
  "gallery.single.selected.tooltip": "Décocher cette photo",
  "gallery.single.openInEditor": "Ouvrir dans l'éditeur",
  "gallery.single.openInEditor.tooltip": "Ouvrir cette photo sur le canevas",
  "gallery.single.previous.tooltip": "Précédente (←)",
  "gallery.single.next.tooltip": "Suivante (→)",
  "gallery.single.pan":
    "{name} à {percent} % : faites glisser, ou Shift et une touche fléchée, pour vous déplacer",
  "gallery.single.filmstrip": "Photos",
  "gallery.single.filmstrip.hide": "Masquer la pellicule",
  "gallery.single.filmstrip.hide.tooltip": "Masquer la pellicule : plus de place pour la photo",
  "gallery.single.filmstrip.show": "Afficher la pellicule",
  "gallery.single.filmstrip.show.tooltip": "Afficher la pellicule",
  "gallery.single.zoom": "Zoom",
  "gallery.single.zoom.out": "Zoom arrière",
  "gallery.single.zoom.in": "Zoom avant",
  // "Fit" is a zoom level: the whole photo fits in the window.
  "gallery.single.zoom.fit": "Ajuster",
  "gallery.single.zoom.fit.tooltip": "Ajuster : la photo entière (double-cliquez sur la photo)",
  "gallery.single.zoom.actual.tooltip":
    "100 % : un pixel de l'image par pixel de l'écran (double-cliquez sur la photo)",
  "gallery.single.zoom.between.tooltip":
    "Zoom à {percent} %. Cliquez pour 100 %, un pixel de l'image par pixel de l'écran",
  "gallery.single.zoom.said": "Zoom {percent} %",

  // Copy look and Paste look. A "look" is a photo's Adjustments, Preset and Levels.
  "gallery.look.copy": "Copier le style",
  "gallery.look.copy.tooltip": "Copier les réglages, le préréglage et les niveaux de la photo ouverte (Ctrl+Alt+C)",
  "gallery.look.paste": "Coller le style sur la sélection…",
  "gallery.look.paste.tooltip": "Coller le style copié sur les photos cochées (Ctrl+Alt+V)",
  "gallery.look.paste.tooltip.empty": "Copiez d'abord un style",
  "gallery.look.title": "Coller le style",
  "gallery.look.from": {
    one: "Depuis {name}, sur {count} photo cochée.",
    other: "Depuis {name}, sur {count} photos cochées.",
  },
  "gallery.look.autoTone": "Le réglage Auto colle les valeurs qu'il a trouvées, pas Auto lui-même.",
  "gallery.look.empty":
    "Copiez d'abord un style : Ctrl+Alt+C sur la photo ouverte, ou Sélectionner ▾ › Copier le style.",
  "gallery.look.kinds": "À coller",
  "gallery.look.noneTicked": "Cochez d'abord dans la galerie les photos qui recevront le style.",
  "gallery.look.noUndo":
    "Le collage est irréversible sur les photos qui ne sont pas ouvertes ({count} ici). Leurs fichiers stockés sont remplacés.",
  "gallery.look.apply": "Coller sur {count}",
  "gallery.look.applying": "Collage : {place} sur {total}…",
  // One line per photo when it is done, then why in parentheses (`note.*`).
  "gallery.look.row.pasted": "{name} : style collé",
  "gallery.look.row.skipped": "{name} : ignorée",
  "gallery.look.row.failed": "{name} : échec",
  "gallery.look.note.svg": "SVG — reste vectoriel",
  "gallery.look.note.ownEdits": "a ses propres modifications — ouvrez-la et collez-y le style",
  "gallery.look.note.unreadable": "fichier stocké illisible",
  "gallery.look.note.failed": "échec",

  // An image dropped or pasted into the app: where it should go.
  "upload.overlay.title": "Déposez l'image pour l'importer",
  "upload.overlay.body": "Ajoutez-la comme nouveau calque, sur votre image, ou à la galerie",
  "upload.import.title": "Ajouter cette image",
  "upload.import.body":
    "Superposez-la comme <b>nouveau calque</b> à déplacer et modifier séparément, ou gardez-la à part comme nouvelle image dans votre galerie.",
  "upload.import.body.noPhoto":
    "Ajoutez-la à votre <b>galerie</b> pour commencer à la modifier. (Pour la superposer comme calque, ouvrez d'abord une image.)",
  "upload.import.preview": "Image à importer",
  "upload.import.preview.none": "Aperçu indisponible",
  "upload.import.layer": "Ajouter comme calque",
  "upload.import.layer.tooltip":
    "La superposer au calque actuel, sur son propre calque — les deux images restent modifiables séparément",
  "upload.import.layer.tooltip.noPhoto": "Ouvrez d'abord une image",
  "upload.import.layer.tooltip.logIn": "Connectez-vous pour utiliser les calques",
  "upload.import.gallery": "Ajouter à la galerie",
  "upload.import.gallery.tooltip":
    "L'ajouter à la galerie comme nouvelle image à part, sans lien avec celle que vous modifiez",

  // The start screen: its name while the app loads, then when it is ready.
  "upload.start.loading": "Chargement d'Image Horse",
  "upload.start.ready": "Commencer",

  // The start screen for someone coming back.
  "upload.resume.title": "Heureux de vous revoir",
  "upload.resume.continue": "Reprendre",
  "upload.resume.fresh": "Repartir de zéro",

  // Paste SVG.
  "upload.svg.code": "Code SVG",
  "upload.svg.code.info":
    "Le texte d'un fichier SVG, ou le code d'une icône copié depuis une page web. Il est converti en pixels, comme un fichier .svg déposé.",
  "upload.svg.status.empty": "Collez le code d'un SVG : tout, de <svg à </svg>.",
  "upload.svg.status.drawnAt": "Dessiné en {width} × {height}. Il garde ces proportions à toutes les tailles.",
  "upload.svg.status.noSize": "Ce code n'indique pas de taille : il commence en carré.",
  "upload.svg.reason.noCode": "Collez d'abord du code SVG.",
  "upload.svg.reason.size": "La largeur et la hauteur vont de 1 à {max}.",

  // Create AI Image.
  "upload.ai.info":
    "Décrivez l'image voulue, choisissez le modèle adapté et générez-la. Votre description et les images de référence jointes sont envoyées à Replicate ; les photos déjà ouvertes dans cet onglet ne le sont pas.",
  "upload.ai.model": "Modèle",
  "upload.ai.model.info":
    "Le modèle Replicate qui dessine l'image. Schnell, le choix par défaut, est rapide et bon marché ; 1.1 Pro donne le plus beau rendu et coûte le plus cher ; Ideogram est celui qui écrit du texte lisible ; Kontext et SD 3.5 sont les deux qui s'appuient vraiment sur une image de référence.",
  "upload.ai.model.tooltip": "Le modèle Replicate qui dessine l'image",
  "upload.ai.model.fluxSchnell":
    "Le plus rapide et le moins cher : quelques secondes par image. Pratique pour tester des descriptions.",
  "upload.ai.model.fluxDev": "Plus lent que Schnell, nettement meilleur sur les détails et le respect de la description.",
  "upload.ai.model.fluxPro": "Le plus beau rendu de cette liste, et le plus cher par image.",
  "upload.ai.model.fluxKontext": "Modifie une image de référence : celui à choisir quand vous en joignez une.",
  "upload.ai.model.sd35": "Un modèle ouvert et polyvalent ; peut partir d'une image de référence.",
  "upload.ai.model.ideogram": "Celui qui écrit du texte lisible : panneaux, affiches, emballages.",
  "upload.ai.prompt": "Description",
  "upload.ai.prompt.info":
    "Dites ce que montre l'image, puis son aspect : d'abord le sujet, ensuite la lumière, l'objectif, la technique, l'ambiance. Mieux vaut précis que long.",
  "upload.ai.prompt.placeholder":
    "Une ruelle de Tokyo luisante de pluie au crépuscule, des néons reflétés dans les flaques, photo au 35 mm",
  "upload.ai.references": "Images de référence",
  "upload.ai.references.optional": "Images de référence <b>(facultatif)</b>",
  "upload.ai.references.info":
    "Jusqu'à {max} images dont le modèle s'inspire. Elles sont redimensionnées à {edge} px dans cet onglet avant tout envoi. Seuls les modèles qui lisent les images de référence peuvent les utiliser : dans cette liste, Flux Kontext Pro, Stable Diffusion 3.5 et Ideogram v3.",
  "upload.ai.references.remove": "Retirer {name}",
  "upload.ai.references.add": "Ajouter une image de référence",
  "upload.ai.references.add.unsupported":
    "{model} ne lit pas les images de référence. Pour en joindre une, choisissez Flux Kontext Pro, Stable Diffusion 3.5 ou Ideogram v3.",
  "upload.ai.references.unused": {
    one: "{model} ne lit pas les images de référence : celle-ci reste dans cet onglet. Changez de modèle pour l'utiliser.",
    other:
      "{model} ne lit pas les images de référence : ces {count} images restent dans cet onglet. Changez de modèle pour les utiliser.",
  },
  "upload.ai.ratio": "Proportions",
  "upload.ai.ratio.info":
    "La forme de l'image générée. Provisoire : chaque modèle publie sa propre liste de tailles, qui remplacera celle-ci quand la génération sera branchée.",
  // The consent line above Generate: exactly what is sent. A promise, so translate it closely.
  "upload.ai.consent": "Votre description est envoyée pour générer cette image. Vos photos restent dans cet onglet.",
  "upload.ai.consent.references": {
    one: "Votre description et {count} image jointe, redimensionnée à {edge} px, sont envoyées. Rien d'autre ne quitte cet onglet.",
    other:
      "Votre description et les {count} images jointes, redimensionnées à {edge} px, sont envoyées. Rien d'autre ne quitte cet onglet.",
  },
  "upload.ai.sending": "Envoi de votre description…",
  "upload.ai.running": "Génération — quelques secondes en général.",
  "upload.ai.generate": "Générer une image",
  "upload.ai.generate.busy": "Génération…",

  // The phone: upload and look, no editing.
  "mobile.header.subtitle": "Mobile — importer et voir",
  "mobile.header.settings.tooltip": "Thème et animations",
  "mobile.empty.body":
    "Ajoutez des images depuis votre photothèque ou l'appareil photo. Elles arrivent dans votre galerie, prêtes à être modifiées quand vous serez sur un plus grand écran.",
  "mobile.add": "Ajouter des images",
  "mobile.count": "{count} sur {max} photos",
  "mobile.photo.view": "Voir la photo {name}",
  "mobile.photo.download": "Télécharger l'image",
  "mobile.photo.delete": "Supprimer l'image",

  // Shown when the window gets narrow, or phone-sized.
  "notice.compact.title": "Version compacte",
  "notice.compact.body":
    "À cette largeur, Image Horse passe en version compacte : l'éditeur complet, disposé pour une fenêtre ancrée sur la moitié de l'écran (Win+←/→) ou un écran partagé. Élargissez la fenêtre à tout moment pour retrouver l'espace de travail complet.",
  "notice.compact.confirm": "Continuer",
  "notice.mobile.title": "Version mobile",
  "notice.mobile.body":
    "La version mobile importe et télécharge des images. Pour tous les outils de retouche, ouvrez Image Horse sur un ordinateur ou dans une fenêtre plus large.",
  "notice.mobile.confirm": "Compris",

  // Ctrl+\: a little party for what shipped this month. {month} is its name.
  "celebration.title": "Avalanche de nouveautés : {month}",
  "celebration.shipped": "nouveautés livrées en {month} 🐎",
  // One line made of three counts: "across 27 releases · 50 features, 39 fixes".
  "celebration.across": "en {releases} · {features}, {fixes}",
  "celebration.across.releases": { one: "{count} version", other: "{count} versions" },
  "celebration.across.features": { one: "{count} fonction", other: "{count} fonctions" },
  "celebration.across.fixes": { one: "{count} correction", other: "{count} corrections" },
  // Under a big number.
  "celebration.stat.releases": "versions",
  "celebration.stat.allTime": "au total",
  "celebration.stat.thisMonth": "ce mois-ci",
  "celebration.feature.star": "Un triangle, et une étoile de 3 à 12 branches",
  "celebration.feature.turn": "Une poignée pour pivoter toutes les formes",
  "celebration.feature.plugins": "Des plugins, ajoutés depuis un fichier",
  "celebration.feature.batchCrop": "Recadrage par lot : mêmes proportions pour toutes les photos",
  "celebration.feature.svg": "Un SVG importé ressort en SVG",
  "celebration.feature.avif": "L'export AVIF crée un vrai AVIF",
  "celebration.feature.switching": "Changer vite de photo ne perd plus de modifications",
  "celebration.feature.combine": "Combiner passe dans Vérifier et accepte les objets",
  "celebration.feature.refine": "Sélectionner, puis Affiner, puis un masque",
  "celebration.feature.typeface": "La police choisie survit au rechargement",
  "celebration.close": "On continue",
} as const satisfies Overlay<typeof source>;
