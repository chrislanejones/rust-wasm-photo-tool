import { Link } from "../../i18n/Link";
import { Repo, Sources } from "../parts";

export default function SaveTheWorkNotThePicture() {
  return (
    <>
      <p className="post__sourcenote">
        Décrit la version 1 du format .ihorse au 15 décembre 2026. L’aller-retour dont il est question plus bas est surveillé par{" "}
        <Repo path="e2e/ihorse-roundtrip.spec.ts">ihorse-roundtrip.spec.ts</Repo>, qui enregistre un projet dans le vrai éditeur, le rouvre et compare les deux
        documents.
      </p>

      <p>
        Jusqu’à cette version, Image Horse avait deux façons d’enregistrer votre travail, et aucune ne le gardait en entier. Un <strong>PNG</strong> garde l’image,
        et rien d’autre. Un <Link to="/openraster">.ora OpenRaster</Link> garde les calques séparés, et c’est pour cela que Krita et GIMP savent l’ouvrir, mais ce
        format n’a pas la moindre idée de ce qu’est une zone de texte. Alors quand Image Horse en écrit un, chaque légende, chaque flèche, chaque repère numéroté
        est peint dans son calque. Rouvrez ce fichier et la légende n’est plus que la photo d’une légende. Si elle avait une coquille, c’est la photo d’une
        coquille.
      </p>

      <p>
        Un fichier <strong>.ihorse</strong> est le format maison de l’éditeur, et il règle ça. Enregistrez un projet, ouvrez-le sur une autre machine la semaine
        prochaine, et le texte est toujours du texte&nbsp;: cliquez dessus, retapez-le, changez la police. Les flèches ont toujours leurs deux extrémités. Les masques
        sont toujours des masques, et les superpositions de couleur se désactivent encore. Vous pouvez{" "}
        <Link to="/ihorse">ouvrir un projet d’exemple dans votre navigateur</Link> tout de suite et le démonter pièce par pièce.
      </p>

      <h2 id="inside">Ce qu’il y a dans le fichier</h2>

      <p>
        C’est un ZIP, comme un .ora, et c’est voulu. Il n’a rien de secret&nbsp;: renommez-le en .zip et vous pouvez tout lire.
      </p>

      <pre className="post__code">
        {`mimetype                  en premier, non compressé\u00a0: application/vnd.imagehorse.project
project.json              la liste des calques, et chaque objet de chacun
layers/0.png …            un PNG par calque
masks/2.png               le masque d’un calque\u00a0: blanc montre, noir cache
mergedimage.png           l’image entière, telle que l’éditeur l’a dessinée
Thumbnails/thumbnail.png  un petit aperçu`}
      </pre>

      <p>
        Le plus intéressant, c’est <code>project.json</code>. Chaque texte et chaque forme y est écrit dans les mots du moteur lui-même, le même JSON que garde déjà
        l’enregistrement automatique de l’éditeur. C’est important, parce qu’il n’y a aucune étape de traduction à rater. Rien n’est réécrit dans un format qui en
        saurait moins que l’éditeur.
      </p>

      <p>
        Le projet d’exemple montre ce qu’on y gagne. Son calque <em>Warm tone</em> est une teinte orange posée sur la photo, masquée pour ne couvrir que la moitié
        droite. Exportez-le en .ora et le calque part avec les pixels nus de la photo&nbsp;: la teinte et le masque restent sur le carreau, et vous ne les verriez que
        dans l’aperçu aplati que le fichier transporte à côté. Dans le .ihorse, <code>layers/2.png</code> est, octet pour octet, le même fichier de 572&nbsp;Ko que le
        calque de la photo. La teinte est une couleur et une opacité dans le JSON, et la moitié d’écran est un masque à part. Désactivez l’un ou l’autre après avoir
        rouvert le fichier et la photo, dessous, est intacte. Le projet complet, cinq calques et six objets modifiables, pèse 126&nbsp;Ko.
      </p>

      <p>
        <em>Mise à jour du 16 décembre.</em> Cette phrase sur le .ora était vraie le jour où ce billet est paru, et ne l’est plus. Un test avec des
        utilisateurs a trouvé le même manque, et un .ora porte désormais le masque et la teinte de chaque calque deux fois&nbsp;: appliqués dans le calque,
        pour que Krita et GIMP montrent ce que montre Image Horse, et sous forme des pixels bruts plus le masque et la couleur, qu’Image Horse rouvre comme
        un masque et une superposition. L’enregistrer a aussi cessé de modifier la photo ouverte. Ce qui sépare encore les deux fichiers, ce sont les
        textes, les flèches et les repères&nbsp;: un .ora les garde sous forme de peinture.
      </p>

      <h2 id="masks">Deux nouveaux appels au moteur, et pas d’historique</h2>

      <p>
        Presque tout ce dont un projet a besoin, le moteur savait déjà le donner et le reprendre&nbsp;: les calques, leurs noms et leur ordre, leur opacité, chaque objet.
        Les masques étaient l’exception. Ils ne vivent que le temps de la session, si bien qu’aucun appel ne permettait d’en sortir un sous forme de données ni de le
        remettre. La version 1 ajoute deux appels au moteur Rust&nbsp;: l’un rend le masque d’un calque, l’autre le restaure. La restauration n’inscrit pas d’étape à
        annuler, et c’est voulu&nbsp;: ouvrir un fichier n’est pas une modification qu’on voudrait défaire.
      </p>

      <p>
        Cela mène à la décision de fond&nbsp;: <strong>un projet ne contient pas votre historique</strong>. Il garde le document tel qu’il est, pas le chemin qui y a
        mené. C’est en partie une question de taille. La raison principale, c’est la vie privée. Un historique est la liste de tous vos repentirs&nbsp;: le nom que vous
        avez flouté, le recadrage qui a écarté quelqu’un. Ça ne devrait pas quitter votre machine juste parce que vous envoyez un fichier à un ami. Un projet qu’on
        ouvre repart d’une page blanche.
      </p>

      <h2 id="privacy">Le fichier joue cartes sur table</h2>

      <p>
        Ne pas avoir d’historique ne rend pas un fichier projet innocent. Pour être un projet, il doit garder des choses que l’image ne montre pas&nbsp;: les calques
        masqués, les calques à 0&nbsp;% d’opacité, les pixels sous un masque. Cacher n’est pas supprimer, et c’est tout l’intérêt quand on veut reprendre le travail.
        C’est aussi exactement comme ça qu’un document fuite.
      </p>

      <p>
        Alors Enregistrer annonce la couleur. Si le projet contient quoi que ce soit de tout cela, le message affiché après l’enregistrement le nomme. Pour
        l’exemple, il dit&nbsp;:{" "}
        <em>
          «&nbsp;Ce projet contient aussi&nbsp;: 1 calque masqué, 1 masque (ce qu’un masque cache reste dans le fichier). Toute personne qui reçoit le fichier peut les voir
          dans Image Horse.&nbsp;»
        </em>{" "}
        La section des Paramètres dit la même chose à côté du bouton, avant que vous ne cliquiez. Le conseil est le plus banal qui soit&nbsp;: si c’est l’image que vous
        voulez envoyer, envoyez un PNG.
      </p>

      <h2 id="untrusted">Lire un fichier qu’on n’a pas écrit</h2>

      <p>
        Un format d’enregistrement est aussi un format d’ouverture, et le fichier qu’on vous tend ne vient peut-être pas d’Image Horse. Ouvrir se méfie donc de{" "}
        <code>project.json</code>. Il vérifie le format et la version, et refuse un fichier d’une version plus récente au lieu de deviner. Chaque chemin interne doit
        rester dans l’archive, les tailles et le nombre de calques sont plafonnés, et tout nombre qui n’est pas fini rend l’objet illisible.
      </p>

      <p>
        La façon tentante de nettoyer un objet, c’est une liste des champs attendus, et on jette le reste. Chat échaudé craint l’eau froide&nbsp;: une liste de ce genre,
        dans l’enregistrement automatique, a perdu sans rien dire le retour à la ligne du texte et les réglages d’ombre pendant plusieurs versions (
        <Repo path="docs/adr/060-an-edit-op-merges-the-fields-it-cannot-carry-and-the-archive-stops-being-an-allowlist.md">ADR-060</Repo>). La première version de ce
        contrôle a pourtant remis ça, en plus petit&nbsp;: elle gardait les nombres et jetait les listes, or les quatre coins de perspective d’un objet sont une liste.
        Chaque légende que vous auriez <Link to="/blog/warp-the-layer-keep-the-words">pliée avec l’outil Perspective</Link> serait revenue à plat. Un test unitaire
        l’a attrapée avant la sortie. Le contrôle garde maintenant les champs d’un objet d’après leur forme (nombres, chaînes, listes de nombres) et non d’après leur
        nom, si bien qu’un champ ajouté au moteur l’an prochain passera sans que personne ait à y penser.
      </p>

      <h2 id="tested">Testé à l’ancienne</h2>

      <p>
        Le test de bout en bout fabrique un document avec tout ce que le format promet de garder&nbsp;: un texte, une flèche, un repère, un masque peint, une superposition
        de couleur et un calque masqué. Il l’enregistre avec le vrai bouton des Paramètres et rouvre le fichier. Puis il demande tout au moteur&nbsp;: le nom, l’ordre,
        l’opacité et la visibilité de chaque calque, chaque champ de texte et de forme sauf les identifiants, une empreinte de chaque masque et une empreinte de
        l’image finale. Tout doit concorder, et le compteur d’annulation doit être à zéro. Quand nous avons coupé exprès la restauration des masques, le test a
        échoué, et c’est ainsi que nous savons qu’il les vérifie vraiment.
      </p>

      <p>
        Brancher Ouvrir au reste de l’éditeur (déposer un fichier sur la fenêtre, Parcourir, la palette de commandes) a fait remonter un bug de la première version
        qui mérite un aveu, même s’il n’est jamais sorti. Ouvrir un projet ajoute son image à votre galerie comme une nouvelle photo, puis reconstruit les calques
        par-dessus. Avec une galerie pleine, l’ajout était refusé, mais rien n’arrêtait la reconstruction, qui serait tombée sur la photo que vous aviez déjà
        ouverte. Désormais, la reconstruction ne se lance que si l’ajout a bien eu lieu, et une galerie pleine donne un message clair.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Ce que la version 1 ne fait pas</p>
        <p>
          Pas d’historique, c’est voulu. Pas de groupes de calques, parce que l’éditeur n’en a pas encore. Chaque calque a la taille du canevas. Et un manque que ce
          fichier rend plus visible&nbsp;: les masques ne survivent toujours pas à un simple rechargement de l’éditeur, parce que l’enregistrement automatique n’a jamais
          appris à les garder. Pour l’instant, un fichier projet est le moyen de faire passer la nuit à un masque. C’est l’enregistrement automatique qu’il faut
          corriger, pas ce fichier qu’il faut charger davantage.
        </p>
        <p>
          <em>Mise à jour du 16 décembre.</em> C’est l’enregistrement automatique qui a été corrigé, dès le lendemain&nbsp;: un rechargement rend
          maintenant le masque d’un calque et sa superposition de couleur tels qu’ils étaient.
        </p>
      </aside>

      <h2 id="viewer">L’ouvrir sans l’éditeur</h2>

      <p>
        La <Link to="/ihorse">page .ihorse</Link> de ce site a une visionneuse qui ouvre l’exemple, ou tout projet que vous y déposez, sans rien envoyer. Vous pouvez
        masquer et estomper des calques, regarder un masque seul, repérer chaque texte et chaque épingle. Elle ne charge pas le moteur de l’éditeur. Elle lit le ZIP,
        dessine avec le canevas du navigateur, et suit l’ordre du moteur à la lettre&nbsp;: pixels, objets, superposition, masque, opacité. En dehors du texte, l’image
        qu’elle dessine correspond à celle de l’éditeur à 2 niveaux près sur 255. Le texte, lui, est proche sans être exact, car seul le moteur dessine ses polices.
        La page le dit, et son bouton <em>Version enregistrée</em> montre l’original.
      </p>

      <Sources label="Sources :">
        <Repo path="docs/21-Ihorse-Project-Format.md">Le fichier projet (documentation)</Repo>
        <Repo path="docs/adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md">ADR-117</Repo>
        <Repo path="app/src/lib/ihorse/format.ts">format.ts</Repo>
        <Repo path="e2e/ihorse-roundtrip.spec.ts">ihorse-roundtrip.spec.ts</Repo>
        <Repo path="marketing/e2e/ihorse.spec.ts">les tests de la visionneuse</Repo>
      </Sources>
    </>
  );
}
