import type { Complete } from "../words";
import type { post } from "../en-US/post";

export default {
  "index": "En este artículo",
  "updated": "actualizado el <time>{date}</time>",
  "next": "Sigue leyendo",
  "closing.line": "Se abre en la pestaña que ya tienes.",
  "closing.sub": "Sin cuenta, sin subir nada, sin instalar nada.",
  "scene.failed": "El diagrama 3D no está disponible: falló WebGL o la red. El pie de la figura cuenta lo que muestra.",
  "scene.play": "Reproducir la animación",
  "scene.pause": "Pausar la animación",
  "scene.scrub": "Recorrer la animación",
  "scene.at": "{at} segundos de {length}",
  "scene.steps": "Ir a un paso",
  "scene.step": "Ir al paso {step}: {name}",
  "queue.main": "Hilo principal",
  "queue.main.sub": "16 llamadas, sin await entre ellas",
  "queue.worker": "Cola del worker",
  "queue.worker.sub": "drain() · FIFO · de una en una",
  "queue.log.sub": "orden de llegada · sin números de secuencia",
  "queue.canceled": "cancelado",
  "queue.flight": "en camino: {n} · respuestas pendientes",
  "queue.queued": "en cola, en orden de envío · cancel({id}) llegó antes de ejecutarse",
  "queue.appended": "anotadas: {n}",
  "queue.rejected": " · rechazadas: 1 (cancelada)",
  "queue.same": "oplog sha256 ea77112d… idéntico byte a byte al del motor local",
} satisfies Complete<typeof post>;
