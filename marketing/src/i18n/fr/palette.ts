import type { Complete } from "../words";
import type { palette } from "../en-US/palette";

export default {
  "label": "Rechercher sur ce site",
  "count": "Recherche · {count} destinations",
  "placeholder": "Pages, outils, articles, fonctions…",
  "results": "Résultats",
  "none": "Rien ne correspond à « {query} ».",
  "key.move": "naviguer",
  "key.open": "ouvrir",
  "key.close": "fermer",

  "english": "{label} (en anglais)",

  "group.pages": "Pages",
  "group.tools": "Outils",
  "group.site": "Sur ce site",
  "group.open": "Ouvrir",
  "group.blog": "Blog",

  "runs.label": "Ce qui tourne, et où",
  "runs.hint": "Chaque opération, et la machine sur laquelle elle tourne",
  "tools.label": "Dans l’éditeur",
  "tools.hint": "La liste complète des outils",
  "schema.label": "Le schéma Convex",
  "schema.hint": "Chaque table, champ et index",
  "mermaid.label": "Télécharger la source .mermaid",
  "mermaid.hint": "Le schéma du système",
  "pdf.label": "Télécharger le PDF de l’architecture",
  "pdf.hint": "Le schéma du système, dessiné",
  "editor.label": "Ouvrir l’éditeur",
  "editor.hint": "Sans compte, sans envoi",
  "github.label": "Code sur GitHub",
  "codeberg.label": "Code sur Codeberg",
} satisfies Complete<typeof palette>;
