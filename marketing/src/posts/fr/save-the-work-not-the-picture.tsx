import { Link } from "../../i18n/Link";
import { Repo, Sources } from "../parts";

export default function SaveTheWorkNotThePicture() {
  return (
    <>
      <p className="post__sourcenote">
        Décrit la version 1 du format .ihorse au 15 décembre 2026. Un test, <Repo path="e2e/ihorse-roundtrip.spec.ts">ihorse-roundtrip.spec.ts</Repo>,
        enregistre un projet dans le véritable éditeur, le rouvre et compare les deux documents.
      </p>

      <p>
        Jusqu’à cette version, Image Horse avait deux façons d’enregistrer votre travail, et aucune ne le gardait en entier. Un <strong>PNG</strong>{" "}
        ne garde que l’image. Un <Link to="/openraster">.ora OpenRaster</Link> garde les calques séparés, et c’est pourquoi Krita et GIMP savent
        l’ouvrir, mais ce format ne connaît pas les zones de texte. Chaque légende, chaque flèche et chaque repère numéroté est donc peint dans son
        calque, et ne peut plus être modifié, même pour corriger une faute.
      </p>

      <p>
        Un fichier <strong>.ihorse</strong> est le format propre de l’éditeur, et il résout ce problème. Enregistrez un projet, ouvrez-le la semaine
        prochaine sur un autre ordinateur, et vous pourrez toujours retaper le texte ou changer la police. Les flèches, les masques et les
        superpositions de couleur restent modifiables eux aussi. Vous pouvez <Link to="/ihorse">ouvrir un projet d’exemple dans votre
        navigateur</Link> dès maintenant.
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
        La partie la plus importante est <code>project.json</code>. Chaque texte et chaque forme y est écrit dans le format du moteur lui-même, le
        même JSON que celui de l’enregistrement automatique. Aucune conversion ne peut donc échouer ni perdre des données.
      </p>

      <p>
        Le projet d’exemple montre l’avantage. Son calque <em>Warm tone</em> est une teinte orange posée sur la photo, avec un masque pour ne couvrir
        que la moitié droite. Exporté en .ora, ce calque contient les pixels d’origine de la photo, sans la teinte ni le masque&nbsp;; on ne les voit
        que dans l’aperçu aplati joint au fichier. Dans le .ihorse, <code>layers/2.png</code> est, octet pour octet, identique au calque de la
        photo&nbsp;: 572&nbsp;Ko. La teinte est une couleur et une opacité dans le JSON, et le masque est à part. Si vous désactivez l’un ou l’autre,
        la photo en dessous est intacte. Le projet complet, avec cinq calques et six objets modifiables, pèse 126&nbsp;Ko.
      </p>

      <p>
        <em>Mise à jour du 16 décembre.</em> Ce que je dis du .ora était vrai le jour de la publication, et ne l’est plus. Un test avec des
        utilisateurs a trouvé le même problème. Un .ora contient désormais le masque et la teinte de chaque calque deux fois&nbsp;: appliqués dans le
        calque, pour que Krita et GIMP affichent la même chose qu’Image Horse, et sous forme des pixels d’origine plus le masque et la couleur,
        qu’Image Horse rouvre comme un masque et une superposition. L’enregistrer ne modifie plus la photo ouverte. La différence qui reste concerne
        les textes, les flèches et les repères&nbsp;: un .ora les garde sous forme de pixels.
      </p>

      <h2 id="masks">Deux nouveaux appels au moteur, sans historique</h2>

      <p>
        Le moteur savait déjà donner et reprendre presque tout ce dont un projet a besoin&nbsp;: les calques, leurs noms, leur ordre, leur opacité et
        chaque objet. Les masques étaient l’exception, car ils n’existaient que pendant la session. La version 1 ajoute deux appels au moteur
        Rust&nbsp;: l’un renvoie le masque d’un calque, l’autre le restaure. La restauration n’ajoute pas d’étape à annuler, car ouvrir un fichier
        n’est pas une modification.
      </p>

      <p>
        Cela mène à la décision la plus importante&nbsp;: <strong>un projet ne contient pas votre historique</strong>. Il garde le document tel qu’il
        est maintenant, pas les étapes qui y ont mené. C’est en partie une question de taille, mais surtout de vie privée. L’historique contient tout
        ce que vous avez annulé&nbsp;: le nom que vous avez flouté, le recadrage qui a écarté quelqu’un. Cela ne devrait pas quitter votre ordinateur
        simplement parce que vous envoyez un fichier. Un projet qu’on ouvre commence avec un historique vide.
      </p>

      <h2 id="privacy">Le fichier signale ce qu’il contient</h2>

      <p>
        Même sans historique, un projet garde des choses que l’image ne montre pas&nbsp;: les calques masqués, les calques à 0&nbsp;% d’opacité et les
        pixels sous un masque. Masquer n’est pas supprimer. C’est utile pour reprendre le travail, mais c’est aussi une façon de révéler quelque chose
        sans le vouloir.
      </p>

      <p>
        L’éditeur vous prévient donc à l’enregistrement. Si le projet contient l’un de ces éléments, le message le nomme. Pour l’exemple, il
        dit&nbsp;: <em>«&nbsp;Ce projet contient aussi&nbsp;: 1 calque masqué, 1 masque (ce qu’un masque cache reste dans le fichier). Toute personne
        qui reçoit le fichier peut les voir dans Image Horse.&nbsp;»</em> La section des Paramètres dit la même chose à côté du bouton, avant que vous
        ne cliquiez. Le conseil est simple&nbsp;: pour n’envoyer que l’image, envoyez un PNG.
      </p>

      <h2 id="untrusted">Lire un fichier qu’on n’a pas écrit</h2>

      <p>
        Le fichier qu’on vous envoie ne vient peut-être pas d’Image Horse, donc Ouvrir ne fait pas confiance à <code>project.json</code>. Il vérifie
        le format et la version, et refuse un fichier d’une version plus récente au lieu de deviner. Chaque chemin interne doit rester dans l’archive,
        les tailles et le nombre de calques sont limités, et un objet qui contient un nombre non fini est considéré comme illisible.
      </p>

      <p>
        Le moyen le plus facile de nettoyer un objet est de ne garder que les champs d’une liste et de jeter le reste. Cette méthode nous avait déjà
        causé un bug&nbsp;: une liste de ce genre, dans l’enregistrement automatique, a perdu sans prévenir le retour à la ligne du texte et les
        réglages d’ombre pendant plusieurs versions
        (<Repo path="docs/adr/060-an-edit-op-merges-the-fields-it-cannot-carry-and-the-archive-stops-being-an-allowlist.md">ADR-060</Repo>). La
        première version de ce contrôle a répété l’erreur à plus petite échelle. Elle gardait les nombres et jetait les listes, or les quatre coins de
        perspective d’un objet sont une liste. Chaque légende <Link to="/blog/warp-the-layer-keep-the-words">déformée avec l’outil Perspective</Link>{" "}
        serait revenue à plat. Un test unitaire l’a détecté avant la publication. Le contrôle garde maintenant les champs d’après leur type (nombres,
        chaînes, listes de nombres) et non d’après leur nom, donc un champ ajouté plus tard au moteur sera conservé lui aussi.
      </p>

      <h2 id="tested">Comment nous l’avons testé</h2>

      <p>
        Le test complet crée un document avec tout ce que le format promet de garder&nbsp;: un texte, une flèche, un repère, un masque peint, une
        superposition de couleur et un calque masqué. Il l’enregistre avec le vrai bouton des Paramètres et rouvre le fichier. Il compare ensuite le
        nom, l’ordre, l’opacité et la visibilité de chaque calque, chaque champ de texte et de forme sauf les identifiants, une empreinte de chaque
        masque et une empreinte de l’image finale. Tout doit concorder, et le compteur d’annulation doit être à zéro. Quand nous avons désactivé
        exprès la restauration des masques, le test a échoué, ce qui prouve qu’il les vérifie vraiment.
      </p>

      <p>
        En reliant Ouvrir au reste de l’éditeur (déposer un fichier sur la fenêtre, Parcourir, la palette de commandes), nous avons trouvé un bug de
        la première version, jamais publié. Ouvrir un projet ajoute son image à votre galerie comme une nouvelle photo, puis reconstruit les calques
        par-dessus. Avec une galerie pleine, l’ajout était refusé, mais la reconstruction continuait et aurait modifié la photo déjà ouverte.
        Désormais, elle ne se lance que si la photo a bien été ajoutée, et une galerie pleine affiche un message clair.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Ce que la version 1 ne fait pas</p>
        <p>
          Il ne garde pas l’historique, et c’est voulu. Il n’a pas de groupes de calques, parce que l’éditeur n’en a pas encore. Chaque calque a la
          taille du canevas. Et les masques se perdent toujours quand on recharge l’éditeur, parce que l’enregistrement automatique ne les garde pas.
          Pour l’instant, un fichier projet est le moyen de conserver un masque d’un jour à l’autre. C’est l’enregistrement automatique qu’il faut
          corriger, pas ce fichier.
        </p>
        <p>
          <em>Mise à jour du 16 décembre.</em> C’est l’enregistrement automatique qui a été corrigé, dès le lendemain&nbsp;: un rechargement rend
          maintenant le masque d’un calque et sa superposition de couleur tels qu’ils étaient.
        </p>
      </aside>

      <h2 id="viewer">L’ouvrir sans l’éditeur</h2>

      <p>
        La <Link to="/ihorse">page .ihorse</Link> de ce site a une visionneuse qui ouvre l’exemple, ou tout projet que vous y déposez, sans rien
        envoyer. Vous pouvez masquer et estomper des calques, regarder un masque seul et repérer chaque texte et chaque repère. Elle ne charge pas le
        moteur de l’éditeur&nbsp;: elle lit le ZIP et dessine avec le canevas du navigateur, dans le même ordre que le moteur (pixels, objets,
        superposition, masque, opacité). En dehors du texte, l’image correspond à celle de l’éditeur à 2 niveaux près sur 255. Le texte est proche
        sans être exact, car seul le moteur dessine ses polices. La page le dit, et son bouton <em>Version enregistrée</em> montre l’original.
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
