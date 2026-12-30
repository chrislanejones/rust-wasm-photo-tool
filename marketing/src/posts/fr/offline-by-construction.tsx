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
        Décrit ce que contient la v8.85. Tout ce qui suit est lu dans le dépôt&nbsp;: <Repo path="docs/02-Architecture.md">Architecture.md</Repo>, le code qui enregistre
        votre travail, et les registres de décisions qu’il cite.
      </p>
      <PostAudio src="/audio/offline-by-construction.mp3" minutes={12} />

      <p>
        Je retouchais une photo dans une chambre d’hôtel, de celles où le mot de passe du Wi-Fi est sur une carte plastifiée et où la carte ment. Au beau milieu du
        floutage d’une plaque d’immatriculation, la petite icône du Wi-Fi est passée au gris. Dans la plupart des outils web, c’est le moment où la roue se met à tourner
        et où vos deux dernières minutes de travail deviennent un point d’interrogation.
      </p>

      <p>
        Dans Image Horse, il ne s’est rien passé. Pas «&nbsp;il a tenu le choc&nbsp;». Rien, parce que rien, sur le trajet d’une retouche, n’a jamais utilisé internet. Le moteur qui
        travaille les pixels est un programme qui tourne dans l’onglet, dans son arrière-boutique à lui. Vos photos, et chaque modification que vous leur apportez, sont
        rangées dans le classeur du navigateur. Internet n’apportait que la connexion au compte, la synchronisation dans le cloud et les tâches d’IA facultatives, et
        tout cela s’éteint tout seul sans emporter la photo.
      </p>

      <p>
        Voici mon anecdote sur l’Azerbaïdjan pour cet article, que vous l’ayez demandée ou non&nbsp;: la mer Caspienne, qui borde l’Azerbaïdjan, est juridiquement un lac. Elle
        a toujours été un lac. On l’a appelée mer si longtemps que le nom est resté. «&nbsp;Mode hors ligne&nbsp;» est un nom du même tonneau. Il n’y a pas de mode. L’éditeur n’a
        jamais été en ligne.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>Motel 5&nbsp;GHz&nbsp;: la nuit tombe, le réseau aussi.</p>
      </blockquote>

      <h2 id="wire">À quoi servait internet, au juste</h2>

      <p>
        La façon honnête de parler du hors-ligne, c’est de lister ce qui a besoin d’une connexion et ce qui s’en passe&nbsp;; plutôt que d’en débattre, je l’ai mesuré. J’ai
        servi la vraie version de production en bloquant tous les serveurs extérieurs, et elle a démarré sur le même écran&nbsp;:{" "}
        <span className="fig">les 166 mêmes caractères de texte</span>, le canevas en place, et huit boutons au lieu de neuf. Celui qui manquait était la connexion (
        <Repo path={ADR_049}>ADR-049</Repo>).
      </p>

      <table className="spec">
        <caption className="spec__caption">L’onglet ouvert, le réseau coupé.</caption>
        <thead>
          <tr>
            <th scope="col">Continue de marcher</th>
            <th scope="col">S’éteint</th>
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
            <td>Vos originaux, vos modifications et votre historique, enregistrés dans le navigateur et à l’épreuve d’un rechargement</td>
            <td className="muted">Les tâches d’IA qui tournent sur un serveur (supprimer l’arrière-plan, restaurer)</td>
          </tr>
          <tr>
            <td>L’export&nbsp;: PNG, WebP, JPEG, et retirer le lieu d’une photo</td>
            <td className="muted">
              Les images d’exemple (elles vivent sur <code>ufs.sh</code>)
            </td>
          </tr>
          <tr>
            <td>Le renommage par l’IA de l’appareil, une fois ses 21,8&nbsp;Mo chargés</td>
            <td className="muted">Google Fonts (la police du système prend le relais)</td>
          </tr>
        </tbody>
      </table>

      <p>
        La colonne de droite est courte parce que l’usage sans compte n’a jamais été une version au rabais. Le compte et la synchronisation sont facultatifs dès la
        compilation&nbsp;; sans aucune clé, tout tourne sur votre appareil, et la documentation dit en toutes lettres que c’est{" "}
        <em>un chemin pris en charge et non un mode dégradé</em>. Image Horse hors ligne, c’est ce chemin-là, moins le bouton de connexion.
      </p>

      <Figure n={1} art={<Scene kind="cut" words={SCENE} />}>
        Le câble lâche en plein trait. Les traits arrivent toujours au moteur, l’image arrive toujours à l’écran, les enregistrements arrivent toujours au classeur&nbsp;; rien de
        tout cela n’a jamais quitté l’onglet. La synchronisation s’arrête, la connexion aussi, et l’autre côté s’assombrit. Quand le câble revient, ce qui attendait repart.
      </Figure>

      <h2 id="in-the-tab">Le moteur vit dans l’onglet</h2>

      <p>
        Depuis la <span className="fig">v8.32</span>, le moteur, <code>stamp_tool</code>, 814&nbsp;432 octets de Rust compilés en WebAssembly, tourne dans un Web Worker. Si pour
        vous c’est du chinois&nbsp;: un onglet de navigateur n’a normalement qu’un employé, qui répond à chaque clic, dessine chaque pixel et fait chaque calcul. Un Web Worker,
        c’est un deuxième employé dans l’arrière-boutique, qui porte les charges lourdes pendant que le premier tient le comptoir.{" "}
        <Link to="/blog/engine-in-a-worker">L’article précédent</Link> racontait comment le moteur est arrivé dans l’arrière-boutique. Ce qui compte ici est plus simple&nbsp;:
        l’arrière-boutique a sa propre mémoire et dessine directement à l’écran, par une fenêtre qu’on lui a confiée une fois pour toutes. Pas un serveur dans toute la
        chaîne.
      </p>

      <p>
        Cela compte pour le réseau pour la même raison que pour l’arrière-boutique. Une seule image HD d’une photo pèse <span className="fig">7,9&nbsp;Mio</span>. Un éditeur
        qui travaille sur un serveur doit expédier quelque chose de cet ordre, compressé, à chaque modification, et avec deux barres de réseau d’hôtel, ça <em>devient</em>{" "}
        tout le produit. Ici, les pixels ne voyagent pas. Un trait entre, une image sort, et le plus long trajet de toute l’affaire va d’un côté de l’onglet à l’autre, en{" "}
        <span className="fig">0,100&nbsp;ms</span>.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Le revers de la médaille, et il est beau&nbsp;: la vie privée</p>
        <p>
          Puisque le moteur est dans l’onglet, la photo est dans l’onglet. Elle ne part pas vers un serveur de rendu, un service de vignettes ou un modèle d’IA, sauf si vous
          vous connectez et demandez ce qui en a besoin. Et à l’export, l’éditeur peut retirer les métadonnées cachées (appareil, date, GPS) avant que le fichier ne quitte
          votre appareil, y compris les seules coordonnées. «&nbsp;Marche hors ligne&nbsp;» et «&nbsp;la photo n’a jamais quitté la pièce&nbsp;» se révèlent être une seule et même phrase.
        </p>
      </aside>

      <h2 id="truth">L’original et les reçus</h2>

      <p>
        Un moteur qui continue de tourner, c’est la moitié du chemin. Les portables se ferment, les tablettes se verrouillent et se posent, les batteries se vident. Le
        hors-ligne ne compte que si le travail est encore là après, et ça, c’est une affaire de rangement, pas de vitesse.
      </p>

      <p>
        Image Horse est <strong>local-first</strong> au sens propre&nbsp;: le local d’abord. Trois choses vont dans le classeur du navigateur, IndexedDB, et les trois y arrivent
        sans réseau&nbsp;:
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>C’est la copie locale qui fait foi. Celle du cloud, s’il y en a une, n’est qu’une réplique.</p>
      </blockquote>

      <table className="spec">
        <caption className="spec__caption">Ce qu’il y a sur l’appareil, et comment c’est arrivé là.</caption>
        <thead>
          <tr>
            <th scope="col">Tiroir</th>
            <th scope="col">Contient</th>
            <th scope="col">Écrit quand</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Originaux</th>
            <td className="muted">Les octets exacts que vous avez importés, classés sous leur propre empreinte</td>
            <td>À l’import. Plus jamais modifiés ensuite.</td>
          </tr>
          <tr>
            <th scope="row">Copie de travail</th>
            <td className="muted">La version que le moteur modifie vraiment (2048&nbsp;px sur le grand côté)</td>
            <td>À l’import&nbsp;; rafraîchie à l’enregistrement. La roue de secours si l’historique n’est pas fiable.</td>
          </tr>
          <tr>
            <th scope="row">Journal (op log)</th>
            <td className="muted">
              Chaque modification, dans l’ordre, plus un instantané sur lequel les rejouer, plus une note de l’endroit où vous en étiez dans l’annulation
            </td>
            <td>
              <span className="fig">~2&nbsp;s</span> après votre dernière modification, ou aussitôt que 25&nbsp;s’accumulent
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Le journal est le plus intéressant, et le plus simple est d’y voir un relevé bancaire. Le relevé ne garde pas votre solde. Il garde le solde de départ et chaque
        opération depuis, et le solde en découle. Les Hollandais l’avaient compris au XVIIe siècle, quand la bourse d’Amsterdam échangeait des parts de navires encore en mer&nbsp;:
        ce qui fait foi, ce n’est pas la cargaison, c’est le grand livre. Image Horse tient le grand livre. Le moteur inscrit chaque modification dès qu’elle arrive&nbsp;; le code
        d’enregistrement attend une accalmie de deux secondes, emballe tout <em>avant</em> d’ouvrir le tiroir (le navigateur vous le referme sur les doigts si vous traînez),
        puis écrit les modifications, l’instantané et la note d’un seul geste, si bien que le disque ne contient jamais la moitié d’un enregistrement.
      </p>

      <SaveCode what="tout emballer d’abord, puis une seule écriture" />

      <p>
        Rouvrir la photo, c’est le même film à l’envers&nbsp;: la note, les modifications et l’instantané ressortent, on les recoupe, et le moteur rejoue les modifications et vous
        repose là où vous étiez. Vous retrouvez votre historique, pas seulement vos pixels. Si un contrôle échoue, la réponse est «&nbsp;pas d’historique&nbsp;» et non un plantage, et
        la copie de travail, qui n’a jamais cessé de s’enregistrer, vous tire d’affaire. Deux routes vers la même photo, et aucune ne passe par un serveur.
      </p>

      <Figure n={2} art={<Scene kind="idb" controls words={SCENE} />}>
        <strong>À vous de jouer</strong>&nbsp;: lancez, parcourez ou sautez à une étape. Les modifications s’empilent dans l’arrière-boutique, une seule écriture les range dans
        trois tiroirs, l’onglet meurt, et à la réouverture le journal est rejoué dans un moteur tout neuf, le curseur là où vous l’aviez laissé.
      </Figure>

      <aside className="post__callout">
        <p className="post__callout-title">Le bug qui a rendu tout ça digne de confiance</p>
        <p>
          Un grand livre ne vaut la peine d’être rejoué que s’il est complet. Jusqu’à la <span className="fig">v8.36</span>, une sorte de modification (le tampon de
          duplication sur une photo à un seul calque) n’était pas inscrite&nbsp;: le journal avait l’air en pleine forme, et un rechargement ramenait la photo <em>sans</em> le
          tampon. La correction compte au lieu de faire confiance&nbsp;: chaque modification fait grandir la pile d’annulation, mais seules les modifications inscrites font avancer
          le curseur du journal&nbsp;; si la pile est plus longue que le curseur, il manque quelque chose, point final. Le journal est marqué périmé et la copie de travail prend le
          relais. Dans tous les autres cas où les deux nombres divergent, on préfère jeter un bon journal, ce qui vous coûte un raccourci, jamais votre travail.
        </p>
      </aside>

      <h2 id="hospital">Le bâtiment où il est le plus dur d’avoir du réseau</h2>

      <p>
        Je ne compte pas vendre Image Horse aux hôpitaux. Mais j’y reviens toujours comme cas d’école, parce que le réseau d’un hôpital est le plus difficile que la plupart des
        logiciels croiseront jamais, et pas parce qu’il est mauvais. Il est découpé en zones exprès, filtré sans pitié, plein de salles blindées par conception, et on l’arrête
        pour maintenance à 3 heures du matin parce que c’est là qu’il y a le moins de monde dessus. Un outil qui a besoin d’une connexion pour retoucher échoue partout à la
        fois. Voici ce que l’arrière-boutique et le grand livre vous apportent là-bas, et au fond cela vaut pour tous les métiers où le réseau joue à cache-cache, c’est-à-dire
        beaucoup&nbsp;:
      </p>

      <table className="spec">
        <caption className="spec__caption">Ce qui lâche, et ce qui tient.</caption>
        <thead>
          <tr>
            <th scope="col">Où</th>
            <th scope="col">Ce qui lâche</th>
            <th scope="col">Ce qui tient</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Salle blindée</th>
            <td className="muted">Le Wi-Fi s’arrête à la porte&nbsp;; la tablette est entrée quand même.</td>
            <td>Le moteur dans l’onglet. Recadrer, flouter, annoter, exporter&nbsp;: tout en local. La synchronisation reprend dans le couloir.</td>
          </tr>
          <tr>
            <th scope="row">En tournée dans les étages</th>
            <td className="muted">On saute d’une borne à l’autre&nbsp;; l’appareil est verrouillé et déverrouillé quarante fois par service.</td>
            <td>
              Le journal est enregistré <span className="fig">~2&nbsp;s</span> après chaque modification. Une batterie à plat vous coûte deux secondes, à tout casser.
            </td>
          </tr>
          <tr>
            <th scope="row">Réseau verrouillé à double tour</th>
            <td className="muted">Serveurs extérieurs bloqués au pare-feu, sans exception.</td>
            <td>
              Le cas mesuré plus haut&nbsp;: même écran, connexion absente, tout le reste présent. Rien dans la retouche n’a besoin d’un domaine sur une liste d’autorisations.
            </td>
          </tr>
          <tr>
            <th scope="row">Deux écrans, une salle</th>
            <td className="muted">La même photo ouverte sur l’écran mural et sur l’appareil en main.</td>
            <td>Les deux onglets se parlent sur l’appareil, instantanément, sans compte et sans réseau.</td>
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
        La même colonne de réponses sert à une équipe de recherche sur un bateau, à un bureau en sous-sol, à une inspection dans une usine qui brouille sa propre radio, et à moi
        dans cet hôtel. L’hôpital n’est que la version la plus tranchante, parce que là, «&nbsp;reconnectez-vous pour continuer&nbsp;» coûte du temps à quelqu’un d’autre.
      </p>

      <p>
        C’est ici que les outils hors ligne trichent d’habitude. Quand la connexion revient, un appareil connecté à un compte n’écrase pas le cloud avec ce qu’il a sous la main.
        Chaque modification synchronisée dit de quelle version elle part, si bien qu’une modification faite hors ligne{" "}
        <em>ne peut pas tomber par-dessus un travail plus récent</em> venu de votre autre portable. Les retouches de photos elles-mêmes restent hors de cette couche pour
        l’instant (<Repo path={ADR_061}>ADR-061</Repo>)&nbsp;; synchroniser un journal entre deux appareils est une autre paire de manches, et c’est écrit comme tel plutôt que résolu
        à moitié.
      </p>

      <h2 id="last-mile">Le dernier kilomètre&nbsp;: l’application elle-même</h2>

      <p>
        Tout ce qui précède tient une fois l’onglet ouvert. Reste l’ouverture&nbsp;: aujourd’hui, une première visite télécharge encore l’application,{" "}
        <span className="fig">~3,6&nbsp;Mo en 9 fichiers</span>, moteur compris, depuis le serveur. Fermez l’onglet dans la salle blindée et vous ne pourrez pas le rouvrir avant
        de retrouver du réseau, même si le moindre octet de votre travail est là, sur l’appareil. C’est comme avoir toute la caisse à outils et dépendre de la compagnie
        d’électricité pour ouvrir le garage.
      </p>

      <p>
        La réponse est un service worker qui garde une copie de l’application sur l’appareil, et il est construit&nbsp;: l’<Repo path={ADR_019}>ADR-019</Repo> en a décidé la forme en
        juillet, le code est dans le dépôt, et cinq tests de bout en bout le couvrent. Il sort éteint pour le moment, tant que ces tests ne tournent pas en CI et que la marche
        arrière n’a pas été répétée (<Repo path={ADR_049}>ADR-049</Repo>), parce qu’un mauvais service worker est le pire bug qu’une application web puisse livrer&nbsp;: il laisse les
        gens coincés sur une vieille version sans que personne s’en aperçoive. L’essentiel de sa conception porte sur ce qu’il <em>refuse</em> de mettre en cache.
      </p>

      <table className="spec">
        <caption className="spec__caption">Ce que fait la copie en cache, et ce qu’elle refuse de faire.</caption>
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
              Seulement les fichiers de l’application, qui portent leur empreinte dans leur nom et ne changent jamais. La connexion, la synchronisation et les liens de partage
              vont droit au réseau&nbsp;; une session ou un document périmé est pire que pas de cache du tout.
            </td>
          </tr>
          <tr>
            <th scope="row">Mises à jour</th>
            <td>
              <code>registerType: "prompt" · no skipWaiting</code>
            </td>
            <td className="muted">
              Une nouvelle version attend que vous cliquiez sur Recharger. Changer l’application sous vos doigts en pleine retouche est exactement la panne que celle-ci ne peut pas
              se permettre.
            </td>
          </tr>
          <tr>
            <th scope="row">Garde de décalage</th>
            <td>
              <code>version.json · never cached · no-store</code>
            </td>
            <td className="muted">
              Un minuscule fichier est toujours demandé en direct et comparé à la version de l’application, au démarrage et de nouveau quand le moteur se lance. Une copie en cache
              ne peut donc jamais donner raison par accident à du code en cache.
            </td>
          </tr>
          <tr>
            <th scope="row">Longues sessions</th>
            <td>
              <code>registration.update() hourly</code>
            </td>
            <td className="muted">Un navigateur ne cherche une nouvelle version que lorsqu’on navigue, et une session de retouche ne navigue jamais.</td>
          </tr>
          <tr>
            <th scope="row">Issue de secours</th>
            <td>
              <code>VITE_ENABLE_SW=kill</code>
            </td>
            <td className="muted">
              Une version qui s’autodétruit&nbsp;: elle vide le cache, se désinscrit et recharge. C’est la seule marche arrière sûre une fois la chose sortie allumée. Se contenter de
              baisser l’interrupteur n’en est pas une.
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Une fois allumé, une nouvelle visite charge l’application et le moteur depuis l’appareil et ne demande au réseau qu’un seul petit fichier. Sans réseau, elle ne demande rien
        et s’ouvre quand même.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>Le travail est sur l’appareil, le moteur est sur l’appareil, et le programme qui fait tourner le moteur aussi.</p>
      </blockquote>

      <Figure n={3} art={<Scene kind="cache" controls words={SCENE} />}>
        <strong>À vous de jouer.</strong> La première visite remplit le cache depuis le serveur. Les suivantes sortent du cache, <code>version.json</code> restant la seule chose
        demandée en direct. Hors ligne, le serveur s’éteint et l’onglet s’ouvre avec le cache seul. Construit et testé&nbsp;; éteint tant que les conditions de l’ADR-049 ne sont pas
        remplies.
      </Figure>

      <h2 id="see-it">Voyez par vous-même</h2>

      <p>
        Ouvrez l’éditeur, déposez une photo, puis coupez le cordon&nbsp;: DevTools → Network → <strong>Offline</strong>, ou le mode avion. Continuez à travailler&nbsp;: peignez, floutez,
        ajoutez du texte, annulez. Puis regardez l’enregistrement arriver&nbsp;:
      </p>

      <LookCode or="ou depuis la console :" found="tout est écrit, réseau coupé" />

      <p>
        Reconnectez-vous, rechargez, et la photo revient avec son historique. (Recharger <em>pendant</em> que vous êtes hors ligne est la seule chose qui demande encore du réseau
        aujourd’hui&nbsp;; c’est ce téléchargement que la copie en cache est là pour supprimer.) Pour observer l’arrière-boutique en particulier, mettez{" "}
        <code>ih_engine_worker=0</code> dans localStorage et le moteur revient au comptoir au prochain chargement. Le travail reste sur votre appareil dans les deux cas&nbsp;: plus lent
        quand ça charge, jamais faux.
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

      <p className="post__kicker">Internet apporte les extras. Le travail, lui, s’en est toujours passé.</p>
    </>
  );
}
