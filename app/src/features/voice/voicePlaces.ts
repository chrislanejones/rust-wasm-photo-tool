// The nine places on a photo by the words people say: "in the top left", "from
// the bottom". Shared by drawing (voiceCanvas.ts) and cropping (voiceSize.ts).
import type { PlacementCell } from "@/components/PlacementGrid";

/** Every way to say a cell. Two-word corners come before the bare sides. */
const CELL_WORDS: [PlacementCell, string[]][] = [
  ["top-left", ["top left", "upper left", "left top"]],
  ["top-right", ["top right", "upper right", "right top"]],
  ["bottom-left", ["bottom left", "lower left", "left bottom"]],
  ["bottom-right", ["bottom right", "lower right", "right bottom"]],
  ["top-center", ["top center", "top middle", "top"]],
  ["bottom-center", ["bottom center", "bottom middle", "bottom"]],
  ["middle-left", ["left"]],
  ["middle-right", ["right"]],
  ["center", ["center", "centre", "middle"]],
];
export const CELL_OF = new Map(CELL_WORDS.flatMap(([cell, words]) => words.map((w) => [w, cell] as const)));
const CELLS = [...CELL_OF.keys()].sort((a, b) => b.length - a.length).join("|");
export const cellWord = (c: PlacementCell) => CELL_WORDS.find(([id]) => id === c)![1][0]!;
export const CELL_TAIL = `(${CELLS})(?: hand)?(?: (?:corner|side|edge))?(?: of (?:photo|image|picture|canvas|page|screen))?`;
