import PostAudio from "../../components/PostAudio";
import { external, repoFile } from "../../config";
import { Link, editorUrl } from "../../i18n/Link";
import { Queue, Scene } from "../engine-in-a-worker.figures";
import "../engine-in-a-worker.figures.css";
import { BlitCode, CloneCode, PayloadChart } from "../engine-in-a-worker.shared";
import { Figure, Out, Repo, Sources } from "../parts";

const ADR_024 = "docs/adr/024-engine-in-a-worker.md";
const FEASIBILITY = "docs/15.1-Engine-Worker-Feasibility.md";

const SCENE = {
  "Main thread": "Fil principal",
  "React · pointer input · layout": "React · pointeur · mise en page",
  "Engine worker": "Worker du moteur",
  "engine · own wasm memory · canvas": "moteur · sa mémoire wasm · canevas",
  UI: "interface",
  input: "saisie",
  "<canvas> — element stays, surface gone": "<canvas> : l’élément reste, sans surface",
  engine: "moteur",
  "linear memory": "mémoire linéaire",
  "OffscreenCanvas · putImageData here": "OffscreenCanvas · putImageData se passe ici",
  "call { id, method, args } →": "appel { id, method, args } →",
  "← reply { id, ok, value }": "← réponse { id, ok, value }",
  "blit → (no reply, not queued)": "blit → (sans réponse, sans file)",
  sender: "expéditeur",
  "receiver (worker)": "destinataire (worker)",
  Copy: "Copier",
  Move: "Déplacer",
  Share: "Partager",
  "WASM memory": "Mémoire WASM",
  "structured clone · ∝ payload size": "structured clone · ∝ taille",
  "transfer list · O(1), sender detached": "transfer list · O(1), l’expéditeur la perd",
  "SharedArrayBuffer · same bytes, both sides": "SharedArrayBuffer · mêmes octets des deux côtés",
  "[[ArrayBufferDetachKey]] · cannot detach": "[[ArrayBufferDetachKey]] · indétachable",
  "two independent values": "deux valeurs indépendantes",
  "byteLength → 0 on the sender": "byteLength → 0 chez l’expéditeur",
  "needs COOP + COEP · not used": "exige COOP + COEP · non utilisé",
  "Firefox/Safari throw · Chrome copies": "Firefox/Safari : erreur · Chrome copie",
  "DOM · the <canvas> element": "DOM · l’élément <canvas>",
  "engine · linear memory · OffscreenCanvas": "moteur · mémoire · OffscreenCanvas",
  "engine · linear memory": "moteur · mémoire linéaire",
  "element stays in the DOM · no 2D context here any more": "l’élément reste dans le DOM · plus de contexte 2D ici",
  "blit → fire-and-forget": "blit → sans attendre de réponse",
  "1 · Before. The canvas element lives on the main thread; the engine and its memory now live in the worker. A pointer into the worker's memory means nothing here — the pixels cannot be read across.":
    "1 · Avant. L’élément canvas vit sur le fil principal ; le moteur et sa mémoire vivent déjà dans le worker. Un pointeur vers la mémoire du worker ne veut rien dire ici : impossible de lire les pixels d’un côté à l’autre.",
  "2 · canvas.transferControlToOffscreen(). One message carries the OffscreenCanvas across — O(1), once per element, ever. The element stays in the DOM; its surface has left.":
    "2 · canvas.transferControlToOffscreen(). Un message fait passer l’OffscreenCanvas : O(1), une seule fois par élément. L’élément reste dans le DOM ; sa surface est partie.",
  "3 · Every frame, worker-side: recomposite(), a zero-copy view of linear memory, putImageData onto the OffscreenCanvas. The composite never crosses the boundary.":
    "3 · À chaque image, côté worker : recomposite(), une vue sans copie de la mémoire linéaire, putImageData sur l’OffscreenCanvas. L’image composée ne passe jamais la frontière.",
  "4 · What still crosses per frame is one blit message with no request id and no reply. Main-thread blocking per heavy operation: 129–137 ms → 0.":
    "4 · Ce qui passe encore à chaque image, c’est un message blit, sans numéro et sans réponse. Blocage du fil principal par opération lourde : 129–137 ms → 0.",
  "Before — engine and canvas on opposite threads": "Avant : moteur et canevas sur deux fils opposés",
  "Pixels flow memory → canvas, worker-side": "Les pixels vont de la mémoire au canevas, côté worker",
  "One fire-and-forget blit per frame": "Un blit par image, sans attendre de réponse",
};

const CHART = {
  head: "Octets par postMessage, échelle logarithmique",
  range: "1 Kio → 64 Mio",
  rows: [
    ["Événement de pointeur", "~60 o"],
    ["Budget par image", "10 Kio"],
    ["Budget par interaction", "100 Kio"],
    ["Image RGBA de 1920×1080", "7,9 Mio"],
    ["Calque RGBA de 4096×4096", "64 Mio"],
  ],
  over: (times: string) => `${times}× trop`,
  foot: "La ligne marque le budget de 10 Kio par image. Chaque barre qui la dépasse est une image perdue.",
} as const;

export default function EngineInAWorker() {
  return (
    <>
      <p className="post__sourcenote">
        Activé pour tout le monde dans la v8.32, le 18 septembre 2026. Toutes les mesures viennent des archives du dépôt&nbsp;:
        l’<Repo path={ADR_024}>ADR-024</Repo>, la <Repo path={FEASIBILITY}>note de faisabilité</Repo> qui a posé la question, et la{" "}
        <Repo path="docs/15.2-Engine-Worker-A11-Finding.md">découverte sur le canevas transféré</Repo> qui a levé la dernière objection.
      </p>
      <PostAudio src="/audio/engine-in-a-worker.mp3" minutes={15} />

      <p>
        Imaginez un magasin de bricolage avec un seul employé, qui tient la caisse, répond au téléphone et scie le bois. Pendant qu’il scie quarante
        planches, tous les autres attendent. Un onglet de navigateur fonctionne ainsi. Cet unique employé s’appelle le fil principal, et jusqu’en août
        il faisait aussi le gros travail sur les photos dans Image Horse.
      </p>

      <p>
        Ce travail est fait par un programme appelé <code>stamp_tool</code>, écrit en Rust et compilé pour le navigateur. Chaque flou, chaque export
        et chaque lot tournait sur le même fil que celui qui dessine vos coups de pinceau. Une grosse opération figeait la page pendant{" "}
        <span className="fig">129 à 137&nbsp;ms</span>, et le trait s’arrêtait.
      </p>

      <p>
        La solution est un deuxième employé. Les navigateurs en ont un, il s’appelle Web Worker, et Image Horse s’en servait déjà pour compresser des
        photos en WebP et en JPEG. C’était facile, car ces données sont petites ou forment déjà un simple bloc d’octets. Le moteur est
        différent&nbsp;: il est rapide parce que l’écran lit directement dans sa mémoire, sans copie. Cet article explique pourquoi cela ne fonctionne
        plus quand le moteur est sur un autre fil, et ce que j’ai fait à la place.
      </p>

      <Figure n={1} art={<Scene kind="threads" words={SCENE} />}>
        Où se trouve chaque chose à présent. Le moteur, sa mémoire et la surface de dessin sont dans le worker. Chaque demande porte un numéro et
        reçoit une réponse. Le <em>blit</em> de chaque image, l’appel qui affiche le dessin à l’écran, n’attend pas dans la file.
      </Figure>

      <h2 id="doors">Trois façons de transmettre des données, et une limite</h2>

      <p>
        Il y a exactement trois façons de faire passer quelque chose d’un fil à l’autre, et le navigateur choisit selon ce qu’on lui donne.
      </p>

      <table className="spec">
        <caption className="spec__caption">Comment fonctionne chacune. Le coût est payé par <em>l’expéditeur</em>.</caption>
        <thead>
          <tr>
            <th scope="col">Façon</th>
            <th scope="col">Mécanisme</th>
            <th scope="col">Coût</th>
            <th scope="col">L’expéditeur le garde&nbsp;?</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Copier</th>
            <td>Structured clone&nbsp;: duplique toutes les données</td>
            <td>Augmente avec la taille</td>
            <td className="muted">Oui, ce sont deux copies indépendantes</td>
          </tr>
          <tr>
            <th scope="row">Déplacer</th>
            <td>Transfer list&nbsp;: cède la mémoire</td>
            <td><span className="fig">O(1)</span>, le même coût pour toute taille</td>
            <td className="muted">Non, et la lire ensuite est une erreur</td>
          </tr>
          <tr>
            <th scope="row">Partager</th>
            <td><code>SharedArrayBuffer</code>&nbsp;: mémoire commune</td>
            <td>Gratuit après la première fois</td>
            <td className="muted">Oui, <em>les mêmes octets</em>, vus des deux fils</td>
          </tr>
        </tbody>
      </table>

      <p>
        Déplacer est le meilleur choix pour ce qui est gros&nbsp;: la mémoire change de propriétaire et rien n’est copié. Le navigateur la{" "}
        <em>détache</em> de l’expéditeur pour la donner au destinataire. Mais avec le moteur, ce n’est pas possible.
      </p>

      <p>
        La mémoire du moteur ne peut pas être détachée. La spécification lui donne une marque interne que <code>postMessage</code> ne peut pas
        transférer, donc l’envoi échoue (<Out href="https://github.com/whatwg/html/issues/4601">whatwg/html&nbsp;#4601</Out>). Le moteur a besoin de
        cette mémoire pour fonctionner.
      </p>

      <Figure n={2} art={<Scene kind="doors" words={SCENE} />}>
        Les trois façons, et la limite. Copier duplique les données et coûte selon la taille. Déplacer est instantané, mais l’expéditeur perd les
        données. Partager utilise un seul bloc visible des deux fils. La mémoire du moteur ne peut pas être déplacée.
      </Figure>

      <aside className="post__callout">
        <p className="post__callout-title">
          Une erreur difficile à voir pendant le développement
        </p>
        <p>
          Les navigateurs n’échouent pas de la même façon. Firefox et Safari lèvent une erreur. Chrome, depuis 2014, <strong>fait une copie sans
          prévenir</strong>, un comportement plus ancien que WebAssembly, conservé parce que des sites en dépendent. La version la plus simple{" "}
          <em>semble donc fonctionner</em> dans Chrome, au prix d’une copie complète, et échoue quand quelqu’un l’ouvre dans Safari.
        </p>
      </aside>

      <h2 id="budgets">Pourquoi on ne peut pas envoyer les pixels</h2>

      <p>
        L’autre possibilité est de les copier, mais copier prend du temps. Surma l’a mesuré sur cinq combinaisons d’appareil et de navigateur, et a
        trouvé que la durée dépend presque uniquement de la taille (<Out href="https://surma.dev/things/is-postmessage-slow/">Surma, <em>Is
        postMessage slow?</em></Out>). On en tire deux limites.
      </p>

      <table className="spec">
        <caption className="spec__caption">Ce qu’on peut copier par message sans que cela se remarque, même sur un téléphone lent.</caption>
        <thead>
          <tr>
            <th scope="col">Si vous…</th>
            <th scope="col">Durée maximale</th>
            <th scope="col">Taille maximale</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">répondez à un clic</th>
            <td>
              <span className="fig">100&nbsp;ms</span>
            </td>
            <td>
              <span className="fig">100&nbsp;Kio</span>
            </td>
          </tr>
          <tr>
            <th scope="row">dessinez une image d’animation</th>
            <td>
              <span className="fig">16&nbsp;ms</span>
            </td>
            <td>
              <span className="fig">10&nbsp;Kio</span>
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Comparez avec une image d’une photo dans Image Horse.
      </p>

      <Figure n={3} art={<PayloadChart say={CHART} />}>
        Copier les pixels à chaque trait n’est pas possible&nbsp;: une image HD représente 810 fois la limite. Les déplacer ne l’est pas non plus,
        pour la raison expliquée plus haut.
      </Figure>

      <h2 id="canvas">La solution&nbsp;: déplacer le canevas</h2>

      <p>
        Si les pixels ne peuvent pas aller à l’écran, la surface de dessin peut aller là où sont les pixels. Le navigateur permet de séparer cette
        surface d’un élément canvas (<code>transferControlToOffscreen()</code>) et de confier <em>cela</em> au worker. Un seul message par canevas
        suffit, et le worker dessine ensuite directement dessus. L’élément reste dans la page, avec sa taille et aligné avec ce qui se superpose à
        lui, mais le fil principal ne peut plus y dessiner.
      </p>

      <p>
        Cela semble demander plus de travail, et c’est l’inverse. Le code le plus délicat, celui qui lisait dans le moteur et écrivait à l’écran à
        chaque image, n’est plus nécessaire. De plus, chaque doute sur le déplacement du canevas a été vérifié par des mesures&nbsp;: le zoom et le
        déplacement ont fonctionné 11 fois sur 11 dans quatre navigateurs, les éléments superposés sont restés en place 9 fois sur 9, et le mode de
        dessin à faible latence a continué de fonctionner 4 fois sur 4.
      </p>

      <p>
        Pour y arriver, il fallait déplacer trois choses en même temps.
      </p>

      <table className="spec">
        <caption className="spec__caption">Où se trouve chaque chose, avant et après.</caption>
        <thead>
          <tr>
            <th scope="col">Étape</th>
            <th scope="col">Avant</th>
            <th scope="col">Dans le worker</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Créer le moteur</th>
            <td className="muted">Créé sur le fil principal, puis transmis</td>
            <td>Créé dans le worker, là où il tourne. Un moteur, un historique.</td>
          </tr>
          <tr>
            <th scope="row">Combiner les calques</th>
            <td className="muted">fil principal</td>
            <td>worker</td>
          </tr>
          <tr>
            <th scope="row">Redimensionner le canevas</th>
            <td className="muted">
              <code>canvas.width = w</code>
            </td>
            <td>le worker redimensionne sa propre surface</td>
          </tr>
          <tr>
            <th scope="row">Mettre l’image à l’écran</th>
            <td className="muted">lire la mémoire du moteur → copier → dessiner</td>
            <td>le même code, dans le worker, avec sa propre mémoire</td>
          </tr>
          <tr>
            <th scope="row">Passe entre les fils</th>
            <td className="muted">rien</td>
            <td>un signal par image, sans attendre de réponse</td>
          </tr>
        </tbody>
      </table>

      <Figure n={4} art={<Scene kind="canvas" controls words={SCENE} />}>
        <strong>Vous pouvez la contrôler</strong>&nbsp;: lancez, parcourez ou sautez à l’une des quatre étapes. La surface passe de l’élément de la
        page au worker. Les pixels vont ensuite de la mémoire à l’écran à l’intérieur du worker, et seul un signal par image passe entre les fils.
      </Figure>

      <p>
        Le code qui dessine dans le worker est la même douzaine de lignes qu’avant sur le fil principal, avec les deux mêmes précautions. Il doit
        chercher où sont les pixels à chaque appel, car lorsque le moteur demande plus de mémoire, les anciennes adresses ne sont plus valables. Et il
        copie les pixels dans son propre tampon avant de dessiner, car lire la mémoire pendant que le moteur y écrit donne une image abîmée après
        environ cinq traits, un bug que j’ai découvert dans Firefox.
      </p>

      <BlitCode file="engine.worker.ts : sans attendre de réponse, hors de la file" copy="une seule copie, côté worker" />

      <p>
        Dessiner <em>n’utilise pas</em> de numéro, de réponse ni de file d’attente. Comme cela ne change rien à la photo, attendre derrière les
        modifications retarderait l’image sans rien protéger, et éviter ce retard est le but de tout le projet.
      </p>

      <h2 id="one-port">Une seule file, dans l’ordre</h2>

      <p>
        Tout ce qui change <em>vraiment</em> la photo passe par un seul point et attend son tour. L’historique d’Image Horse est un journal qui note
        les modifications <em>dans l’ordre où elles arrivent</em>, et aucune ne porte son propre numéro. L’ordre des messages doit donc <em>être</em>{" "}
        l’ordre du journal, et ce n’est vrai que si les modifications passent une par une. Avec plusieurs points d’entrée, le journal pourrait dire
        que vous avez flouté la plaque avant de recadrer la photo, alors que c’était l’inverse, et annuler retirerait la mauvaise modification sans
        prévenir.
      </p>

      <p>
        Chaque demande porte un numéro qui ne fait qu’augmenter, donc deux demandes simultanées ne peuvent pas confondre leurs réponses. Une demande
        devenue inutile peut être annulée avant de s’exécuter. Et si le moteur plante, la demande renvoie une erreur au lieu d’attendre pour toujours.
        La première version n’avait rien de tout cela.
      </p>

      <Figure n={5} art={<Queue />}>
        Le point d’entrée unique. Les modifications envoyées sans attendre arrivent au worker dans l’ordre et sont notées une par une. Une demande
        annulée est refusée, pas ignorée. Avec 16 modifications réelles en même temps, le journal du worker était identique, à l’octet près, à celui
        du fil principal.
      </Figure>

      <table className="spec">
        <caption className="spec__caption">Test 3&nbsp;: 16 modifications envoyées d’un coup sans attendre, puis 6 autres visant leurs numéros. Attendre chacune n’aurait rien prouvé.</caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Mesure</span>
            </th>
            <th scope="col">Fil principal</th>
            <th scope="col">Worker</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">numéros renvoyés</th>
            <td>1..16 dans l’ordre</td>
            <td>1..16 dans l’ordre</td>
          </tr>
          <tr>
            <th scope="row">modifications · octets</th>
            <td>
              <span className="fig">7 · 910</span>
            </td>
            <td>
              <span className="fig">7 · 910</span>
            </td>
          </tr>
          <tr>
            <th scope="row">empreinte du journal</th>
            <td>
              <span className="fig">ea77112d…</span>
            </td>
            <td>
              <span className="fig">ea77112d…</span> identique
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Une règle comme «&nbsp;toutes les modifications passent par le même point&nbsp;» ne doit pas dépendre de la mémoire de quelqu’un. Un test
        échoue donc si l’on ajoute un autre point d’entrée, si l’on crée un moteur ailleurs ou si l’on contourne la règle. J’ai vérifié les trois cas
        en cassant le code exprès et en regardant le test échouer.
      </p>

      <p>
        Au bout de cinq jours, il a fallu corriger la règle. Deux parties de l’application créent leur propre moteur pour une bonne raison, l’export
        par lot et son panneau de réglages, pour une photo que vous n’êtes <em>pas</em> en train de modifier. Si elles passaient par le même point,
        leurs modifications iraient dans le journal de la photo ouverte&nbsp;: annuler appliquerait les changements d’une autre photo, et un lot de
        quarante photos attendrait derrière la vôtre. La première version de la règle disait «&nbsp;toutes les modifications&nbsp;», un test
        l’exigeait, et le moyen le plus facile de la respecter était d’introduire ce bug. Il fallait préciser la règle, pas changer le code.
      </p>

      <p>
        Il restait un détail. Le fil principal parle au moteur par un objet intermédiaire qui transmet chaque appel au worker. Si cet intermédiaire
        acceptait n’importe quel nom, l’application obtiendrait toujours oui à la question «&nbsp;cette version gère-t-elle X&nbsp;?&nbsp;», même
        quand c’est faux. Au démarrage, le worker lit donc la liste des fonctions du vrai moteur et l’envoie, et l’intermédiaire n’accepte que ces
        noms. Un test demande une fonction qui n’existe pas et vérifie que la réponse est non.
      </p>

      <h2 id="truthy">Une promesse n’est pas une réponse</h2>

      <p>
        C’était la partie la plus difficile du projet, car elle n’a jamais produit de message d’erreur. Quand un appel passe par le worker, la réponse
        n’arrive plus tout de suite. On reçoit une promesse&nbsp;: un objet JavaScript qui dit que la réponse viendra plus tard. Le problème apparaît
        quand le code traite la promesse comme si c’était la réponse. À la question «&nbsp;y a-t-il quelque chose ici&nbsp;?&nbsp;», il répondra
        toujours oui, car la promesse est déjà quelque chose, même si la réponse finale est «&nbsp;rien&nbsp;».
      </p>

      <p>
        Par exemple, une vérification comme <code>if (!tool.has_source())</code> se lit comme avant. Mais si le <code>await</code> manque, elle
        examine la promesse et non la réponse, donc elle laisse toujours passer. Il n’y a aucune erreur, et l’outil fait exactement ce que la
        vérification devait empêcher.
      </p>

      <p>
        J’ai trouvé pire. Une promesse transformée en liste donne une liste vide, qui compte elle aussi comme «&nbsp;quelque chose&nbsp;». Une
        vérification écrite pour repérer une valeur absente ne se déclenchait donc jamais, et les calculs suivants donnaient <code>NaN</code> pour un
        lot entier. Un autre appel dit si un calque avait du texte à aplatir. Sans <code>await</code>, la réponse semble toujours être oui, et chaque
        export vous aurait averti, sans raison, que votre historique de rétablissement était perdu.
      </p>

      <p>
        TypeScript ne détecte pas cette erreur. Une fonction qui renvoie la promesse d’un nombre peut être utilisée là où l’on attend une fonction qui
        ne renvoie rien, car le résultat est censé être ignoré. L’un des gestionnaires de la plume était dans ce cas. Le changement aurait passé le
        contrôle des types, alors qu’une vérification <code>typeof id === "number"</code> devenait toujours fausse et que les tracés de la plume ne
        restaient plus sélectionnés.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>
          Un retour <code>void</code> ne prouve pas que personne ne s’en sert.
        </p>
      </blockquote>

      <p>
        J’ai donc fixé une limite qui ne peut que baisser, comme pour la taille des fichiers dans <Link to="/blog/entropy-is-the-default">l’article
        sur l’entropie</Link>. Un test fixe le nombre d’appels qui lisent encore la réponse comme avant. Un script, et non une liste tenue à la main,
        dit lesquels restent. Et pour chaque série de changements, j’ai remis l’erreur pour vérifier qu’un test échouait. Deux fois, les tests ont
        trouvé ce que le script ne pouvait pas voir, car il ne lit que la ligne de l’appel, pas la suivante.
      </p>

      <h2 id="numbers">Les chiffres</h2>

      <p>
        La vitesse n’a jamais été le problème. J’ai mesuré la communication entre les deux fils avant de commencer, et la difficulté était en fait le
        nombre d’appels à modifier.
      </p>

      <blockquote className="post__quote" cite={repoFile(FEASIBILITY)}>
        <p>L’obstacle n’est pas la latence. Ce sont 117 lectures synchrones.</p> <cite className="post__quote-cite">{" "}
        <Repo path={FEASIBILITY}>docs/15.1-Engine-Worker-Feasibility.md</Repo> </cite>
      </blockquote>

      <table className="spec">
        <caption className="spec__caption">Mesuré, pas estimé. Des médianes, sauf mention contraire.</caption>
        <thead>
          <tr>
            <th scope="col">Mesure</th>
            <th scope="col">Résultat</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Aller-retour vers le worker, message vide, 50 essais</th>
            <td>
              <span className="fig">0,100&nbsp;ms</span> en médiane · 0,300&nbsp;ms au pire sur 20 · <span className="muted">0,6&nbsp;% d’une image</span>
            </td>
          </tr>
          <tr>
            <th scope="row">Première netteté sur une photo de 48&nbsp;Mo, fil principal contre worker</th>
            <td>
              468,6&nbsp;ms → 483,6&nbsp;ms (<span className="fig">1,03×</span>)
            </td>
          </tr>
          <tr>
            <th scope="row">Dessiner une image, worker contre fil principal</th>
            <td>22,1&nbsp;ms contre 23,9&nbsp;ms</td>
          </tr>
          <tr>
            <th scope="row">Démarrage du worker, sans préparation contre préparé</th>
            <td>
              715,4&nbsp;ms contre <span className="fig">392,1&nbsp;ms</span>
            </td>
          </tr>
          <tr>
            <th scope="row">Endroits de l’application qui appellent le moteur</th>
            <td>
              206 au total&nbsp;: 77 n’attendent pas de réponse · <span className="fig">117 lisent la réponse</span> · 12 sur le chemin critique
            </td>
          </tr>
          <tr>
            <th scope="row">Mémoire partagée, en-têtes spéciaux, WebAssembly à plusieurs fils</th>
            <td className="muted">pas nécessaire</td>
          </tr>
          <tr>
            <th scope="row">Gel de la page par opération lourde</th>
            <td>
              129–137&nbsp;ms → <span className="fig">0</span>
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        La mémoire partagée n’a jamais été utilisée. Je l’ai testée et elle aurait marché, mais un worker qui a son propre moteur n’en a pas besoin.
        Ce projet avait déjà essayé WebAssembly à plusieurs fils, puis l’avait abandonné, car il était de 8 à 31 fois plus lent que la version simple.
        Nous avons publié la solution la plus simple qui fonctionnait.
      </p>

      <h2 id="stages">Six étapes, chacune utile seule</h2>

      <p>
        Le plan était divisé en étapes exprès. La une et la deux n’ajoutaient ni worker ni changement visible&nbsp;: elles faisaient passer chaque
        appel au moteur par un seul point et supprimaient le code qui lisait et écrivait sa mémoire en même temps. Elles valaient la peine d’être
        publiées même si la suite avait été annulée, et c’est pourquoi elles sont venues en premier. L’étape trois créait le worker, mais désactivé.
        La compilation ne l’incluait même pas, puisque rien ne l’utilisait encore, et c’est documenté ainsi.
      </p>

      <p>
        Chaque étape pouvait être annulée séparément, et le tout est resté derrière un interrupteur éteint pendant cinq semaines. Il a été activé pour
        tout le monde le 18 septembre 2026, dans la v8.32.
      </p>

      <h2 id="see-it">Voyez par vous-même</h2>

      <p>
        La limite que je décris vient d’une discussion de 2019 sur la spécification, et les navigateurs évoluent. Collez ceci dans la console de
        n’importe quelle page, dans chaque navigateur qui vous intéresse, et voyez laquelle des trois façons il utilise.
      </p>

      <CloneCode
        why="structuredClone passe par la même mécanique de transfert que postMessage"
        copied="copié en silence, byteLength vaut toujours"
        threw="erreur :"
      />

      <p>
        Dans l’éditeur, le worker est utilisé pour toutes les photos. Ajoutez <code>?ih_engine_worker=0</code> à l’adresse d’un onglet pour revenir au
        fil principal, lancez un flou sur une grande photo dans chacun, et regardez le pointeur. Le changement s’applique au chargement suivant. Il
        existe parce qu’un changement aussi important doit pouvoir être annulé depuis votre propre navigateur, sans attendre une nouvelle version.
      </p>

      <p className="post__actions">
        <a className="cta cta--fill" href={editorUrl()} {...external}>
          Ouvrir la bêta
        </a>
        <Repo path="app/src/workers/engine.worker.ts" className="cta">
          Lire engine.worker.ts
        </Repo>
      </p>

      <Sources label="Sources :">
        <Repo path={FEASIBILITY}>Faisabilité, phase 0</Repo>
        <Repo path="docs/15.3-Engine-Worker-A12-Design.md">Conception et épreuves de a12</Repo>
        <Repo path={ADR_024}>ADR-024</Repo>
        <Out href="https://surma.dev/things/is-postmessage-slow/">Surma, Is postMessage slow?</Out>
        <Out href="https://github.com/whatwg/html/issues/4601">whatwg/html #4601</Out>
        <Out href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects">MDN, Transferable objects</Out>
      </Sources>

      <p className="post__kicker">
        Le moteur travaille maintenant sur un autre fil, et la page ne se fige plus.
      </p>
    </>
  );
}
