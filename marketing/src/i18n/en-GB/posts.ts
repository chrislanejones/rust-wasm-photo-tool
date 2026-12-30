import type { Partly } from "../words";
import type { posts } from "../../data/posts";

// Headlines, decks and section titles have no American spelling yet. The bodies
// are respelled in posts/British.tsx.
export default {} satisfies Partly<typeof posts>;
