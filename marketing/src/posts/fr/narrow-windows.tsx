import { Figure, Repo, Shot, Sources } from "../parts";

/* Window, layout, photo on screen, its share, Undo and zoom on screen. */
const ROWS = [
  ["1920×1080", "Bureau", "1220×820", "48 %", "Oui"],
  ["1440×900", "Bureau", "1024×688", "54 %", "Oui"],
  ["1280×800", "Bureau", "875×588", "50 %", "Oui"],
  ["1080×1920 (écran en portrait)", "Bureau", "732×492", "17 %", "Oui"],
  ["1024×768", "Bureau", "676×454", "39 %", "Oui"],
  ["1001×900", "Bureau", "653×439", "32 %", "Oui"],
  ["1000×900", "Compacte", "668×449", "33 %", "Non"],
  ["960×1080 (moitié d’un écran 1080p)", "Compacte", "628×422", "26 %", "Non"],
  ["900×1000", "Compacte", "568×382", "24 %", "Non"],
  ["800×1000", "Compacte", "468×315", "18 %", "Non"],
  ["768×1024", "Compacte", "436×293", "16 %", "Non"],
  ["640×1000", "Compacte", "308×207", "10 %", "Non"],
];

export default function NarrowWindows() {
  return (
    <>
      <p className="post__sourcenote">
        Mesuré le 9 décembre 2026 sur l’éditeur de master dans Chromium, avec une photo de test de 1200×800 ouverte et l’outil Pinceau choisi. Le moindre changement
        de mise en page fera bouger ces chiffres&nbsp;: prenez-les comme un instantané.
      </p>

      <p>
        Ces dernières semaines, côté mise en page, je comptais les pixels de <em>hauteur</em>. Jusqu’où la fenêtre peut-elle être basse avant que le panneau Pinceau
        ait besoin d’une barre de défilement&nbsp;? Le panneau Recadrer tient-il dans 650 pixels&nbsp;? Quelles lignes peut-on replier&nbsp;? C’était utile, et presque toujours
        mesuré entre 1366 et 1440 pixels de large.
      </p>

      <p>
        Puis quelqu’un a rappelé qu’un écran peut avoir une autre forme. Un moniteur tourné sur le côté. Un portable avec l’éditeur sur une moitié et une photo de
        référence sur l’autre. Ces fenêtres-là ont de la hauteur à revendre. Ce qui leur manque, c’est la largeur, et personne n’avait mesuré ce que devient
        l’éditeur quand la largeur s’en va.
      </p>

      <p>Alors je l’ai mesuré.</p>

      <h2 id="numbers">Douze fenêtres, une photo</h2>

      <p>
        Le test ouvre la même photo de 1200×800 dans douze tailles de fenêtre et note la taille de la photo à l’écran, la part de la fenêtre qu’elle occupe, et si les
        boutons de tous les jours sont encore là. La photo est en paysage, comme la plupart. Ça compte&nbsp;: dans une fenêtre étroite, une photo en paysage se cale sur la{" "}
        <em>largeur</em>, donc chaque pixel pris par le panneau latéral est un pixel perdu pour la photo, et la hauteur en trop n’en rachète aucun.
      </p>

      <table className="spec">
        <caption className="spec__caption">
          Une photo de 1200×800, ajustée à la fenêtre. «&nbsp;Version&nbsp;» désigne celle de l’éditeur que cette largeur reçoit. La dernière colonne est telle que mesurée,
          avant la correction décrite plus bas.
        </caption>
        <thead>
          <tr>
            <th scope="col">Fenêtre</th>
            <th scope="col">Version</th>
            <th scope="col">Photo à l’écran</th>
            <th scope="col">Part de la fenêtre</th>
            <th scope="col">Boutons Annuler et zoom</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([size, ...cells]) => (
            <tr key={size}>
              <th scope="row">{size}</th>
              {cells.map((cell, i) => (
                <td key={i}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <p>
        La bonne nouvelle d’abord&nbsp;: rien ne déborde sur le côté. À toutes ces tailles, la page ne défile pas de gauche à droite, aucun bouton ne passe le bord, aucune
        étiquette n’est coupée en deux. L’éditeur ne <em>casse</em> pas quand on le serre. Il rétrécit la seule chose que vous êtes venu voir.
      </p>

      <h2 id="panel">Le panneau ne cède pas un pixel</h2>

      <p>
        Le panneau d’outils fait 260 pixels de large, toujours, avec une marge de 12 pixels de chaque côté. Cette largeur a été choisie pour une fenêtre large, où elle
        reste modeste. Comme elle ne se réduit pas, le panneau se taille la part du lion à mesure que la fenêtre rétrécit&nbsp;:
      </p>

      <ul>
        <li>
          <strong>1440 de large&nbsp;:</strong> 284 pixels, environ un cinquième de la fenêtre.
        </li>
        <li>
          <strong>1024 de large&nbsp;:</strong> toujours 284, soit maintenant 28&nbsp;%.
        </li>
        <li>
          <strong>800 de large&nbsp;:</strong> 268 pixels en version compacte, un tiers de la fenêtre.
        </li>
        <li>
          <strong>640 de large&nbsp;:</strong> encore 268, soit 42&nbsp;%. Il reste 308 pixels pour la photo.
        </li>
      </ul>

      <h2 id="portrait">Un écran debout</h2>

      <Figure
        n={1}
        art={
          <Shot
            src="/blog/narrow-windows/1080x1920.webp"
            width={720}
            height={1280}
            maxWidth={420}
            alt="L’éditeur dans une fenêtre en portrait de 1080 sur 1920. Une bande de photo occupe le milieu d’un haut canevas presque vide. À gauche, le panneau d’outils court sur toute la hauteur, avec ses commandes dans le premier tiers et du vide dessous."
          />
        }
      >
        1080×1920. La photo occupe 17&nbsp;% de la fenêtre. Le panneau mesure 1&nbsp;860 pixels de haut, et les 1&nbsp;255 du bas sont vides.
      </Figure>

      <p>
        Un écran 1080p en portrait fait 1080 pixels de large, soit plus que les 1000 pixels où l’éditeur passe en version compacte. Il reçoit donc l’éditeur de bureau
        complet, conçu pour un écran en paysage, mis debout. La photo mesure 732 pixels de large et forme une bande au milieu, avec une longue bande de canevas vide
        au-dessus et une autre en dessous. Le panneau s’étire sur toute la hauteur, donc il est vide aux deux tiers. La barre du haut a en plus perdu ses libellés pour
        ne garder que des icônes, parce qu’avec le panneau ouvert il reste moins de 1&nbsp;276 pixels pour les loger.
      </p>

      <p>
        Rien de tout cela n’est faux, à proprement parler. Chaque règle fait ce qu’on lui a demandé. Mais aucune ne demande «&nbsp;cette fenêtre est-elle plus haute que
        large&nbsp;?&nbsp;», et sur cet écran-là c’est la seule question qui compte.
      </p>

      <h2 id="half">Une moitié d’écran</h2>

      <Figure
        n={2}
        art={
          <Shot
            src="/blog/narrow-windows/960x1080.webp"
            width={960}
            height={1080}
            maxWidth={560}
            alt="L’éditeur dans une fenêtre de 960 sur 1080, en version compacte. Une colonne à gauche porte les boutons Voix, Outils, Galerie et Vérifier, puis les commandes du pinceau. Aucun bouton Annuler, Rétablir ou de zoom à l’écran."
          />
        }
      >
        960×1080, la moitié d’un écran 1080p, avant la correction. La version compacte. Cherchez Annuler&nbsp;: il est dans la barre d’état, comme raccourci clavier, et nulle
        part ailleurs.
      </Figure>

      <p>
        Calez une fenêtre sur la moitié d’un écran 1920×1080 et vous obtenez 960×1080. À 1000 pixels et moins, l’éditeur passe en version compacte&nbsp;: la barre du haut
        disparaît et une seule colonne, à gauche, réunit les boutons principaux, le panneau d’outils et un onglet Galerie. Ce passage est bien, et la photo gagne même 15
        pixels de large au moment où il se produit (les lignes 1001 et 1000 du tableau). Deux choses, en revanche, ne vont pas.
      </p>

      <p>
        <strong>Annuler, Rétablir et le zoom disparaissent.</strong> La barre du haut les portait, et la colonne compacte ne les a pas. À 1001 pixels de large, il y a un
        bouton Annuler&nbsp;; à 1000, il n’y en a plus à l’écran. Ctrl+Z marche toujours, et la barre d’état affiche le raccourci, mais avec une souris ou un stylet vous avez
        perdu les deux boutons que vous utilisez le plus.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Corrigé</p>
        <p>
          Celui-là est parti en même temps que l’article. La colonne compacte a maintenant une troisième rangée&nbsp;: Annuler, Rétablir, Zoom arrière et Zoom avant, les mêmes
          boutons avec les mêmes raccourcis que la barre du haut. Un test dans le navigateur les vérifie à 960×1080, 1000×900, 800×1000 et dans une fenêtre basse de
          1000×640, et fait passer un vrai coup de pinceau par Annuler et Rétablir.
        </p>
        <p>
          <em>Mise à jour, 10 décembre.</em> Cette rangée n’est pas gratuite. Elle prend 36 pixels de haut, donc le panneau commence maintenant à 124 pixels au lieu de 88.
          Dans la plupart des fenêtres étroites, aucun souci. À 640×400, ce qu’un portable de 1280×800 laisse à la page avec un zoom de 200&nbsp;%, il y en a un&nbsp;: il reste aux
          réglages entre 2 et 37 pixels selon l’outil, et il faut défiler pour chaque commande. Je l’ai mesuré après la sortie de la correction. C’est dans la liste plus
          bas.
        </p>
      </aside>

      <p>
        <strong>La version étroite que nous avions prévue ne s’active jamais.</strong> Le code dit qu’en dessous de 900 pixels les panneaux latéraux doivent cesser de
        pousser la photo et flotter dessus, comme un tiroir, pour qu’une fenêtre étroite garde un canevas utilisable. Ce tiroir n’apparaît que si la fenêtre est étroite{" "}
        <em>et pas</em> en version compacte. Or la version compacte commence à 1000, donc toute fenêtre de moins de 900 y est déjà. C’est le serpent qui se mord la queue&nbsp;:
        le tiroir ne peut pas exister. À la place, la colonne compacte garde ses 268 pixels jusqu’à 600, où la version téléphone prend le relais.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Les fenêtres larges ne sont pas en reste</p>
        <p>
          En mesurant, j’ai trouvé le problème inverse aux tailles courantes. À 1440×900, la photo s’ajuste à une zone qui passe <em>sous</em> la barre flottante du haut et
          sous la carte de la galerie&nbsp;: 46 pixels du haut de la photo sont derrière la barre, et 55 pixels du bas derrière la galerie. Soit 15&nbsp;% de la photo couverts, à la
          taille où je teste le plus. Les fenêtres étroites et en portrait n’ont pas ce problème&nbsp;: la photo y est limitée par la largeur et a de la place au-dessus et en
          dessous.
        </p>
      </aside>

      <h2 id="why">Pourquoi on est passé à côté</h2>

      <p>
        Les tests attrapent ce qu’ils regardent. La suite principale de l’éditeur dans le navigateur compte 118 fichiers. Ceux qui ne fixent pas de taille de fenêtre
        tournent en 1280×720, et les tailles les plus courantes chez les autres sont 1600×1100 et 1280×800. Huit fichiers seulement chargent l’éditeur à 1000 pixels de
        large ou moins. Un seul prend une taille en portrait, et c’est une tablette (768×1024). Aucun n’est un écran en portrait ni une moitié d’écran.
      </p>

      <p>
        Les revues de mise en page avaient le même angle mort. Quand je demandais «&nbsp;est-ce que ça tient&nbsp;?&nbsp;», je voulais dire «&nbsp;est-ce que ça tient en hauteur&nbsp;?&nbsp;», et je le
        vérifiais dans une fenêtre basse et large. Ni vu ni connu&nbsp;: personne ne testait dans la forme d’écran dont parle cet article, donc rien n’y a jamais échoué.
      </p>

      <h2 id="next">La suite</h2>

      <p>Un point est réglé, un autre à moitié. Voici la liste, dans l’ordre où je la prendrais&nbsp;:</p>

      <ol>
        <li>
          <strong>Remettre Annuler, Rétablir et le zoom à l’écran</strong> en version compacte. C’était un bug, tout bêtement, et il est corrigé&nbsp;: ils forment la troisième
          rangée de la colonne.
        </li>
        <li>
          <strong>Faire exister le tiroir étroit, ou le supprimer.</strong> Soit le panneau flotte sur la photo sous 900 pixels, comme le dit le code, soit le commentaire et
          la branche morte s’en vont. En l’état, le code décrit une version que personne ne peut voir.
        </li>
        <li>
          <strong>Donner un usage à la hauteur en trop.</strong> Sur un écran en portrait, le panneau a plus de mille pixels vides, et la galerie pourrait s’y installer au
          lieu de prendre une bande du canevas. En partie fait depuis cet article&nbsp;: dans une fenêtre haute, les réglages du panneau prennent maintenant leurs aises, et le
          bouton Appliquer se place au pied du panneau plutôt que juste sous le dernier réglage. L’idée de la galerie reste ouverte.
        </li>
        <li>
          <strong>Faire de la place au panneau avec un zoom de 200&nbsp;%.</strong> À 640×400, les rangées de boutons au-dessus des réglages prennent presque toute la hauteur du
          panneau. Il faut que quelque chose cède, et ça ne devrait pas être les réglages.
        </li>
        <li>
          <strong>Arrêter de couvrir la photo dans les fenêtres larges.</strong> L’ajuster à l’espace que laissent la barre du haut et la galerie, pas à celui qui passe
          dessous.
        </li>
        <li>
          <strong>Tester les formes oubliées.</strong> Ajouter 1080×1920, 960×1080 et 800×1000 aux tests dans le navigateur, avec une vérification de la part de fenêtre que
          reçoit la photo, pour que le prochain changement de mise en page ait des comptes à rendre.
        </li>
      </ol>

      <p>
        La leçon est simple. Une fenêtre a deux dimensions. J’en ai mesuré une à la loupe, et c’est dans l’autre que le bât blessait.
      </p>

      <Sources label="Sources :">
        <Repo path="app/src/lib/layout.ts">layout.ts</Repo>
        <Repo path="app/src/lib/useBreakpoint.ts">useBreakpoint.ts</Repo>
        <Repo path="app/src/app/AppShell.tsx">AppShell.tsx</Repo>
        <Repo path="app/src/components/master-bar/MasterBar.tsx">MasterBar.tsx</Repo>
        <Repo path="playwright.config.ts">playwright.config.ts</Repo>
      </Sources>
    </>
  );
}
