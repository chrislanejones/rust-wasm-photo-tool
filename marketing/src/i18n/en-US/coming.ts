import { defineCopy } from "../words";

// The page's own text. The entries are in data/comingSoon.ts (comingItems).
export const coming = defineCopy("coming", {
  "eyebrow": { one: "What’s coming · {count} entry, no dates", other: "What’s coming · {count} entries, no dates" },
  "heading": "What’s coming, and how sure we are.",
  "lede": "Everything below is either being built, decided on, or thought about — it says which. There are no dates, because we ship when it’s ready and that varies. When something lands it moves to the <a>Trail Log</a>, where you can see the commit that did it.",

  // Zero to twelve, comma-separated, for {n} in beta.heading and stage.building.
  "numbers": "None,One,Two,Three,Four,Five,Six,Seven,Eight,Nine,Ten,Eleven,Twelve",
  "beta.heading": "{n} you can turn on today",
  "beta.lede": "Each one is off until you switch it on in Settings › Beta, on this device only. Pick one to see what it actually does.",
  "beta.tab": { one: "Beta · {count} switch", other: "Beta · {count} switches" },
  "beta.position": "{n} of {total}",
  "beta.position.paused": "{n} of {total} · paused",
  "beta.play": "Play",
  "beta.pause": "Pause",
  "beta.where": "Where it shows up",
  "beta.needs": "What it needs",
  "beta.catch": "The catch",
  "beta.open": "Turn it on in the editor",
  "beta.key": "Solid box: on your machine. Dashed: our server.",
  "node.step": "Step {n}",
  "node.server": "Server {n}",

  "list.heading": "The whole list, by how sure we are",
  "list.lede": "An entry moves left to right. The outline tells you how far along it is.",
  "stage.building": {
    one: "Real work, already in the repo. {n} has a Beta switch.",
    other: "Real work, already in the repo. {n} have a Beta switch.",
  },
  "stage.shipped": "Shipped",
  "stage.shipped.line": "Moves to the Trail Log in the same release.",
  "note.building": "{n} · solid outline",
  "note.decided": "{n} · dashed outline · not started",
  "note.exploring": "{n} · just notes so far",
  "card.beta": "Beta switch",
  "card.repo": "In the repo",
  "card.see": "See what it does ↑",

  "honest.heading": "How this list stays honest",
  "honest.state": "<b>Every entry shows its state.</b> Being built, decided, or thinking about it — you can tell the difference.",
  "honest.dates": "<b>No dates.</b> A missed date is worth less than the honesty it costs.",
  "honest.code": "<b>Nothing goes up the code can’t already partly do</b> — unless it’s marked as something we’re thinking about.",
  "honest.retire": "<b>Entries retire.</b> Shipped moves to the Trail Log in the same release. Abandoned comes off and says so once.",
});
