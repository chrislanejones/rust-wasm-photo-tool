import { defineCopy } from "../words";

export const palette = defineCopy("palette", {
  "label": "Search this site",
  "count": "Search · {count} places",
  "placeholder": "Search pages, tools, posts, features…",
  "results": "Results",
  "none": "Nothing matches “{query}”.",
  // After the key's own drawing: "↵ open".
  "key.move": "move",
  "key.open": "open",
  "key.close": "close",

  // On the Spanish and French pages, a row that opens a page in English.
  "english": "{label} (in English)",

  "group.pages": "Pages",
  "group.tools": "Tools",
  "group.site": "On this site",
  "group.open": "Open",
  "group.blog": "Blog",

  "runs.label": "What runs where",
  "runs.hint": "Every operation, and the machine it runs on",
  "tools.label": "In the editor",
  "tools.hint": "The whole tool list",
  "schema.label": "The Convex schema",
  "schema.hint": "Every table, field and index",
  "mermaid.label": "Download the .mermaid source",
  "mermaid.hint": "The system flowchart",
  "pdf.label": "Download the architecture PDF",
  "pdf.hint": "The system flowchart, drawn",
  "editor.label": "Open the editor",
  "editor.hint": "No account, no upload",
  "github.label": "Source on GitHub",
  "codeberg.label": "Source on Codeberg",
});
