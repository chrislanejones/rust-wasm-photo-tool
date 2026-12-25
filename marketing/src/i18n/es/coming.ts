import type { Complete } from "../words";
import type { coming } from "../en-US/coming";

export default {
  "eyebrow": { one: "Lo que viene · {count} entrada, sin fechas", other: "Lo que viene · {count} entradas, sin fechas" },
  "heading": "Lo que viene, y qué tan seguros estamos.",
  "lede": "Todo lo de abajo se está construyendo, está decidido o es algo que estamos pensando, y cada cosa dice cuál. No hay fechas, porque lo publicamos cuando está listo y eso varía. Cuando algo sale, pasa al <a>Trail Log</a>, donde puedes ver el commit que lo hizo.",

  // "Una función": feminine.
  "numbers": "Ninguna,Una,Dos,Tres,Cuatro,Cinco,Seis,Siete,Ocho,Nueve,Diez,Once,Doce",
  "beta.heading": "{n} para activar hoy mismo",
  "beta.lede": "Cada una está desactivada hasta que la actives en Configuración › Beta, solo en este dispositivo. Elige una para ver qué hace en realidad.",
  "beta.tab": { one: "Beta · {count} interruptor", other: "Beta · {count} interruptores" },
  "beta.position": "{n} de {total}",
  "beta.position.paused": "{n} de {total} · en pausa",
  "beta.play": "Reproducir",
  "beta.pause": "Pausar",
  "beta.where": "Dónde aparece",
  "beta.needs": "Qué necesita",
  "beta.catch": "El detalle",
  "beta.open": "Activarla en el editor",
  "beta.key": "Cuadro de línea continua: en tu computadora. Discontinua: nuestro servidor.",
  "node.step": "Paso {n}",
  "node.server": "Servidor {n}",

  "list.heading": "La lista completa, según qué tan seguros estamos",
  "list.lede": "Una entrada avanza de izquierda a derecha. El contorno te dice en qué punto está.",
  "stage.building": {
    one: "Trabajo real, ya en el repositorio. {n} tiene interruptor Beta.",
    other: "Trabajo real, ya en el repositorio. {n} tienen interruptor Beta.",
  },
  "stage.shipped": "Publicado",
  "stage.shipped.line": "Pasa al Trail Log en la misma versión.",
  "note.building": "{n} · contorno continuo",
  "note.decided": "{n} · contorno discontinuo · sin empezar",
  "note.exploring": "{n} · por ahora, solo notas",
  "card.beta": "Interruptor Beta",
  "card.repo": "En el repositorio",
  "card.see": "Ver qué hace ↑",

  "honest.heading": "Cómo se mantiene honesta esta lista",
  "honest.state": "<b>Cada entrada muestra su estado.</b> En construcción, decidida o en la fase de pensarlo: se nota la diferencia.",
  "honest.dates": "<b>Sin fechas.</b> Una fecha incumplida vale menos que la honestidad que cuesta.",
  "honest.code": "<b>Aquí no entra nada que el código no pueda hacer ya en parte</b>, salvo que esté marcado como algo que estamos pensando.",
  "honest.retire": "<b>Las entradas se retiran.</b> Lo publicado pasa al Trail Log en la misma versión. Lo abandonado se quita, y se dice una vez.",
} satisfies Complete<typeof coming>;
