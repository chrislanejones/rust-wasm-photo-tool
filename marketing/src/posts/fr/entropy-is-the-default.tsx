import PostAudio from "../../components/PostAudio";
import { Scene } from "../entropy.figures";
import { Figure, Repo } from "../parts";

const SCENE = {
  "Lines per file": "Lignes par fichier",
  "the five pinned caps · ui/ for scale": "les cinq plafonds · ui/ pour l’échelle",
  "the max-lines ceiling": "le plafond max-lines",
  "components/ui/ · 31 files · none over 900": "components/ui/ · 31 fichiers · aucun au-dessus de 900",
  "900 · max-lines · the five caps are errors since 09-26": "900 · max-lines · les cinq plafonds sont des erreurs depuis le 26/09",
  "3,250 → 3,806 while it was being dismantled": "3 250 → 3 806 pendant qu’on le découpait",
  "cap 3,564 — an error now, not a warning": "plafond 3 564 : une erreur désormais, plus un avertissement",
  "one primitive, one set of states": "une pièce, un jeu d’états",
  "call sites · schematic": "où il sert · schéma",
  "nine surfaces rendering the same control": "neuf écrans, le même bouton",
  "ui/ · the one definition": "ui/ · la seule définition",
  "Review panel": "Panneau Vérifier",
  "Layers list": "Liste des calques",
  "Settings sheet": "Paramètres",
  "New dialog": "Fenêtre Nouveau",
  "Gallery bar": "Barre de galerie",
  "Tool rail": "Barre d’outils",
  "Export pane": "Volet Exporter",
  "36px · until 2026-08-20": "36px · jusqu’au 20/08/2026",
  "title= instead of the shared tooltip": "title= au lieu de l’infobulle partagée",
  "a fix lands in the primitive": "un correctif arrive dans la pièce",
  "six pasted copies never get it": "les six copies collées ne l’auront jamais",
  "The primitive gets copied, not imported": "La pièce est copiée, pas importée",
  "The copies drift": "Les copies s’éloignent",
  "A fix lands — and reaches three of nine": "Un correctif arrive, et en touche trois sur neuf",
  "1 · A button exists in ui/. Nine surfaces need one. Three import it; six paste the markup, because that was faster on the day.":
    "1 · Il y a un bouton dans ui/. Neuf écrans en ont besoin. Trois l’importent ; six collent le code, parce que ce jour-là c’était plus rapide.",
  "2 · Nothing changes on purpose. One copy inherits 24px from the zoom controls, another gets 36px to match the tool rail, one swaps the shared tooltip for a title= attribute. Three vocabularies within about 200px of each other.":
    "2 · Personne ne change rien exprès. Une copie hérite de 24px des boutons de zoom, une autre prend 36px pour aller avec la barre d’outils, une troisième remplace l’infobulle partagée par un attribut title=. Trois versions différentes en 200px environ.",
  "3 · Someone fixes the disabled state in ui/. The three importers pick it up. The six copies do not. That is entropy: not one bad commit, just copies nobody re-synced.":
    "3 · Quelqu’un corrige l’état désactivé dans ui/. Les trois qui importent en profitent. Les six copies, non. C’est ça, l’entropie : pas un seul mauvais commit, juste des copies que personne n’a remises d’accord.",
  "pinned 27 Aug · errors since 26 Sep": "fixés 27/08 · erreurs 26/09",
  "the rule": "la règle",
  "an extraction lowers the cap in the same commit": "moins de code, plafond plus bas",
  "session hooks + a pure function": "hooks de session + une fonction pure",
  "cursor glyphs, arrow geometry": "curseurs, géométrie des flèches",
  "shared types, rubber-band previews": "types partagés, aperçus élastiques",
  "at its cap, left alone": "à son plafond, laissé tranquille",
  "contract test": "test de contrat",
  "merge arithmetic — up, and said so": "arithmétique de fusion : il monte, et c’est dit",
  "{n} lines across the five": "{n} lignes à eux cinq",
  "src/lib.rs had one too. Retired 09-25 — refactored often enough that a blocking count cost more than it caught.":
    "src/lib.rs en avait un aussi. Retiré le 25/09 : il est remanié si souvent qu’un plafond coûtait plus qu’il ne rapportait.",
  "Pinned at the sizes they were": "Fixés à la taille qu’ils avaient",
  "Four come down, one goes up": "Quatre descendent, un monte",
  "Where a ratchet was not worth keeping": "Là où le cliquet n’en valait pas la peine",
  "1 · On 27 August each of the five files past 900 lines was pinned at its exact size that day — not a round number, its measured size. The rule: this number only goes down, and an extraction lowers it in the same commit.":
    "1 · Le 27 août, chacun des cinq fichiers de plus de 900 lignes a été fixé à sa taille exacte du jour : pas un chiffre rond, la taille mesurée. La règle : ce nombre ne fait que descendre, et qui sort du code le baisse dans le même commit.",
  "2 · A month later, four are smaller and their caps came down with them. One is larger: the async contract test went 1,015 → 1,027 when a branch that lowered caps met a master that had grown the same files. It is written into eslint.config.mjs as merge arithmetic, because a cap that moves up quietly is the ratchet being unbolted.":
    "2 · Un mois plus tard, quatre ont diminué et leurs plafonds avec eux. Un a augmenté : le test de contrat est passé de 1 015 à 1 027 quand une branche qui baissait les plafonds a rencontré un master où ces mêmes fichiers avaient grandi. C’est écrit dans eslint.config.mjs comme de l’arithmétique de fusion, parce qu’un plafond qui monte sans explication n’est plus un plafond.",
  "3 · The same idea on the Rust side did not survive. src/lib.rs is refactored often enough that a blocking line count cost more than it caught, so it was retired on 25 September. A ratchet is worth it where a file only ever accretes — not where it is genuinely being worked.":
    "3 · Côté Rust, la même idée n’a pas survécu. src/lib.rs est remanié si souvent qu’un plafond de lignes coûtait plus qu’il ne rapportait ; il a été retiré le 25 septembre. Un cliquet vaut la peine là où un fichier ne fait qu’accumuler, pas là où on le travaille pour de bon.",
};

export default function EntropyIsTheDefault() {
  return (
    <>
      <p className="post__sourcenote">
        Tous les chiffres de cet article viennent de deux fichiers du dépôt, <Repo path="eslint.config.mjs">eslint.config.mjs</Repo> et{" "}
        <Repo path="scripts/guardrails.sh">scripts/guardrails.sh</Repo>. Aucun n’est arrondi.
      </p>
      <PostAudio src="/audio/entropy-is-the-default.mp3" minutes={8} />

      <p>
        Dans presque toutes les maisons, il y a un tiroir où l’on range un peu de tout. Dans Image Horse, ce tiroir est un fichier qui s’appelle{" "}
        <code>AppShell.tsx</code>. Avec le temps, il a réuni le bouton d’import, la galerie, le canevas, les outils, l’annulation, l’export, les
        fenêtres et les commandes de zoom. Personne ne l’avait prévu.
      </p>

      <p>
        Le 27 juillet, ce fichier comptait <span className="fig">3&nbsp;250</span> lignes. J’ai passé un mois à en déplacer des parties vers d’autres
        fichiers, et le 27 août il en comptait <span className="fig">3&nbsp;806</span>, soit <span className="fig">556</span> de plus.
      </p>

      <p>
        C’est ce qu’on appelle l’entropie du code. Il n’y a pas eu de mauvais commit, et le fichier n’était pas négligé&nbsp;: c’était le plus travaillé de
        l’application. Les nouvelles fonctions arrivaient plus vite que les anciennes ne partaient, et la compilation ne signalait rien.
      </p>

      <Figure n={1} art={<Scene kind="giants" words={SCENE} />}>
        Les cinq fichiers de plus de 900 lignes, à côté des 31 petites pièces de <code>components/ui/</code> pour l’échelle. Le plus grand atteint
        3&nbsp;250, continue jusqu’à 3&nbsp;806 <em>pendant</em> le mois où on le découpait, et ne redescend à 3&nbsp;564 que lorsque dépasser le plafond est
        devenu une erreur.
      </Figure>

      <h2 id="gravity">Les gros fichiers attirent le code</h2>

      <p>
        Chez moi, c’est pareil avec les coussins. J’en ai acheté un parce que le canapé semblait vide, puis un autre. Il y en a maintenant onze, et plus
        personne ne peut s’asseoir. Chaque achat était raisonnable&nbsp;; c’est le total qui pose problème.
      </p>

      <p>
        Un gros fichier, c’est ce canapé. Les données et les boutons y sont déjà reliés, donc c’est l’endroit le plus simple pour ajouter la fonction
        suivante. Après cent choix raisonnables, plus personne ne comprend le fichier en entier.
      </p>

      <p>
        L’apparence de l’application suit la même logique. Il existe un modèle de bouton partagé, et neuf écrans en ont besoin. Trois l’utilisent, six
        l’ont copié, parce que c’était plus rapide ce jour-là. Quelques mois plus tard, les copies diffèrent de six pixels à trois endroits. Quand on
        corrige le bouton partagé, la correction atteint trois écrans, pas les six autres.
      </p>

      <Figure n={2} art={<Scene kind="drift" controls words={SCENE} />}>
        C’est un schéma, pas un décompte. Les écrans sont réels&nbsp;; le nombre illustre le problème. À la dernière étape, une correction de la pièce partagée
        atteint les trois écrans qui l’utilisent. Les six qui l’ont copiée ne recevront pas la suivante non plus.
      </Figure>

      <h2 id="ratchet">La solution était un nombre, pas une règle</h2>

      <p>
        «&nbsp;Gardez les fichiers petits&nbsp;» ressemble à une règle, mais ne dit pas ce que «&nbsp;petit&nbsp;» veut dire. Sans limite précise, personne ne sait
        quand il l’enfreint, et la rappeler dans une revue de code passe pour une opinion.
      </p>

      <p>
        Ce qui a marché est plus simple. Le 27 août, chaque fichier qui dépassait déjà 900 lignes a été fixé <em>à sa taille exacte du jour</em>, et depuis,
        ce nombre ne peut que baisser.
      </p>

      <p>
        C’est un cliquet&nbsp;: un mécanisme qui n’avance que dans un sens. Quand quelqu’un réduit un fichier, il abaisse aussi son plafond, dans la
        même modification.
      </p>

      <p>
        Au début, ces plafonds n’étaient que des avertissements, et c’était l’erreur&nbsp;: personne ne les lisait. Pendant un mois, trois des cinq fichiers
        ont dépassé leur plafond et la compilation est restée au vert. Le 26 septembre, les avertissements sont devenus des erreurs, et les trois fichiers
        sont repassés sous leur plafond dans cette même modification.
      </p>

      <Figure n={3} art={<Scene kind="ratchet" controls words={SCENE} />}>
        Les cinq fichiers, de la taille fixée le 27 août à aujourd’hui. Quatre ont baissé. Un a augmenté, et la figure le montre.
      </Figure>

      <h2 id="up">Celui qui a augmenté</h2>

      <p>
        Un fichier de test est passé de <span className="fig">1&nbsp;015</span> à <span className="fig">1&nbsp;027</span> lignes. Deux branches de travail y
        ajoutaient du code en même temps et, une fois réunies, le résultat dépassait le plafond de douze lignes.
      </p>

      <p>
        La hausse est écrite dans la configuration, avec sa raison à côté. C’est cela qui compte. Le cliquet n’échoue pas quand un nombre augmente&nbsp;; il
        échoue quand un nombre augmente <em>sans que personne ne l’explique</em>.
      </p>

      <h2 id="retired">Et celui que j’ai retiré</h2>

      <p>
        Il y avait un second cliquet sur <code>src/lib.rs</code>, le fichier principal du moteur qui traite les photos. Il a fonctionné&nbsp;: entre août et
        septembre, le fichier est passé de 5&nbsp;213 lignes à 4&nbsp;771. Je l’ai pourtant retiré le 25 septembre. La raison est dans{" "}
        <Repo path="scripts/guardrails.sh">guardrails.sh</Repo>&nbsp;:{" "}
        <em>lib.rs est remanié si souvent qu’un plafond de lignes coûtait plus qu’il ne rapportait</em>.
      </p>

      <p>
        Un cliquet est utile sur un fichier qui ne fait que grossir, parce que le nombre de lignes y est le problème. Sur un fichier qu’on découpe et
        réorganise sans cesse, il ne fait que gêner ceux qui l’améliorent.
      </p>

      <h2 id="stays">Pourquoi le nettoyage a duré</h2>

      <p>
        Pour deux raisons. La première&nbsp;: le nouvel espace partagé accepte la même chose que la fonction de <code>useState</code> dans React, par exemple{" "}
        <code>setCount(c =&gt; c + 1)</code>. Une trentaine d’endroits du code ont donc changé sans être réécrits. Quand une modification oblige à réécrire
        tout ce qui en dépend, elle reste souvent inachevée.
      </p>

      <p>
        La seconde&nbsp;: pour chaque réglage, on a décidé s’il devait être conservé au rechargement de la page. Le panneau que vous avez laissé ouvert est
        conservé. Une fenêtre ne l’est pas, car elle s’afficherait par-dessus une photo que vous n’avez pas encore ouverte. Chaque décision est écrite.
      </p>

      <h2 id="net">Le résultat</h2>

      <p>
        Le cliquet a arrêté la croissance, sans l’annuler. AppShell compte maintenant <span className="fig">3&nbsp;564</span> lignes&nbsp;:{" "}
        <span className="fig">242</span> de moins qu’à son maximum, et <span className="fig">314</span> de plus que le jour où j’ai commencé à le découper.
      </p>

      <p>
        Cela ne veut pas dire que le cliquet échoue. Tant que l’application grandira, le fichier qui en relie les parties recevra du code.
      </p>

      <p>
        L’entropie ne s’élimine pas, elle se maîtrise. La différence, c’est que je l’apprends maintenant le jour même, et non un mois plus tard.
      </p>

      <h2 id="see">Voyez par vous-même</h2>

      <p>
        <code>eslint.config.mjs</code> contient les cinq plafonds, chacun avec sa raison. <code>guardrails.sh</code> contient les comptes qui ne peuvent que
        baisser, et la note sur celui qui a été retiré. Si un chiffre de cet article ne correspond pas au fichier, c’est le fichier qui a raison.
      </p>
    </>
  );
}
