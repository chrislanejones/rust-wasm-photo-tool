import type { Overlay } from "../../t";
import type { chrome as source } from "../en-US/chrome";

// The top bar, the user menu and the main dialogs (New, Download, Delete All).

export const chrome = {
  // Every dialog
  "dialog.close": "Fermer",
  "dialog.back": "Retour",
  "dialog.cancel": "Annuler",

  // Top bar
  "topbar.controls": "Commandes de l'éditeur",
  "topbar.tools": "Outils",
  "topbar.gallery": "Galerie",
  "topbar.review": "Vérifier",
  "topbar.zoom": "Zoom",
  "topbar.new": "Nouveau",
  "topbar.compare": "Comparer",
  "topbar.compare.show": "Comparer A/B",
  "topbar.compare.hide": "Masquer Comparer A/B",
  "topbar.comparePhotos": "Comparer deux photos",
  "topbar.comparePhotos.stop": "Arrêter la comparaison",
  "topbar.export": "Exporter",

  // User menu
  "userMenu.signIn": "Se connecter",
  "userMenu.signIn.tooltip": "Se connecter pour enregistrer votre travail",

  // New: the dialog and its tiles
  "new.title": "Nouvelle image",
  "new.browse": "Parcourir",
  "new.paste": "Coller (Ctrl+V)",
  "new.canvas": "Nouveau canevas",
  "new.canvas.tooltip": "Commencer avec un nouveau canevas",
  "new.samples": "Exemples",
  "new.samples.loading": "Chargement ({count})…",
  "new.ai": "Créer une image IA",
  "new.ai.tooltip": "Générer une image à partir d'une description (Pro)",
  "new.ai.tooltip.offline":
    "Pour l'utiliser, activez les fonctions en ligne avec le bouton ci-dessous. Votre description est envoyée à un serveur.",
  "new.ai.toast.offline":
    "Les fonctions en ligne sont désactivées. Activez-les avec le bouton ci-dessous pour créer une image IA.",
  "new.svg": "Coller du SVG",
  "new.svg.tooltip": "Coller du code SVG et en faire un canevas",
  "new.drop": "ou glissez-déposez des images ici",
  "new.supports": "Formats : PNG, JPG, GIF, WebP, AVIF, SVG",
  "new.supports.heic": "Formats : PNG, JPG, GIF, WebP, AVIF, HEIC, SVG",
  "new.paste.toast.noImage": "Aucune image dans le presse-papiers. Copiez une image, puis réessayez.",
  "new.paste.toast.timeout":
    "Le presse-papiers n'a pas répondu. Cliquez sur la page pour l'activer et réessayez, ou appuyez sur Ctrl+V.",
  "new.paste.toast.blocked":
    "Impossible de lire le presse-papiers : votre navigateur l'a peut-être bloqué. Appuyez plutôt sur Ctrl+V.",

  // New: the links and the online-features switch under the tiles
  "new.link.website": "Site web d'Image Horse",
  "new.link.website.tooltip": "Site web d'Image Horse",
  "new.link.github": "Voir le code source sur GitHub",
  "new.link.codeberg": "Voir le code source sur Codeberg",
  "new.online.on": "Fonctions en ligne activées",
  "new.online.off": "Tout dans votre navigateur",
  "new.online.name": "Fonctions en ligne — autorise cet onglet à envoyer des données à un serveur",
  "new.online.tooltip":
    "Non : tout reste dans cet onglet. Oui : ajoute les fonctions qui envoient des données. Aujourd'hui, c'est « Créer une image IA », qui envoie votre description et les images jointes à un serveur.",
  "new.online.tooltip.locked":
    "Cliquez d'abord sur Retour : ce changement fermerait l'étape en cours et votre description serait perdue.",

  // New Canvas
  "new.canvas.width": "largeur",
  "new.canvas.height": "hauteur",
  "new.canvas.type": "Type de canevas",
  "new.canvas.type.social": "Réseaux",
  "new.canvas.type.web": "Web",
  "new.canvas.type.video": "Vidéo",
  "new.canvas.type.paper": "Papier",
  "new.canvas.pageSize": "Format de page",
  "new.canvas.background": "Arrière-plan",
  "new.canvas.transparent": "Arrière-plan transparent",
  "new.canvas.create": "Créer le canevas",
  // Page sizes. The names with no words in them (Instagram, 1080p, A4) stay in the code.
  "new.size.igPortrait": "Portrait IG",
  "new.size.igStory": "Story / Reel",
  "new.size.fbCover": "Couverture FB",
  "new.size.liCover": "Bannière LI",
  "new.size.og": "OG / Partage",
  "new.size.leaderboard": "Mégabannière",
  "new.size.billboard": "Billboard",
  "new.size.mediumRectangle": "Pavé",
  "new.size.favicon": "Favicon",
  "new.size.ytThumb": "Vignette YT",
  "new.size.ytBanner": "Bannière YT",
  "new.size.vertical": "Vertical",
  "new.size.square": "Carré",
  "new.size.letter": "Lettre",
  "new.size.legal": "Légal",

  // Export dialog
  "download.title": "Exporter",
  "download.description":
    "Téléchargez l'image sélectionnée, les images cochées dans la galerie ou toutes les images. Une image seule peut aussi être partagée par un lien ou copiée dans le presse-papiers.",
  "download.what": "À exporter",
  "download.what.selected": "Image sélectionnée",
  "download.what.ticked": "Images sélectionnées ({count})",
  "download.what.all": "Toutes les images ({count})",
  "download.fileName": "Nom du fichier",
  "download.format": "Format",
  "download.format.plugin": "{format} — {hint} (plugin {plugin}).",
  "download.format.svg": "Garde le recadrage. La peinture et les filtres restent dans les autres formats.",
  "download.format.svg.unavailable": "SVG — seulement pour les images importées en SVG.",
  "download.format.layers": "{hint}. Garde tous les calques.",
  "download.svgOnly": {
    one: "Seule {count} image importée en SVG va dans le ZIP ; les autres sont exclues.",
    other: "Seules les {count} images importées en SVG vont dans le ZIP ; les autres sont exclues.",
  },
  // Its footer: what you'll get, how compressed it is, the buttons
  "download.summary.one": "<file>{file}</file> · 1 image · {format}",
  "download.summary.zip": {
    one: "{count} image · {format} · ZIP",
    other: "{count} images · {format} · ZIP",
  },
  "download.compressed": "Compression : {percent} %",
  "download.larger": "{percent} % plus lourd",
  "download.notCompressed": "Sans compression",
  "download.compressedCount": "Compression : {done} sur {total}",
  "download.clipboard": "Presse-papiers",
  "download.button": "Télécharger en {format}",
  "download.button.project": "Enregistrer le projet",
  "download.button.zip": "Télécharger le ZIP ({count})",
  "download.waiting": "En attente d'un fichier sous la limite",
  "download.shareAll": "Tout partager · Bientôt",
  "download.shareAll.tooltip": "Tout partager : fonction payante, bientôt disponible",

  // Export › Share link
  "share.button": "Créer un lien",
  "share.button.busy": "Création…",
  "share.tooltip": "Créer un lien de partage public",
  "share.tooltip.onlineOff": "Fonctions en ligne désactivées — rien ne quitte cet onglet",
  "share.tooltip.connecting": "Connexion à votre compte…",
  "share.tooltip.rejected": "Compte connecté, mais le service de partage a refusé la session",
  "share.tooltip.signIn": "Se connecter pour partager",
  "share.toast.onlineOff": "Les fonctions en ligne sont désactivées : rien ne quitte cet onglet.",
  "share.toast.onlineOff.body":
    "Un lien de partage envoie une copie de la photo en ligne. Pour en créer un, activez les fonctions en ligne dans Paramètres › Sécurité.",
  "share.toast.onlineOff.settings": "Paramètres",
  "share.toast.connecting": "Connexion à votre compte en cours. Réessayez dans une seconde.",
  "share.toast.rejected": "Votre compte est connecté, mais le service de partage a refusé la session.",
  "share.toast.rejected.body":
    "C'est un problème de configuration, vous n'y êtes pour rien. Vous déconnecter puis vous reconnecter n'y changera rien.",
  "share.toast.signIn": "Connectez-vous pour créer des liens de partage.",
  "share.toast.copied": "Lien de partage copié dans le presse-papiers",
  "share.toast.created": "Lien de partage créé",
  "share.toast.failed": "Impossible de créer le lien de partage : {error}",
  "share.error.empty": "Rien à partager pour l'instant.",

  // Export › Recipe
  "recipe.label": "Recette",
  "recipe.custom.one": "Personnalisée — le format ci-dessous, à sa taille",
  "recipe.custom.all": "Personnalisée — le format ci-dessous, chacune à sa taille",
  "recipe.group.builtIn": "Intégrées",
  "recipe.group.saved": "Enregistrées",
  "recipe.edit": "Modifier la recette",
  "recipe.edit.tooltip": "Modifier la recette « {name} »",
  "recipe.edit.tooltip.copy": "Modifier une copie de « {name} »",
  "recipe.delete": "Supprimer la recette",
  "recipe.delete.tooltip": "Supprimer la recette « {name} »",
  "recipe.save": "Enregistrer la recette",
  "recipe.save.tooltip": "Enregistrer le format, la taille et le nom actuels comme recette",
  "recipe.settings.image": "Réglages de l'image",
  "recipe.settings.batch": "Réglages du lot",
  "recipe.size": "Taille",
  "recipe.size.original": "Taille d'origine",
  "recipe.naming": "Noms",
  "recipe.naming.original": "Noms de fichier d'origine",
  "recipe.cameraInfo": "Infos de prise de vue",
  "recipe.note.exact": "La galerie ne change pas.",
  "recipe.note.keepsShape":
    "Garde les proportions de chaque photo. Pour des proportions fixes, recadrez d'abord avec Recadrer. La galerie ne change pas.",
  // The form
  "recipe.form.new": "Nouvelle recette",
  "recipe.form.name": "Nom de la recette",
  "recipe.form.name.placeholder": "Blog 1200",
  "recipe.form.format": "Format de la recette",
  "recipe.fit.exact": "Exacte",
  "recipe.fit.long": "Grand côté",
  "recipe.fit.width": "Largeur",
  "recipe.fit.keep": "Garder",
  "recipe.form.widthPx": "Largeur (px)",
  "recipe.form.sizePx": "Taille (px)",
  "recipe.form.heightPx": "Hauteur (px)",
  "recipe.form.quality": "Qualité",
  "recipe.form.pattern": "Modèle de nom",
  "recipe.form.note":
    "Enregistre aussi le choix des infos de prise de vue : {choice}. Seuls ces réglages sont enregistrés, sans image. Codes pour le nom : {tokens}. {width}, {height} et {ext} sont ceux du fichier exporté.",
  "recipe.form.update": "Mettre à jour la recette",

  // Export › Limit file size
  "exportLimit.label": "Limiter le poids du fichier",
  "exportLimit.maxQuality": "Qualité {quality} max",
  "exportLimit.under": "Moins de",
  "exportLimit.unit": "Ko",
  "exportLimit.unit.note": "(1 Ko = 1 000 octets)",
  "exportLimit.invalid": "Tapez un nombre entier de Ko, 1 ou plus.",
  "exportLimit.error": "Impossible de mesurer l'export. Changez un réglage pour réessayer.",
  "exportLimit.searching": "Recherche de la meilleure qualité sous {limit} Ko…",
  "exportLimit.result": "{size} · {format} · Qualité {quality}",
  "exportLimit.fits": "{result} · Sous la limite",
  "exportLimit.over": "{result} · Dépasse de {size}",
  "exportLimit.bytes": "{size} sur {limit} octets",
  "exportLimit.fellBack": "Ce navigateur ne peut pas créer de fichier {asked} ; il enregistre en {actual}.",
  "exportLimit.advice.lossless":
    "Le PNG est sans perte : la qualité ne change pas son poids. Choisissez WebP ou JPEG, réduisez l'image ou augmentez la limite.",
  "exportLimit.advice.lowest":
    "Même la qualité la plus basse dépasse la limite. Réduisez l'image ou augmentez la limite.",
  "exportLimit.raise": "Passer à {limit} Ko",
  "exportLimit.resize": "Redimensionner…",
  "exportLimit.compare": "Comparer…",

  // Export › Compare qualities
  "exportProof.open": "Comparer les qualités…",
  "exportProof.title": "Comparer les qualités",
  "exportProof.quality": "Qualité {quality}",
  "exportProof.body": "La même partie de l'image modifiée à 100 %, en {format}. Chaque taille est celle du fichier entier.",
  "exportProof.overview": "Choisir un détail",
  "exportProof.overview.hint": "Cliquez ou faites glisser sur l'image pour choisir un détail. Les flèches le déplacent aussi.",
  "exportProof.overview.at": "Détail : {x} % en largeur, {y} % en hauteur",
  "exportProof.pair": "Afficher",
  "exportProof.tiles": "Qualité",
  "exportProof.tile": "Qualité {quality}, {size}, {bytes} octets",
  "exportProof.tile.waiting": "Qualité {quality}, mesure en cours",
  "exportProof.failed": "Impossible de créer la qualité {quality}.",
  "exportProof.failed.format": "Ce navigateur ne peut pas écrire {format}.",
  "exportProof.retry": "Réessayer",
  "exportProof.retry.label": "Réessayer la qualité {quality}",
  "exportProof.error": "Impossible de lire l'image.",
  "exportProof.measuring": "Mesurées : {done} sur {total}…",
  "exportProof.done": "Rien n'est enregistré avant le téléchargement.",
  "exportProof.use": "Utiliser la qualité {quality}",
  "exportProof.use.none": "Choisissez une qualité",
  "exportProof.cancel": "Annuler",

  // Export › Limit file size › Compare
  "exportCompare.title": "Comparer Modifiée et Exportée",
  "exportCompare.body":
    "Modifiée : l'image avant l'encodage. Exportée : le fichier que vous téléchargez, décodé : {summary}.",
  "exportCompare.body.measuring":
    "Modifiée : l'image avant l'encodage. Exportée : le fichier que vous téléchargez, décodé : mesure en cours.",
  "exportCompare.show": "Afficher",
  "exportCompare.split": "Divisé",
  "exportCompare.edited": "Modifiée",
  "exportCompare.export": "Exportée",
  "exportCompare.difference": "Différence",
  "exportCompare.difference.gain": "Différence ×{gain}",
  "exportCompare.zoom": "Zoom",
  "exportCompare.fit": "Ajuster",
  "exportCompare.panHint": "Image à 100 % : touches fléchées ou glisser pour la déplacer",
  "exportCompare.divider": "Séparateur entre Modifiée et Exportée",
  "exportCompare.divider.value": "Modifiée {edited} %, Exportée {exported} %",
  "exportCompare.status.error":
    "Impossible de mesurer l'export. Fermez cette fenêtre et changez un réglage pour réessayer.",
  "exportCompare.status.measuring": "Mesure de l'export avec les réglages actuels…",
  "exportCompare.status.undecodable": "Ce navigateur n'a pas pu décoder l'export.",
  "exportCompare.status.mismatch":
    "Le fichier décodé fait {fileWidth} × {fileHeight} ; l'image modifiée fait {width} × {height}.",
  "exportCompare.status.decoding": "Décodage de l'export…",
  "exportCompare.status.difference":
    "Différence ×{gain} dans la zone encadrée de {width} × {height} px : {changed} pixels sur {total} diffèrent, avec un écart maximal de {largest} sur 255. Un pixel modifié n'est pas forcément un défaut visible ; vérifiez avec Divisé à 100 %.",
  "exportCompare.status.differing": "Mesure de la différence dans la zone affichée…",
  "exportCompare.status.fit":
    "Faites glisser le séparateur, ou sélectionnez-le et utilisez les touches fléchées. À 100 %, chaque pixel est visible.",
  "exportCompare.status.full":
    "Faites glisser la poignée du séparateur, ou sélectionnez-la et utilisez les touches fléchées. Faites glisser l'image ou défilez pour vous déplacer.",

  // Export › Privacy & Metadata
  "camera.section": "Vie privée et métadonnées",
  "camera.label": "Infos de prise de vue",
  "camera.keep": "Tout garder",
  "camera.keep.tooltip": "Garder la date, l'appareil et le lieu de la prise de vue",
  "camera.keep.summary": "Garder toutes les métadonnées",
  "camera.keep.body": "Les fichiers JPEG et WebP gardent la date, l'appareil et le lieu.",
  "camera.location": "Supprimer le lieu",
  "camera.location.tooltip": "Supprimer le lieu de la prise de vue ; garder la date et l'appareil",
  "camera.location.summary": "Supprimer les métadonnées de lieu",
  "camera.location.body": "Sans le lieu. La date et l'appareil restent.",
  "camera.all": "Tout supprimer",
  "camera.all.tooltip": "Supprimer la date, l'appareil et le lieu",
  "camera.all.summary": "Supprimer toutes les métadonnées",
  "camera.all.body": "Ni date, ni appareil, ni lieu.",
  "camera.fromRecipe": "Enregistré avec la recette. {body}",

  // Deleting photos: the gallery's Delete All button and the three questions
  "deleteAll.button": "Tout supprimer",
  "deleteAll.button.tooltip": "Supprimer toutes les images",
  "deleteAll.title": "Supprimer toutes les images ?",
  "deleteAll.confirm": "Tout supprimer",
  "deleteAll.body": {
    one: "{count} image et son historique de modifications seront supprimés. Cette action est irréversible.",
    other:
      "Les {count} images et leur historique de modifications seront supprimés. Cette action est irréversible.",
  },
  "deleteImage.title": "Supprimer cette image ?",
  "deleteImage.confirm": "Supprimer l'image",
  "deleteImage.body":
    "L'image et son historique de modifications seront supprimés. Cette action est irréversible.",
  "deleteSelected.title": "Supprimer les images sélectionnées ?",
  "deleteSelected.confirm": "Supprimer la sélection",
  "deleteSelected.body": {
    one: "L'image sélectionnée et son historique de modifications seront supprimés. Cette action est irréversible.",
    other:
      "Les {count} images sélectionnées et leur historique de modifications seront supprimés. Cette action est irréversible.",
  },

  // The editor's own surface and toasts
  "shell.skipToCanvas": "Aller au canevas",
  "shell.canvas": "Canevas de l'image",
  "shell.batch.empty": "Aucune photo chargée",
  "shell.batch.empty.body": "Importez des images pour les modifier par lot",
  "shell.batch.selected": "Sélectionnée",
  "shell.hint.flip": "retourner",
  "shell.hint.brushSize": "taille du pinceau",
  "shell.hint.move": "déplacer",
  "shell.hint.place": "placer / annuler",
  "shell.object.text": "Texte #{number}",
  "shell.object.pin": "Repère {label}",
  "shell.toast.duplicated": { one: "{count} image dupliquée", other: "{count} images dupliquées" },
  "shell.toast.unreadable": "Impossible de lire l'image : {error}",
  "shell.toast.unknownError": "Erreur inconnue",
  "shell.toast.notAnImage": "Cela ne ressemble pas à une image",
  "shell.toast.pasted": "Collé sur un nouveau calque — Entrée pour placer, Échap pour annuler",
  "shell.toast.compressing": "Compression…",
  "shell.toast.compressingResizing": "Compression et redimensionnement…",
  "shell.toast.compressed": { one: "{count} image compressée", other: "{count} images compressées" },
} as const satisfies Overlay<typeof source>;
