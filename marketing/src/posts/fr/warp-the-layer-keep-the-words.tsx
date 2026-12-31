import PostAudio from "../../components/PostAudio";
import { Figure, Out, Repo, Sources } from "../parts";
import { LayerFigure } from "../warp-the-layer-keep-the-words.shared";

export default function WarpTheLayerKeepTheWords() {
  return (
    <>
      <p className="post__sourcenote">
        Décrit les outils Perspective, Distorsion et Inclinaison au 2 décembre 2026. Un test,{" "}
        <Repo path="e2e/perspective-vector.spec.ts">perspective-vector.spec.ts</Repo>, vérifie les trois modes dans le véritable éditeur.
      </p>
      <PostAudio src="/audio/warp-the-layer-keep-the-words.mp3" minutes={5} />

      <p>
        Image Horse a depuis un moment un outil de perspective&nbsp;: on fait glisser quatre coins, puis on clique sur Appliquer. Il a trois modes,
        qui partagent le même cadre. <strong>Perspective</strong> reproduit en miroir le coin que vous tirez&nbsp;: un rectangle devient un trapèze,
        comme un immeuble vu d’en bas. <strong>Distorsion</strong> laisse déplacer chaque coin n’importe où. <strong>Inclinaison</strong> fait glisser
        un coin le long de son bord.
      </p>

      <p>
        Il avait aussi un défaut important. Si vous cliquiez d’abord sur un carré ou une légende, seul cet objet était déformé, et il restait
        modifiable. Si vous ne cliquiez sur rien, l’outil ne déformait <em>que les pixels</em> de la photo, et la légende posée dessus ne bougeait
        pas. Le seul moyen de les déplacer ensemble était d’aplatir le texte dans l’image, et il n’était alors plus possible de corriger une faute.
      </p>

      <h2 id="target">Choisir la cible&nbsp;: le calque, ou un seul objet</h2>

      <p>
        Le panneau a maintenant une ligne <strong>Cible</strong> avec deux choix, sur les mêmes boutons que dans le reste de l’éditeur.
      </p>

      <ul>
        <li>
          <strong>Calque</strong> est le choix par défaut. Le cadre entoure tout ce qui se trouve sur le calque actif&nbsp;: la photo, chaque texte et
          chaque forme. Appliquer déforme le tout en <strong>une seule étape</strong>. Appuyez une fois sur Ctrl+Z, et la photo, la légende et le
          carré reviennent ensemble.
        </li>
        <li>
          <strong>Objet</strong> ne déforme qu’une chose. Cliquez dessus sur le canevas, choisissez-la dans la liste Resélectionner, ou faites un clic
          droit sur une forme puis <em>Transformer l’objet</em>. Si rien n’est choisi, ni le cadre ni le bouton Appliquer n’apparaissent.
        </li>
      </ul>

      <p>
        Cette dernière règle est celle qui compte le plus pour moi. L’ancien outil, quand il n’avait pas d’objet, déformait les pixels sans prévenir.
        Désormais, Objet ne devient jamais Calque sans le dire, et Calque n’aplatit jamais rien. Un calque masqué n’est pas transformé&nbsp;: le
        panneau dit <em>Le calque est masqué</em> et Appliquer reste inactif.
      </p>

      <Figure
        n={1}
        art={
          <LayerFigure label="À gauche, un calque avec une photo, une légende et un carré. À droite, le même calque déformé en trapèze. La photo, le cadre de la légende et le carré ont tous suivi la même perspective." />
        }
      >
        Un calque, une déformation. Le cadre de la légende et le carré de droite sont les rectangles de gauche avec la même perspective que la photo.
        La légende reste du texte&nbsp;: chaque objet reçoit ses quatre nouveaux coins, et les mots sont dessinés d’après eux.
      </Figure>

      <h2 id="how">Comment le texte reste modifiable</h2>

      <p>
        Déformer par quatre coins est une opération mathématique qu’on appelle une homographie. Son avantage est que quatre points la déterminent
        entièrement&nbsp;: si l’on sait où vont les quatre coins, on sait où va n’importe quel autre point.
      </p>

      <p>
        Dans Image Horse, chaque texte et chaque forme garde déjà ses quatre coins, sous forme de fractions de son cadre. C’est pourquoi une légende
        déformée reste modifiable&nbsp;: le moteur dessine les mots, puis les ajuste à ces coins. Déformer un calque ne demande rien de nouveau au
        moteur. Pour chaque objet, on prend les quatre coins où il est dessiné <em>à cet instant</em>, on leur applique la déformation du calque, et
        on enregistre le résultat dans l’objet.
      </p>

      <p>
        Comme quatre points déterminent une homographie, ce n’est pas une approximation. Un point au milieu de la légende se retrouve exactement au
        même endroit que ce point de la photo, et un test unitaire le vérifie. Si un objet était déjà incliné, la nouvelle déformation s’ajoute à
        l’ancienne.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Ce qui n’a pas changé</p>
        <p>
          Le format d’enregistrement. Le journal des modifications note les trois mêmes sortes d’étape qu’avant&nbsp;: déformer ces pixels, donner ces
          coins à ce texte, donner ces coins à cette forme. Elles sont maintenant réunies en une seule étape. Un fichier enregistré aujourd’hui
          s’ouvre dans la version d’hier, et rejouer le journal redonne la même image.
        </p>
      </aside>

      <h2 id="tested">Comment nous l’avons testé</h2>

      <p>
        Le test complet place une photo, une légende et un carré sur un même calque, puis utilise les trois modes dans le véritable éditeur, dans
        Chromium&nbsp;: il tire un coin, clique sur Appliquer et lit le résultat dans le moteur. La photo a changé, le carré et la légende portent une
        déformation, la légende dit toujours <code>Hello</code>, le compteur d’annulation a augmenté d’exactement un, et un seul Ctrl+Z rétablit les
        trois. Deux autres tests vérifient les cas sans effet&nbsp;: Objet sans rien de choisi n’a pas de cadre, et un calque masqué ne peut pas être
        déformé.
      </p>

      <h2 id="chrome">Pendant ce temps, dans Chrome</h2>

      <p>
        Le navigateur commence à faire quelque chose de semblable. Chrome mène un essai public (<em>origin trial</em>) appelé{" "}
        <Out href="https://developer.chrome.com/blog/html-in-canvas-origin-trial">HTML-in-Canvas</Out>. Une page peut y dessiner de vrais éléments
        HTML (du texte, des champs de formulaire, des mises en page entières) dans un <code>&lt;canvas&gt;</code> avec{" "}
        <code>drawElementImage()</code>, puis les transformer comme tout autre élément du canevas. Les{" "}
        <Out href="https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/expose-canvas-content-to-browser-features.md.txt">conseils
        de Google</Out> portent sur ce qui m’intéresse ici&nbsp;: que les fonctions du navigateur reconnaissent encore ce contenu, au lieu de n’y voir
        que des pixels.
      </p>

      <p>
        Pour être clair&nbsp;: <strong>Image Horse n’utilise pas HTML-in-Canvas.</strong> La déformation de calque est calculée par notre propre
        moteur, et elle marche dans tous les navigateurs compatibles avec l’éditeur. HTML-in-Canvas est encore une expérience, et elle évolue&nbsp;:
        l’attribut qui l’active sur un canevas <Out href="https://developer.chrome.com/blog/html-in-canvas-ot-changes">a changé de nom pendant
        l’essai</Out>. J’aimerais l’essayer pour des modèles graphiques faits de vrai HTML, mais il n’entrera pas dans l’éditeur tant que ce sera un
        essai. S’il y entre un jour, la règle sera la même&nbsp;: on peut tout transformer, mais le texte reste du texte.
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
