import type { Complete } from "../words";
import type { architecture } from "../en-US/architecture";

export default {
  // The opening.
  "eyebrow": "Architecture · à la {version}, {date}",
  "title": "Une moitié est l’éditeur. L’autre est facultative.",
  "lede":
    "Tout ce qui se trouve dans le cadre plein tourne dans votre onglet. Retirez entièrement le cadre en pointillés : ce qui reste est toujours un éditeur d’images complet. Ce n’est pas un mode de secours, c’est l’éditeur gratuit que tout le monde reçoit.",

  // The tier filter. The notes are factual claims: see NOTES in Architecture.tsx.
  "filter.label": "Afficher l’architecture pour un type d’utilisateur",
  "filter.all": "Architecture complète",
  "filter.all.sub": "tous les plans",
  "filter.demo": "Non connecté",
  "filter.demo.sub": "navigateur seul",
  "filter.free": "Connecté",
  "filter.free.sub": "+ synchro et partage",
  "filter.pro": "Payant",
  "filter.pro.sub": "+ passes d’IA",
  "note.all": "Tout, y compris les parties qui ne sont pas encore construites.",
  "note.demo":
    "Pas de compte, et aucune photo ne part jamais vers un serveur : chaque retouche se fait sur votre machine. Le SDK de Clerk appelle quand même ses propres serveurs au chargement, ce n’est donc pas une page sans réseau. Le plan en pointillés reste fermé, à une Beta près : Associer un téléphone demande au serveur de présenter votre téléphone à ce navigateur, puis les photos passent directement de l’un à l’autre. Les commandes vocales (Beta) vont au service vocal de votre propre navigateur, pas chez nous, et ne transportent jamais de photo. C’est l’éditeur que tout le monde reçoit, et c’est l’éditeur entier.",
  "note.free":
    "Se connecter ajoute la synchronisation, l’historique et les liens de partage et, en Beta, une corbeille pour ces liens et l’envoi de photos depuis votre téléphone. Le proxy d’IA reste éteint : à ce niveau, rien n’est envoyé à Replicate.",
  "note.pro":
    "Tout ce qui est disponible aujourd’hui. Payant est le seul droit d’accès avec lequel une de vos photos atteint un serveur d’inférence. Un administrateur a droit à tout cela par son rôle, pas par un achat.",

  "take.mermaid": "Télécharger la source .mermaid",
  "take.pdf": "Le télécharger en PDF",
  "take.doc": "Lire le document d’architecture complet",
  "take.foot": "flowchart TB · le sous-graphe en pointillés est le plan que vous pouvez couper · le PDF tient en une page",

  // The figures and the strip along the foot of a sheet.
  "fig.head": "Fig. {number} · {title}",
  "fig.map": "Carte du système",
  "fig.parts": "Liste des pièces",
  "fig.signal": "Trajet du signal",
  "fig.database": "Base de données",
  "strip.fig": "Fig.",
  "strip.fig.value": "{number} sur {total}",
  "strip.title": "Titre",
  "strip.solid": "Trait plein",
  "strip.solid.value": "Tourne dans votre onglet",
  "strip.dashed": "Pointillés",
  "strip.dashed.value": "Un serveur, facultatif",
  "strip.rev": "Rév.",
  "strip.pipeline": "Chaîne du journal d’opérations",
  "strip.calls": "Appels au serveur",
  "strip.calls.value": "Aucun",
  "strip.since": "Actif depuis",

  // Fig. 1, the browser.
  "browser.tab": "Navigateur <span>aucun serveur sur le trajet des retouches · un seul moteur de {size} Ko</span>",
  "ui.title": "Plan d’interface",
  "ui.shell": "AppShell : composition et mise en page seulement",
  "ui.registry": "Registre des outils : {count} modules enregistrés ; le routage est encore câblé à la main dans AppShell",
  "ui.hooks": "Hooks de session : image · sélection · canevas · masque · redimensionner et compresser · formes",
  "ui.stores": "{count} stores Zustand : {names}",
  "store.ui": "interface",
  "store.view": "vue",
  "store.tool": "outil",
  "store.gallery": "galerie",
  "store.annotation": "annotation",
  "store.guides": "repères",
  "store.perspective": "perspective",
  "store.textBox": "zone de texte",
  "store.cornerFocus": "coin actif",
  "store.exportLimit": "limite d’export",
  "store.batchCrop": "recadrage par lot",
  "store.batchGroup": "groupe du lot",
  "store.batchRedact": "caviardage par lot",
  "store.batchResize": "taille par lot",
  "store.batchStrip": "suppression des infos par lot",
  "store.batchView": "vue du lot",
  "store.branches": "branches de l’historique",
  "store.undo": "historique d’annulation",
  "store.look": "style",
  "store.compare": "comparaison de captures",
  "store.svg": "source SVG",
  "store.zip": "recettes ZIP",
  "compute.title": "Plan de calcul",
  "compute.sub": "là où l’on touche aux pixels",
  "compute.engine":
    "<b>Worker du moteur</b> : le moteur et le canevas vivent tous deux ici, hors du fil principal. Blocage du fil principal par opération lourde : 129–137 ms → 0.",
  "compute.wasm": "<b>Moteur WASM, stamp_tool</b> : noyaux, TileBuffer, OpLog, PatchMatch",
  "compute.describer":
    "<b>Descripteur local</b> : nomme une photo d’après ce qu’elle contient, dans le moteur. Pas de compte, pas de coût par image.",
  "compute.codec": "Worker des codecs : encodage WebP/JPEG · vignettes de la galerie",
  "compute.fonts": "Polices : trois familles servies en fichiers statiques, enregistrées dans le moteur à l’exécution",
  "compute.rayon": "groupe de workers rayon : essayé puis abandonné, 8–31× plus lent que le noyau à un seul fil",
  "compute.webgpu":
    "Backend WebGPU : le flou de l’image entière, derrière un interrupteur Beta, avec retour au CPU au moindre échec",
  "persist.title": "Plan de persistance",
  "persist.originals": "originals : adressés par leur contenu (SHA-256), immuables",
  "persist.opLogs": "opLogs + keyframes : le format des opérations en est à la v{version}",
  "persist.manifest": "manifeste de la galerie",
  "persist.cache": "renderCache : jetable",
  "browser.foot":
    "S’y ajoutent localStorage pour les préférences légères et une couche de synchronisation au-dessus des deux : un BroadcastChannel garde au même point tous les onglets de cet appareil et, seulement si vous êtes connecté, Convex porte les trois mêmes documents sur vos autres appareils. Vos photos n’en font pas partie.",
  "cut": "coupez ici : l’éditeur marche toujours",

  // Fig. 1, the network.
  "network.tab": "Réseau <span>facultatif, ne fait qu’ajouter · le seul endroit où une de vos photos peut voyager</span>",
  "part.clerk.sub": "identité",
  "part.convex.sub": "paramètres d’un appareil à l’autre · droits d’accès · galerie",
  "part.proxy.title": "Proxy d’IA → Replicate",
  "part.proxy.sub": "le serveur détient la clé du fournisseur",
  "part.share.title": "Diffusion des partages",
  "part.share.sub": "ShareViewer · nombre de vues, date et heure seulement",
  "part.inbox.title": "Boîte de réception Transférer",
  "part.inbox.sub": "Beta · téléphone → votre ordinateur · réservée à son propriétaire",
  "part.pair.title": "Associer un téléphone",
  "part.pair.sub": "Beta · le serveur présente les deux appareils · les photos passent de l’un à l’autre par WebRTC",
  "part.speech.title": "Service vocal du navigateur",
  "part.speech.sub":
    "Beta · Commandes vocales · une phrase d’audio à Google, Microsoft ou Apple · jamais une photo, jamais notre serveur",

  // Fig. 2, the parts.
  "parts.heading": "Ce que contient chaque plan",
  "parts.deck":
    "Trois mots, distincts depuis la v8.90 : un <b>niveau</b> est ce qu’un compte a payé, un <b>rôle</b> est ce qu’on confie à une personne, et un <b>droit d’accès</b> est ce que cette session peut utiliser. Le serveur décide des trois.",
  "parts.count": { one: "A{group} · {count} pièce", other: "A{group} · {count} pièces" },
  "parts.soon": "bientôt",
  "parts.foot":
    "Ici, la connexion par Clerk n’est pas un webhook. Le client appelle <code>users.upsert</code> une fois que le pont d’authentification de Convex est prêt, et c’est cela qui crée vraiment la ligne <code>users</code>. Qui est administrateur se lit dans <code>ADMIN_EMAILS</code> sur le déploiement, jamais dans le navigateur.",

  "group.client": "Couche client",
  "group.client.sub": "tourne entièrement dans le navigateur",
  "part.react.title": "App React",
  "part.react.sub": "Vite + React 19 · SPA statique sur Vercel",
  "part.canvas.title": "Moteur du canevas",
  "part.canvas.sub": "Worker du moteur · transfert sans copie vers un OffscreenCanvas",
  "part.state.title": "État Zustand",
  "part.state.sub": "{stores} stores · sélecteurs atomiques · préférences conservées dans IndexedDB",

  "group.wasm": "Couche de traitement WASM",
  "group.wasm.sub": "Rust côté client, un seul binaire",
  "part.core.sub": "ImageBuffer · pile de calques · composition / masque",
  "part.paint.sub": "Pinceau / gomme / masque · flouter / pixelliser / caviarder",
  "part.annotations.sub": "Texte et formes modifiables par-dessus · sélection à la baguette magique, par contours et au lasso",
  "part.stamp.sub": "Pinceau de duplication · retourner / pivoter / redimensionner / recadrer",
  "part.filters.sub": "Luminosité · contraste · saturation · ombres / hautes lumières · netteté · flou gaussien",
  "part.levels.sub":
    "Noirs / blancs / tons moyens · un préréglage est une pile de filtres · Réglages calculés depuis une copie intacte · un seul emplacement d’aperçu partagé",
  "part.perspective.sub":
    "Déformation par quatre coins d’un calque entier : pixels, texte et formes en une étape, texte toujours modifiable · homographie résolue en Rust",
  "part.drawing.sub": "Flèches / formes / bézier · 3 polices, enregistrées à l’exécution, pixellisées en Rust",
  "part.describe.sub": "Description locale des images : nomme une photo d’après son contenu, sans compte",
  "part.diff.sub":
    "Compare deux photos pixel par pixel · empreintes des photos similaires dans les 8 orientations pour Trouver les doublons · Copier le style lu dans le journal d’opérations · Tons automatiques d’après l’histogramme",
  "part.codec.sub": "Encodage PNG (Rust) · PNG à palette · instantanés d’annulation · journal d’opérations au format v{opFormat}",
  "part.exif.sub": "Infos de prise de vue lues, gardées ou supprimées · vérifié octet par octet avec la version JavaScript · Beta",
  "part.ops.sub": "Journal d’opérations · tampon de tuiles · remplissage de la Gomme magique",
  "part.simd.sub": "Noyaux v128/f32x4 · repli scalaire",

  "group.identity": "Identité et droits d’accès",
  "group.identity.sub": "Clerk décide qui ; le serveur décide quoi",
  "part.clerkAuth.sub": "fournisseur d’identité",
  "part.loggedOut.title": "Non connecté",
  "part.loggedOut.sub": "accès : none · anonyme · 12 photos",
  "part.loggedIn.title": "Connecté",
  "part.loggedIn.sub": "accès : free · 24 photos",
  "part.paid.title": "Payant",
  "part.paid.sub": "accès : paid · niveau pro ou team · Stripe",
  "part.admin.title": "Administrateur",
  "part.admin.sub": "un rôle, pas un niveau : a droit à paid, d’après ADMIN_EMAILS sur le serveur",

  "group.functions": "Fonctions Convex",
  "group.functions.sub": "connecté seulement, sauf pour l’association",
  "part.users.sub": "ligne du compte · me() avec niveau, rôle et droit d’accès",
  "part.entitlement.sub": "la seule échelle : none → free → paid · un aperçu ne peut que retirer",
  "part.photoEdits.sub": "enregistrer / getEdit",
  "part.ai.sub": "envoi à Replicate · 3 modèles de retouche, 6 modèles d’image",
  "part.aiJobs.sub": "état de la tâche (useQuery) · plafonds par jour et par mois",
  "part.aiJobFiles.sub": "les fichiers d’IA expirent 7 jours après la tâche · un essai à blanc tant que ce n’est pas activé",
  "part.shares.sub": "liens de partage publics · pause, plafond de vues, expiration",
  "part.trash.sub": "corbeille Beta des liens de partage · 7 jours en gratuit, 30 en payant · la purge est un essai à blanc tant qu’elle n’est pas activée",
  "part.transfers.sub": "boîte de réception Beta téléphone → ordinateur · 50 photos, 50 Mo chacune",
  "part.pairSessions.sub": "association Beta · sans connexion, sans identifiant d’utilisateur · chaque ligne s’efface seule après 5 ou 30 minutes",
  "part.storageUsage.sub": "le total exact des octets stockés par chaque compte",
  "part.mcp.sub": "un point d’accès MCP pour les apps d’IA · désactivé par défaut, chaque route répond 404",
  "part.textHistory.sub": "textes récents",
  "part.sync.sub": "paramètres d’un appareil à l’autre · compare-and-set sur rev",
  "part.userColors.sub": "nuancier enregistré · 32 couleurs par utilisateur",
  "part.stripe.sub": "paiement / portail · état du forfait",
  "part.http.sub": "routeur de webhooks · Replicate + Stripe, vérifiés par HMAC",

  "group.storage": "Stockage",
  "part.indexedDb.sub": "Originaux · adressés par leur contenu en SHA-256 · votre machine",
  "part.fileStorage.sub": "Archives de retouches · partages · images d’IA · transferts du téléphone · un serveur",

  "group.ai": "IA",
  "group.ai.sub": "Replicate, payant seulement",
  "part.rembg.sub": "suppression de l’arrière-plan",
  "part.ocr.sub": "extraction du texte",
  "part.removeObject.sub": "suppression d’objets (avec masque, LaMa)",
  "part.create.title": "Créer une image IA",
  "part.upscale.sub": "agrandissement 4×",

  "group.events": "Gestionnaires d’événements",
  "group.events.sub": "webhooks",
  "part.stripeHook.title": "Webhook Stripe",
  "part.stripeHook.sub": "changements d’abonnement → subscriptions",
  "part.replicateHook.title": "Webhook Replicate",
  "part.replicateHook.sub": "IA terminée → état + nettoyage protégé des références",

  // Fig. 3, one edit through the op-log pipeline.
  "signal.heading": "Une retouche, du début à la fin.",
  "signal.deck":
    "Chaque étape ci-dessous se passe dans votre onglet. La chaîne du journal d’opérations est active depuis la v7.36, et aucune étape ne peut laisser l’éditeur en plan : quand le journal ne peut pas se porter garant de lui-même, l’ancienne annulation par instantanés prend la suite.",
  "step.draw.stage": "Plan d’interface",
  "step.draw.title": "Vous dessinez",
  "step.draw.text": "Le trait passe au worker du moteur, hors du fil principal.",
  "step.commit.stage": "Calcul",
  "step.commit.title": "Le moteur valide",
  "step.commit.text":
    "Rust peint dans un seul tampon partagé. C’est un seul binaire WASM : rien n’est copié d’un module à l’autre.",
  "step.record.stage": "Journal d’opérations",
  "step.record.title": "La retouche est consignée",
  "step.record.text":
    "Les opérations sur les pixels sont consignées aux points de validation. Le texte et les formes sont comparés quand l’image est recomposée.",
  "step.save.stage": "Persistance",
  "step.save.title": "Elle est enregistrée",
  "step.save.text":
    "Environ 2 secondes après chaque vidage : blocs d’opérations, keyframes PNG et manifeste, en une seule transaction Dexie.",
  "step.undo.stage": "Annulation",
  "step.undo.title": "Vous changez d’avis",
  "step.undo.text":
    "Le journal n’est rejoué que si le hachage de l’image lui correspond à l’octet près. Sinon, l’annulation par instantanés prend le relais : 50 étapes, 512 Mo.",

  "why.title": "Pourquoi c’est construit ainsi",
  "why.deck":
    "Plus de 110 comptes rendus de décision se trouvent dans <code>docs/adr</code>. Voici ceux qui façonnent les dessins de cette page.",
  "why.binary.q": "Pourquoi un seul binaire WASM ?",
  "why.binary.a":
    "Des modules séparés copieraient tout le tampon de pixels d’une mémoire à l’autre à chaque opération. Un seul binaire partage un seul tampon.",
  "why.codecs.q": "Pourquoi les codecs du navigateur pour JPEG, WebP et AVIF ?",
  "why.codecs.a":
    "Le navigateur a déjà des encodeurs accélérés par le matériel. Rust se charge du PNG, sans perte et nécessaire à un export exact au pixel près.",
  "why.undo.q": "Deux mécanismes d’annulation, un seul fait autorité",
  "why.undo.a":
    "Les instantanés sont la base et le repli. Le journal d’opérations est rejoué quand il peut prouver qu’il décrit encore le document.",
  "why.fallback.q": "Le worker des codecs a toujours un repli",
  "why.fallback.a":
    "L’encodage à l’export et les vignettes de la galerie tournent dans un worker. S’il ne démarre pas, tout revient au fil principal sans rien dire.",
  "why.plugin.q": "Un plugin est un fichier que vous ajoutez",
  "why.plugin.a":
    "Il reste désactivé jusqu’à ce que vous l’ajoutiez et l’activiez dans Paramètres › Plugins, et il est conservé dans ce navigateur.",
  "why.switches.q": "Les coupe-circuits restent",
  "why.switches.a":
    "Le vidage des tuiles, l’annulation par journal d’opérations et la persistance de ce journal peuvent chacun être coupés profil par profil, jusqu’à ce que le codec ait vraiment fait ses preuves en production.",
  "why.checks.q": "Les contrôles suivent le risque",
  "why.checks.a":
    "Un seul workflow de CI choisit une voie selon ce qui a changé : de L0, cosmétique, à L3, critique, pour l’annulation, la persistance et les formats enregistrés. Master et l’exécution de nuit sont toujours en L3.",
  "why.deploys.q": "Les déploiements se compilent à chaque push",
  "why.deploys.a":
    "L’éditeur et le site web sont deux projets Vercel distincts. La CI reproduit ces compilations pour qu’une erreur y échoue d’abord.",

  // Fig. 4, the database.
  "schema.heading": "Ce que garde le serveur, table par table.",
  "schema.deck":
    "Toutes les tables que l’app lit ou écrit, avec leurs champs et leurs index. Chaque ligne appartient à une ligne de <code>users</code>, sauf une association, qui n’appartient à personne et dure 35 minutes au plus. Les tables ne contiennent aucun pixel, seulement des renvois vers des fichiers stockés. Sans être connecté, rien de ce que vous retouchez n’est envoyé. Une fois connecté, avec les fonctions en ligne activées, on peut y trouver la dernière copie de chaque photo que vous retouchez, une image que vous partagez, une photo que vous envoyez depuis votre téléphone et les images d’une tâche d’IA. Se déconnecter ne les supprime pas.",
  "schema.relations": "Relations entre les entités",
  "badge.users": "synchronisée avec Clerk",
  "badge.shares": "lecture publique",
  "badge.shareViews": "nouvelle · horodatage seul",
  "badge.pairSessions": "Beta · sans utilisateur",
  "badge.mcpCalls": "désactivée par défaut",
  "table.more": { one: "+ {count} autre champ", other: "+ {count} autres champs" },
  "table.fewer": "Afficher moins",
  "table.noIndexes": "aucun",

  "coda.title": "Pourquoi le dessiner ainsi",
  "coda.lede":
    "Parce que la frontière est le produit. Un éditeur qui a besoin d’un serveur est un éditeur qu’on peut éteindre, brider ou utiliser en silence pour entraîner une IA. Le cadre en pointillés vous apporte la synchronisation, le partage et les passes d’IA, et c’est le seul endroit où une de vos photos peut voyager. Sans être connecté, aucune de vos photos n’atteint jamais un serveur.",
  "coda.source":
    "La carte ci-dessus est dessinée à la main d’après <code>system-architecture.mermaid</code>, l’organigramme fourni dans le dépôt. Prenez l’original dans l’encadré en haut de la page et affichez-le où vous voulez.",
} satisfies Complete<typeof architecture>;
