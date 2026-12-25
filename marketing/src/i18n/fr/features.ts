import type { Complete } from "../words";
import type { features } from "../en-US/features";

export default {
  "eyebrow": "Fonctions · {count}, d’après la liste du dépôt",
  "heading": "Tout ce que fait l’éditeur, en mots simples.",
  "lede":
    "Annotez une capture d’écran, retouchez une photo, préparez des fichiers à envoyer. Les outils de retouche tournent sur votre propre machine et sont gratuits. Cherchez une fonction ou allez droit à un groupe. Chaque ligne commence par une explication simple ; ouvrez-la pour lire le détail technique, en anglais.",
  "note.title": "Vous ne savez pas comment ça s’appelle ?",
  "note.body": "Cherchez par tâche : flouter, recadrer, compresser.",

  "index": "Index des fonctions",
  "find": "Trouver une fonction",
  "find.placeholder": "recadrer, texte, SVG…",
  "jump": "Aller à un groupe",
  "found": {
    one: "{count} fonction correspond à « {query} »",
    other: "{count} fonctions correspondent à « {query} »",
  },
  "everything": "Tout afficher",
  "none": "Rien dans la liste ne correspond. Essayez un mot plus court.",

  "quick": "Souvent cherché",
  "quick.crop": "recadrer",
  "quick.blur": "flou",
  "quick.text": "texte",
  "quick.compress": "compresser",
  "quick.svg": "SVG",
  "quick.undo": "annuler",
  "quick.batch": "lot",
  "quick.share": "partage",
  "quick.beta": "Beta",

  "group.count": "{hits} sur {count}",
  "group.up": "Index ↑",
  "group.all": "Afficher les {count} de ce groupe",
  "group.fewer": "En afficher moins",
  "group.annotate.name": "Annoter des captures d’écran",
  "group.annotate.short": "Annoter",
  "group.annotate.blurb":
    "Flèches, repères numérotés, étiquettes, formes et texte sur une capture ou une photo. Chaque annotation reste un objet à part tant que vous ne l’aplatissez pas : vous pouvez la déplacer, la recolorer ou l’annuler plus tard.",
  "group.enhance.name": "Retoucher des photos",
  "group.enhance.short": "Retoucher",
  "group.enhance.blurb":
    "Une photo plus belle et plus légère. Curseurs, préréglages et niveaux s’affichent en direct sur votre propre image.",
  "group.export.name": "Préparer des fichiers à partager",
  "group.export.short": "Préparer des fichiers",
  "group.export.blurb":
    "Faites entrer vos photos, sortez-les à la taille et au format qu’il vous faut, et partagez un lien quand vous le voulez.",
  "group.select.name": "Sélection et masques",
  "group.select.short": "Sélection et masques",
  "group.select.blurb":
    "Choisissez exactement les pixels voulus, par couleur, par contour ou à la main, et tout ce que vous faites ensuite reste à l’intérieur des pointillés.",
  "group.edit.name": "Édition et mise en page",
  "group.edit.short": "Édition",
  "group.edit.blurb": "Recadrez, pivotez, alignez, et comparez l’avant et l’après.",
  "group.layers.name": "Calques et historique",
  "group.layers.short": "Calques et historique",
  "group.layers.blurb":
    "Rien ne se perd. Chaque étape est dans l’historique, chaque photo garde sa propre session, et les calques survivent à un rechargement.",
  "group.privacy.name": "Confidentialité, synchronisation et paramètres",
  "group.privacy.short": "Confidentialité",
  "group.privacy.blurb":
    "La retouche locale garde vos photos dans ce navigateur. Vos paramètres peuvent vous suivre d’un onglet à l’autre et, si vous vous connectez, d’un appareil à l’autre. Les copies dans le cloud, les liens de partage et les outils IA n’envoient une photo que lorsque vous les activez.",
  "group.hood.name": "Sous le capot",
  "group.hood.short": "Sous le capot",
  "group.hood.blurb": "La mécanique qui garde le reste rapide et cohérent.",

  "new": "Tout juste sorti",
  "new.lede": "Les {count} dernières notes de fonctions, tirées directement du <a>Trail Log</a> et en anglais, pour que cette page ne prenne pas de retard.",
  "months": "janv. févr. mars avr. mai juin juil. août sept. oct. nov. déc.",
  "close": "Il y en a {count}, et celles de retouche sont toutes gratuites.",
  "close.log": "Voir les sorties du mois",
} satisfies Complete<typeof features>;
