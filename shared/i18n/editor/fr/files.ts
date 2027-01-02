import type { Overlay } from "../../t";
import type { files as source } from "../en-US/files";

// Files and sizes, opening and saving errors, Pair, Transfer, shared pages.

export const files = {
  // ── Opening and saving layered files ──────────────────────────────────────
  // Why a file did not open or save. Shown in a toast, often after "Couldn't
  // open it:". Read by lib/fileMessage.ts, some of them inside a Web Worker.

  // Any layered file
  "files.open.tooNarrow":
    "Les fichiers à calques s'ouvrent dans l'éditeur, qui ne se charge pas sur un écran aussi étroit. Ouvrez celui-ci sur un ordinateur ou dans une fenêtre plus large.",
  "files.open.noLayers": "Le fichier n'a aucun calque à ouvrir.",
  "files.open.galleryFull": "La galerie est pleine : le fichier n'a pas été ouvert.",
  "files.open.photoNotLoaded":
    "La nouvelle photo ne s'est pas chargée : les calques du fichier n'y ont pas été ajoutés. Ouvrez à nouveau le fichier.",
  "files.open.notKept":
    "Une autre photo a été choisie avant l'enregistrement des calques du fichier : ils n'ont pas été gardés. Ouvrez à nouveau le fichier.",
  "files.open.busy": "Une autre photo se chargeait en même temps.",
  "files.save.noImage": "Ouvrez ou créez d'abord une image.",
  "files.save.stillOpening": "Une photo est encore en cours d'ouverture. Exportez à nouveau ensuite.",
  "files.save.changed": "La photo a changé pendant l'export : rien n'a été enregistré. Exportez-la à nouveau.",
  "files.save.layerSize":
    "Le calque {layer} mesure {width}×{height}, mais le canevas {canvasWidth}×{canvasHeight}.",

  // Photoshop (.psd)
  "files.psd.notPsd": "Ce n'est pas un fichier Photoshop. Un .psd commence par « 8BPS », et pas celui-ci.",
  "files.psd.needsCanvas":
    "Ce PSD utilise une fonction qu'Image Horse ne lit pas (il a demandé un canevas).",
  // "Image › Mode › …" is a Photoshop menu: use its names in your language.
  "files.psd.oneBit":
    "Ce PSD est un bitmap 1 bit. Image Horse lit les PSD 8 bits : dans Photoshop, Image › Mode › Niveaux de gris, puis enregistrez une copie.",
  "files.psd.bits":
    "Ce PSD est en {bits} bits. Image Horse lit les PSD 8 bits et 16 bits : dans Photoshop, Image › Mode › 16 bits/couche, puis enregistrez une copie.",
  "files.psd.pixels": "Les pixels de ce PSD ne sont ni en 8 bits ni en 16 bits, les seuls qu'Image Horse lit.",
  "files.psd.noSize": "Ce PSD n'a pas de dimensions.",
  "files.psd.tooWide": "Ce PSD mesure {width}×{height}. Image Horse ouvre jusqu'à {max} px par côté.",
  "files.psd.tooManyLayers": "Ce PSD a {layers} calques. Image Horse en ouvre {max} au maximum.",
  "files.psd.tooLarge":
    "Ce PSD est trop grand pour être ouvert : {width}×{height}, {layers} calques, environ {need} Mo nécessaires, pour une limite de {limit} Mo.",
  "files.psd.overLimit": "Ce PSD est trop grand pour être ouvert : il demande plus de {limit} Mo.",
  // {mode} is one of files.psd.mode.*.
  "files.psd.colorMode":
    "Mode de ce PSD : {mode}. Image Horse lit les PSD RVB et en niveaux de gris : dans Photoshop, Image › Mode › Couleurs RVB, puis enregistrez une copie.",
  "files.psd.unreadable": "Impossible de lire ce PSD : {reason}",
  "files.psd.empty": "Ce PSD n'a ni calque ni image qu'Image Horse puisse lire.",
  "files.psd.notWritten": "Impossible d'écrire le PSD. Exportez-le à nouveau.",
  "files.psd.layerSize": "Le calque « {name} » ne mesure pas {width}×{height}.",
  "files.psd.maskSize": "Le calque « {name} » a un masque qui ne mesure pas {width}×{height}.",

  // Photoshop's color modes, inside "This PSD is …"
  "files.psd.mode.bitmap": "bitmap (1 bit)",
  "files.psd.mode.grayscale": "niveaux de gris",
  "files.psd.mode.indexed": "couleurs indexées",
  "files.psd.mode.cmyk": "CMJN",
  "files.psd.mode.multichannel": "multicouche",
  "files.psd.mode.duotone": "bichromie",
  "files.psd.mode.lab": "Lab",
  "files.psd.mode.other": "mode de couleur {number}",
  "files.psd.mode.notRgb": "autre que RVB",

  // What a .psd lost when it opened, said under "Opened …"
  "files.psd.note.sixteenBit":
    "Ce PSD est en 16 bits. Il a été ouvert en 8 bits : des paliers peuvent apparaître dans les dégradés très doux.",
  "files.psd.note.colorMode":
    "Mode de ce PSD : {mode}. Il a été converti en RVB : les couleurs peuvent changer un peu.",
  "files.psd.note.groups": {
    one: "{count} groupe de calques est devenu de simples calques ; les dossiers ont disparu.",
    other: "{count} groupes de calques sont devenus de simples calques ; les dossiers ont disparu.",
  },
  // {modes} is a list of Photoshop's own names, in English: "multiply, screen".
  "files.psd.note.blendModes":
    "Certains calques utilisent des modes de fusion qu'Image Horse n'a pas ({modes}). Ils sont passés en Normal et peuvent avoir un autre aspect.",
  "files.psd.note.groupMasks": {
    one: "{count} masque de groupe a été abandonné. Les calques du groupe sont arrivés sans masque.",
    other: "{count} masques de groupe ont été abandonnés. Les calques du groupe sont arrivés sans masque.",
  },
  "files.psd.note.vectorMasks": {
    one: "{count} masque vectoriel a été abandonné. Image Horse ne garde que les masques de pixels.",
    other: "{count} masques vectoriels ont été abandonnés. Image Horse ne garde que les masques de pixels.",
  },
  "files.psd.note.disabledMasks": {
    one: "{count} masque de calque désactivé a été abandonné.",
    other: "{count} masques de calque désactivés ont été abandonnés.",
  },
  // Density and Feather are Photoshop's names for two mask settings.
  "files.psd.note.softMasks": {
    one: "{count} masque de calque utilise Densité ou Contour progressif, qu'Image Horse n'applique pas. Le masque est arrivé à pleine force, avec des bords nets : ces calques peuvent avoir un autre aspect.",
    other:
      "{count} masques de calque utilisent Densité ou Contour progressif, qu'Image Horse n'applique pas. Les masques sont arrivés à pleine force, avec des bords nets : ces calques peuvent avoir un autre aspect.",
  },
  // {styles} is a list of files.psd.style.*.
  "files.psd.note.styles":
    "Certains styles de calque n'existent pas dans Image Horse ({styles}). Ils ont été abandonnés : ces calques peuvent avoir un autre aspect.",
  "files.psd.note.groupOpacity": {
    one: "{count} groupe avait une opacité inférieure à 100 %. Elle a été appliquée à chaque calque du groupe : les calques qui se chevauchent peuvent paraître plus clairs.",
    other:
      "{count} groupes avaient une opacité inférieure à 100 %. Elle a été appliquée à chaque calque des groupes : les calques qui se chevauchent peuvent paraître plus clairs.",
  },
  "files.psd.note.clipped": {
    one: "{count} calque écrêté est arrivé sans son écrêtage.",
    other: "{count} calques écrêtés sont arrivés sans leur écrêtage.",
  },
  "files.psd.note.adjustments": {
    one: "{count} calque de réglage a été abandonné : ces calques contiennent des réglages, pas des pixels.",
    other: "{count} calques de réglage ont été abandonnés : ils contiennent des réglages, pas des pixels.",
  },
  "files.psd.note.text": {
    one: "{count} calque de texte est arrivé en pixels : le texte n'est plus modifiable.",
    other: "{count} calques de texte sont arrivés en pixels : le texte n'est plus modifiable.",
  },
  "files.psd.note.smartObjects": {
    one: "{count} objet dynamique est arrivé en pixels.",
    other: "{count} objets dynamiques sont arrivés en pixels.",
  },

  // The layer styles in Photoshop's Layer Style dialog
  "files.psd.style.dropShadow": "Ombre portée",
  "files.psd.style.innerShadow": "Ombre interne",
  "files.psd.style.outerGlow": "Lueur externe",
  "files.psd.style.innerGlow": "Lueur interne",
  "files.psd.style.bevel": "Biseautage et estampage",
  "files.psd.style.satin": "Satin",
  "files.psd.style.stroke": "Contour",
  "files.psd.style.gradientOverlay": "Incrustation en dégradé",
  "files.psd.style.patternOverlay": "Incrustation de motif",
  "files.psd.style.colorOverlay": "Incrustation de couleur",
  // {mode} is Photoshop's own name, in English: "multiply".
  "files.psd.style.colorOverlayMode": "Incrustation de couleur en mode {mode}",
  "files.psd.style.colorOverlayGroup": "Incrustation de couleur sur un groupe",

  // OpenRaster (.ora). "It" is the file.
  "files.ora.notZip": "Ce n'est pas un fichier .ora (ce n'est pas une archive zip).",
  "files.ora.wrongType": "Ce n'est pas un fichier .ora (son type est « {type} »).",
  "files.ora.noType": "Ce n'est pas un fichier .ora (aucune entrée mimetype).",
  "files.ora.noStack": "Le fichier n'a pas de stack.xml.",
  "files.ora.stackUnreadable": "Son stack.xml est illisible.",
  "files.ora.stackBroken": "Fichier .ora non valide : stack.xml n'est pas du XML bien formé.",
  "files.ora.stackNoImage": "Fichier .ora non valide : stack.xml n'a pas de racine {tag}.",
  "files.ora.stackNoStack": "Fichier .ora non valide : stack.xml n'a pas de {tag}.",
  "files.ora.noSize": "Son stack.xml n'indique pas la taille du canevas.",
  "files.ora.tooWide": "Il mesure {width}×{height}. Image Horse ouvre jusqu'à {max} px par côté.",
  "files.ora.tooManyLayers": "Il a {layers} calques. Image Horse en ouvre {max} au maximum.",
  "files.ora.tooLarge": "Il est trop grand pour être ouvert ici : ses calques ne tiendraient pas en mémoire.",
  "files.ora.note.missing": {
    one: "{count} calque illisible a été laissé de côté.",
    other: "{count} calques illisibles ont été laissés de côté.",
  },
  "files.ora.note.unstyled": {
    one: "{count} calque est arrivé tel qu'il apparaît : son masque ou sa superposition de couleur n'est plus modifiable.",
    other:
      "{count} calques sont arrivés tels qu'ils apparaissent : leur masque ou leur superposition de couleur n'est plus modifiable.",
  },
  "files.ora.note.blendModes": {
    one: "{count} calque a perdu son mode de fusion et passe en Normal.",
    other: "{count} calques ont perdu leur mode de fusion et passent en Normal.",
  },
  "files.ora.note.groups": {
    one: "{count} groupe de calques a été laissé de côté : Image Horse n'ouvre que les calques de premier niveau.",
    other:
      "{count} groupes de calques ont été laissés de côté : Image Horse n'ouvre que les calques de premier niveau.",
  },

  // Image Horse project (.ihorse)
  "files.project.pickerType": "Projet Image Horse",
  // Ctrl+S found its .ihorse file changed on disk since this app last wrote or opened it (ADR-117 §8). {name} is the file's name.
  "files.project.changed.title": "Ce fichier a changé",
  "files.project.changed.body": "{name} a changé depuis la dernière fois qu'Image Horse l'a enregistré ou ouvert : dans un autre onglet, sur un autre appareil ou dans une autre application. Le remplacer fait perdre ces modifications.",
  "files.project.changed.saveAs": "Enregistrer sous…",
  "files.project.changed.replace": "Le remplacer",
  // Recent projects: .ihorse files saved into or opened, newest first (ADR-117 §9).
  "files.recent.title": "Projets récents",
  "files.recent.open": "Ouvrir {name}",
  "files.recent.remove": "Retirer {name} de la liste",
  "files.recent.clear": "Vider la liste",
  "files.recent.alreadyOpen": "{name} est déjà ouvert. Le voici.",
  "files.recent.notAllowed": "Image Horse n'a pas été autorisé à ouvrir {name}.",
  "files.recent.gone": "Impossible de trouver {name}, il a donc été retiré de la liste. Il a peut-être été déplacé ou supprimé.",
  "files.project.pickFailed": "Le fichier n'a pas pu être lu.",
  "files.project.notProject": "Ce fichier n'est pas un projet Image Horse.",
  "files.project.notProjectOrDamaged": "Ce fichier n'est pas un projet Image Horse, ou il est endommagé.",
  // "Manifest" is the list of contents inside the file.
  "files.project.noManifest": "Le manifeste de ce projet est absent.",
  "files.project.damagedManifest": "Le manifeste de ce projet est endommagé.",
  "files.project.wrongManifest": "Ce n'est pas un projet Image Horse.",
  "files.project.newer":
    "Ce projet a été créé par une version plus récente d'Image Horse. Rechargez la page pour mettre à jour, puis ouvrez-le à nouveau.",
  "files.project.canvasSize": "Image Horse ne peut pas ouvrir un canevas de la taille de celui de ce projet.",
  "files.project.noLayers": "Ce projet n'a aucun calque.",
  "files.project.tooManyLayers": "Ce projet a plus de {max} calques.",
  "files.project.layerUnreadable": "Le calque {layer} de ce projet est illisible.",
  "files.project.layerNoPixels": "Le calque {layer} de ce projet n'a pas de pixels.",
  "files.project.missingPixels": "Il manque à ce projet les pixels du calque {layer}.",
  "files.project.missingMask": "Il manque à ce projet le masque du calque {layer}.",
  "files.project.missingPreview": "Il manque à ce projet son image d'aperçu.",
  "files.project.layerDamaged": "Un calque de ce projet est endommagé.",
  "files.project.layerSize":
    "Un calque de ce projet mesure {width}×{height}, mais son canevas {canvasWidth}×{canvasHeight}.",
  "files.project.galleryFull": "La galerie est pleine : le projet n'a pas été ouvert.",
  "files.project.photoNotLoaded":
    "La nouvelle photo ne s'est pas chargée : le projet n'y a pas été ouvert. Réessayez.",
  "files.project.notKept":
    "Une autre photo a été choisie avant l'enregistrement du projet : il n'a pas été gardé. Ouvrez à nouveau le fichier.",
  "files.project.changed": "La photo a changé pendant l'enregistrement. Réessayez.",

  // Any long job: opening, exporting, zipping
  "files.task.failed": "Un problème est survenu.",
  "files.task.timedOut": "L'opération a pris trop de temps.",

  // ── Export recipes and formats (Download) ─────────────────────────────────
  "files.recipe.article": "Image d'article",
  "files.recipe.product": "Photo de produit",
  "files.recipe.social": "Carte sociale",
  "files.recipe.web": "Web 1600",
  "files.recipe.email": "Petit e-mail",
  // The name a copy of a built-in recipe starts with.
  "files.recipe.copyName": "{name} (copie)",
  // What a recipe writes: "1600 px long edge WEBP"
  "files.recipe.writes.width": "largeur {size} px, {format}",
  "files.recipe.writes.long": "grand côté {size} px, {format}",
  "files.recipe.writes.keep": "même taille, {format}",
  // The rows of "what this recipe changes": the setting, then its value
  "files.recipe.term.format": "Format",
  "files.recipe.term.crop": "Recadrage",
  "files.recipe.term.quality": "Qualité",
  "files.recipe.size.width": "largeur {size} px",
  "files.recipe.size.long": "grand côté {size} px",
  "files.recipe.crop.one": "{width}×{height} depuis le centre",
  // "2 of 3": two of the three photos are cropped.
  "files.recipe.crop.all": "{cropped} sur {total}, depuis le centre",

  // Under each format's tile
  "files.format.jpeg": "Léger · sans transparence",
  "files.format.png": "Sans perte · transparence",
  "files.format.webp": "Léger · transparence",
  "files.format.avif": "Le plus léger · moderne",
  "files.format.avif.unsupported": "Non pris en charge ici · enregistré en PNG",
  "files.format.ihorse": "Image Horse · reste modifiable",

  // ── Full-screen messages ──────────────────────────────────────────────────
  "files.boot.loading": "Chargement de votre espace de travail…",
  "files.loadingImage": "Chargement de l'image",
  "files.idle.title": "En pause pour économiser l'énergie",
  "files.idle.continue": "Reprendre Image Horse",
  "files.idle.body":
    "L'activité en arrière-plan est ralentie après un moment d'inactivité. Vos modifications sont en sécurité.",
  "files.otherTab.title": "Utiliser Image Horse ici ?",
  "files.otherTab.useHere": "Utiliser ici",
  "files.otherTab.body":
    "Image Horse est ouvert dans un autre onglet. Un seul peut modifier à la fois : ainsi, deux onglets n'écrasent pas le travail l'un de l'autre. Vos modifications sont en sécurité.",
  "files.update.title": "Passer à la dernière version ?",
  "files.update.no": "Non",
  "files.update.yes": "Oui",
  "files.update.body":
    "Une nouvelle version d'Image Horse est prête. La mise à jour recharge cet onglet. Vos photos et vos modifications sont stockées dans ce navigateur et y restent.",

  // A photo's small picture. {name} is its file name, or "Photo preview".
  "files.tile.alt": "Aperçu de la photo",
  "files.tile.failed": "Affichage impossible : {name}. Reprenez la modification pour ouvrir la photo.",

  // {what} is a whole sentence: "OCR sends the image to a server to read the text."
  "files.onlineOff.body": "Les fonctions en ligne sont désactivées : rien ne quitte cet onglet. {what}",
  "files.onlineOff.open": "Les activer dans Paramètres › Sécurité",

  // ── The status bar ────────────────────────────────────────────────────────
  "files.status.switchedTo": "Photo ouverte : {name}",
  "files.status.site": "Visiter imagehorse.app",
  "files.status.site.aria": "Image Horse — visiter imagehorse.app (s'ouvre dans un nouvel onglet)",
  // After a key: "Ctrl+Z undo", "H or Space pan"
  "files.status.hint.undo": "annuler",
  "files.status.hint.redo": "rétablir",
  "files.status.hint.pan.keys": "H ou Espace",
  "files.status.hint.pan": "déplacer",
  "files.status.hint.photos": "photos",
  "files.status.hint.zoom": "zoom",
  // Press Alt+, then choose "copy link".
  "files.status.hint.share.keys": "Alt+, → copier le lien",
  "files.status.hint.share": "partager cette vue",
  "files.status.hint.shortcuts": "raccourcis",
  "files.status.hint.commands": "commandes",
  "files.status.saveFailed": "Impossible d'enregistrer les modifications",
  "files.status.backupFailed": "Non sauvegardée — enregistrée sur cet appareil",
  "files.status.backupFailed.title":
    "Vos modifications sont enregistrées sur cet appareil. La copie en ligne n'a pas été envoyée ; le prochain enregistrement réessaiera.",
  "files.status.syncFailed":
    "Échec de la synchronisation. Vos changements restent enregistrés sur cet appareil.",
  "files.status.syncRetry": "Réessayer",
  "files.status.maskEditing": "Modification du masque · le noir masque, le blanc révèle",
  // The .ihorse file the photo is saved in, at the right of the status bar. {name} is the file's name;
  // {key} is the save shortcut as this computer writes it (Ctrl+S, or ⌘S on a Mac).
  "files.status.project.saved": "Enregistré",
  "files.status.project.edited": "{name} · modifié",
  "files.status.project.title": "Cette photo est enregistrée dans {name}. {key} l'y enregistre à nouveau.",
  "files.status.project.title.download": "Cette photo est dans la copie que vous avez téléchargée, {name}. {key} télécharge une nouvelle copie.",
  "files.status.project.edited.title": "Modifiée depuis son enregistrement dans {name}. {key} l'enregistre.",
  "files.status.project.edited.title.download": "Modifiée depuis que vous avez téléchargé {name}. {key} télécharge une nouvelle copie.",
  "files.status.loading": "Chargement",
  "files.status.loading.title": "Chargement…",
  // How much room the undo history has left.
  "files.status.undo": "Annulation {percent} %",
  "files.status.size": "Poids du fichier enregistré",
  "files.status.size.previewed":
    "Poids avec les valeurs de Redimensionner et compresser, le même que son Poids de l'image",
  "files.status.size.stale":
    "Le fichier enregistré date d'avant cette modification. Redimensionner et compresser et Exporter montrent le poids de cette image",
  "files.status.original": "Originale : {width}×{height}",
  "files.status.original.title": "Dimensions de la photo importée",
  "files.status.photo": "Photo : {size}",
  "files.status.photo.title": "Taille de la photo elle-même, pas du canevas où elle est posée",

  // ── A shared image's page ─────────────────────────────────────────────────
  "files.share.heading": "Image partagée",
  "files.share.loading": "Chargement de l'image partagée",
  "files.share.gone.title": "Ce lien n'est plus disponible.",
  "files.share.gone.body": "Le partage a peut-être été supprimé, ou le lien est incorrect.",
  "files.share.expired": "Ce lien a expiré.",
  "files.share.viewLimit": "Ce lien a atteint sa limite de vues.",
  "files.share.turnedOff": "Ce lien a été désactivé par la personne qui l'a créé.",
  "files.share.unavailable": "partagée le {date}. Demandez à la personne qui l'a envoyée de réactiver le lien.",
  "files.share.unavailable.titled":
    "« {title} », partagée le {date}. Demandez à la personne qui l'a envoyée de réactiver le lien.",
  "files.share.openEditor": "Ouvrir l'éditeur",
  "files.share.views": { one: "{count} vue", other: "{count} vues" },
  "files.share.download": "Télécharger",
  "files.share.copyLink": "Copier le lien",
  "files.share.imageFailed": "Impossible de charger cette image.",
  "files.share.retry": "Réessayer",

  // ── Send to computer and the Inbox (Settings › Beta › "transfer") ─────────
  "files.device.androidPhone": "Téléphone Android",
  "files.device.androidTablet": "Tablette Android",
  // The other device, when it doesn't say what it is.
  "files.device.phone": "Téléphone",
  "files.device.computer": "Ordinateur",
  "files.phone.online.allow": "Autoriser les fonctions en ligne sur ce téléphone",
  "files.phone.online.label": "Fonctions en ligne — permet à ce téléphone d'envoyer des données à un serveur",
  "files.transfer.send.title": "Envoyer vers l'ordinateur",
  "files.transfer.send.body":
    "Choisissez des photos ici : elles attendent 7 jours dans la boîte de réception de l'éditeur, sur votre ordinateur.",
  "files.transfer.send.onlineOff": "Transférer est désactivé tant que tout reste dans votre navigateur.",
  "files.transfer.send.choose": "Choisir des photos",
  "files.transfer.send.list": "Photos en cours d'envoi",
  "files.transfer.connecting": "Connexion à votre compte…",
  "files.transfer.signedOut": "Connectez-vous pour envoyer des photos vers votre ordinateur.",
  "files.transfer.onlineOff":
    "Transférer est désactivé tant que tout reste dans votre navigateur (Paramètres › Sécurité).",
  "files.transfer.status.waiting": "En attente",
  "files.transfer.status.sending": "Envoi…",
  "files.transfer.status.sent": "Envoyée",
  "files.transfer.status.failed": "Non envoyée",
  "files.transfer.status.canceled": "Annulée",
  "files.transfer.tooBig": "Trop lourde : {size} Mo. La limite est de {limit} Mo par photo.",
  "files.transfer.canceled": "Annulé.",
  "files.transfer.timedOut": "L'envoi a pris trop de temps. Réessayez.",
  "files.transfer.uploadFailed": "Échec de l'envoi ({status}). Réessayez.",
  "files.transfer.unknown": "Un problème est survenu. Réessayez.",
  "files.transfer.result.noneOfOne": "La photo n'a pas été envoyée.",
  "files.transfer.result.none": "Aucune photo n'a été envoyée.",
  "files.transfer.result.all": {
    one: "{count} photo envoyée. Elle attendra 7 jours.",
    other: "{count} photos envoyées. Elles attendront 7 jours.",
  },
  "files.transfer.result.some": {
    one: "{count} sur {total} envoyée. Elle attendra 7 jours.",
    other: "{count} sur {total} envoyées. Elles attendront 7 jours.",
  },
  "files.transfer.inbox.title": "Boîte de réception",
  "files.transfer.inbox.button": {
    one: "Boîte de réception : {count} photo de votre téléphone",
    other: "Boîte de réception : {count} photos de votre téléphone",
  },
  "files.transfer.inbox.body":
    "Les photos envoyées depuis votre téléphone. Chacune attend 7 jours et compte dans votre stockage jusqu'à ce que vous l'ajoutiez ou la supprimiez.",
  "files.transfer.inbox.empty": "Rien en attente.",
  "files.transfer.inbox.list": "Photos en attente dans la boîte de réception",
  "files.transfer.inbox.from": "{size} · de {device}",
  "files.transfer.inbox.expiresIn": { one: "Expire dans {count} jour", other: "Expire dans {count} jours" },
  "files.transfer.inbox.expiresToday": "Expire aujourd'hui",
  "files.transfer.inbox.expired": "Expirée, bientôt supprimée",
  "files.transfer.inbox.add": "Ajouter à la galerie",
  "files.transfer.inbox.adding": "Ajout…",
  "files.transfer.inbox.add.label": "Ajouter à la galerie : {name}",
  "files.transfer.inbox.delete": "Supprimer",
  "files.transfer.inbox.delete.label": "Supprimer {name} de la boîte de réception",
  "files.transfer.inbox.addAll": "Tout ajouter",
  "files.transfer.inbox.added": {
    one: "{count} ajoutée à la galerie.",
    other: "{count} ajoutées à la galerie.",
  },
  "files.transfer.inbox.full": {
    one: "La galerie est pleine : {count} photo est encore dans la boîte de réception.",
    other: "La galerie est pleine : {count} photos sont encore dans la boîte de réception.",
  },
  "files.transfer.inbox.gone": "Cette photo n'est plus sur le serveur.",
  "files.transfer.inbox.downloadFailed": "Impossible de la télécharger. Réessayez.",
  "files.transfer.inbox.notConfirmed":
    "Ajoutée à la galerie, mais l'enregistrement n'a pas pu être confirmé : elle reste donc aussi ici. Supprimez-la quand vous la voyez dans la galerie.",
  "files.transfer.inbox.notCleared":
    "Ajoutée à la galerie, mais impossible de la retirer de la boîte de réception. Supprimez-la ici.",
  "files.transfer.inbox.deleteFailed": "Impossible de la supprimer. Réessayez.",

  // ── Pair a phone (Settings › Beta › "pair"): connecting ───────────────────
  "files.pair.title": "Associer un téléphone",
  "files.pair.button.connected": "Associé à un téléphone",
  "files.pair.button.paired": "Associé",
  "files.pair.body":
    "Connectez votre téléphone directement à ce navigateur. Aucun compte requis, et les photos ne passent pas par un serveur.",
  "files.pair.qr": "Code QR pour associer un téléphone",
  "files.pair.expiresIn": "Expire dans {time}",
  "files.pair.copyLink": "Copier le lien",
  "files.pair.newCode": "Nouveau code",
  "files.pair.disconnect": "Déconnecter",
  "files.pair.useInbox": "Utiliser plutôt la boîte de réception",
  "files.pair.onlineOff":
    "L'association est désactivée tant que tout reste dans votre navigateur. Elle demande à un serveur de mettre vos deux appareils en contact, et des photos quittent ensuite cet onglet.",
  // Follows files.pair.onlineOff, on the computer.
  "files.pair.onlineOff.computer": "Activez les fonctions en ligne dans Paramètres › Sécurité pour associer.",
  "files.pair.noServer": "L'association n'est pas disponible dans cette version d'Image Horse.",
  "files.pair.connected": "Connecté",
  "files.pair.unreachable.title": "Impossible de connecter les deux appareils",
  "files.pair.unreachable.body":
    "Ils ne se sont pas joints en 15 secondes. Certains réseaux (bureaux, écoles, certains opérateurs mobiles) bloquent les connexions directes, et Image Horse ne fait pas passer les photos par un serveur. En général, il suffit de mettre les deux sur le même Wi-Fi.",
  "files.pair.tampered.title": "Impossible de vérifier cette connexion",
  "files.pair.busy.title": "Trop d'associations en cours pour l'instant",
  "files.pair.busy.body": "Réessayez dans une minute.",
  "files.pair.cannotStart.title": "Impossible de commencer l'association",
  "files.pair.cannotStart.body": "Ce navigateur ne permet peut-être pas les connexions directes.",
  // On the computer
  "files.pair.computer.starting": "Création d'un code…",
  "files.pair.computer.waiting.title": "Scannez ce code avec l'appareil photo de votre téléphone",
  "files.pair.computer.waiting.body": "Le code ne sert qu'une fois.",
  "files.pair.computer.connecting": "Téléphone trouvé. Connexion…",
  "files.pair.computer.connected.body":
    "Votre téléphone et cet ordinateur sont associés. Gardez les deux ouverts.",
  "files.pair.computer.expired.title": "Ce code a expiré",
  "files.pair.computer.expired.body": "Un code dure 5 minutes. Créez-en un nouveau pour réessayer.",
  "files.pair.computer.tampered.body":
    "L'échange ne correspondait pas au code QR : il a été coupé avant toute connexion. Créez un nouveau code et scannez-le.",
  "files.pair.computer.disconnected": "Le téléphone s'est déconnecté",
  // On the phone
  "files.pair.phone.title": "Associer à votre ordinateur",
  "files.pair.phone.fromCode": "Cette page a été ouverte à partir d'un code d'association.",
  "files.pair.phone.close": "Fermer l'association",
  "files.pair.phone.connecting": "Association à l'ordinateur…",
  "files.pair.phone.connected.body": "Associé à votre ordinateur. Gardez cette page ouverte.",
  "files.pair.phone.expired.title": "Ce code a expiré ou a déjà servi",
  "files.pair.phone.expired.body": "Créez-en un nouveau sur l'ordinateur et scannez-le.",
  "files.pair.phone.tampered.body":
    "L'échange ne correspondait pas au code QR : il a été coupé avant toute connexion. Créez un nouveau code sur l'ordinateur et scannez-le.",
  "files.pair.phone.disconnected": "L'ordinateur s'est déconnecté",
  "files.pair.phone.ended": "Fermez ceci pour continuer à utiliser la galerie.",
  "files.pair.phone.useInbox": "Envoyer plutôt vers la boîte de réception",
  "files.pair.phone.send": "Envoyer des photos vers l'ordinateur",

  // ── Pair a phone: sending photos ──────────────────────────────────────────
  "files.pair.send": "Envoyer vers le téléphone",
  "files.pair.send.title":
    "Envoyer vers le téléphone. Envoie les originaux, sans les modifications.",
  "files.pair.send.some": "Envoyer {number} vers le téléphone",
  "files.pair.send.some.title":
    "Envoyer {number} vers le téléphone. Envoie les originaux, sans les modifications.",
  "files.pair.dialog.in": "Photos de votre appareil associé.",
  "files.pair.dialog.out": "Photos vers votre appareil associé.",
  "files.pair.decline": "Refuser",
  "files.pair.accept": "Accepter",
  // {number} photos of the ones offered.
  "files.pair.accept.some": "En accepter {number}",
  "files.pair.done": "Terminé",
  "files.pair.size.kb": "{size} Ko",
  "files.pair.size.mb": "{size} Mo",
  "files.pair.batch": { one: "{count} photo ({size})", other: "{count} photos ({size})" },
  "files.pair.progress.photo": "Photo {index} sur {total} : {name}",
  // {done} and {total} are sizes: "5 MB of 16 MB".
  "files.pair.progress.size": "{done} sur {total}",
  "files.pair.canceled": "Annulé",
  "files.pair.disconnected": "Déconnecté",
  "files.pair.failed": "{name} : {error}",
  "files.pair.failed.more": {
    one: "{count} autre n'a pas été ajoutée.",
    other: "{count} autres n'ont pas été ajoutées.",
  },
  // Receiving. {from} is a device: "iPhone", "Android phone", or one of the next two.
  "files.pair.peer.phone": "Votre téléphone",
  "files.pair.peer.computer": "Votre ordinateur",
  // {photos} is files.pair.batch: "4 photos (18 MB)".
  "files.pair.offer.title": "{from} veut envoyer {photos}",
  "files.pair.offer.noRoom": {
    one: "Places libres dans votre galerie : {room}. {count} photo ne tiendra pas.",
    other: "Places libres dans votre galerie : {room}. {count} photos ne tiendront pas.",
  },
  // {reason} is one of files.pair.reason.* below, which start lowercase.
  "files.pair.offer.skipped": "Réception impossible de {name} : {reason}.",
  "files.pair.offer.skipped.more": {
    one: "{count} autre ne peut pas être reçue.",
    other: "{count} autres ne peuvent pas être reçues.",
  },
  "files.pair.receiving": "Réception — {from}",
  "files.pair.discarded": "La photo en cours a été abandonnée.",
  "files.pair.addedBefore": {
    one: "{count} photo avait déjà été ajoutée.",
    other: "{count} photos avaient déjà été ajoutées.",
  },
  "files.pair.in.added": {
    one: "{count} photo ajoutée à votre galerie",
    other: "{count} photos ajoutées à votre galerie",
  },
  "files.pair.in.nothing": "Rien n'a été ajouté",
  "files.pair.in.noRoom": {
    one: "{count} n'a pas trouvé de place : la galerie est pleine.",
    other: "{count} n'ont pas trouvé de place : la galerie est pleine.",
  },
  "files.pair.in.declined": "Refusé. Rien n'a été ajouté.",
  "files.pair.in.canceled": "{from} a annulé",
  "files.pair.in.refused.phone": "Les photos de votre téléphone ont été refusées",
  "files.pair.in.refused.computer": "Les photos de votre ordinateur ont été refusées",
  "files.pair.refused.malformed": "La liste de photos envoyée est incompréhensible.",
  "files.pair.refused.overBatch": {
    one: "{count} photo proposée, pour un maximum de {max} par envoi.",
    other: "{count} photos proposées, pour un maximum de {max} par envoi.",
  },
  "files.pair.refused.noPhotos": "Aucune n'est une photo que cette galerie peut recevoir.",
  "files.pair.refused.full": "Votre galerie est pleine.",
  // Sending
  "files.pair.editsNote":
    "Envoie les photos originales. Les modifications ne sont pas comprises, sauf si vous exportez d'abord la photo.",
  "files.pair.out.skipped": "Envoi impossible de {name} : {reason}.",
  "files.pair.out.skipped.more": {
    one: "{count} autre ne peut pas être envoyée.",
    other: "{count} autres ne peuvent pas être envoyées.",
  },
  "files.pair.out.preparing": {
    one: "Préparation de {count} photo…",
    other: "Préparation de {count} photos…",
  },
  "files.pair.out.waiting.phone": "En attente de l'accord de votre téléphone…",
  "files.pair.out.waiting.computer": "En attente de l'accord de votre ordinateur…",
  "files.pair.out.sending.phone": "Envoi vers votre téléphone",
  "files.pair.out.sending.computer": "Envoi vers votre ordinateur",
  "files.pair.out.sent": { one: "{count} photo envoyée", other: "{count} photos envoyées" },
  "files.pair.out.sentSome": { one: "{count} sur {total} envoyée", other: "{count} sur {total} envoyées" },
  "files.pair.out.noRoom.phone": {
    one: "{count} n'a pas trouvé de place : la galerie de votre téléphone est pleine.",
    other: "{count} n'ont pas trouvé de place : la galerie de votre téléphone est pleine.",
  },
  "files.pair.out.noRoom.computer": {
    one: "{count} n'a pas trouvé de place : la galerie de votre ordinateur est pleine.",
    other: "{count} n'ont pas trouvé de place : la galerie de votre ordinateur est pleine.",
  },
  "files.pair.out.full.phone": "La galerie de votre téléphone est pleine. Rien n'a été envoyé.",
  "files.pair.out.full.computer": "La galerie de votre ordinateur est pleine. Rien n'a été envoyé.",
  "files.pair.out.busy.phone": "Votre téléphone est occupé avec d'autres photos. Réessayez dans un instant.",
  "files.pair.out.busy.computer":
    "Votre ordinateur est occupé avec d'autres photos. Réessayez dans un instant.",
  "files.pair.out.refused.phone": "Votre téléphone ne peut pas les recevoir. Rien n'a été envoyé.",
  "files.pair.out.refused.computer": "Votre ordinateur ne peut pas les recevoir. Rien n'a été envoyé.",
  "files.pair.out.declined.phone": "Refusé sur votre téléphone. Rien n'a été envoyé.",
  "files.pair.out.declined.computer": "Refusé sur votre ordinateur. Rien n'a été envoyé.",
  "files.pair.out.canceled.phone": "Annulé sur votre téléphone",
  "files.pair.out.canceled.computer": "Annulé sur votre ordinateur",
  "files.pair.out.lost": "La photo en cours n'est pas arrivée.",
  // Follows files.pair.out.lost: these photos did arrive.
  "files.pair.out.arrived": { one: "{count} photo est arrivée.", other: "{count} photos sont arrivées." },
  // Why a photo can't go or come. These finish "{name} can't go: {reason}."
  "files.pair.reason.tooBig": "{size} Mo, au-dessus de la limite de {limit} Mo par photo",
  "files.pair.reason.notPhoto": "ce n'est pas une photo qu'Image Horse peut ouvrir",
  "files.pair.reason.empty": "fichier vide",
  "files.pair.reason.overBatch": "au-delà des {max} photos par envoi",
  "files.pair.reason.noOriginal": "l'original n'est pas sur cet appareil",
  // Why a photo that was sent isn't in the gallery. Each is a whole sentence.
  "files.pair.reason.changed":
    "Elle a changé en route (la vérification ne correspondait pas) : elle a été abandonnée.",
  "files.pair.reason.wrongSize": "Son poids n'était pas celui annoncé : elle a été abandonnée.",
  "files.pair.reason.neverArrived": "Elle n'est jamais arrivée.",
  "files.pair.reason.full": "La galerie est pleine.",
  "files.pair.reason.notAdded": "Impossible de l'ajouter à la galerie.",
  "files.pair.reason.cannotAdd": "Cette page ne peut pas ajouter de photos pour l'instant.",

  // ── Settings › Beta: each feature's name, and what is unfinished about it ─
  "files.beta.connections.label": "Aperçu des connexions MCP",
  "files.beta.connections.blurb":
    "Un aperçu de la configuration des applications d'IA, des limites d'accès au compte et d'exemples de demandes. La fonction est prête, mais désactivée sur notre serveur tant que nous ne l'avons pas vérifiée à la main : aucune application ne peut donc se connecter pour l'instant. Pour la demander, ouvrez une issue sur github.com/chrislanejones/rust-wasm-photo-tool.",
  "files.beta.trash.label": "Corbeille des liens de partage",
  "files.beta.trash.blurb":
    "Supprimer un lien de partage le place dans une corbeille, en bas de Paramètres › Partages, au lieu de l'effacer. Il cesse aussitôt de fonctionner, et vous pouvez le restaurer pendant 7 jours (30 avec Pro). La corbeille compte dans votre stockage tant qu'elle n'est pas vidée.",
  "files.beta.transfer.label": "Envoyer des photos depuis votre téléphone",
  "files.beta.transfer.blurb":
    "Sur votre téléphone, un bouton Envoyer vers l'ordinateur apparaît dans Paramètres. Les photos envoyées attendent 7 jours dans la boîte de réception, dans la galerie de l'éditeur, et comptent dans votre stockage jusqu'à ce que vous les ajoutiez ou les supprimiez. À activer sur les deux appareils.",
  "files.beta.pair.label": "Associer un téléphone",
  "files.beta.pair.blurb":
    "Un bouton Associer un téléphone apparaît dans la galerie. Il affiche un code QR : scannez-le avec l'appareil photo de votre téléphone et les deux se connectent directement, sans compte. Ensuite, Envoyer vers le téléphone dans la galerie, ou Envoyer des photos vers l'ordinateur sur le téléphone, transmet des photos dans un sens ou dans l'autre, sans intermédiaire. Les fonctions en ligne doivent être activées sur les deux appareils.",
  "files.beta.smartBrush.label": "Pinceau intelligent",
  "files.beta.smartBrush.blurb":
    "Des traits de pinceau qui s'arrêtent aux contours au lieu de déborder. Le moteur est testé ; ce que personne n'a encore jugé, c'est la sensation : le trait s'arrête-t-il là où vous l'attendez ?",
  "files.beta.photoInfo.label": "Infos de la photo, gérées par le moteur",
  "files.beta.photoInfo.blurb":
    "Lit, supprime et garde les infos de prise de vue de vos photos (EXIF et lieu) avec le moteur Rust de l'application au lieu de JavaScript. Le résultat est comparé à l'ancienne méthode sur chaque photo ; en cas de désaccord, vous obtenez l'ancien résultat, et la différence est notée dans Diagnostics.",
  "files.beta.pageSpeed.label": "Budget PageSpeed",
  "files.beta.pageSpeed.blurb":
    "La compression automatique vise le poids que Google PageSpeed autorise vraiment pour chaque photo — des octets selon les pixels — au lieu de 200 Ko pour toutes.",
  "files.beta.branches.label": "Garder les étapes annulées",
  "files.beta.branches.blurb":
    "Annulez quelques étapes puis faites une autre modification : les étapes annulées sont gardées comme branche sous Historique au lieu d'être perdues. Cliquez sur une branche pour y revenir. Les branches sont enregistrées avec la photo et reviennent après un rechargement ; sur les grandes photos, il n'y a souvent pas la place d'en garder.",
  "files.beta.heic.label": "Ouvrir les photos d'iPhone (HEIC)",
  "files.beta.heic.blurb":
    "Ouvre les photos .heic prises par un iPhone. Elles s'ouvrent comme les autres, infos de prise de vue comprises, et s'enregistrent en WebP. La première prend un instant : un décodeur de 2 Mo est téléchargé à ce moment-là, et seulement alors.",
  "files.beta.offline.label": "Ouvrir sans connexion",
  "files.beta.offline.blurb":
    "Garde une copie de l'application sur cet appareil pour qu'elle s'ouvre sans connexion. Si vous venez de l'ouvrir, sans photo et sans avoir rien pressé, elle passe seule à la dernière version ; sinon, elle demande. Avec un autre onglet ouvert, elle ne fait ni l'un ni l'autre. Vos photos ne sont jamais dans cette copie. Désactivez l'option et rechargez : la copie est supprimée.",
  "files.beta.gpuBlur.label": "Flou sur la carte graphique",
  "files.beta.gpuBlur.blurb":
    "Applique le flou d'une image entière avec WebGPU, au lieu du processeur, quand votre machine a une vraie carte graphique. Mesuré plus rapide pour une image à la fois ; un adaptateur logiciel est refusé, et tout échec revient au processeur.",

  // ── Settings › Security: what reaches a server (shared/networkPaths.ts) ───
  // {tool} is a tool that uses the server, under its group: "Retouch › Remove object".
  "files.network.aiGeneration":
    "<b>Créer une image IA</b> — votre description et les images jointes sont envoyées à un serveur d'IA.",
  "files.network.aiTools":
    "<b>{group} › {tool}</b> — l'image est envoyée à un serveur d'IA.",
  "files.network.backup":
    "<b>Sauvegarde des modifications</b> — la dernière copie envoyée de chaque photo que vous modifiez est gardée sur notre serveur, avec ses calques, ses textes et ses formes. Les étapes d'annulation n'y sont pas : elles restent dans ce navigateur.",
  "files.network.settings":
    "<b>Vos paramètres</b> — vos préférences sont gardées dans votre compte, pour que vos appareils soient identiques. Réglage à part : Paramètres › Synchronisation.",
  "files.network.colors":
    "<b>Vos couleurs enregistrées</b> — votre palette est gardée dans votre compte. Seulement si vous êtes connecté.",
  "files.network.share":
    "<b>Liens de partage</b> — une copie aplatie est stockée sur notre serveur, visible par toute personne qui a le lien.",
  "files.network.transfer":
    "<b>Envoi depuis le téléphone</b> — chaque photo est gardée sur notre serveur 7 jours au maximum, jusqu'à ce que votre ordinateur la prenne ou que vous la supprimiez.",
  "files.network.pair":
    "<b>Association d'un téléphone</b> — notre serveur garde les adresses réseau des deux appareils jusqu'à 35 minutes après le début (le serveur STUN de Cloudflare les voit aussi) ; les photos vont d'un appareil à l'autre.",
  "files.network.voice":
    "<b>Commandes vocales</b> — l'audio de ce que vous dites après avoir appuyé sur le micro est envoyé à l'éditeur de votre navigateur pour devenir du texte ; jamais vos photos, et rien vers notre serveur. Réglage à part : Paramètres › Sécurité › Commandes vocales.",
  "files.network.account":
    "<b>Connexion</b> — votre e-mail, envoyé au fournisseur de connexion.",
  "files.network.analytics":
    "<b>Statistiques d'utilisation anonymes</b> — pages vues et nombre d'utilisations des fonctions, avec des cookies — jamais vos photos ni vos noms de fichiers.",

  // ── Copy look → Paste to selected ─────────────────────────────────────────
  "files.look.adjustments": "Réglages",
  "files.look.preset": "Préréglage",
  "files.look.levels": "Niveaux",
  // One slider and how far it moved: "Brightness +40".
  "files.look.brightness": "Luminosité {change}",
  "files.look.contrast": "Contraste {change}",
  "files.look.saturation": "Saturation {change}",
  "files.look.shadows": "Ombres {change}",
  "files.look.highlights": "Hautes lumières {change}",
  "files.look.sharpen": "Netteté {change}",
  "files.look.blur": "Flou {change}",
  // Times the Adjustments panel was used; {changes} is the last one's sliders.
  "files.look.sessions": {
    one: "{count} série, la dernière : {changes}",
    other: "{count} séries, la dernière : {changes}",
  },
  "files.look.points": "noir {black}, blanc {white}, gamma {gamma}",
  "files.look.then": "{first} ; puis {next}",
  "files.look.presets": { one: "{count} préréglage", other: "{count} préréglages, dans l'ordre" },

  // ── Paste SVG ─────────────────────────────────────────────────────────────
  "files.svg.notSvg": "Ce n'est pas du code SVG. Il devrait commencer par <svg.",
  "files.svg.empty": "Ce <svg> est vide. Il ne contient rien à dessiner.",

  // ── AI jobs ───────────────────────────────────────────────────────────────
  "files.ai.timedOut": "Le service d'IA n'a pas répondu à temps. Votre photo n'a pas changé.",
  "files.ai.failed": "Échec du traitement IA",
  "files.ai.onlineOff":
    "Les fonctions en ligne sont désactivées : rien n'est envoyé. Activez-les dans Paramètres › Sécurité pour utiliser cet outil.",
  "files.ai.generationFailed": "Échec de la génération",
  "files.ai.generate.onlineOff":
    "Les fonctions en ligne sont désactivées : rien n'est envoyé. Activez-les dans Paramètres › Sécurité.",
  "files.ai.referenceFailed": "Échec de l'envoi de l'image de référence ({status})",

  // ── Making a share link: shown as the reason it failed ────────────────────
  "files.share.onlineOff": "Les fonctions en ligne sont désactivées : rien ne quitte cet onglet.",
  "files.share.uploadFailed": "Échec de l'envoi de la copie ({status})",

  // ── Settings › Sync: what went wrong, in one line ─────────────────────────
  "files.sync.outOfStep":
    "Cette version d'Image Horse n'est plus compatible avec le serveur. Rechargez la page pour la mettre à jour.",
  "files.sync.tooLarge": "L'un de vos documents synchronisés dépasse la taille acceptée par le serveur.",
  "files.sync.signedOut":
    "Le serveur n'a pas reconnu votre connexion. Connectez-vous à nouveau pour reprendre la synchronisation.",
  // {name} is the document's internal name.
  "files.sync.keptChanging": "« {name} » changeait sans cesse sur un autre appareil pendant l'envoi depuis celui-ci.",

  // ── Plans ─────────────────────────────────────────────────────────────────
  "files.tier.anonymous": "anonyme",
  "files.tier.free": "gratuit",
  "files.tier.price": "10 $ US/mois",
  // Layers a photo may have.
  "files.tier.layers": "{limit} par image",

  // ── Switching to another photo ────────────────────────────────────────────
  "files.switch.notSaved":
    "Impossible d'enregistrer les modifications de la photo quittée ({name}). Elles sont encore dans le canevas ; sélectionnez cette photo pour continuer ou réessayer.",
  // {name} in the line above, when the photo's own name isn't known.
  "files.switch.currentPhoto": "photo actuelle",

  // A picture that can't be opened. {width}, {height} and the MP are whole numbers.
  "files.open.tooLarge":
    "L'image est trop grande pour être ouverte ({width}x{height}, {megapixels} Mpx). La limite est de {limit} Mpx.",
  "files.heic.noImage": "Aucune image dans ce fichier HEIC",
  "files.heic.noSize": "L'image HEIC n'indique pas de taille utilisable",
  "files.heic.noWorker":
    "Les fichiers HEIC sont décodés dans un Web Worker, et ce navigateur n'a pas voulu en démarrer un.",

  // The undo readout's tooltip in the status bar. {max} is Settings' history depth.
  "files.undoDepth.full": "Vous pouvez annuler les {max} étapes, le maximum.",
  "files.undoDepth.all": "Vous pouvez annuler {max} étapes.",
  "files.undoDepth.some": {
    one: "Vous pouvez annuler environ {count} étape sur {max}. Chaque étape garde une copie entière de cette image, et la place pour ces copies est fixe : plus l'image est grande, moins il en tient.",
    other: "Vous pouvez annuler environ {count} étapes sur {max}. Chaque étape garde une copie entière de cette image, et la place pour ces copies est fixe : plus l'image est grande, moins il en tient.",
  },
} as const satisfies Overlay<typeof source>;
