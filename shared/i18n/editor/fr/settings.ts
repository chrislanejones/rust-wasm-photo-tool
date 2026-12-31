import type { Overlay } from "../../t";
import type { settings as source } from "../en-US/settings";

// Settings: the window itself, General, Appearance, Layers and Canvas,
// Rulers & Grids, Security, Sync.

export const settings = {
  "settings.general.history.title": "Historique d'annulation",
  "settings.general.history.body":
    "Le nombre d'étapes que l'éditeur garde pour l'annulation. Une valeur élevée permet de remonter plus loin, mais occupe plus de mémoire. Prend effet dans le moteur WASM avec Appliquer (une valeur plus basse supprime tout de suite les étapes en trop).",
  "settings.general.history.depth": "Taille de l'historique",
  "settings.general.history.steps": " étapes",
  "settings.general.review.title": "Vérifier",
  "settings.general.review.body":
    "Les sections ouvertes au départ dans le panneau Vérifier, trois au maximum. Vous pouvez toujours en ajouter et en fermer dans le panneau ; ceci ne règle que le point de départ.",
  "settings.general.review.empty": "Faites glisser une section ici. Sans section, Vérifier s'ouvre vide.",
  // The badge field: pick some, put them in order (ui/badge-field).
  "badgeField.available": "Disponibles",
  "badgeField.add": "Ajouter {label}",
  "badgeField.added": "{label}, déjà dans la liste",
  "badgeField.remove": "Retirer {label}",
  "badgeField.help": "Faites glisser pour réordonner, ou utilisez les touches fléchées. Le premier élément est en haut.",
  "badgeField.full": "{max} au maximum : retirez un élément pour en ajouter un autre.",
  "badgeField.said.placed": "{label}, {place} sur {total}",
  "badgeField.said.removed": "{label} ne figure plus dans la liste",
  "settings.general.idle.title": "Écran de veille",
  "settings.general.idle.body":
    "Après ce délai sans activité, Image Horse affiche un écran « Continuer » assombri et suspend les tâches en arrière-plan pour économiser le processeur. Vos modifications sont conservées.",
  "settings.general.idle.minutes": "{minutes} min",
  "settings.general.idle.never": "Jamais",
  "settings.general.return.title": "À votre retour",
  "settings.general.return.body":
    "Quand vous revenez après avoir fermé l'onglet, retrouvez votre dernière galerie là où vous l'aviez laissée, ou repartez d'un import vide. Dans les deux cas, vos modifications restent enregistrées.",
  "settings.general.return.reopen": "Rouvrir la dernière session",
  "settings.general.return.fresh": "Repartir de zéro",
  "settings.general.language.title": "Langue",
  "settings.general.language.body":
    "La langue des boutons et des messages de l'éditeur. « Celle du navigateur » suit le réglage de cet appareil.",
  "settings.general.language.auto": "Celle du navigateur",
  "settings.general.language.beta":
    "L'espagnol et le français sont des traductions automatiques qu'aucun locuteur natif n'a encore relues. <contact>Envoyer une correction</contact>",
  "settings.general.language.contactUrl": "https://imagehorse.app/fr/contact",
  "settings.general.language.suggest": "Proposer un meilleur mot",
  "settings.general.install.title": "Installer",
  "settings.general.install.body":
    "Installez Image Horse sur cet ordinateur comme une application, avec sa propre fenêtre et son icône. Une connexion reste nécessaire pour l'ouvrir.",
  "settings.general.install.button": "Installer Image Horse",

  // The Settings window. `tab.*` name the panes, in the rail and the page title.
  "settings.title": "Paramètres",
  "settings.sections": "Sections des paramètres",
  "settings.tab.general": "Général",
  "settings.tab.appearance": "Apparence",
  "settings.tab.canvas": "Calques et canevas",
  "settings.tab.security": "Sécurité",
  "settings.tab.sync": "Synchronisation",
  "settings.tab.shared": "Partages",
  "settings.tab.export": "Import / Export",
  "settings.tab.plugins": "Plugins",
  "settings.tab.storage": "S3 / Hébergement d'images",
  "settings.tab.billing": "Forfait et facturation",
  "settings.tab.aiusage": "Utilisation de l'IA",
  "settings.tab.connections": "Connexions",
  "settings.tab.beta": "Beta",
  "settings.tab.flags": "Indicateurs",
  "settings.tab.image": "Image actuelle",
  "settings.tab.superuser": "Super utilisateur",

  // The window's footer and its Restore question.
  "settings.restore.open": "Réinitialiser les paramètres",
  "settings.apply": "Appliquer",
  "settings.restore.title": "Réinitialiser les paramètres ?",
  "settings.restore.confirm": "Réinitialiser",
  "settings.cancel": "Annuler",
  "settings.restore.body":
    "Toutes vos préférences reprennent leurs valeurs par défaut. Vos images et vos modifications ne sont pas touchées.",

  // The toast after Apply: a title, then one short line per change.
  "settings.applied": "Paramètres appliqués",
  "settings.changes.review": "Vérifier → {sections}",
  "settings.changes.review.none": "Vérifier → Rien d'ouvert",
  "settings.changes.language": "Langue → {language}",
  "settings.changes.history": "Historique d'annulation → {steps}",
  "settings.changes.idle.never": "Écran de veille → Jamais",
  "settings.changes.idle.minutes": "Écran de veille → {minutes} min",
  "settings.changes.theme.system": "Thème → Système",
  "settings.changes.theme.dark": "Thème → Mode sombre",
  "settings.changes.theme.light": "Thème → Mode clair",
  "settings.changes.rulers.on": "Règles → Oui",
  "settings.changes.rulers.off": "Règles → Non",
  "settings.changes.grid.on": "Grille → Oui",
  "settings.changes.grid.off": "Grille → Non",
  "settings.changes.gridLayout.square": "Type de grille → Carrés",
  "settings.changes.gridLayout.golden": "Type de grille → Nombre d'or",
  "settings.changes.gridLayout.grid": "Type de grille → Grille",
  "settings.changes.motion.reduced": "Animations → Réduites",
  "settings.changes.motion.full": "Animations → Toutes",
  "settings.changes.import.canvas": "Canevas à l'import → Canevas + photo",
  "settings.changes.import.photo": "Canevas à l'import → Photo seule",
  "settings.changes.canvasBorder": "Bordure du canevas → {px} px",
  "settings.changes.backing.transparent": "Canevas de fond → Transparent",
  "settings.changes.backing.solid": "Canevas de fond → {hex}",

  // Plan & Billing.
  "settings.billing.loading": "Chargement de votre forfait…",
  "settings.billing.signIn": "Connectez-vous pour voir et gérer votre forfait.",
  "settings.billing.current": "Forfait actuel",
  "settings.billing.price": "10 $ US<unit>/mois</unit>",
  "settings.billing.pro.aiTools": "Tous les outils IA : suppression d'arrière-plan, OCR, suppression d'objets",
  "settings.billing.pro.images": "100 images par session",
  "settings.billing.pro.layers": "Calques et projets illimités",
  "settings.billing.pro.storage": "5 Go de stockage permanent",
  "settings.billing.pro.shareLinks": "Liens de partage illimités",
  "settings.billing.manage": "Gérer l'abonnement",
  "settings.billing.upgrade": "Passer à Pro",
  "settings.billing.cancels": "Votre forfait prend fin au terme de la période en cours.",

  // Appearance. Also in the phone's Settings sheet.
  "settings.appearance.theme.title": "Thème",
  "settings.appearance.theme.body":
    "Suivez votre système, ou forcez le mode sombre ou clair. Prend effet avec Appliquer ; « Système » suit le réglage de votre appareil et change en direct.",
  "settings.appearance.theme.system": "Système",
  "settings.appearance.theme.dark": "Mode sombre",
  "settings.appearance.theme.light": "Mode clair",
  "settings.appearance.motion.title": "Mouvement",
  "settings.appearance.motion.body":
    "Réduisez les animations (glissements de panneaux, fondus et transitions) pour une interface plus calme et plus rapide. Utile si le mouvement vous gêne.",
  "settings.appearance.motion.full": "Avec animations",
  "settings.appearance.motion.reduced": "Réduire",

  // Layers and Canvas.
  "settings.canvas.import.title": "Import : un canevas pour chaque nouvelle image ou arrière-plan",
  "settings.canvas.import.body":
    "L'aspect d'une photo à l'ouverture. « Canevas + photo » place l'image sur un canevas de fond un peu plus grand, en deux calques (un arrière-plan et la photo au-dessus), comme dans Photoshop. « Photo seule » garde un calque unique, à la taille exacte de la photo. S'applique aux nouveaux imports.",
  "settings.canvas.import.canvas": "Canevas + photo",
  "settings.canvas.photoOnly": "Photo seule",
  "settings.canvas.border": "Bordure du canevas",
  "settings.canvas.backing.title": "Canevas de fond",
  "settings.canvas.backing.body":
    "Le remplissage du calque d'arrière-plan. « Transparent » laisse voir le damier dans la bordure.",
  "settings.canvas.export.title": "Export : inclure le canevas en arrière-plan (copie dans le presse-papiers)",
  "settings.canvas.export.body":
    "Le canevas de fond ci-dessus (« Canevas + photo ») sert de guide de composition. « Photo seule », le choix par défaut, l'exclut des téléchargements, des partages et des copies : l'export est la photo, à sa propre taille. « Inclure le canevas » y ajoute le fond complet avec sa bordure. Cela vaut pour la copie d'une sélection comme pour celle du canevas entier. Le JPEG ne gère pas la transparence : un fond transparent en est toujours exclu, sinon il deviendrait une bordure noire.",
  "settings.canvas.export.include": "Inclure le canevas",

  // Rulers and Grid, in the Tools sidebar. `menu.*` are the same two switches in
  // the canvas right-click menu.
  "settings.rulers.title": "Règles et grille",
  "settings.rulers.info":
    "<b>Règles</b> affiche des règles en haut et à gauche du canevas ; les graduations suivent le zoom. Les pouces et les centimètres sont calculés à 96 ppp : une image web n'a pas de taille physique, c'est donc une convention et non une mesure d'impression. <b>Grille</b> est un repère visuel pour composer et aligner. Elle s'affiche par-dessus le canevas sans jamais toucher à l'image, et n'apparaît dans aucun export.",
  "settings.rulers.rulers": "Règles",
  "settings.rulers.grid": "Grille",
  "settings.rulers.menu.rulers.hide": "Masquer les règles",
  "settings.rulers.menu.rulers.show": "Afficher les règles",
  "settings.rulers.menu.grid.hide": "Masquer la grille",
  "settings.rulers.menu.grid.show": "Afficher la grille",
  "settings.rulers.units.title": "Unités",
  "settings.rulers.units.px": "Pixels",
  "settings.rulers.units.in": "Pouces",
  "settings.rulers.units.cm": "cm",
  "settings.rulers.layout.title": "Type",
  "settings.rulers.layout.info":
    "<b>Carrés</b> trace des carrés réguliers à l'espacement choisi. <b>Nombre d'or</b> trace des repères au nombre d'or, sans rien à régler. <b>Grille</b> divise le canevas en un nombre fixe de colonnes × lignes. La couleur et l'opacité s'appliquent aux trois.",
  "settings.rulers.layout.square": "Carrés",
  "settings.rulers.layout.golden": "Nombre d'or",
  "settings.rulers.layout.grid": "Grille",
  "settings.rulers.spacing": "Espacement",
  "settings.rulers.columns": "Colonnes",
  "settings.rulers.rows": "Lignes",
  "settings.rulers.opacity": "Opacité",
  "settings.rulers.color": "Couleur",

  // Security: the online-features switch and what it covers.
  "settings.security.online.title": "Tout dans votre navigateur",
  "settings.security.online.body":
    "« Dans votre navigateur » (par défaut) : vos photos restent dans cet onglet. L'édition et l'export se font sur votre appareil, et vos photos et modifications sont enregistrées dans ce navigateur. « Fonctions en ligne » ajoute celles qui ont besoin d'un serveur. La synchronisation des paramètres et les couleurs enregistrées suivent leurs propres règles, indiquées plus bas. La fenêtre Nouveau a le même choix.",
  "settings.security.online.local": "Dans votre navigateur",
  "settings.security.online.online": "Fonctions en ligne",
  "settings.security.online.locked":
    "Verrouillé pendant la rédaction d'une description pour l'IA dans la fenêtre Nouveau : changer maintenant fermerait cette étape et la description serait perdue. Cliquez d'abord sur Retour dans cette fenêtre.",
  "settings.security.covers.title": "Ce que les fonctions en ligne activent",
  "settings.security.covers.note":
    "Sans elles, ces éléments sont grisés et rien n'est envoyé. Les outils qui tournent sur l'appareil, comme la Gomme magique, marchent dans les deux cas, et vous pouvez toujours supprimer ce que vous avez déjà envoyé.",
  "settings.security.notCovered.title": "Ce que ce choix ne couvre pas",

  // Security: voice commands.
  "settings.security.voice.title": "Commandes vocales",
  "settings.security.voice.body":
    "Appuyez sur le micro, ou sur Alt+M, et dites une commande en français ou en anglais. Les commandes sont reconnues dans cet onglet par des règles fixes, sans IA, quel que soit le choix ci-dessus. Pour transformer la parole en texte, Chrome envoie l'audio à Google et Edge l'envoie à Microsoft ; Safari peut le traiter sur votre appareil ou l'envoyer à Apple. Choisissez « Cet appareil seulement » ci-dessous et, si le navigateur le permet, l'audio n'est envoyé nulle part. Vos photos ne quittent jamais l'onglet, et rien n'est envoyé à notre serveur. « Non » masque le micro et désactive Alt+M sur cet appareil.",
  "settings.security.voice.on": "Oui",
  "settings.security.voice.off": "Non",
  "settings.security.voice.where.title": "Utiliser sur cet appareil seulement",
  "settings.security.voice.where.browser": "Au choix du navigateur",
  "settings.security.voice.where.device": "Cet appareil seulement",
  "settings.security.voice.status.checking": "Vérification auprès du navigateur…",
  "settings.security.voice.status.downloading": "Téléchargement du module vocal…",
  "settings.security.voice.status.failed":
    "Impossible de télécharger le module vocal. Réessayez, ou gardez le service de votre navigateur.",
  "settings.security.voice.status.local": "Actuellement : sur cet appareil. L'audio n'est envoyé nulle part.",
  "settings.security.voice.status.cannot": "Ce navigateur ne peut pas transformer la parole en texte sur l'appareil.",
  "settings.security.voice.status.cloud":
    "Actuellement : le service vocal de votre navigateur. « Cet appareil seulement » interroge d'abord votre navigateur, puis télécharge un module vocal si nécessaire.",

  // Security: export metadata.
  "settings.security.exif.title": "Métadonnées à l'export (EXIF)",
  "settings.security.exif.body":
    "Gardez les métadonnées de l'appareil photo (GPS, date, objectif) dans les fichiers JPEG et WebP exportés, ou supprimez-les avant que l'image ne quitte l'onglet, pour protéger votre vie privée. S'applique à tous les exports : une image, la sélection ou toutes les images.",
  "settings.security.exif.keep": "Garder l'EXIF",
  "settings.security.exif.strip": "Supprimer l'EXIF",
  "settings.security.exif.scope.title": "À supprimer",
  "settings.security.exif.scope.body":
    "« Toutes les métadonnées » supprime l'EXIF, le GPS, les notes du fabricant et les XMP/IPTC. « Lieu seulement » supprime le GPS et garde l'appareil, l'objectif et la date.",
  "settings.security.exif.scope.location": "Lieu seulement",
  "settings.security.exif.scope.all": "Toutes les métadonnées",

  // Sync. Also in the phone's Settings sheet.
  "settings.sync.title": "Synchronisation",
  "settings.sync.body":
    "Vos paramètres, les panneaux restés ouverts et les modes d'outil en cours, identiques sur tous les appareils où votre compte est connecté. Vos photos n'en font pas partie : elles restent dans ce navigateur, sur cet appareil, comme toujours.",
  "settings.sync.on": "Synchro activée",
  "settings.sync.off": "Synchro désactivée",
  "settings.sync.draft.on": "Cliquez sur Appliquer pour activer la synchro.",
  "settings.sync.draft.off": "Cliquez sur Appliquer pour désactiver la synchro.",
  "settings.sync.note":
    "Cet appareil uniquement : les autres continuent de se synchroniser. Quand la synchro est désactivée, rien n'est reçu ni envoyé, et les onglets ouverts ici restent identiques entre eux. La réactiver repart de zéro : cet appareil reprend la copie de votre compte.",

  // Sync: the status line. `syncedAt` replaces `synced` once there is a time to show.
  "settings.sync.state.disabled.title": "Onglets seulement",
  "settings.sync.state.disabled.body":
    "Cette version n'est reliée à aucun serveur : vos paramètres restent sur cet appareil. Tous les onglets Image Horse ouverts ici affichent quand même la même chose.",
  "settings.sync.state.local.title": "Cet appareil seulement",
  "settings.sync.state.local.body":
    "Vos paramètres sont gardés sur cet appareil et partagés entre ses onglets. Connectez-vous pour les retrouver sur votre téléphone et vos autres ordinateurs.",
  "settings.sync.state.off.title": "La synchro est désactivée sur cet appareil",
  "settings.sync.state.off.body":
    "Rien n'est reçu de votre compte ni envoyé vers lui. Vos paramètres restent ici, et tous les onglets Image Horse de cet appareil affichent toujours la même chose.",
  "settings.sync.state.connecting.title": "Connexion",
  "settings.sync.state.connecting.body": "Récupération des derniers paramètres enregistrés par vos autres appareils.",
  "settings.sync.state.standby.title": "Synchronisation dans un autre onglet",
  "settings.sync.state.standby.body":
    "Image Horse est ouvert ici dans un autre onglet, qui envoie et reçoit pour cet appareil. Celui-ci suit.",
  "settings.sync.state.syncing.title": "Synchronisation",
  "settings.sync.state.syncing.body": "Envoi des modifications de cet appareil.",
  "settings.sync.state.synced.title": "À jour",
  "settings.sync.state.syncedAt.title": "À jour · synchronisé {time}",
  "settings.sync.state.synced.body":
    "Vos paramètres, les panneaux mémorisés et les modes d'outil sont identiques sur tous les appareils où votre compte est connecté.",
  "settings.sync.state.error.title": "Impossible de joindre le serveur",
  "settings.sync.state.error.body":
    "Rien n'est perdu. Vos paramètres sont enregistrés sur cet appareil, tout comme la liste des modifications à envoyer. Les tentatives vont continuer.",
  "settings.sync.state.refused.title": "Le serveur a refusé une modification",
  "settings.sync.state.refused.body":
    "Rien n'est perdu. Vos paramètres sont enregistrés sur cet appareil. Cette modification ne sera pas renvoyée en boucle : la prochaine tentative aura lieu quand vous changerez autre chose.",
  "settings.sync.lastMatched.now": "Dernière synchro à l'instant.",
  "settings.sync.lastMatched.minutes": "Dernière synchro il y a {minutes} min.",
  "settings.sync.lastMatched.hours": "Dernière synchro il y a {hours} h.",
  "settings.sync.lastMatched.days": "Dernière synchro il y a {days} j.",

  // Sync: the buttons that send this device's settings, and forget the account's copy.
  "settings.sync.send.title": "Votre compte est vide",
  "settings.sync.send.body":
    "Rien n'est envoyé tant que vous ne changez pas un paramètre. Envoyez ce que cet appareil a maintenant, et vos autres appareils connectés le reprendront.",
  "settings.sync.send.standby":
    "C'est un autre onglet Image Horse de cet appareil qui synchronise : un envoi depuis celui-ci serait sans effet. « Utiliser ici » confie la synchro à cet onglet et met l'autre en pause.",
  "settings.sync.send.action": "Envoyer les paramètres actuels",
  "settings.sync.send.busy": "Envoi…",
  "settings.sync.send.here": "Utiliser ici",
  "settings.sync.forget.title": "Oublier la copie synchronisée",
  "settings.sync.forget.body":
    "Supprime les paramètres stockés dans votre compte. Chaque appareil garde les siens, et rien n'est renvoyé tant que vous ne changez pas un élément synchronisé (un paramètre, le panneau ouvert, un mode d'outil ou la liste récente de la palette de commandes) ou que vous ne cliquez pas sur « Envoyer les paramètres actuels » sur un appareil connecté.",
  "settings.sync.forget.busy": "Suppression…",

  // The phone's Settings sheet.
  "settings.mobile.body":
    "Le thème et les animations, les infos de prise de vue des photos enregistrées, et la synchronisation de cet appareil avec votre compte.",
  "settings.mobile.sync.on": "La synchro est activée sur cet appareil.",
  "settings.mobile.sync.off": "La synchro est désactivée sur cet appareil.",
  "settings.billing.signupOff": "Les abonnements Pro ne sont pas encore ouverts.",
} as const satisfies Overlay<typeof source>;
