import type { Complete } from "../words";
import type { post } from "../en-US/post";

export default {
  "index": "Dans cet article",
  "updated": "mis à jour le <time>{date}</time>",
  "next": "À lire ensuite",
  "closing.line": "Il s’ouvre dans l’onglet que vous avez déjà.",
  "closing.sub": "Pas de compte, pas d’envoi, rien à installer.",
  "scene.failed": "Schéma 3D indisponible : WebGL ou le réseau a fait défaut. La légende dit ce qu’il montre.",
  "scene.play": "Lancer l’animation",
  "scene.pause": "Mettre l’animation en pause",
  "scene.scrub": "Parcourir l’animation",
  "scene.at": "{at} secondes sur {length}",
  "scene.steps": "Aller à une étape",
  "scene.step": "Aller à l’étape {step} : {name}",
  "queue.main": "Fil principal",
  "queue.main.sub": "16 appels, sans await entre eux",
  "queue.worker": "File du worker",
  "queue.worker.sub": "drain() · FIFO · un à la fois",
  "queue.log.sub": "ordre d’arrivée · sans numéro de séquence",
  "queue.canceled": "annulé",
  "queue.flight": "en route : {n} · réponses en attente",
  "queue.queued": "en file, dans l’ordre d’envoi · cancel({id}) reçu avant l’exécution",
  "queue.appended": "inscrites : {n}",
  "queue.rejected": " · refusée : 1 (annulée)",
  "queue.same": "oplog sha256 ea77112d… identique à l’octet près à celui du moteur local",
} satisfies Complete<typeof post>;
