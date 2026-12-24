import type { Complete } from "../words";
import type { coming } from "../en-US/coming";

export default {
  "eyebrow": { one: "À venir · {count} entrée, pas de dates", other: "À venir · {count} entrées, pas de dates" },
  "heading": "Ce qui arrive, et à quel point nous en sommes sûrs.",
  "lede": "Tout ce qui suit est en chantier, décidé ou à l’étude, et c’est indiqué à chaque fois. Il n’y a pas de dates, parce que nous publions quand c’est prêt et que cela varie. Quand quelque chose sort, il passe au <a>Trail Log</a>, où vous pouvez voir le commit qui l’a fait.",

  // "Une fonction": feminine.
  "numbers": "Aucune,Une,Deux,Trois,Quatre,Cinq,Six,Sept,Huit,Neuf,Dix,Onze,Douze",
  "beta.heading": "{n} à activer dès aujourd’hui",
  "beta.lede": "Chacune est désactivée tant que vous ne l’activez pas dans Paramètres › Beta, sur cet appareil seulement. Choisissez-en une pour voir ce qu’elle fait vraiment.",
  "beta.tab": { one: "Beta · {count} interrupteur", other: "Beta · {count} interrupteurs" },
  "beta.position": "{n} sur {total}",
  "beta.position.paused": "{n} sur {total} · en pause",
  "beta.play": "Lecture",
  "beta.pause": "Pause",
  "beta.where": "Où elle apparaît",
  "beta.needs": "Ce qu’il lui faut",
  "beta.catch": "Le bémol",
  "beta.open": "L’activer dans l’éditeur",
  "beta.key": "Cadre plein : sur votre machine. En tirets : notre serveur.",
  "node.step": "Étape {n}",
  "node.server": "Serveur {n}",

  "list.heading": "Toute la liste, selon notre degré de certitude",
  "list.lede": "Une entrée avance de gauche à droite. Le contour vous dit où elle en est.",
  "stage.building": {
    one: "Du vrai travail, déjà dans le dépôt. {n} a un interrupteur Beta.",
    other: "Du vrai travail, déjà dans le dépôt. {n} ont un interrupteur Beta.",
  },
  "stage.shipped": "Sorti",
  "stage.shipped.line": "Passe au Trail Log dans la même version.",
  "note.building": "{n} · contour plein",
  "note.decided": "{n} · contour en tirets · pas commencé",
  "note.exploring": "{n} · de simples notes pour l’instant",
  "card.beta": "Interrupteur Beta",
  "card.repo": "Dans le dépôt",
  "card.see": "Voir ce qu’elle fait ↑",

  "honest.heading": "Comment cette liste reste honnête",
  "honest.state": "<b>Chaque entrée affiche son état.</b> En chantier, décidée ou à l’étude : la différence se voit.",
  "honest.dates": "<b>Pas de dates.</b> Une date manquée vaut moins que l’honnêteté qu’elle coûte.",
  "honest.code": "<b>Rien n’est affiché que le code ne sache déjà faire en partie</b>, sauf ce qui est marqué comme étant à l’étude.",
  "honest.retire": "<b>Les entrées se retirent.</b> Ce qui sort passe au Trail Log dans la même version. Ce qui est abandonné disparaît, et c’est dit une fois.",
} satisfies Complete<typeof coming>;
