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
        Activé pour tout le monde dans la v8.32, le 18 septembre 2026. Toutes les mesures ci-dessous viennent des archives du dépôt&nbsp;: l’<Repo path={ADR_024}>ADR-024</Repo>, la{" "}
        <Repo path={FEASIBILITY}>note de faisabilité</Repo> qui a ouvert la question, et la{" "}
        <Repo path="docs/15.2-Engine-Worker-A11-Finding.md">découverte sur le canevas transféré</Repo> qui a levé la dernière objection.
      </p>
      <PostAudio src="/audio/engine-in-a-worker.mp3" minutes={15} />

      <p>
        Imaginez un immense magasin de bricolage avec un seul employé. Il tient la caisse, répond au téléphone, remplit les rayons et vous accompagne allée 14 pour le maillet en
        caoutchouc, et il fait tout dans l’ordre, une chose à la fois&nbsp;; alors quand quelqu’un lui demande de scier quarante planches, toute la file à la caisse reste plantée là, à
        attendre. Voilà un onglet de navigateur. L’unique employé s’appelle le fil principal, et jusqu’en août c’est aussi lui qui se coltinait le gros travail sur les photos dans
        Image Horse.
      </p>

      <p>
        Le gros travail, c’est un programme appelé <code>stamp_tool</code> qui s’en charge, écrit en Rust et compilé pour tourner dans le navigateur. Chaque flou, chaque export,
        chaque lot tournait sur le même fil que celui qui dessine vos coups de pinceau. Une grosse opération figeait la page pendant{" "}
        <span className="fig">129 à 137&nbsp;ms</span>, et votre trait avançait par à-coups.
      </p>

      <p>
        La solution évidente, c’est un deuxième employé. Les navigateurs en ont un, il s’appelle Web Worker, et Image Horse s’en servait déjà pour compresser des photos en WebP et
        en JPEG. Celui-là marche parce que ce qu’on lui confie est petit, ou déjà en forme de simple bloc d’octets. Le moteur, c’est une autre paire de manches. S’il est rapide, c’est
        parce que l’écran lit directement dans la mémoire du moteur, sans copie entre les deux. Cet article raconte ce que devient cette astuce quand on dresse un mur entre le moteur
        et l’écran, et ce que j’ai fait à la place.
      </p>

      <Figure n={1} art={<Scene kind="threads" words={SCENE} />}>
        Où vit chaque chose à présent. Le moteur, sa mémoire et la surface de dessin sont dans l’arrière-boutique. Les demandes entrent avec un numéro et reçoivent une réponse&nbsp;; le{" "}
        <em>blit</em> de chaque image, l’appel qui met le dessin à l’écran, ne fait pas la queue.
      </Figure>

      <h2 id="doors">Trois portes, un mur</h2>

      <p>
        Il y a exactement trois façons de faire passer quelque chose d’un fil à l’autre, et le navigateur choisit selon ce qu’on lui tend. Dites-vous que vous déménagez un classeur
        dans l’arrière-boutique.
      </p>

      <table className="spec">
        <caption className="spec__caption">
          Comment se comporte chaque porte. C’est <em>l’expéditeur</em> qui paie.
        </caption>
        <thead>
          <tr>
            <th scope="col">Porte</th>
            <th scope="col">Mécanisme</th>
            <th scope="col">Coût</th>
            <th scope="col">L’expéditeur le garde&nbsp;?</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Copier</th>
            <td>Structured clone&nbsp;: photocopier chaque page</td>
            <td>Augmente avec la taille</td>
            <td className="muted">Oui, deux classeurs distincts</td>
          </tr>
          <tr>
            <th scope="row">Déplacer</th>
            <td>Transfer list&nbsp;: remettre les clés</td>
            <td>
              <span className="fig">O(1)</span>, le même prix à toute taille
            </td>
            <td className="muted">Non, l’ancienne clé n’ouvre plus rien, et s’en servir est une erreur</td>
          </tr>
          <tr>
            <th scope="row">Partager</th>
            <td>
              <code>SharedArrayBuffer</code>&nbsp;: un compte joint
            </td>
            <td>Gratuit après la première fois</td>
            <td className="muted">
              Oui, <em>les mêmes octets</em>, vus des deux pièces
            </td>
          </tr>
        </tbody>
      </table>

      <p>
        Déplacer est la porte qu’il vous faut pour tout ce qui est gros&nbsp;: la propriété change de mains et rien n’est copié. Le procédé consiste à <em>détacher</em> la mémoire&nbsp;: on la
        décroche de l’expéditeur, on la raccroche chez le destinataire. Et c’est précisément là que le moteur se heurte à un mur.
      </p>

      <p>
        La mémoire du moteur ne se détache pas. La spécification lui appose une marque interne que <code>postMessage</code> ne peut pas transporter, donc la remise échoue (
        <Out href="https://github.com/whatwg/html/issues/4601">whatwg/html&nbsp;#4601</Out>). Ce n’est pas un classeur qu’on fait rouler dans le couloir. C’est le plancher sur lequel
        le moteur se tient.
      </p>

      <Figure n={2} art={<Scene kind="doors" words={SCENE} />}>
        Les trois portes, et le mur. Copier double tout et se paie à l’octet. Déplacer est instantané et laisse l’expéditeur les mains vides. Partager, c’est un seul bloc visible des
        deux pièces. La mémoire du moteur est enchaînée à la sienne&nbsp;: elle tire, et la chaîne la ramène.
      </Figure>

      <aside className="post__callout">
        <p className="post__callout-title">Ce qui mord à la relecture, pas au développement</p>
        <p>
          Les navigateurs ne sont même pas d’accord sur la façon d’échouer. Firefox et Safari lèvent une erreur. Chrome, depuis 2014, <strong>fait une copie sans rien dire</strong>,
          une habitude plus vieille que WebAssembly, qui a survécu parce que des sites en dépendent. La version paresseuse <em>a donc l’air de marcher</em> dans Chrome, au prix fort
          de la copie, jusqu’au jour où quelqu’un ouvre Safari et où tout s’écroule. C’est l’artisan qui dit «&nbsp;t’inquiète, ça va tenir&nbsp;» et qui file avant que vous ne vous appuyiez
          dessus.
        </p>
      </aside>

      <h2 id="budgets">Pourquoi les pixels ne peuvent pas faire le voyage</h2>

      <p>
        Soit, copions-les. Copier est la porte par défaut, et elle n’est pas gratuite. Surma l’a mesuré sur cinq couples d’appareils et de navigateurs, et a trouvé que le temps suit
        presque exactement la taille de ce qu’on envoie (
        <Out href="https://surma.dev/things/is-postmessage-slow/">
          Surma, <em>Is postMessage slow?</em>
        </Out>
        ). Il en sort deux budgets.
      </p>

      <table className="spec">
        <caption className="spec__caption">Ce qu’on peut copier par message sans que ça se sente, même sur un téléphone lent.</caption>
        <thead>
          <tr>
            <th scope="col">Si vous…</th>
            <th scope="col">Budget de temps</th>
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

      <p>Mettez maintenant une image d’une photo Image Horse en face.</p>

      <Figure n={3} art={<PayloadChart say={CHART} />}>
        Copier les pixels à chaque trait est exclu d’emblée. Une image HD, c’est 810 fois le budget, et les confier est interdit par le mur ci-dessus. Les pixels ne peuvent tout
        simplement pas faire ce voyage.
      </Figure>

      <h2 id="canvas">Si la montagne ne vient pas à vous</h2>

      <p>
        Si les pixels ne peuvent pas aller à l’écran, l’écran va aux pixels. Le navigateur permet de sortir la surface de dessin d’un élément canvas (
        <code>transferControlToOffscreen()</code>) et de confier <em>cela</em> à l’arrière-boutique. Un message, une fois par canevas, et dès lors le worker dessine directement dessus.
        L’élément reste dans la page, où la mise en page le dimensionne toujours et où ce qui se superpose reste aligné avec lui. Le comptoir ne peut simplement plus dessiner dessus.
      </p>

      <p>
        On dirait plus de travail, et c’est moins. Le pire morceau de code de l’ancien trajet, celui qui lisait dans le moteur et écrivait à l’écran à chaque image, n’a pas besoin
        d’être réécrit avec des pincettes. Il disparaît. Et chaque argument contre le déménagement du canevas a été mesuré avant qu’on y croie&nbsp;: le zoom et le déplacement ont survécu 11
        fois sur 11 dans quatre navigateurs, les éléments superposés sont restés en place 9 fois sur 9, et le mode de dessin à faible latence a continué de marcher 4 fois sur 4.
      </p>

      <p>Pour que ça tienne, trois choses devaient déménager ensemble.</p>

      <table className="spec">
        <caption className="spec__caption">Qui vit où, après le déménagement.</caption>
        <thead>
          <tr>
            <th scope="col">Étape</th>
            <th scope="col">Avant</th>
            <th scope="col">Dans le worker</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Construire le moteur</th>
            <td className="muted">Construit au comptoir, puis remis</td>
            <td>Construit dans l’arrière-boutique, là où il tourne. Un moteur, un historique.</td>
          </tr>
          <tr>
            <th scope="row">Combiner les calques</th>
            <td className="muted">comptoir</td>
            <td>arrière-boutique</td>
          </tr>
          <tr>
            <th scope="row">Redimensionner le canevas</th>
            <td className="muted">
              <code>canvas.width = w</code>
            </td>
            <td>le worker redimensionne la surface, qui lui appartient</td>
          </tr>
          <tr>
            <th scope="row">Mettre l’image à l’écran</th>
            <td className="muted">lire la mémoire du moteur → copier → dessiner</td>
            <td>le même code, dans l’arrière-boutique, sur sa propre mémoire</td>
          </tr>
          <tr>
            <th scope="row">Passe le mur</th>
            <td className="muted">rien</td>
            <td>un «&nbsp;vas-y&nbsp;» par image, et personne n’attend de réponse</td>
          </tr>
        </tbody>
      </table>

      <Figure n={4} art={<Scene kind="canvas" controls words={SCENE} />}>
        <strong>À vous de jouer</strong>&nbsp;: lancez, parcourez ou sautez à l’une des quatre étapes. La surface quitte l’élément de la page et se pose à côté du moteur&nbsp;; dès lors, les
        pixels vont de la mémoire à l’écran sans sortir de l’arrière-boutique, et le seul trafic par image est un «&nbsp;vas-y&nbsp;» que personne n’attend.
      </Figure>

      <p>
        Le dessin dans l’arrière-boutique, c’est la même douzaine de lignes qu’avant au comptoir, avec les deux mêmes mises en garde. Il faut retrouver où sont les pixels à chaque
        appel, parce que lorsque le moteur réclame de la mémoire il reçoit un nouveau bloc, et tous les anciens pointeurs sont morts. Et il copie les pixels dans un tampon privé avant de
        dessiner, parce que dessiner à même la mémoire vive pendant que le moteur y écrit encore, c’est le bug «&nbsp;de la bouillie au bout de cinq traits&nbsp;» que Firefox m’a fait connaître.
      </p>

      <BlitCode file="engine.worker.ts : sans attendre de réponse, hors de la file" copy="une seule copie, côté worker" />

      <p>
        Remarquez ce qui n’y est <em>pas</em>&nbsp;: ni numéro, ni réponse, ni file d’attente. Dessiner l’image ne change rien à la photo&nbsp;; la faire patienter derrière les modifications en
        cours retarderait ce que vous voyez sans rien protéger, et l’aller-retour ainsi ajouté est exactement la lenteur que tout ce projet est là pour supprimer.
      </p>

      <h2 id="one-port">Une seule file, et dans l’ordre</h2>

      <p>
        Tout ce qui change <em>vraiment</em> la photo passe par une seule porte et attend son tour dans une file stricte. Ce n’est pas de la prudence pour la prudence. L’historique
        d’Image Horse est un grand livre de modifications, et il les inscrit <em>dans l’ordre où elles arrivent</em>&nbsp;; aucune ne porte son propre numéro. L’ordre d’arrivée des messages
        doit donc <em>être</em> l’ordre du grand livre, et ce n’est vrai que si toutes passent par une seule porte, une par une. Imaginez un rayon boucherie qui distribue des tickets mais
        a trois guichets qui appellent en même temps&nbsp;: tout le monde est servi, personne dans l’ordre, et voilà que le grand livre raconte que vous avez flouté la plaque avant de recadrer
        la photo, alors que c’était l’inverse, et annuler défait la mauvaise chose sans un mot.
      </p>

      <p>
        Chaque demande porte un numéro qui ne fait que monter, donc deux demandes en route ne peuvent pas se chiper leurs réponses&nbsp;; une demande dépassée peut être annulée avant de
        s’exécuter&nbsp;; et si le moteur plante, la demande échoue haut et fort au lieu de rester suspendue pour toujours. Le premier brouillon n’avait rien de tout cela.
      </p>

      <Figure n={5} art={<Queue />}>
        La porte qui sait dire non. Les modifications envoyées sans attendre arrivent dans la file du worker dans leur ordre d’envoi et s’écoulent une à une vers le grand livre&nbsp;; un ticket
        annulé est refusé, pas sauté. Essayé pour de vrai avec 16 modifications en route à la fois, le grand livre de l’arrière-boutique est sorti identique, à l’octet près, à celui de
        l’ancien comptoir.
      </Figure>

      <table className="spec">
        <caption className="spec__caption">
          Épreuve 3, la bousculade&nbsp;: 16 modifications lancées d’un coup sans attendre, puis 6 autres visant leurs numéros. Attendre poliment chacune n’aurait rien prouvé.
        </caption>
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">Mesure</span>
            </th>
            <th scope="col">Comptoir</th>
            <th scope="col">Arrière-boutique</th>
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
            <th scope="row">empreinte du grand livre</th>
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
        Une règle comme «&nbsp;toutes les modifications passent par la porte&nbsp;», il ne faut pas compter sur sa mémoire pour la respecter, mais sur un test. Il y en a donc un qui échoue si
        quelqu’un ouvre une deuxième porte, construit un moteur ailleurs ou se faufile par l’interstice. Les trois cas ont été vérifiés en cassant le code exprès et en regardant le test
        virer au rouge.
      </p>

      <p>
        Au bout de cinq jours, la règle a eu besoin d’une correction, et c’est la moitié intéressante. Deux parties de l’application construisent à bon droit leur propre moteur, l’export
        par lot et le panneau de réglages derrière lui, pour une photo que vous n’êtes <em>pas</em> en train de modifier. Les faire passer par la porte principale mettrait leurs
        modifications dans le grand livre de la photo ouverte&nbsp;: annuler rejouerait des changements sur une photo que vous n’avez jamais ouverte, et un lot de quarante photos ferait la queue
        derrière votre unique image. La première version de la règle disait «&nbsp;toutes les modifications&nbsp;», un test l’exigeait mot pour mot, et le plus simple pour le satisfaire était
        d’introduire le bug. C’était à la règle d’être plus précise, pas au code d’être plus docile.
      </p>

      <p>
        Encore une chose que la porte devait réussir. Le comptoir parle au moteur par l’intermédiaire d’une doublure qui transmet chaque appel à l’arrière-boutique. Une doublure qui
        répondrait «&nbsp;bien sûr, j’ai ça&nbsp;» à tout ferait dire oui à chaque «&nbsp;cette version gère-t-elle X&nbsp;?&nbsp;» de l’application, pour n’importe quel X, à jamais. Au démarrage, le worker lit
        donc la liste des fonctions du vrai moteur et l’envoie, et la doublure ne transmet que ces noms-là. Une liste que le moteur a écrite sur lui-même ne peut pas s’écarter du moteur,
        et le test qui demande une fonction inexistante et reçoit un «&nbsp;non&nbsp;» est celui qui prouve que la porte est bien gardée.
      </p>

      <h2 id="truthy">Un tiens vaut mieux que deux tu l’auras</h2>

      <p>
        Voici la partie du projet qui m’a coûté le plus de sommeil, et elle n’a jamais produit le moindre message d’erreur. Quand un appel déménage dans l’arrière-boutique, la réponse ne
        vient plus tout de suite. Vous recevez une promesse, c’est-à-dire, en JavaScript, une reconnaissance de dette&nbsp;: «&nbsp;la réponse arrive&nbsp;». Si vous avez déjà regardé des produits
        dérivés, vous connaissez le piège. Un contrat à terme sur mille barils de pétrole, ce ne sont pas mille barils de pétrole, et si vous vérifiez votre entrepôt en demandant «&nbsp;est-ce
        que j’ai un papier qui parle de pétrole&nbsp;?&nbsp;», la réponse est toujours oui. Les Hollandais l’ont appris avec les contrats de tulipes en 1637, et depuis c’est une valeur sûre pour
        perdre de l’argent. Il ne faut pas vendre la peau de l’ours.
      </p>

      <p>
        Dans le code, une garde comme <code>if (!tool.has_source())</code> se lit très bien après le déménagement. Mais si le <code>await</code> manque, ce qu’on vérifie est désormais une
        reconnaissance de dette, et une reconnaissance de dette n’est jamais «&nbsp;rien&nbsp;», donc la garde laisse toujours passer. Aucune erreur, aucune trace, et l’outil fait en silence
        exactement ce que la garde était là pour empêcher.
      </p>

      <p>
        Plus je creusais, pires étaient les variantes. Transformez une reconnaissance de dette en liste et vous obtenez une liste vide, qui compte elle aussi comme «&nbsp;quelque chose&nbsp;»&nbsp;: une
        vérification écrite exprès pour repérer une valeur absente ne pouvait donc jamais se déclencher, et le calcul en aval changeait un lot entier en <code>NaN</code>. Un appel au moteur
        dit si un calque avait du texte à aplatir&nbsp;; sans <code>await</code>, on lit «&nbsp;oui&nbsp;» dès le premier calque passé, et chaque export vous aurait annoncé que votre historique de
        rétablissement était perdu.
      </p>

      <p>
        TypeScript ne vous sauve pas ici, et la raison mérite d’être écrite. Une fonction qui rend la promesse d’un nombre a le droit d’occuper une place marquée «&nbsp;ne rend rien&nbsp;», parce
        qu’une promesse qu’on va ignorer, techniquement, c’est rien. L’un des gestionnaires de la plume occupait exactement ce genre de place&nbsp;: le déménagement aurait passé le contrôle des
        types sans une égratignure pendant qu’une vérification <code>typeof id === "number"</code> devenait fausse en silence et que les tracés de la plume cessaient de rester
        sélectionnés.
      </p>

      <blockquote className="post__quote post__quote--pull">
        <p>
          Un retour <code>void</code> ne prouve pas que personne ne s’en sert.
        </p>
      </blockquote>

      <p>
        J’y ai donc mis un cliquet, comme pour la taille des fichiers dans <Link to="/blog/entropy-is-the-default">l’article sur l’entropie</Link>. Un test fixe le nombre d’appels qui lisent
        encore la réponse à l’ancienne, et ce nombre ne peut que baisser&nbsp;; c’est un script, pas une liste tenue à la main, qui fait autorité sur ce qui reste&nbsp;; et chaque série a été vérifiée
        en remettant le bug et en s’assurant qu’un test virait au rouge. Deux fois, les tests ont attrapé ce que le script, par construction, ne pouvait pas voir, car il lit la ligne où se
        fait l’appel, et une garde une ligne plus bas est invisible de là.
      </p>

      <h2 id="numbers">Les chiffres</h2>

      <p>
        La vitesse n’a jamais été l’obstacle. J’ai mesuré le mur entre les deux pièces avant d’écrire une ligne du déménagement, et le véritable obstacle s’est révélé être un problème de
        comptage.
      </p>

      <blockquote className="post__quote" cite={repoFile(FEASIBILITY)}>
        <p>L’obstacle n’est pas la latence. L’obstacle, ce sont 117 lectures synchrones.</p>
        <cite className="post__quote-cite">
          <Repo path={FEASIBILITY}>docs/15.1-Engine-Worker-Feasibility.md</Repo>
        </cite>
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
            <th scope="row">Aller-retour vers l’arrière-boutique, message vide, 50 essais</th>
            <td>
              <span className="fig">0,100&nbsp;ms</span> en médiane · 0,300&nbsp;ms au pire sur 20 · <span className="muted">0,6&nbsp;% d’une image</span>
            </td>
          </tr>
          <tr>
            <th scope="row">Netteté à froid sur une photo de 48&nbsp;Mo, comptoir contre arrière-boutique</th>
            <td>
              468,6&nbsp;ms → 483,6&nbsp;ms (<span className="fig">1,03×</span>)
            </td>
          </tr>
          <tr>
            <th scope="row">Dessiner une image, arrière-boutique contre comptoir</th>
            <td>22,1&nbsp;ms contre 23,9&nbsp;ms</td>
          </tr>
          <tr>
            <th scope="row">Mise en route de l’arrière-boutique, à froid contre préchauffée</th>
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
            <td className="muted">rien de tout cela</td>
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
        La troisième porte, la mémoire partagée, n’a jamais été ouverte. Elle a été testée et aurait marché, mais une arrière-boutique qui possède son propre moteur et échange la propriété
        de quelques gros objets s’en passe très bien, et ce projet avait déjà essayé une fois WebAssembly à plusieurs fils, avant de l’abandonner parce qu’il était de 8 à 31 fois plus lent
        que la version simple. Ce qui est sorti, c’est la solution la plus simple qui pouvait marcher.
      </p>

      <h2 id="stages">Six étapes, chacune bonne à livrer</h2>

      <p>
        Le plan était découpé en étapes, à dessein. La une et la deux n’ajoutaient aucun worker et ne changeaient rien de visible&nbsp;: elles plaçaient chaque appel au moteur derrière une seule
        porte et supprimaient les endroits qui lisaient et écrivaient la mémoire du moteur d’un même souffle. Elles valaient la peine d’être livrées même si la suite avait été abandonnée,
        et c’est pour cela qu’elles passent en premier. L’étape trois construisait l’arrière-boutique et la laissait éteinte&nbsp;; la compilation ne l’incluait même pas, puisque rien ne
        l’utilisait encore. C’est écrit tel quel, sans enjoliver.
      </p>

      <p>
        Chaque étape pouvait être défaite séparément, et le tout est resté derrière un interrupteur éteint pendant cinq semaines. Il a été allumé pour tout le monde le 18 septembre 2026,
        dans la v8.32.
      </p>

      <h2 id="see-it">Voyez par vous-même</h2>

      <p>
        Le mur est une affirmation tirée d’une discussion de 2019 sur la spécification, et les navigateurs évoluent. Collez ceci dans la console de n’importe quelle page, dans chaque
        navigateur qui vous importe, et voyez quelle porte il prend.
      </p>

      <CloneCode
        why="structuredClone passe par la même mécanique de transfert que postMessage"
        copied="copié en silence, byteLength vaut toujours"
        threw="erreur :"
      />

      <p>
        Et dans l’éditeur lui-même, l’arrière-boutique est la norme pour chaque photo. Ajoutez <code>?ih_engine_worker=0</code> à l’adresse pour remettre un onglet au comptoir, lancez un flou
        sur une grande photo dans chacun, et regardez le pointeur. Cela prend effet au chargement suivant, comme tous les coupe-circuits de cette application. Il est là parce qu’un changement
        de cette taille doit pouvoir se défaire depuis votre propre navigateur, sans attendre que je sorte une version.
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

      <p className="post__kicker">Le moteur travaille désormais dans l’arrière-boutique. L’onglet, lui, n’a plus qu’à peindre.</p>
    </>
  );
}
