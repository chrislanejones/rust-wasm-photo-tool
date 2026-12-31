/* A post on the British pages: the American body, respelled as it is drawn,
 * with the few things that have another name in Britain swapped.
 *
 * The body stays one file, so nothing can drift, and the American page is not
 * touched. Code is left alone, and so is anything a component writes by itself
 * (the figures take their words from i18n). The build stops on an American
 * spelling that is not in SPELLINGS (scripts/prerender.mjs). */
import { cloneElement, isValidElement, type ComponentType, type ReactElement, type ReactNode } from "react";

const SPELLINGS: Record<string, string> = {
  "airplane mode": "aeroplane mode",
  behavior: "behaviour",
  canceled: "cancelled",
  center: "centre",
  color: "colour",
  colors: "colours",
  favorite: "favourite",
  flavor: "flavour",
  flavors: "flavours",
  gray: "grey",
  "license plate": "number plate",
  math: "maths",
  optimize: "optimise",
  optimized: "optimised",
};
/* Things a British reader knows by another name. */
const NAMES: Record<string, string> = {
  contractor: "builder",
  couch: "sofa",
  hallway: "corridor",
  homegoods: "Homesense",
  "in line at the register": "in the queue at the till",
  "lowe's": "B&Q",
  lumber: "timber",
  offseason: "off-season",
  "paving crew": "road crew",
  "throw pillows": "scatter cushions",
  "power company": "electricity company",
  "at the pro desk": "at the trade counter",
  register: "till",
  "skips the line": "skips the queue",
  "stand in line": "queue",
  pillow: "cushion",
  pillows: "cushions",
  repaved: "resurfaced",
  "truck tie-down": "lorry tie-down",
};
const BRITISH = { ...SPELLINGS, ...NAMES };
const WORDS = new RegExp(`\\b(${Object.keys(BRITISH).join("|")})\\b`, "gi");

const respell = (text: string) =>
  text.replace(WORDS, (us) => {
    const gb = BRITISH[us.toLowerCase()]!;
    return us[0] === us[0]!.toLowerCase() ? gb : gb[0]!.toUpperCase() + gb.slice(1);
  });

type Props = { children?: ReactNode; alt?: string; "aria-label"?: string };

function british(node: ReactNode): ReactNode {
  if (typeof node === "string") return respell(node);
  if (Array.isArray(node)) return node.map(british);
  if (!isValidElement(node) || node.type === "code" || node.type === "pre") return node;
  const { props } = node as ReactElement<Props>;
  const said: Props = {};
  if (props.alt) said.alt = respell(props.alt);
  if (props["aria-label"]) said["aria-label"] = respell(props["aria-label"]);
  const children = british(props.children);
  // Spread, as JSX passes them: React asks an array for keys.
  return Array.isArray(children) && children.length > 1
    ? cloneElement(node as ReactElement<Props>, said, ...(children as ReactNode[]))
    : cloneElement(node as ReactElement<Props>, said, children);
}

/** `body` is called, not mounted, because its text is needed. A post's body
 *  takes no props and the same post stays mounted, so its hooks would be ours. */
export default function British({ body }: { body: ComponentType }) {
  return british((body as () => ReactNode)());
}
