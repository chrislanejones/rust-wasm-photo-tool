import type { Overlay } from "../../t";
import type { account as source } from "../en-US/account";

// Settings, the account and data panes: Shared, Export, Plugins, Connections, Beta, Feature flags, Current Image, Storage, AI Usage, Super User.

export const account = {
  // Plugins and Beta: the same pair of buttons.
  "account.switch.on": "Oui",
  "account.switch.off": "Non",

  // Shared: the pane.
  "account.shared.title": "Partages",
  "account.shared.body":
    "Tous les liens de partage que vous avez créés, et le nombre d'ouvertures de chacun. Un lien peut s'arrêter tout seul après un certain nombre de vues ou à une date donnée. L'arrêter conserve l'image : vous pouvez le réactiver. Le supprimer, non.",
  "account.shared.connecting": "Connexion à votre compte…",
  "account.shared.signIn": "Connectez-vous pour voir vos liens de partage.",
  "account.shared.loading": "Chargement de vos liens de partage",
  "account.shared.empty": "Aucun lien de partage. Exporter › Créer un lien en crée un et le copie.",
  "account.shared.total.links": { one: "{shown} lien", many: "{shown} de liens", other: "{shown} liens" },
  "account.shared.total.views": {
    one: "{shown} vue au total",
    many: "{shown} de vues au total",
    other: "{shown} vues au total",
  },
  "account.shared.total.mostOpened": "le plus ouvert : {name}",
  "account.shared.untitled": "Sans titre",

  // Shared: one link.
  "account.shared.status.live": "Actif",
  "account.shared.status.paused": "En pause",
  "account.shared.status.views": "Limite de vues atteinte",
  "account.shared.status.expired": "Expiré",
  "account.shared.link.noPreview": "Aperçu indisponible",
  "account.shared.link.noPreviewHint": "Aperçu indisponible. Ouvrez le lien partagé pour essayer d'afficher l'image.",
  "account.shared.link.views": {
    one: "<b>{shown}</b> vue",
    many: "<b>{shown}</b> de vues",
    other: "<b>{shown}</b> vues",
  },
  "account.shared.link.viewsOfMax": "<b>{shown}</b> sur {max} vues",
  "account.shared.link.openedNow": "ouvert à l'instant",
  "account.shared.link.openedMinutes": "ouvert il y a {minutes} min",
  "account.shared.link.openedHours": "ouvert il y a {hours} h",
  "account.shared.link.openedDays": "ouvert il y a {days} j",
  "account.shared.link.expired": "expiré le {date}",
  "account.shared.link.stops": "s'arrête le {date}",
  "account.shared.link.made": "créé le {date}",
  "account.shared.link.copy": "Copier le lien vers {name}",
  "account.shared.link.resume": "Réactiver {name}",
  "account.shared.link.pause": "Mettre {name} en pause",
  "account.shared.link.limits": "Limites pour {name}",
  "account.shared.link.delete": "Supprimer {name}",
  "account.shared.toast.copied": "Lien de partage copié dans le presse-papiers",
  "account.shared.toast.resumed": "Le lien est de nouveau actif",
  "account.shared.toast.paused": "Lien mis en pause",
  "account.shared.toast.limitsSaved": "Limites enregistrées",
  "account.shared.toast.trashed": "Placé dans la corbeille",
  "account.shared.toast.deleted": "Lien de partage supprimé",

  // Shared: a link's limits.
  "account.shared.limits.views": "Nombre de vues maximal",
  "account.shared.limits.none": "Sans limite",
  "account.shared.limits.date": "Arrêter le",
  "account.shared.limits.save": "Enregistrer les limites",
  "account.shared.limits.saving": "Enregistrement…",
  "account.shared.limits.invalid": "La limite de vues doit être un nombre entier, 1 ou plus.",
  "account.shared.limits.hint":
    "Le lien se met en pause dès qu'une des limites est atteinte. Augmentez-la et il fonctionne à nouveau.",

  // Shared: deleting a link.
  "account.shared.confirm.cancel": "Annuler",
  "account.shared.confirm.trashTitle": "Placer ce lien de partage dans la corbeille ?",
  "account.shared.confirm.trashBody":
    "Le lien cesse aussitôt de fonctionner pour tout le monde. Vous pouvez le restaurer depuis la corbeille ci-dessous jusqu'à sa suppression définitive ; d'ici là, il compte toujours dans votre stockage. Votre propre copie dans l'éditeur n'est pas touchée.",
  "account.shared.confirm.trash": "Placer dans la corbeille",
  "account.shared.confirm.deleteTitle": "Supprimer ce lien de partage ?",
  "account.shared.confirm.deleteBody":
    "Le lien cesse de fonctionner pour tout le monde et l'image partagée est supprimée. Votre propre copie dans l'éditeur n'est pas touchée. Cette action est irréversible.",
  "account.shared.confirm.delete": "Supprimer",

  // Shared: the trash under the list.
  "account.shared.trash.restored": "Lien de partage restauré",
  "account.shared.trash.emptied": "Corbeille vidée",

  // Import / Export: words several formats share.
  "account.export.importing": "Import…",
  "account.export.exporting": "Export…",
  "account.export.importFormat": "Importer un {extension}",
  "account.export.exportFormat": "Exporter en {extension}",
  "account.export.retry": "Réessayer",

  // Import / Export: the .ihorse project.
  "account.export.project.title": "Projet Image Horse (.ihorse)",
  "account.export.project.body":
    "Enregistrez vos calques, masques, textes et formes pour continuer sur un autre appareil. Les calques masqués et ce que cache un masque sont enregistrés aussi : toute personne qui reçoit le fichier peut les voir.",
  "account.export.project.save": "Enregistrer le projet",
  "account.export.project.saving": "Enregistrement…",
  "account.export.project.open": "Ouvrir un projet",
  "account.export.project.opening": "Ouverture…",
  "account.export.project.sample": "Découvrir un exemple de projet",
  "account.export.project.sampleLoading": "Chargement…",
  "account.export.project.sampleFailed": "Impossible de charger l'exemple de projet.",
  "account.export.project.opened": {
    one: "Ouvert comme nouvelle photo · {count} calque",
    other: "Ouvert comme nouvelle photo · {count} calques",
  },
  "account.export.project.failed": "Impossible d'ouvrir ce projet. {reason}",
  "account.export.project.failedBusy":
    "Impossible d'ouvrir ce projet. Une autre photo était en cours de chargement.",
  "account.export.project.timedOut":
    "L'ouverture a pris trop de temps. Elle peut encore se terminer en arrière-plan.",

  // Import / Export: OpenRaster.
  "account.export.import.title": "Importer",
  "account.export.import.body":
    "Ouvrez un projet OpenRaster (.ora) comme nouvelle photo, avec tous ses calques. La photo actuellement ouverte n'est pas touchée.",
  "account.export.import.done": {
    one: "Importé comme nouvelle photo · {count} calque",
    other: "Importé comme nouvelle photo · {count} calques",
  },
  "account.export.import.failed": "Impossible d'importer ce fichier .ora. {reason}",
  "account.export.import.failedBusy":
    "Impossible d'importer ce fichier .ora. Une autre photo était en cours de chargement.",
  "account.export.import.timedOut":
    "L'import a pris trop de temps. Il peut encore se terminer en arrière-plan.",
  "account.export.export.title": "Exporter",
  "account.export.export.body":
    "Exportez le projet complet, chaque calque avec son masque et sa superposition de couleur, en OpenRaster (.ora), un format ouvert à calques lu par Krita, GIMP et d'autres éditeurs. Le texte et les formes deviennent des pixels dans le fichier et restent modifiables ici.",

  // Import / Export: Photoshop.
  "account.export.psd.body":
    "Ouvrez un PSD comme nouvelle photo avec ses calques, ou exportez tous les calques en PSD. À l'import, les groupes, masques et modes de fusion sont aplatis en calques simples ; à l'export, le texte et les formes deviennent des pixels.",
  "account.export.psd.file": "Importer un fichier .psd",

  // Import / Export: formats that plugins add.
  "account.export.more.title": "Autres formats",
  "account.export.more.body":
    "Les autres formats à calques s'ajoutent par des plugins. Ajoutez-en un dans Paramètres → Plugins et ses boutons d'import et d'export apparaîtront ici.",
  "account.export.more.open": "Ouvrir Plugins",
  "account.export.plugin.title": "{format} (plugin {plugin})",
  "account.export.plugin.body":
    "{description} Ouvrez-en un comme nouvelle photo avec ses calques, ou exportez le projet complet, avec tous ses calques, en {extension}.",
  "account.export.plugin.imported": "Fichier {extension} importé comme nouvelle photo",
  "account.export.plugin.restored": { one: "{count} calque restauré.", other: "{count} calques restaurés." },
  "account.export.plugin.failed": "Impossible d'importer ce fichier {extension}.",

  // Plugins: the pane.
  "account.plugins.title": "Plugins",
  "account.plugins.body":
    "Des fonctions supplémentaires qui viennent de l'extérieur d'Image Horse et restent désactivées tant que vous ne les activez pas. Un plugin est gardé sur cet appareil seulement, n'est jamais envoyé ailleurs et n'est jamais téléchargé sans que vous l'ajoutiez. Vos pixels ne quittent toujours pas le navigateur.",
  "account.plugins.allow.title": "Autoriser les plugins",
  "account.plugins.allow.body":
    "Le réglage principal. Sur Non, aucun plugin n'est actif, quel que soit son propre réglage, et rien de ce qu'il ajoute n'apparaît.",

  // Plugins: adding one.
  "account.plugins.add.title": "Ajouter un plugin",
  "account.plugins.add.body":
    "Un plugin est un fichier JavaScript issu de son propre projet, par exemple le plugin PSD pour Photoshop. Téléchargez ce fichier et ajoutez-le ici, ou collez son lien. Il est gardé dans ce navigateur et s'exécute avec les mêmes accès que l'application : n'ajoutez que des plugins de confiance.",
  "account.plugins.add.file": "Ajouter un fichier",
  "account.plugins.add.adding": "Ajout…",
  "account.plugins.add.fileInput": "Fichier du plugin",
  "account.plugins.add.linkLabel": "Ou ajouter depuis un lien",
  "account.plugins.add.link": "Ajouter le lien",
  "account.plugins.add.done": "{name} v{version} ajouté",
  "account.plugins.add.doneBody":
    "Formats ajoutés : {formats}. Si « Autoriser les plugins » est sur Non ci-dessus, passez-le à Oui.",
  "account.plugins.add.tooLarge": "Ce fichier est trop volumineux pour être un plugin (plus de 4 Mo).",
  "account.plugins.add.failed": "Impossible d'ajouter ce plugin.",

  // Plugins: the ones on this device.
  "account.plugins.yours.title": "Vos plugins",
  "account.plugins.yours.empty":
    "Rien pour l'instant. Les plugins que vous ajoutez apparaissent ici, chacun avec son propre réglage.",
  "account.plugins.yours.allowed":
    "Un plugin de format ajoute son type de fichier à la fenêtre d'export et à Paramètres → Import / Export.",
  "account.plugins.yours.blocked": "Passez « Autoriser les plugins » à Oui ci-dessus pour les utiliser.",
  "account.plugins.row.format": "Importer et exporter en {extension}",
  "account.plugins.row.adds": "Ajoute : {formats}",
  "account.plugins.row.fromLink": "ajouté depuis <url>{url}</url>",
  "account.plugins.row.fromFile": "ajouté depuis un fichier",
  "account.plugins.row.homepage": "site du projet",
  "account.plugins.row.remove": "Retirer",
  "account.plugins.row.removeNamed": "Retirer {name}",
  "account.plugins.row.removed": "{name} retiré",
  "account.plugins.row.removeFailed": "Impossible de retirer ce plugin.",
  "account.plugins.note":
    "Retirer un plugin supprime son fichier de ce navigateur. Ajouter un fichier plus récent avec le même identifiant de plugin remplace l'ancien. Pour savoir comment écrire un plugin, voir docs/08-Plugins.md.",

  // Connections: signing in.
  "account.connections.checking": "Vérification de la connexion…",
  "account.connections.signIn": "Se connecter pour relier une appli d'IA",

  // Connections: the switch.
  "account.connections.title": "Relier une appli d'IA · Beta",
  "account.connections.body": "Laissez Claude, Cursor et d'autres applis d'IA utiliser votre compte Image Horse.",
  "account.connections.switch.label": "Laisser les applis d'IA utiliser mon compte",
  "account.connections.switch.offline":
    "Ce navigateur est sur « Tout dans votre navigateur ». Activez d'abord les fonctions en ligne dans Sécurité.",
  "account.connections.switch.wentOff":
    "Cette option s'est désactivée quand un appareil est passé à « Tout dans votre navigateur ».",
  "account.connections.switch.hint":
    "La désactiver coupe l'accès immédiatement, même si une appli détient encore un jeton.",
  "account.connections.switch.otherDevices":
    "Passer un appareil à « Tout dans votre navigateur » désactive aussi cette option, à condition qu'il ait du réseau à ce moment-là.",
  "account.connections.switch.failed": "Impossible de modifier cette option. Veuillez réessayer.",

  // Connections: the address and what it allows.
  "account.connections.url.title": "URL de connexion",
  "account.connections.url.copy": "Copier l'URL",
  "account.connections.url.copied": "URL copiée",
  "account.connections.url.none": "Pas encore activé.",
  "account.connections.url.claude":
    "Claude : ajoutez un connecteur personnalisé avec cette URL, puis connectez-vous.",
  "account.connections.url.cursor":
    "Cursor : ajoutez un serveur MCP distant avec cette URL dans Tools & MCP, puis connectez-vous.",
  "account.connections.copyFailed": "Impossible de copier. Sélectionnez le texte et copiez-le.",
  "account.connections.can.title": "Ce qu'une appli d'IA peut faire",
  "account.connections.can.body":
    "Voir votre utilisation, vos partages, votre palette, vos styles de texte récents, vos recettes d'export, le total de vos sauvegardes et votre boîte de réception (Transférer). Gérer vos partages et votre palette, enregistrer des recettes et envoyer une image dans votre boîte de réception. Supprimer un partage le place dans la corbeille.",
  "account.connections.can.limits":
    "Les photos de votre galerie restent dans votre navigateur. Les applis d'IA ne peuvent ni les ouvrir, ni lancer de tâches d'IA, ni modifier la facturation, ni supprimer des sauvegardes, ni accéder au compte de quelqu'un d'autre.",
  "account.connections.prompts.title": "À essayer une fois la connexion établie",
  "account.connections.prompts.account": "Qu'y a-t-il dans mon compte Image Horse ?",
  "account.connections.prompts.palette": "Ajoute #1f6feb à ma palette",
  "account.connections.prompts.send": "Envoie cette image à Image Horse",
  "account.connections.prompts.copy": "Copier la demande",
  "account.connections.prompts.copied": "Demande copiée",

  // Connections: recent activity.
  "account.connections.activity.title": "Activité récente",
  "account.connections.activity.loading": "Chargement de l'activité…",
  "account.connections.activity.empty": "Aucune appli d'IA n'a encore utilisé votre compte.",
  "account.connections.activity.app": "Appli",
  "account.connections.activity.tool": "Outil",
  "account.connections.activity.time": "Heure",
  "account.connections.activity.result": "Résultat",
  "account.connections.activity.ok": "OK",
  "account.connections.activity.error": "Erreur",

  // Beta.
  "account.beta.title": "Fonctions en Beta",
  "account.beta.body":
    "Des fonctions inachevées que vous pouvez activer sur cet appareil avant leur sortie pour tout le monde. Chacune reste désactivée tant que vous ne l'activez pas, et l'activer ne change rien pour les autres : ces choix sont gardés dans ce navigateur et ne sont jamais envoyés. Attendez-vous à des imperfections : une fonction en Beta peut changer ou disparaître d'une version à l'autre.",
  "account.beta.empty": "Rien en Beta pour le moment. Les prochaines fonctions apparaîtront ici.",
  "account.beta.reload": "Rechargez la page après ce changement : il est lu au démarrage de l'application.",
  "account.beta.invite.copy": "Copier le lien d'invitation",
  "account.beta.invite.copied": "Lien d'invitation copié",
  "account.beta.invite.toast": "Lien d'invitation copié — il active {feature}",
  "account.beta.voice.title": "Commandes vocales",
  "account.beta.voice.body":
    "Dites une commande en anglais, ou tapez-la. Activé par défaut ; le réglage, et l'endroit où votre parole est transformée en texte, sont dans Sécurité.",
  "account.beta.voice.open": "Ouvrir les réglages vocaux",
  "account.beta.note":
    "Un lien d'invitation active une fonction pour toute personne qui l'ouvre, sur l'appareil utilisé. Pour la désactiver, il suffit de choisir Non ci-dessus, ou d'ouvrir l'application avec <code>?beta=none</code>, qui les désactive toutes.",

  // Feature flags.
  "account.flags.column.flag": "Indicateur de fonctionnalité",
  "account.flags.column.change": "Modifier",
  "account.flags.on": "OUI",
  "account.flags.off": "NON",
  "account.flags.overridden": "FORCÉ",
  "account.flags.defaultOn": "OUI par défaut, « 0 » désactive",
  "account.flags.defaultOff": "NON par défaut, « 1 » active",
  "account.flags.unset": "non défini",
  "account.flags.stored": "enregistré : « {value} »",
  "account.flags.reset": "Rétablir la valeur par défaut",
  "account.flags.disable": "Désactiver",
  "account.flags.enable": "Activer",
  "account.flags.gpu.probing": "<b>WebGPU sur cette machine : </b>détection…",
  "account.flags.gpu.available":
    "<b>WebGPU sur cette machine : </b>disponible — {adapter} · texture max {texture} · workgroup X max {workgroup}",
  "account.flags.gpu.unavailable": "<b>WebGPU sur cette machine : </b>indisponible — {reason}",
  "account.flags.gpu.note":
    "Cela dépend du matériel, pas d'un réglage. L'indicateur ci-dessus décide seulement si l'application s'en sert.",
  "account.flags.someOverridden":
    "Un ou plusieurs indicateurs sont forcés pour ce profil de navigateur. Rechargez la page pour les appliquer ; ils restent en place jusqu'à leur réinitialisation.",
  "account.flags.allDefault": "Tous les indicateurs ont leur valeur par défaut.",
  "account.flags.reload":
    "Tout changement demande un rechargement : les indicateurs sont lus au chargement des modules, pas à chaque image affichée.",

  // Current Image: the hashes.
  "account.image.none": "Aucune image sélectionnée.",
  "account.image.copy": "Copier",
  "account.image.recompute": "Recalculer",
  "account.image.computing": "calcul…",
  "account.image.canvasHash.title": "SHA-256 du canevas actuel",
  "account.image.canvasHash.body": "empreinte des pixels actuels — change à chaque modification",
  "account.image.originalHash.title": "SHA-256 de l'original",
  "account.image.originalHash.body": "clé de contenu du fichier importé, intact (IndexedDB)",

  // Current Image: the file.
  "account.image.name": "Nom",
  "account.image.mimeType": "Type MIME",
  "account.image.photoKey": "Clé de la photo",
  "account.image.originalSize": "Taille d'origine",
  "account.image.currentSize": "Taille actuelle",
  "account.image.originalBytes": "Poids d'origine",
  "account.image.currentBytes": "Poids actuel",
  "account.image.canvasBytes": "Poids du canevas PNG",

  // Current Image: what the camera wrote.
  "account.image.exif.title": "Métadonnées de prise de vue (EXIF)",
  "account.image.exif.none": "Aucune métadonnée EXIF dans l'original.",
  "account.image.exif.noneInFormat":
    "Aucune métadonnée EXIF dans l'original (le format {mimeType} n'en contient pas).",
  "account.image.exif.camera": "Appareil",
  "account.image.exif.lens": "Objectif",
  "account.image.exif.taken": "Prise le",
  "account.image.exif.exposure": "Exposition",
  "account.image.exif.orientation": "Orientation",
  "account.image.exif.software": "Logiciel",
  "account.image.exif.noGps": "aucun",
  "account.image.exif.gpsWarning":
    "Le fichier contient le lieu de la prise de vue. Pour supprimer l'EXIF (ou seulement le GPS) à l'export, ouvrez Paramètres → Sécurité.",

  // Current Image: the edits.
  "account.image.undoSteps": "Étapes à annuler",
  "account.image.redoSteps": "Étapes à rétablir",
  "account.image.modified": "Modifiée",
  "account.image.modifiedYes": "oui — synchro en attente",
  "account.image.modifiedNo": "non",
  "account.image.archive":
    "L'archive complète des modifications (canevas, annulations et rétablissements, calques, superpositions) est envoyée dans le stockage Convex sous la clé de la photo ; les originaux y sont identifiés par leur SHA-256. L'empreinte du canevas ci-dessus est celle des pixels actuels de cette archive.",

  // Storage.
  "account.storage.title": "S3 / Hébergement d'images",
  "account.storage.body":
    "Choisissez où stocker vos originaux en pleine résolution. Réservé à Pro : avec le forfait gratuit et la démo, les originaux restent sur l'appareil.",
  "account.storage.loading": "Chargement de votre forfait…",
  "account.storage.signIn":
    "Connectez-vous avec un compte Pro pour relier un stockage en ligne à vos originaux.",
  "account.storage.pro.title": "Fonction Pro",
  "account.storage.pro.body":
    "Relier un stockage en ligne pour vos originaux en pleine résolution fait partie de Pro. Avec le forfait gratuit, vos modifications se synchronisent, mais les originaux restent sur votre appareil. Changez de forfait dans <b>Forfait et facturation</b> pour relier un service.",
  "account.storage.provider.s3": "Votre bucket AWS : vos données ne passent jamais par nos serveurs.",
  "account.storage.provider.uploadthing": "Hébergement géré : rien à configurer, 5 Go inclus.",
  "account.storage.provider.r2": "Stockage compatible S3, sans frais de sortie.",
  "account.storage.connect": "Relier",
  "account.storage.comingSoon": "Bientôt disponible",
  "account.storage.note":
    "Les connexions arrivent bientôt. Quand l'envoi des fichiers sera prêt, relier un service ici y stockera chaque original que vous importez.",

  // AI Usage.
  "account.usage.title": "Utilisation de l'IA",
  "account.usage.body":
    "Les tâches confiées à Replicate : suppression d'arrière-plan, suppression d'objets et lecture du texte d'une image. Tout le reste de l'éditeur tourne sur votre appareil et n'est jamais compté ici.",
  "account.usage.loading": "Chargement de votre utilisation…",
  "account.usage.signIn":
    "Connectez-vous pour voir votre utilisation. Les tâches d'IA demandent un compte, car elles tournent sur des machines externes et chacune a un coût ; tous les autres outils fonctionnent sans connexion.",
  "account.usage.notIncluded":
    "Votre forfait ne comprend pas les tâches d'IA. Le forfait supérieur ajoute la suppression d'arrière-plan, la suppression d'objets et l'extraction de texte.",
  "account.usage.limits.title": "Limites d'utilisation",
  "account.usage.limits.info":
    "Deux périodes : une limite par jour, pour qu'une seule journée ne vide pas le mois, et une limite par mois, qui borne le coût du forfait.",
  "account.usage.limits.note": "La première limite atteinte est celle qui s'applique.",
  "account.usage.today": "Aujourd'hui",
  "account.usage.month": "Ce mois-ci",
  // {time} is one of the four under it.
  "account.usage.resets": "remise à zéro dans {time}",
  "account.usage.spent": "Limite atteinte. Nouvelles tâches possibles dans {time}.",
  "account.usage.time.underMinute": "moins d'une minute",
  "account.usage.time.minutes": "{minutes} min",
  "account.usage.time.hours": "{hours} h {minutes} min",
  "account.usage.time.days": "{days} j {hours} h",

  // Super User.
  "account.superUser.title": "Super utilisateur",
  "account.superUser.body":
    "Voyez l'application avec un autre type de compte. Cela change ce que VOUS voyez, sur cet appareil, et rien d'autre : votre compte, vos fichiers et ce que le serveur autorise restent tels quels. Utilisez <b>Appliquer</b> en bas de la fenêtre pour changer le vrai niveau de votre compte, ou <b>Réinitialiser les paramètres</b> pour arrêter l'aperçu.",
  "account.superUser.tier.demo": "Sans compte",
  "account.superUser.tier.loggedIn": "Connecté",
  "account.superUser.tier.paid": "Payant",
  "account.superUser.why":
    "Vous pouvez descendre de niveau, jamais monter : un aperçu auquel vous n'avez pas droit montrerait des boutons que le serveur refuse.",
  "account.superUser.gets.gallery": "Galerie / session",
  "account.superUser.gets.images": { one: "{count} image", other: "{count} images" },
  "account.superUser.gets.storage": "Stockage de fichiers",
  "account.superUser.gets.layers": "Calques / image",
  "account.superUser.gets.ai": "IA Replicate",
  "account.superUser.gets.yes": "oui",
  "account.superUser.testUsername": "Identifiant de test",
  "account.superUser.testPassword": "Mot de passe de test",

  // Shared: the trash view itself.
  "account.trash.title": "Corbeille",
  "account.trash.empty": "Vider la corbeille",
  "account.trash.none": "La corbeille est vide.",
  "account.trash.list": "Éléments dans la corbeille",
  "account.trash.restore": "Restaurer",
  "account.trash.restoreItem": "Restaurer {name}",
  "account.trash.delete": "Supprimer maintenant",
  "account.trash.deleteItem": "Supprimer {name} maintenant",
  "account.trash.confirm.title": "Vider la corbeille ?",
  "account.trash.confirm.body": {
    one: "{count} élément ({size}) sera supprimé définitivement. Cette action est irréversible.",
    other: "{count} éléments ({size}) seront supprimés définitivement. Cette action est irréversible.",
  },
} as const satisfies Overlay<typeof source>;
