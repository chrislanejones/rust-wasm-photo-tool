import type { Overlay } from "../../t";
import type { toasts as source } from "../en-US/toasts";

// Toasts from everywhere else in the editor.

export const toasts = {
  // Used by more than one toast
  "toast.tryAgain": "Réessayer",
  "toast.unknownError": "Erreur inconnue",
  "toast.checkingPlan": "Vérification de votre forfait. Réessayez dans un instant.",

  // Adding and opening photos
  "toast.import.openFailed": "Impossible d'ouvrir {name}.",
  "toast.import.switchFailed":
    "Impossible d'ouvrir {name}. Sélectionnez à nouveau la photo pour réessayer, ou choisissez-en une autre.",
  "toast.import.editsNotSaved":
    "Les modifications de la photo actuelle ne sont pas encore enregistrées : rien n'a été ajouté. Terminez la saisie du nombre en cours, puis ajoutez à nouveau les photos.",
  "toast.import.insecurePage":
    "Impossible d'enregistrer des images sur une page non sécurisée. {origin} n'est pas un contexte sécurisé : le navigateur bloque l'API crypto qui sert à stocker les originaux. Utilisez https ou localhost.",
  "toast.galleryFull.demo": "La galerie de démo est limitée à {max} photos. Connectez-vous pour en charger jusqu'à 24.",
  "toast.galleryFull.free": "Les comptes gratuits sont limités à {max} photos. Pro (100) arrive bientôt.",
  "toast.galleryFull.paid": "La galerie est limitée à {max} photos.",

  // Opening .ihorse, .psd and .ora files. {message} is the reason, a sentence.
  "toast.project.opened": "{name} : projet ouvert",
  "toast.project.openFailed": "Impossible d'ouvrir ce projet. {message}",
  "toast.project.layers": { one: "{count} calque", other: "{count} calques" },
  "toast.project.objects": { one: "{count} objet modifiable", other: "{count} objets modifiables" },
  "toast.project.masks": { one: "{count} masque", other: "{count} masques" },
  "toast.layered.opened": {
    one: "{name} : fichier ouvert, {count} calque",
    other: "{name} : fichier ouvert, {count} calques",
  },
  "toast.ora.openFailed": "Impossible d'ouvrir ce fichier .ora. {message}",
  "toast.psd.openFailed": "Impossible d'ouvrir ce PSD. {message}",
  "toast.psd.openMerged": "Ouvrir comme dans Photoshop",
  "toast.psd.mergedOpened": "{name} : fichier ouvert tel que Photoshop l'affiche, en un seul calque.",
  "toast.psd.mergedFailed": "Impossible d'ouvrir l'image de Photoshop.",
  "toast.psd.mergedFailedWhy": "Impossible d'ouvrir l'image de Photoshop. {message}",
  "toast.psd.mergedBusy":
    "Impossible d'ouvrir l'image de Photoshop. Une autre photo était en cours de chargement.",

  // Saving and exporting layered files. {ext} is ".psd", ".ora"…
  "toast.layered.exported": "Fichier {ext} exporté",
  "toast.layered.exportFailed": "Impossible d'exporter le fichier {ext}.",
  "toast.layered.drewAnnotations":
    "Le texte et les formes sont en pixels dans le fichier. Ici, ils restent modifiables.",
  "toast.project.saved": "{name} : projet enregistré",
  "toast.project.saveFailed": "Impossible d'enregistrer le projet.",
  "toast.project.notAllowed": "Image Horse n'a pas l'autorisation de modifier {name}. Enregistrez le projet ailleurs.",
  "toast.project.fileGone": "Impossible de trouver {name}. Il a peut-être été déplacé ou supprimé.",
  "toast.project.saveAs": "Enregistrer sous…",
  // {list} is made of the three below it.
  "toast.project.privacy":
    "Ce projet contient aussi : {list}. Toute personne qui reçoit le fichier peut les voir dans Image Horse.",
  "toast.project.privacy.hidden": { one: "{count} calque masqué", other: "{count} calques masqués" },
  "toast.project.privacy.faint": {
    one: "{count} calque à 0 % d'opacité",
    other: "{count} calques à 0 % d'opacité",
  },
  "toast.project.privacy.masks": {
    one: "{count} masque (ce qu'un masque cache reste dans le fichier)",
    other: "{count} masques (ce qu'un masque cache reste dans le fichier)",
  },

  // Saving, copying and downloading the open photo
  "toast.canvas.saveFailed": "Impossible d'enregistrer les modifications du canevas",
  "toast.canvas.savedAsWebp": "Enregistré en WebP, car le JPEG ne peut pas garder un arrière-plan transparent.",
  "toast.canvas.keptOriginal":
    "Non appliqué : le nouveau fichier ferait {next}, soit plus que les {now} actuels.",
  "toast.copy.noImage": "Aucune image à copier",
  "toast.copy.done": "Copié dans le presse-papiers",
  "toast.copy.failed": "Impossible de copier dans le presse-papiers : {reason}",
  "toast.copy.selectionDone": "Sélection copiée dans le presse-papiers",
  "toast.copy.selectionFailed": "Impossible de copier la sélection : {reason}",
  "toast.download.failed": "Impossible de télécharger l'image.",
  "toast.export.photoChanged":
    "La photo ouverte a changé et la fenêtre d'export s'est fermée. Cliquez à nouveau sur Exporter pour l'exporter.",
  "toast.export.nothingSelected": "Rien n'est sélectionné : rien n'a été exporté.",
  "toast.export.selectionChanged": "La sélection a changé : rien n'a été exporté. Cliquez à nouveau sur Exporter.",
  "toast.svg.beyondCrop":
    "Impossible d'enregistrer cette image en SVG : elle a subi plus qu'un recadrage (rotation ou redimensionnement non proportionnel).",
  "toast.svg.leftOut": {
    one: "{count} SVG exclu : il a subi plus qu'un recadrage.",
    other: "{count} SVG exclus : ils ont subi plus qu'un recadrage.",
  },
  "toast.svg.noneSaved": "Impossible d'enregistrer les SVG : tous ont subi plus qu'un recadrage.",

  // The ZIP export
  "toast.zip.progress": "Ajout au ZIP : {n} sur {total}…",
  "toast.zip.packaging": "Création du ZIP…",
  "toast.zip.packagingPercent": "Création du ZIP : {percent} %",
  "toast.zip.saved": { one: "{count} photo dans le ZIP", other: "{count} photos dans le ZIP" },
  "toast.zip.savedSome": {
    one: "Photos dans le ZIP : {done} sur {total} — {count} illisible",
    other: "Photos dans le ZIP : {done} sur {total} — {count} illisibles",
  },
  "toast.zip.recipe": "Recette : {recipe} · Infos de prise de vue : {cameraInfo}",
  "toast.zip.gpsRemoved": "GPS supprimé — autres infos de prise de vue gardées",
  "toast.zip.exifRemoved": "EXIF et GPS supprimés",
  "toast.zip.failed": "Impossible de créer le ZIP. {reason}",
  "toast.zip.noneRead": "Aucune des photos n'a pu être lue.",
  "toast.zip.timedOut": "La création du ZIP a pris trop de temps.",

  // Selections
  "toast.selection.previewFailed":
    "Impossible d'afficher l'aperçu de l'affinage. Le contour précédent de la sélection reste affiché.",
  "toast.selection.restoreFailed":
    "Impossible de rétablir l'aperçu de la sélection. Sélectionnez à nouveau une zone pour continuer.",
  "toast.selection.refineFailed": "Impossible d'appliquer l'affinage. Réessayez.",
  "toast.selection.cut": "Sélection coupée vers un nouveau calque",
  "toast.selection.copied": "Sélection copiée vers un nouveau calque",

  // Transform: the eyedropper
  "toast.color.copied": "{hex} copié",
  "toast.color.copyFailed": "Impossible de copier la couleur.",

  // Batch. In a "Some" message {count} is how many could not be done.
  "toast.batch.logo": { one: "Logo appliqué à {count} image", other: "Logo appliqué à {count} images" },
  "toast.batch.logoSome": {
    one: "Logo appliqué à {done} images sur {total} — {count} non traitée",
    other: "Logo appliqué à {done} images sur {total} — {count} non traitées",
  },
  "toast.batch.logoFailed": "Impossible d'appliquer le logo.",
  "toast.batch.text": { one: "Texte appliqué à {count} image", other: "Texte appliqué à {count} images" },
  "toast.batch.textSome": {
    one: "Texte appliqué à {done} images sur {total} — {count} non traitée",
    other: "Texte appliqué à {done} images sur {total} — {count} non traitées",
  },
  "toast.batch.textFailed": "Impossible d'appliquer le texte.",
  "toast.batch.resize": { one: "{count} image redimensionnée", other: "{count} images redimensionnées" },
  "toast.batch.resizeSome": {
    one: "Images redimensionnées : {done} sur {total} — {count} non traitée",
    other: "Images redimensionnées : {done} sur {total} — {count} non traitées",
  },
  // Here {count} is how many were kept.
  "toast.batch.resizeKept": {
    one: "Images redimensionnées : {done} sur {total} — échecs : {failed} — {count} gardée telle quelle, elle aurait grossi",
    other:
      "Images redimensionnées : {done} sur {total} — échecs : {failed} — {count} gardées telles quelles, elles auraient grossi",
  },
  "toast.batch.resizeStopped": {
    one: "Arrêt après {done} sur {total} — {count} redimensionnée.",
    other: "Arrêt après {done} sur {total} — {count} redimensionnées.",
  },
  "toast.batch.resizeFailed": "Impossible de redimensionner les photos.",
  "toast.batch.crop": { one: "{count} image recadrée", other: "{count} images recadrées" },
  "toast.batch.cropTo": {
    one: "{count} image recadrée en {ratio}",
    other: "{count} images recadrées en {ratio}",
  },
  "toast.batch.cropGroups": {
    one: "{count} image recadrée — Principal : {main}, Exceptions : {exceptions}",
    other: "{count} images recadrées — Principal : {main}, Exceptions : {exceptions}",
  },
  "toast.batch.cropSome": {
    one: "Images recadrées : {done} sur {total} — {count} non traitée",
    other: "Images recadrées : {done} sur {total} — {count} non traitées",
  },
  "toast.batch.cropGroupsSome": {
    one: "Images recadrées : {done} sur {total} — {count} non traitée — Principal : {main}, Exceptions : {exceptions}",
    other:
      "Images recadrées : {done} sur {total} — {count} non traitées — Principal : {main}, Exceptions : {exceptions}",
  },
  "toast.batch.cropFailed": "Impossible de recadrer les photos.",
  "toast.batch.redact": { one: "{count} image caviardée", other: "{count} images caviardées" },
  "toast.batch.redactSome": {
    one: "Images caviardées : {done} sur {total} — {count} non traitée",
    other: "Images caviardées : {done} sur {total} — {count} non traitées",
  },
  "toast.batch.redactFailed": "Impossible de caviarder les photos.",
  "toast.batch.stripped": {
    one: "Infos de prise de vue supprimées de {count} photo",
    other: "Infos de prise de vue supprimées de {count} photos",
  },
  "toast.batch.strippedSome": {
    one: "Photos sans infos de prise de vue : {done} — {count} illisible",
    other: "Photos sans infos de prise de vue : {done} — {count} illisibles",
  },
  "toast.batch.renamed": { one: "{count} image renommée", other: "{count} images renommées" },
  "toast.batch.scanFailed": "Impossible d'analyser les images.",

  // Copy look and Paste look
  "toast.look.noPhoto": "Ouvrez une photo pour copier son style.",
  "toast.look.nothingToCopy": "Cette photo n'a ni réglages, ni préréglage, ni niveaux à copier.",
  "toast.look.copied": "Style copié depuis {name} : {kinds}.",
  "toast.look.paste": { one: "Style collé sur {count} image", other: "Style collé sur {count} images" },
  "toast.look.pasteSome": {
    one: "Style collé sur {done} images sur {total} — {count} non traitée",
    other: "Style collé sur {done} images sur {total} — {count} non traitées",
  },
  "toast.look.pasteFailed": "Impossible de coller le style.",

  // Find duplicates
  "toast.duplicates.ticked": {
    one: "{count} photo similaire cochée. Supprimer ({count}) la supprime.",
    other: "{count} photos similaires cochées. Supprimer ({count}) les supprime.",
  },

  // AI, OCR and Generate Image
  "toast.ai.otherPhoto":
    "Ce résultat de l'IA concernait une autre photo : il n'a pas été appliqué. Ouvrez cette photo et relancez l'outil.",
  "toast.ai.needsPaid":
    "Pour supprimer l'arrière-plan ou un objet, il faut se connecter et avoir un forfait payant.",
  "toast.ai.onlineOff":
    "Les fonctions en ligne sont désactivées. Activez-les dans les Paramètres pour envoyer l'image au serveur d'IA.",
  "toast.ocr.needsPaid": "Pour utiliser l'OCR, il faut se connecter et avoir un forfait payant.",
  "toast.ocr.onlineOff":
    "Les fonctions en ligne sont désactivées. Activez-les dans les Paramètres pour envoyer l'image au serveur d'OCR.",
  "toast.ocr.editorLoading": "L'éditeur est encore en cours de chargement. Réessayez dans un instant.",
  "toast.generate.needsPaid": "Pour générer une image, il faut un forfait payant.",
  "toast.generate.needsSignIn": "Pour générer une image, il faut se connecter et avoir un forfait payant.",
  "toast.generate.tooManyReferences": "{max} images de référence au maximum.",
  "toast.generate.notAnImage": "{name} n'est pas une image.",
  "toast.generate.tooLarge": "{name} dépasse {mb} Mo.",

  // Phone: pairing, the Inbox and the phone editor
  "toast.pair.linkCopied": "Lien copié. Ouvrez-le sur votre téléphone.",
  "toast.pair.linkCopyFailed": "Impossible de copier le lien. Scannez plutôt le code.",
  "toast.pair.nothingSent": "Rien n'a été envoyé. {name} : {reason}.",
  "toast.inbox.waiting": {
    one: "{count} photo de votre téléphone vous attend.",
    other: "{count} photos de votre téléphone vous attendent.",
  },
  "toast.inbox.open": "Ouvrir la boîte de réception",
  "toast.mobile.fileMissing": "Impossible de trouver le fichier de cette image",
  "toast.mobile.saveFailed": "Impossible d'enregistrer cette image",

  // Links
  "toast.link.copied": "Lien copié",
  "toast.link.copyBlocked": "Copiez ce lien — l'accès au presse-papiers a été bloqué",
  "toast.link.shareCopied": "Lien copié dans le presse-papiers",

  // The one offer to install the editor as an app
  "toast.install.offer": "Installer Image Horse comme application ?",
  "toast.install.yes": "Installer",
  "toast.install.notNow": "Pas maintenant",

  // Voice
  "toast.voice.notReady": "La reconnaissance vocale sur l'appareil n'est pas prête",
  "toast.voice.notReady.body":
    "Configurez-la à nouveau, ou choisissez « Au choix du navigateur » dans Paramètres › Sécurité pour utiliser le service vocal de votre navigateur.",
  "toast.voice.notReady.setUp": "Configurer",
  "toast.voice.onlineNote": "Les commandes vocales utilisent le service de votre navigateur",
  "toast.voice.onlineNote.body":
    "Pour transformer la parole en texte, Chrome envoie l'audio à Google et Edge l'envoie à Microsoft. Safari peut le traiter sur votre appareil ou l'envoyer à Apple. Seule la commande prononcée est envoyée : vos photos ne quittent jamais l'onglet.",
  "toast.voice.unsupported": "Ce navigateur ne prend pas en charge les commandes vocales",
  "toast.voice.unsupported.orType": "Essayez Chrome, Edge ou Safari, ou tapez la commande dans le champ.",
  "toast.voice.unsupported.body": "Essayez Chrome, Edge ou Safari.",
  "toast.voice.micBlocked": "Micro bloqué",
  "toast.voice.micBlocked.body":
    "Autorisez le micro avec l'icône de cadenas de la barre d'adresse, puis appuyez à nouveau sur le micro.",
  "toast.voice.historyCopied": "Copié — collez-le dans un rapport de bug",
  "toast.voice.historyCopyFailed": "Impossible de copier — sélectionnez plutôt la liste",
  "toast.voice.diagnosticsCopied": "Copié — les mots sont comptés, pas inclus",
  "toast.voice.diagnosticsCopyFailed": "Impossible de copier",
} as const satisfies Overlay<typeof source>;
