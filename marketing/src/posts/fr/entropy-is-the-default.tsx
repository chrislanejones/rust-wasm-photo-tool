import PostAudio from "../../components/PostAudio";
import { Scene } from "../entropy.figures";
import { Figure, Repo } from "../parts";

const SCENE = {
  "Lines per file": "Lignes par fichier",
  "the five pinned caps · ui/ for scale": "les cinq plafonds · ui/ pour l’échelle",
  "the max-lines ceiling": "le plafond max-lines",
  "components/ui/ · 31 files · none over 900": "components/ui/ · 31 fichiers · aucun au-dessus de 900",
  "900 · max-lines · the five caps are errors since 09-26": "900 · max-lines · les cinq plafonds sont des erreurs depuis le 26/09",
  "3,250 → 3,806 while it was being dismantled": "3 250 → 3 806 pendant qu’on le démontait",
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
    "2 · Personne ne change rien exprès. Une copie hérite de 24px des boutons de zoom, une autre prend 36px pour aller avec la barre d’outils, une troisième remplace l’infobulle partagée par un attribut title=. Trois dialectes en 200px environ.",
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
    "2 · Un mois plus tard, quatre ont maigri et leurs plafonds avec eux. Un a grossi : le test de contrat est passé de 1 015 à 1 027 quand une branche qui baissait les plafonds a rencontré un master où ces mêmes fichiers avaient grandi. C’est écrit dans eslint.config.mjs comme de l’arithmétique de fusion, parce qu’un plafond qui monte en douce, c’est un cliquet dont on dévisse les boulons.",
  "3 · The same idea on the Rust side did not survive. src/lib.rs is refactored often enough that a blocking line count cost more than it caught, so it was retired on 25 September. A ratchet is worth it where a file only ever accretes — not where it is genuinely being worked.":
    "3 · Côté Rust, la même idée n’a pas survécu. src/lib.rs est remanié si souvent qu’un plafond de lignes coûtait plus qu’il ne rapportait ; il a été retiré le 25 septembre. Un cliquet vaut la peine là où un fichier ne fait qu’accumuler, pas là où on le travaille pour de bon.",
};

export default function EntropyIsTheDefault() {
  return (
    <>
      <p className="post__sourcenote">
        Tous les chiffres ci-dessous sortent de deux fichiers du dépôt, <Repo path="eslint.config.mjs">eslint.config.mjs</Repo> et{" "}
        <Repo path="scripts/guardrails.sh">scripts/guardrails.sh</Repo>. Aucun n’a été arrondi pour embellir l’histoire.
      </p>
      <PostAudio src="/audio/entropy-is-the-default.mp3" minutes={8} />

      <p>
        Toute application a son tiroir fourre-tout. Dans Image Horse, c’est un fichier qui s’appelle <code>AppShell.tsx</code>, et avec le temps le bouton
        d’import, la galerie, le canevas, les outils, l’annulation, l’export, toutes les fenêtres et les commandes de zoom ont fini par y cohabiter.
        Personne ne l’avait prévu. Mais une fois que les ciseaux et le ruban adhésif sont dans un tiroir, c’est là qu’atterrit la suite.
      </p>

      <p>
        Le 27 juillet, ce fichier faisait <span className="fig">3&nbsp;250</span> lignes. J’ai ensuite passé un mois à le vider exprès, en logeant des morceaux
        ailleurs, et le 27 août il en faisait <span className="fig">3&nbsp;806</span>. Un mois à sortir des choses du tiroir, et le tiroir a pris{" "}
        <span className="fig">556</span> lignes.
      </p>

      <p>
        Si vous avez déjà suivi les Jaguars de Jacksonville, en NFL, vous connaissez cette sensation. On échange les anciens, on recrute des jeunes,
        l’entraîneur annonce au micro une nouvelle ère, et en septembre suivant le classement a comme un air de déjà-vu. Personne n’a mal travaillé
        pendant l’intersaison. La reconstruction était réelle. Seulement voilà, les autres équipes jouaient aussi.
      </p>

      <p>
        C’est ce qu’on appelle l’entropie du code. Il n’y a pas eu de mauvais commit. Le fichier n’était pas à l’abandon&nbsp;: c’était le plus travaillé de
        toute l’application. Les nouvelles fonctions arrivaient simplement plus vite que les anciennes ne partaient, et à la compilation, silence radio.
      </p>

      <Figure n={1} art={<Scene kind="giants" words={SCENE} />}>
        Les cinq fichiers de plus de 900 lignes, à côté des 31 petites pièces de <code>components/ui/</code> pour l’échelle. Le plus grand monte à 3&nbsp;250,
        continue jusqu’à 3&nbsp;806 <em>pendant</em> le mois où on le démontait, et ne redescend à 3&nbsp;564 que le jour où dépasser son plafond est devenu une
        erreur.
      </Figure>

      <h2 id="gravity">On ne prête qu’aux riches</h2>

      <p>
        Chez moi, c’est pareil. Personne ne décide de posséder onze coussins. Il en arrive un du magasin de déco parce que le canapé faisait un peu nu, et
        voilà que le canapé devient l’endroit des coussins, alors le suivant y va aussi, et celui d’après était en solde, donc il compte à peine, et au
        printemps un coussin décoratif monte la garde devant les autres coussins décoratifs et moi, je suis par terre. Chaque achat se défendait le jour
        même. Le total, c’est un canapé où personne ne peut s’asseoir.
      </p>

      <p>
        Un gros fichier, c’est ce canapé. Les données et les boutons y sont déjà branchés, donc l’endroit le moins cher pour ajouter la prochaine fonction,
        c’est là. Chaque choix est le bon, cet après-midi-là, et la somme de cent bons choix est un fichier que personne n’arrive à garder en tête.
      </p>

      <p>
        Il arrive la même chose à l’allure de l’application. Il y a un seul modèle de bouton partagé. Neuf écrans en ont besoin. Trois utilisent le partagé&nbsp;;
        six le copient-collent, parce que ce jour-là c’était plus rapide. Quelques mois plus tard, les copies diffèrent de six pixels à trois endroits, et
        aucune modification n’est coupable à elle seule. Corrigez le bouton partagé et trois écrans en profitent. Les six copies sont comme les cousins qui
        ont photocopié la recette de grand-mère avant qu’elle ne la corrige&nbsp;: ils continueront à la faire à l’ancienne.
      </p>

      <Figure n={2} art={<Scene kind="drift" controls words={SCENE} />}>
        Un croquis, pas un recensement. Les écrans sont réels&nbsp;; le nombre donne la forme du problème. Regardez la dernière étape&nbsp;: un correctif arrive dans la
        pièce partagée et touche les trois écrans qui l’utilisent. Les six qui l’ont copiée n’auront pas le prochain non plus.
      </Figure>

      <h2 id="ratchet">La solution était un nombre, pas une règle</h2>

      <p>
        «&nbsp;Gardez les fichiers petits&nbsp;», ça ressemble à une règle, mais ce n’en est pas une. C’est comme «&nbsp;faites plus de sport&nbsp;». J’aime le sport, et même moi
        je sais que «&nbsp;plus&nbsp;» n’est pas un nombre. Une règle sans ligne à franchir ne peut pas être enfreinte, donc personne ne l’enfreint jamais, et la
        rappeler dans une revue de code passe pour un avis.
      </p>

      <p>
        Ce qui a marché était plus petit et plus ennuyeux. Le 27 août, chaque fichier qui dépassait déjà 900 lignes a été fixé{" "}
        <em>à sa taille exacte du jour</em>, pas à un chiffre rond, et la nouvelle règle disait que ce nombre ne pouvait que descendre. C’est un cliquet, comme
        sur les sangles qui arriment le chargement d’un camion&nbsp;: il serre d’un cran, et il ne revient pas en arrière. Quand quelqu’un réduit un fichier, il
        abaisse son plafond à la nouvelle taille dans la même modification. Le plafond descend avec le fichier et ne remonte pas.
      </p>

      <p>
        Au début, ces plafonds n’étaient que des avertissements. C’était l’erreur. Un avertissement, c’est un message dans un groupe que tout le monde a mis en
        sourdine&nbsp;: techniquement distribué, et lu par personne. Dans mon groupe, le seul Android, c’est le mien, alors je sais de quoi je parle. Pendant un
        mois, trois des cinq fichiers ont dépassé leur plafond et la compilation est restée au vert. Le 26 septembre, les avertissements sont devenus des
        erreurs, et les trois sont repassés dessous dans la même modification. Radical.
      </p>

      <Figure n={3} art={<Scene kind="ratchet" controls words={SCENE} />}>
        Les cinq fichiers, de la taille fixée le 27 août à aujourd’hui. Quatre sont descendus. Un est monté, et il est dessiné en train de monter.
      </Figure>

      <h2 id="up">Celui qui a monté</h2>

      <p>
        Un fichier de test est passé de <span className="fig">1&nbsp;015</span> à <span className="fig">1&nbsp;027</span> lignes. Deux chantiers y ajoutaient des choses
        chacun de leur côté, et une fois réunis le résultat était plus gros que ce que l’un ou l’autre avait voulu. Douze de plus.
      </p>

      <p>
        La hausse est écrite dans la configuration, avec la raison juste à côté, et tout est là. Un cliquet n’échoue pas quand un nombre monte. Il échoue quand
        un nombre monte <em>en catimini</em>. La question n’est pas «&nbsp;ce nombre est-il déjà parti dans le mauvais sens&nbsp;?&nbsp;». C’est «&nbsp;ce jour-là, est-ce que
        quelqu’un a dû s’expliquer&nbsp;?&nbsp;».
      </p>

      <h2 id="retired">Et celui que j’ai retiré</h2>

      <p>
        Il y avait un second cliquet, sur <code>src/lib.rs</code>, la porte d’entrée du moteur qui fait le vrai travail sur les photos. Il a fait son boulot&nbsp;: de
        5&nbsp;213 lignes à 4&nbsp;771 entre août et septembre. Le 25 septembre, je l’ai retiré quand même. La raison est dans{" "}
        <Repo path="scripts/guardrails.sh">guardrails.sh</Repo>&nbsp;:{" "}
        <em>lib.rs est remanié si souvent qu’un plafond de lignes coûtait plus qu’il ne rapportait</em>.
      </p>

      <p>
        Imaginez une limitation de vitesse sur une route qu’on regoudronne toutes les semaines. Vous n’attrapez pas les chauffards, vous verbalisez les
        ouvriers. Un cliquet gagne sa vie sur un fichier qui ne fait que grossir, parce que là, le nombre de lignes et le problème sont une seule et même chose.
        Sur un fichier qu’on découpe et réorganise sans arrêt, le nombre cesse de mesurer le problème et se met à réclamer un péage à ceux qui le règlent. Les
        deux ont été vrais dans ce dépôt à moins d’un mois d’écart. La règle n’a pas changé. Le fichier, si.
      </p>

      <h2 id="stays">Pourquoi, cette fois, le ménage a tenu</h2>

      <p>
        Deux choses ont évité de déplacer les meubles pour que rien ne change. La première&nbsp;: le nouvel espace partagé accepte la même chose que le{" "}
        <code>useState</code> de React. Si vous avez déjà écrit <code>setCount(c =&gt; c + 1)</code>, vous connaissez la forme. Grâce à cela, une trentaine
        d’endroits du code ont déménagé sans être réécrits. Un déménagement qui oblige à réécrire tous les appelants est un déménagement qu’on laisse en plan.
      </p>

      <p>
        La seconde&nbsp;: chaque réglage a reçu un oui ou un non à la question «&nbsp;doit-il survivre à un rechargement de la page&nbsp;?&nbsp;». Le panneau que vous avez laissé
        ouvert&nbsp;? On s’en souvient. Une fenêtre qui se trouvait affichée quand l’onglet s’est fermé&nbsp;? On l’oublie, sinon elle surgirait par-dessus une photo que
        vous n’avez même pas encore ouverte. C’est décidé une fois par réglage, noir sur blanc, au lieu d’être une valeur par défaut que personne n’a choisie.
      </p>

      <h2 id="net">Le score</h2>

      <p>
        Le cliquet a arrêté la croissance. Il ne l’a pas effacée. AppShell fait maintenant <span className="fig">3&nbsp;564</span> lignes. C’est{" "}
        <span className="fig">242</span> de moins qu’à son pire moment, et encore <span className="fig">314</span> de plus que le jour où j’ai commencé à le
        démonter.
      </p>

      <p>
        Ce n’est pas le cliquet qui échoue. De nouvelles fonctions sont arrivées tout du long, et il faut bien qu’elles se posent quelque part. Le fichier qui
        tient toute l’application continuera de prendre des lignes tant que l’application grandira. L’entropie, c’est le tonneau des Danaïdes&nbsp;: on ne le remplit
        pas une fois pour toutes. On apprend juste à verser plus vite.
      </p>

      <p>
        De la NFL, je n’ai le temps de voir que les résumés, pas les matchs entiers, et c’est ma meilleure façon de décrire ce que le cliquet a apporté. Il n’a
        pas rendu le fichier petit. C’est un résumé qui tombe tous les jours, au lieu d’un seul à la fin d’une mauvaise saison, et je n’apprends plus les
        nouvelles avec un mois de retard.
      </p>

      <h2 id="see">Voyez par vous-même</h2>

      <p>
        Chaque chiffre d’ici est à un fichier de distance. <code>eslint.config.mjs</code> contient les cinq plafonds, chacun avec sa raison, et{" "}
        <code>guardrails.sh</code> les comptes qui n’ont le droit que de baisser, avec la note sur celui qui a été retiré. Si un chiffre de cet article contredit
        le fichier, croyez le fichier.
      </p>
    </>
  );
}
