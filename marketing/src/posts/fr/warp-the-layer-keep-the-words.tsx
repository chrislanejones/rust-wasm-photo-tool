import PostAudio from "../../components/PostAudio";
import { Figure, Out, Repo, Sources } from "../parts";
import { LayerFigure } from "../warp-the-layer-keep-the-words.shared";

export default function WarpTheLayerKeepTheWords() {
  return (
    <>
      <p className="post__sourcenote">
        Décrit les outils Perspective, Distorsion et Inclinaison au 2 décembre 2026. Ce qui est raconté ici est surveillé par{" "}
        <Repo path="e2e/perspective-vector.spec.ts">perspective-vector.spec.ts</Repo>, qui fait passer le véritable éditeur par les trois modes.
      </p>
      <PostAudio src="/audio/warp-the-layer-keep-the-words.mp3" minutes={5} />

      <p>
        Image Horse a depuis un moment un outil de perspective&nbsp;: quatre coins, on les fait glisser, Appliquer. Il se déclinait en trois parfums autour d’un même
        cadre. <strong>Perspective</strong> reproduit en miroir le coin que vous tirez&nbsp;: un rectangle devient un trapèze, comme un immeuble vu d’en bas.{" "}
        <strong>Distorsion</strong> laisse chaque coin aller où il veut. <strong>Inclinaison</strong> fait glisser un coin le long de son bord.
      </p>

      <p>
        Il avait aussi un angle mort, et pas un petit. Si vous cliquiez d’abord sur un carré ou une légende, la déformation touchait ce seul objet, qui restait
        modifiable. Si vous ne cliquiez sur rien, le cadre entourait la photo et la déformation ne déplaçait <em>que les pixels</em>. La légende que vous aviez
        tapée dessus ne bougeait pas d’un poil, et flottait au-dessus d’une photo qui s’était penchée sous elle. Le seul moyen de les bouger ensemble était
        d’aplatir le texte dans l’image, et un mot aplati n’est plus que la photo d’un mot. On ne corrige pas une coquille sur une photo.
      </p>

      <h2 id="target">Choisir sa cible&nbsp;: le calque, ou un seul objet</h2>

      <p>
        Le panneau a maintenant une ligne <strong>Cible</strong> avec deux choix, sur les mêmes boutons que partout ailleurs dans l’éditeur.
      </p>

      <ul>
        <li>
          <strong>Calque</strong> est choisi d’office. Le cadre entoure tout ce qui se trouve sur le calque actif&nbsp;: la photo, chaque texte, chaque forme. Appliquer
          déforme le tout, et c’est <strong>une seule étape</strong>. Appuyez une fois sur Ctrl+Z, et la photo, la légende et le carré reviennent ensemble.
        </li>
        <li>
          <strong>Objet</strong> ne déforme qu’une chose. Cliquez dessus sur le canevas, choisissez-la dans la liste Resélectionner, ou faites un clic droit sur
          une forme puis <em>Transformer l’objet</em>. Si rien n’est choisi, il n’y a ni cadre ni bouton Appliquer&nbsp;: seulement les objets, prêts à être cliqués.
        </li>
      </ul>

      <p>
        Cette dernière ligne est la règle à laquelle je tiens le plus. Quand l’ancien outil n’avait pas d’objet, il déformait les pixels sans rien dire. Désormais,
        Objet ne se change jamais en Calque en douce, et Calque n’aplatit jamais rien. Un calque masqué n’est pas transformé du tout&nbsp;: le panneau dit{" "}
        <em>Le calque est masqué</em> et Appliquer reste inactif.
      </p>

      <Figure
        n={1}
        art={
          <LayerFigure label="À gauche, un calque avec une photo, une légende et un carré. À droite, le même calque déformé en trapèze. La photo, le cadre de la légende et le carré ont tous suivi la même perspective." />
        }
      >
        Un calque, une déformation. Le cadre de la légende et le carré de droite sont les rectangles de gauche passés dans la même perspective que la photo. La
        légende reste du texte&nbsp;: chaque objet reçoit ses quatre nouveaux coins, et les mots sont dessinés à travers eux.
      </Figure>

      <h2 id="how">Comment les mots s’en sortent</h2>

      <p>
        Déformer par quatre coins, c’est une opération mathématique précise qu’on appelle une homographie. Ce qu’elle a de pratique, c’est que quatre points la
        déterminent entièrement&nbsp;: dites-moi où vont quatre coins, et tous les autres points suivent.
      </p>

      <p>
        Dans Image Horse, chaque texte et chaque forme garde déjà ses quatre coins à lui, sous forme de fractions de son propre cadre. C’est ce qui permet à une
        légende déformée de rester modifiable&nbsp;: le moteur dessine les mots, puis les plie à travers ces coins. Déformer un calque ne demande donc rien de nouveau
        au moteur. Pour chaque objet, on prend les quatre coins où il est dessiné <em>à cet instant</em>, on les passe dans la déformation du calque, et on rend
        les quatre réponses à l’objet.
      </p>

      <p>
        Comme quatre points déterminent une homographie, ce n’est pas une approximation. Un point au milieu de la légende tombe exactement là où tombe le même point
        de la photo. Un des tests unitaires vérifie précisément cela. Et un objet déjà penché reçoit la nouvelle déformation par-dessus l’ancienne, sans la perdre.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Ce qui n’a pas changé</p>
        <p>
          Le format d’enregistrement. Le journal des modifications note les trois mêmes sortes d’étape qu’avant&nbsp;: déformer ces pixels, donner ces coins à ce texte,
          donner ceux-là à cette forme. Elles sont juste réunies en une seule étape. Un fichier enregistré aujourd’hui s’ouvre dans la version d’hier, et rejouer le
          journal redonne la même image.
        </p>
      </aside>

      <h2 id="tested">Testé à l’ancienne</h2>

      <p>
        Le test de bout en bout pose une photo, une légende et un carré sur un même calque, puis fait passer les trois modes par le vrai éditeur dans Chromium&nbsp;:
        tirer un coin, cliquer sur Appliquer, demander au moteur ce qu’il a maintenant. La photo a changé, le carré porte une déformation, la légende aussi et dit
        toujours <code>Hello</code>, le compteur d’annulation a pris exactement un, et un seul Ctrl+Z remet les trois en place. Deux autres tests vérifient les
        refus&nbsp;: Objet sans rien de choisi n’a pas de cadre, et on ne peut rien appliquer à un calque masqué.
      </p>

      <h2 id="chrome">Pendant ce temps, dans Chrome</h2>

      <p>
        Le navigateur commence à prendre le même chemin. Chrome mène un essai public (<em>origin trial</em>) appelé{" "}
        <Out href="https://developer.chrome.com/blog/html-in-canvas-origin-trial">HTML-in-Canvas</Out>. Une page peut y dessiner de vrais éléments HTML (du texte,
        des champs de formulaire, des mises en page entières) dans un <code>&lt;canvas&gt;</code> avec <code>drawElementImage()</code>, puis les transformer comme
        n’importe quoi d’autre sur le canevas. Les{" "}
        <Out href="https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/expose-canvas-content-to-browser-features.md.txt">
          conseils de Google
        </Out>{" "}
        portent justement sur ce qui m’intéresse ici&nbsp;: garder ce contenu visible pour les fonctions du navigateur, au lieu d’en faire des pixels anonymes.
      </p>

      <p>
        Pour qu’il n’y ait pas de malentendu&nbsp;: <strong>Image Horse n’utilise pas HTML-in-Canvas.</strong> La déformation de calque décrite plus haut, ce sont les
        maths de notre propre moteur, et elle marche dans tous les navigateurs où tourne l’éditeur. HTML-in-Canvas est encore une expérience, et ça bouge toujours&nbsp;:
        l’attribut qui l’active sur un canevas{" "}
        <Out href="https://developer.chrome.com/blog/html-in-canvas-ot-changes">a changé de nom en cours d’essai</Out>. Il est sur ma liste, pour des visuels à
        gabarit faits de vrai HTML, et il n’entrera pas dans l’éditeur tant que ce sera un essai. S’il y entre un jour, la règle de cet article tient toujours&nbsp;:
        transformez tout, mais que les mots restent des mots.
      </p>

      <Sources label="Sources :">
        <Repo path="app/src/lib/perspectiveLayer.ts">perspectiveLayer.ts</Repo>
        <Repo path="app/src/hooks/usePerspectiveTool.ts">usePerspectiveTool.ts</Repo>
        <Repo path="e2e/perspective-vector.spec.ts">perspective-vector.spec.ts</Repo>
        <Out href="https://developer.chrome.com/blog/html-in-canvas-origin-trial">L’essai HTML-in-Canvas</Out>
        <Out href="https://groups.google.com/a/chromium.org/g/Blink-dev/c/t_nGEmJ_v4s">Intent to Experiment (blink-dev)</Out>
      </Sources>
    </>
  );
}
