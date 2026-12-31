import PostAudio from "../../components/PostAudio";
import { external } from "../../config";
import { Link, editorUrl } from "../../i18n/Link";
import { Scene } from "../offline-by-construction.figures";
import { LookCode, SaveCode } from "../offline-by-construction.shared";
import { Figure, Out, Repo, Sources } from "../parts";

const ADR_049 = "docs/adr/049-the-service-worker-is-blocked-on-eviction-reach-not-the-precache.md";
const ADR_019 = "docs/adr/019-opt-in-precache-service-worker.md";
const ADR_061 = "docs/adr/061-sync-is-a-document-layer-and-the-archive-is-not-in-it.md";

const SCENE = {
  Network: "Réseau",
  "Convex · Clerk · Replicate · sample images": "Convex · Clerk · Replicate · images",
  "Browser tab": "Onglet du navigateur",
  "UI · engine worker · IndexedDB": "interface · moteur · IndexedDB",
  "Convex · sync": "Convex · synchronisation",
  "Clerk · sign-in": "Clerk · connexion",
  "Replicate · AI": "Replicate · IA",
  "ufs.sh · sample images": "ufs.sh · images d’exemple",
  "UI · pointer": "interface · pointeur",
  "engine · own wasm memory": "moteur · sa propre mémoire wasm",
  "IndexedDB · originals · op log · keyframes": "IndexedDB · originaux · op log",
  "sync · sign-in · AI over the wire": "synchro · connexion · IA par le câble",
  "offline — no wire needed here": "hors ligne : ici, pas besoin de câble",
  "held · replays on reconnect": "en attente · repart à la reconnexion",
  "Engine worker": "Worker du moteur",
  "engine · linear memory · live op log": "moteur · mémoire · op log en direct",
  "opLogs · chunks": "opLogs · blocs",
  "oplogManifests · counts · cursor": "oplogManifests · comptes · curseur",
  input: "saisie",
  "op log · 0 ops": "op log · 0 modif",
  "op log · {n} ops · cursor {n}": "op log · {n} modifs · curseur {n}",
  "op log · {n} ops · cursor {n} — restored": "op log · {n} modifs · curseur {n}, restauré",
  "tab closed — engine and memory gone": "onglet fermé : moteur et mémoire partis",
  "one readwrite transaction": "une seule transaction d’écriture",
  "oplog_restore() replays": "oplog_restore() rejoue tout",
  "1 · Every committed edit appends an op to the engine's log, in arrival order. It lives in the worker's own memory — nothing has touched disk yet.":
    "1 · Chaque modification validée s’inscrit au journal du moteur, dans l’ordre d’arrivée. Il vit dans la mémoire du worker : rien n’a encore touché le disque.",
  "2 · oplogPersistence.ts debounces ~2 s after the last change (or fires at 25 unpersisted ops), encodes outside the transaction, then commits op chunks, a PNG keyframe and the manifest in one Dexie transaction. No network anywhere in this path.":
    "2 · oplogPersistence.ts attend ~2 s après la dernière modification (ou se lance à 25 en attente), encode hors de la transaction, puis écrit les blocs, une image clé PNG et le manifeste en une seule transaction Dexie. Aucun réseau sur ce trajet.",
  "3 · The tab closes, the battery dies, the browser crashes. The worker and its memory are gone. The three stores are not — IndexedDB is on the device's disk.":
    "3 · L’onglet se ferme, la batterie lâche, le navigateur plante. Le worker et sa mémoire ont disparu. Pas les trois réserves : IndexedDB est sur le disque de l’appareil.",
  "4 · Next open: the base keyframe and the op frames come back out, oplog_restore() replays them and seeks the persisted cursor. Undo history included. The working copy is the fallback if anything fails validation.":
    "4 · À la réouverture, l’image clé et les modifications ressortent, oplog_restore() les rejoue et se place au curseur enregistré. Historique compris. Si quelque chose échoue au contrôle, la copie de travail prend le relais.",
  "Edits land in the worker's op log": "Les modifications arrivent dans l’op log du worker",
  "~2 s later: one transaction into IndexedDB": "~2 s plus tard : une transaction vers IndexedDB",
  "The tab closes": "L’onglet se ferme",
  "Restore replays the log": "La restauration rejoue le journal",
  "imagehorse.app origin · version.json": "origine imagehorse.app · version.json",
  Browser: "Navigateur",
  "the tab · Cache Storage: js · css · html · wasm · woff2": "Cache Storage : js · css · html · wasm · woff2",
  "origin · 9 hashed assets · ~3.6 MB": "origine · 9 fichiers hachés · ~3,6 Mo",
  "version.json · never precached · no-store": "version.json · jamais en cache · no-store",
  "the tab · index.html": "l’onglet · index.html",
  "stamp_tool.wasm · 817 KB": "stamp_tool.wasm · 817 Ko",
  "no network": "pas de réseau",
  "build hash → skew guard": "empreinte de version → garde de décalage",
  "1 · First visit. The shell, styles, fonts and the 817 KB engine come down from the origin — and the service worker's install step writes the same nine build-hashed files into Cache Storage.":
    "1 · Première visite. L’application, les styles, les polices et le moteur de 817 Ko descendent de l’origine, et l’installation du service worker écrit ces mêmes neuf fichiers dans Cache Storage.",
  "2 · Repeat load. Every precached asset is served from Cache Storage; the network is asked for exactly one thing, version.json, fetched no-store and never cached, so a stale shell can be caught by the skew guard.":
    "2 · Visite suivante. Tout sort de Cache Storage ; on ne demande au réseau qu’une chose, version.json, toujours en direct et jamais en cache, pour que la garde de décalage attrape une application périmée.",
  "3 · Offline. The origin is unreachable. The shell and engine load from cache; the editor boots to the same UI, minus the sign-in button. Sign-in, sync and sample images are the only absentees.":
    "3 · Hors ligne. L’origine est injoignable. L’application et le moteur viennent du cache ; l’éditeur démarre à l’identique, sans le bouton de connexion. Seuls manquent à l’appel la connexion, la synchronisation et les images d’exemple.",
  "First visit — everything from the network": "Première visite : tout vient du réseau",
  "Repeat load — shell and engine from Cache Storage": "Visite suivante : application et moteur depuis Cache Storage",
  "Offline — the tab boots anyway": "Hors ligne : l’onglet démarre quand même",
};

export default function OfflineByConstruction() {
  return (
    <>
      <p className="post__sourcenote">
        Décrit ce que contient la v8.85. Tout vient du dépôt&nbsp;: <Repo path="docs/02-Architecture.md">Architecture.md</Repo>, le code qui
        enregistre votre travail, et les registres de décisions qu’il cite.
      </p>
      <PostAudio src="/audio/offline-by-construction.mp3" minutes={12} />

      <p>
        Je retouchais une photo dans un hôtel où le Wi-Fi marchait mal. Pendant que je floutais une plaque d’immatriculation, la connexion s’est
        coupée. Avec beaucoup d’outils web, la page cesse alors de répondre, et on ne sait pas si ses dernières modifications sont perdues.
      </p>

      <p>
        Dans Image Horse, il ne s’est rien passé, parce que la retouche n’a jamais besoin d’internet. Le moteur qui traite les pixels tourne dans
        l’onglet du navigateur. Vos photos, et chaque modification, sont enregistrées dans le navigateur lui-même. Internet ne sert qu’à se connecter
        à son compte, à synchroniser dans le cloud et à utiliser les fonctions d’IA facultatives. Sans connexion, ces fonctions s’arrêtent et la photo
        reste là.
      </p>

      <p>
        C’est pourquoi «&nbsp;mode hors ligne&nbsp;» n’est pas un bon nom&nbsp;: il n’y a aucun mode à activer. L’éditeur fonctionne toujours de la
        même façon, avec ou sans internet.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>Pour retoucher une photo, internet n’est pas nécessaire.</p>
      </blockquote>

      <h2 id="wire">À quoi sert internet</h2>

      <p>
        Pour savoir ce qui a besoin d’une connexion et ce qui s’en passe, je l’ai mesuré. J’ai ouvert la vraie version de production en bloquant tous
        les serveurs extérieurs, et elle a affiché le même écran&nbsp;: <span className="fig">les 166 mêmes caractères de texte</span>, le canevas en
        place et huit boutons sur neuf. Celui qui manquait était la connexion (<Repo path={ADR_049}>ADR-049</Repo>).
      </p>

      <table className="spec">
        <caption className="spec__caption">L’onglet ouvert, le réseau coupé.</caption>
        <thead>
          <tr>
            <th scope="col">Continue de fonctionner</th>
            <th scope="col">S’arrête</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Le moteur&nbsp;: chaque outil, chaque filtre, chaque calque, annuler et rétablir</td>
            <td className="muted">Se connecter</td>
          </tr>
          <tr>
            <td>Ouvrir un fichier, coller, nouveau canevas, la galerie</td>
            <td className="muted">La synchronisation avec vos autres appareils</td>
          </tr>
          <tr>
            <td>Vos originaux, vos modifications et votre historique, enregistrés dans le navigateur, même après un rechargement</td>
            <td className="muted">Les tâches d’IA qui tournent sur un serveur (supprimer l’arrière-plan, restaurer)</td>
          </tr>
          <tr>
            <td>L’export&nbsp;: PNG, WebP, JPEG, et retirer le lieu d’une photo</td>
            <td className="muted">Les images d’exemple (elles sont sur <code>ufs.sh</code>)</td>
          </tr>
          <tr>
            <td>Le renommage par l’IA de l’appareil, une fois ses 21,8&nbsp;Mo chargés</td>
            <td className="muted">Google Fonts (la police du système est utilisée)</td>
          </tr>
        </tbody>
      </table>

      <p>
        La colonne de droite est courte parce que l’usage sans compte n’a jamais été une version inférieure. Le compte et la synchronisation sont
        facultatifs, même à la compilation. Sans aucune clé, tout tourne sur votre appareil, et la documentation dit que c’est <em>un usage pris en
        charge, pas un mode réduit</em>. Hors ligne, Image Horse est exactement cela, sans le bouton de connexion.
      </p>

      <Figure n={1} art={<Scene kind="cut" words={SCENE} />}>
        La connexion se coupe au milieu d’un trait. Les traits arrivent toujours au moteur, l’image à l’écran et les modifications au stockage du
        navigateur, car rien de tout cela ne quitte l’onglet. La synchronisation et la connexion au compte s’arrêtent. Quand le réseau revient, ce qui
        était en attente est envoyé.
      </Figure>

      <h2 id="in-the-tab">Le moteur est dans l’onglet</h2>

      <p>
        Depuis la <span className="fig">v8.32</span>, le moteur, <code>stamp_tool</code>, 814&nbsp;432 octets de Rust compilés en WebAssembly, tourne
        dans un Web Worker. Un onglet de navigateur fait normalement tout sur un seul fil&nbsp;: il répond à chaque clic, dessine chaque pixel et fait
        chaque calcul. Un Web Worker est un deuxième fil, qui fait le travail lourd pendant que le premier continue de répondre.{" "}
        <Link to="/blog/engine-in-a-worker">L’article précédent</Link> raconte comment le moteur y a été déplacé. Ce qui compte ici, c’est que le
        worker a sa propre mémoire et dessine directement à l’écran. Aucun serveur n’intervient.
      </p>

      <p>
        Cela réduit aussi l’usage du réseau. Une seule image HD d’une photo pèse <span className="fig">7,9&nbsp;Mio</span>. Un éditeur qui travaille
        sur un serveur doit envoyer quelque chose de cet ordre, compressé, à chaque modification, et avec un mauvais réseau c’est cela qui{" "}
        <em>décide</em> si l’outil est utilisable. Ici, les pixels ne passent pas par le réseau. Le seul trajet se fait entre deux fils du même
        onglet, en <span className="fig">0,100&nbsp;ms</span>.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">
          C’est aussi un avantage pour la vie privée
        </p>
        <p>
          Puisque le moteur est dans l’onglet, la photo y est aussi. Elle ne part pas vers un serveur de rendu, un service de vignettes ou un modèle
          d’IA, sauf si vous vous connectez et demandez une fonction qui en a besoin. À l’export, l’éditeur peut retirer les métadonnées cachées
          (appareil, date, GPS) avant que le fichier ne quitte votre appareil, ou ne retirer que les coordonnées.
        </p>
      </aside>

      <h2 id="truth">Comment votre travail est enregistré</h2>

      <p>
        Il ne suffit pas que le moteur continue de tourner. Les portables se ferment, les tablettes se verrouillent, les batteries se vident.
        Travailler hors ligne n’est utile que si l’on retrouve son travail ensuite, et cela dépend de la façon dont il est enregistré.
      </p>

      <p>
        Image Horse est <strong>local-first</strong>&nbsp;: la copie locale passe en premier. Trois choses sont enregistrées dans IndexedDB, le
        stockage du navigateur, et aucune n’a besoin du réseau&nbsp;:
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>La copie principale est la copie locale. Celle du cloud, si elle existe, est une réplique.</p>
      </blockquote>

      <table className="spec">
        <caption className="spec__caption">Ce qu’il y a sur l’appareil, et comment c’est arrivé là.</caption>
        <thead>
          <tr>
            <th scope="col">Stockage</th>
            <th scope="col">Contenu</th>
            <th scope="col">Moment de l’écriture</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Originaux</th>
            <td className="muted">Les octets exacts que vous avez importés, identifiés par leur empreinte</td>
            <td>À l’import. Jamais modifiés ensuite.</td>
          </tr>
          <tr>
            <th scope="row">Copie de travail</th>
            <td className="muted">La version que le moteur modifie (2048&nbsp;px sur le grand côté)</td>
            <td>À l’import&nbsp;; mise à jour à l’enregistrement. Utilisée si l’historique n’est pas fiable.</td>
          </tr>
          <tr>
            <th scope="row">Journal (op log)</th>
            <td className="muted">Chaque modification, dans l’ordre, un instantané pour les appliquer de nouveau, et votre position dans l’historique d’annulation</td>
            <td><span className="fig">~2&nbsp;s</span> après votre dernière modification, ou immédiatement quand il y en a 25 en attente</td>
          </tr>
        </tbody>
      </table>

      <p>
        Le journal fonctionne comme un relevé bancaire&nbsp;: il contient un solde de départ et chaque opération, ce qui permet de calculer le solde
        actuel. Le moteur note chaque modification quand elle arrive. Le code d’enregistrement attend deux secondes sans activité et prépare toutes
        les données <em>avant</em> d’ouvrir la transaction, car le navigateur la ferme en cas de pause. Il écrit ensuite les modifications,
        l’instantané et la position en une seule opération, si bien que le disque ne contient jamais un enregistrement incomplet.
      </p>

      <SaveCode what="tout emballer d’abord, puis une seule écriture" />

      <p>
        Quand on rouvre la photo, ces trois données sont lues et comparées entre elles. Le moteur applique de nouveau les modifications et revient à
        la position où vous étiez&nbsp;: vous retrouvez aussi votre historique d’annulation. Si une vérification échoue, la photo s’ouvre sans
        historique, à partir de la copie de travail. Dans les deux cas, aucun serveur n’intervient.
      </p>

      <Figure n={2} art={<Scene kind="idb" controls words={SCENE} />}>
        <strong>Vous pouvez la contrôler</strong>&nbsp;: lancez, parcourez ou sautez à une étape. Les modifications s’accumulent dans le worker, une
        seule écriture les enregistre dans trois stockages, l’onglet se ferme, et à la réouverture un nouveau moteur applique le journal et revient à
        la position où vous étiez.
      </Figure>

      <aside className="post__callout">
        <p className="post__callout-title">
          Le bug qui a rendu ce système fiable
        </p>
        <p>
          Un journal n’est utile que s’il est complet. Jusqu’à la <span className="fig">v8.36</span>, une sorte de modification (le tampon de
          duplication sur une photo à un seul calque) n’était pas notée. Le journal semblait correct, mais après un rechargement la photo revenait{" "}
          <em>sans</em> la duplication. On compare maintenant deux nombres&nbsp;: chaque modification allonge la pile d’annulation, mais seules les
          modifications notées font avancer le curseur du journal. Si la pile est plus longue que le curseur, il manque quelque chose, et la copie de
          travail est utilisée. Si les nombres diffèrent pour une autre raison, le journal est écarté aussi. Cela peut vous coûter l’historique, mais
          jamais votre travail.
        </p>
      </aside>

      <h2 id="hospital">Un cas difficile&nbsp;: le réseau d’un hôpital</h2>

      <p>
        Je ne compte pas vendre Image Horse aux hôpitaux, mais ils font un bon cas de test, car leur réseau est l’un des plus difficiles pour un
        logiciel. Il est divisé en zones, très filtré, comporte des salles blindées et s’arrête à 3 heures du matin pour maintenance. Un outil qui a
        besoin d’une connexion pour retoucher échoue dans toutes ces situations. Le tableau montre ce qui se passe avec Image Horse, et cela vaut pour
        tous les métiers où le réseau est mauvais&nbsp;:
      </p>

      <table className="spec">
        <caption className="spec__caption">Ce qui échoue, et ce qui continue de fonctionner.</caption>
        <thead>
          <tr>
            <th scope="col">Où</th>
            <th scope="col">Ce qui échoue</th>
            <th scope="col">Ce qui continue de fonctionner</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Salle blindée</th>
            <td className="muted">Le Wi-Fi n’atteint pas la salle, mais la tablette y entre.</td>
            <td>Le moteur est dans l’onglet. Recadrer, flouter, annoter, exporter&nbsp;: tout est local. La synchronisation reprend à la sortie.</td>
          </tr>
          <tr>
            <th scope="row">En tournée dans l’hôpital</th>
            <td className="muted">L’appareil change de borne, et il est verrouillé et déverrouillé quarante fois par service.</td>
            <td>
              Le journal est enregistré <span className="fig">~2&nbsp;s</span> après chaque modification. Si la batterie se vide, vous perdez deux
              secondes au maximum.
            </td>
          </tr>
          <tr>
            <th scope="row">Réseau très restreint</th>
            <td className="muted">Le pare-feu bloque tous les serveurs extérieurs.</td>
            <td>C’est le cas mesuré plus haut&nbsp;: le même écran, sans connexion au compte, avec tout le reste. La retouche ne demande d’autoriser aucun domaine.</td>
          </tr>
          <tr>
            <th scope="row">Deux écrans dans une salle</th>
            <td className="muted">La même photo est ouverte sur l’écran mural et sur l’appareil portable.</td>
            <td>Les deux onglets communiquent sur l’appareil, instantanément, sans compte et sans réseau.</td>
          </tr>
          <tr>
            <th scope="row">Vie privée</th>
            <td className="muted">Une photo avec un visage, et des coordonnées GPS cachées dans le fichier.</td>
            <td>
              Les pixels ne quittent jamais l’onglet, sauf si vous vous connectez et le demandez. Les métadonnées sont retirées à chaque export, avant que les octets ne quittent
              l’appareil.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Cela sert aussi à une équipe de recherche sur un bateau, à un bureau en sous-sol, à l’inspection d’une usine sans réseau, et à moi dans cet
        hôtel. C’est plus important dans un hôpital, car si l’application demande de se reconnecter, quelqu’un d’autre perd du temps.
      </p>

      <p>
        Il faut aussi savoir ce qui se passe quand la connexion revient. Un appareil connecté à un compte ne remplace pas le contenu du cloud par ce
        qu’il a enregistré. Chaque modification synchronisée indique de quelle version elle part, si bien qu’une modification faite hors ligne <em>ne
        peut pas remplacer un travail plus récent</em> venu de votre autre portable. Les retouches de photos ne sont pas synchronisées pour l’instant
        (<Repo path={ADR_061}>ADR-061</Repo>). Synchroniser un journal entre deux appareils est un autre problème, et il est documenté comme tel.
      </p>

      <h2 id="last-mile">Ce qui manque&nbsp;: ouvrir l’application hors ligne</h2>

      <p>
        Tout ce qui précède fonctionne une fois l’onglet ouvert. Il reste à pouvoir l’ouvrir hors ligne&nbsp;: aujourd’hui, une nouvelle visite
        télécharge encore l’application depuis le serveur, <span className="fig">~3,6&nbsp;Mo en 9 fichiers</span>, moteur compris. Si vous fermez
        l’onglet dans une salle sans réseau, vous ne pouvez pas le rouvrir avant de retrouver une connexion, même si tout votre travail est sur
        l’appareil.
      </p>

      <p>
        La solution est un service worker qui garde une copie de l’application sur l’appareil, et il est déjà construit.
        L’<Repo path={ADR_019}>ADR-019</Repo> en a décidé la conception en juillet, le code est dans le dépôt, et cinq tests complets le couvrent. Il
        est désactivé pour l’instant, tant que ces tests ne tournent pas en CI et que le retour en arrière n’a pas été essayé
        (<Repo path={ADR_049}>ADR-049</Repo>). Un service worker défectueux est très difficile à corriger&nbsp;: il peut laisser des gens sur une
        ancienne version sans que personne ne le remarque. L’essentiel de la conception porte donc sur ce qu’il <em>ne met pas</em> en cache.
      </p>

      <table className="spec">
        <caption className="spec__caption">Ce que fait la copie en cache, et ce qu’elle ne fait pas.</caption>
        <thead>
          <tr>
            <th scope="col">Propriété</th>
            <th scope="col">Valeur</th>
            <th scope="col">Pourquoi</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Ce qui va en cache</th>
            <td>
              <code>precache only · zero runtimeCaching</code>
            </td>
            <td className="muted">
              Seulement les fichiers de l’application, qui portent leur empreinte dans leur nom et ne changent pas. La connexion, la synchronisation
              et les liens de partage passent directement par le réseau, car une session ou un document périmé est pire que pas de cache.
            </td>
          </tr>
          <tr>
            <th scope="row">Mises à jour</th>
            <td>
              <code>registerType: "prompt" · no skipWaiting</code>
            </td>
            <td className="muted">Une nouvelle version attend que vous cliquiez sur Recharger, pour ne pas changer l’application pendant une retouche.</td>
          </tr>
          <tr>
            <th scope="row">Contrôle de version</th>
            <td>
              <code>version.json · never cached · no-store</code>
            </td>
            <td className="muted">
              Un petit fichier est toujours demandé au réseau et comparé à la version de l’application, à l’ouverture et au démarrage du moteur. On
              détecte ainsi un code en cache trop ancien.
            </td>
          </tr>
          <tr>
            <th scope="row">Longues sessions</th>
            <td>
              <code>registration.update() hourly</code>
            </td>
            <td className="muted">Un navigateur ne cherche une nouvelle version que lorsqu’on change de page, et on ne change pas de page pendant une retouche.</td>
          </tr>
          <tr>
            <th scope="row">Arrêt d’urgence</th>
            <td>
              <code>VITE_ENABLE_SW=kill</code>
            </td>
            <td className="muted">
              Une version qui se supprime elle-même&nbsp;: elle vide le cache, se désinstalle et recharge. C’est le seul retour en arrière sûr une
              fois le service worker activé. Couper l’interrupteur ne suffit pas.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Avec le service worker activé, une nouvelle visite charge l’application et le moteur depuis l’appareil et ne demande au réseau qu’un petit
        fichier. Sans réseau, l’application s’ouvre quand même.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>Le travail, le moteur et l’application elle-même sont sur l’appareil.</p>
      </blockquote>

      <Figure n={3} art={<Scene kind="cache" controls words={SCENE} />}>
        <strong>Vous pouvez la contrôler.</strong> La première visite remplit le cache depuis le serveur. Les suivantes utilisent le cache, et seul{" "}
        <code>version.json</code> est demandé au réseau. Hors ligne, l’onglet s’ouvre avec le cache seul. Construit et testé&nbsp;; désactivé tant que
        les conditions de l’ADR-049 ne sont pas remplies.
      </Figure>

      <h2 id="see-it">Voyez par vous-même</h2>

      <p>
        Ouvrez l’éditeur, déposez une photo, puis coupez la connexion&nbsp;: DevTools → Network → <strong>Offline</strong>, ou le mode avion.
        Continuez à travailler&nbsp;: peignez, floutez, ajoutez du texte, annulez. Regardez ensuite l’enregistrement&nbsp;:
      </p>

      <LookCode or="ou depuis la console :" found="tout est écrit, réseau coupé" />

      <p>
        Reconnectez-vous, rechargez, et la photo revient avec son historique. (Recharger <em>pendant</em> que vous êtes hors ligne est la seule chose
        qui demande encore du réseau&nbsp;; la copie en cache supprimera ce téléchargement.) Pour comparer, mettez <code>ih_engine_worker=0</code>{" "}
        dans localStorage et le moteur revient sur le fil principal au prochain chargement. Le travail reste sur votre appareil dans les deux
        cas&nbsp;: c’est parfois plus lent, mais le résultat est le même.
      </p>

      <p className="post__actions">
        <a className="cta cta--fill" href={editorUrl()} {...external}>
          Ouvrir la bêta
        </a>
        <Repo path="app/src/lib/oplogPersistence.ts" className="cta">
          Lire oplogPersistence.ts
        </Repo>
      </p>

      <Sources label="Sources :">
        <Repo path="docs/02-Architecture.md">Architecture.md</Repo>
        <Repo path="app/src/lib/oplogPersistence.ts">oplogPersistence.ts</Repo>
        <Repo path="docs/adr/024-engine-in-a-worker.md">ADR-024</Repo>
        <Repo path={ADR_019}>ADR-019</Repo>
        <Repo path={ADR_049}>ADR-049</Repo>
        <Repo path={ADR_061}>ADR-061</Repo>
        <Repo path="app/src/lib/pwa/swBoot.ts">swBoot.ts</Repo>
        <Out href="https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation">
          MDN, Offline and background operation
        </Out>
      </Sources>

      <p className="post__kicker">
        Internet ajoute des fonctions. Il n’est pas nécessaire pour retoucher.
      </p>
    </>
  );
}
