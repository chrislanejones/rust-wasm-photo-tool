import type { Complete } from "../words";
import type { blog } from "../en-US/blog";

export default {
  "eyebrow": {"one": "Blog · {count} article", "other": "Blog · {count} articles"},
  "heading": "Le journal des versions dit quoi. Ici, on dit pourquoi.",
  "lede": "Des notes sur la construction de cet éditeur. Chaque article prend une décision, dit ce qu’elle a coûté et montre les mesures derrière. La version ligne par ligne est dans le <a>Trail Log</a> ; ici, c’est ce qui demandait plus d’une ligne. Les articles sont en anglais.",
  "latest": "Le dernier",
  "read": "Lire l’article →",
  "earlier": "Articles précédents",
  "closing.line": "Tout ce qui est décrit ici tourne dans votre onglet.",
  "closing.sub": "Pas de compte à créer, rien n’est envoyé : ouvrez une image et le moteur est déjà sur votre machine.",
  "closing.architecture": "Voir comment tout s’assemble",
} satisfies Complete<typeof blog>;
