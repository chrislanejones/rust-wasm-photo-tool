import type { Partly } from "../words";
import type { posts } from "../../data/posts";

// The posts are in American English on the British pages too.
export default {} satisfies Partly<typeof posts>;
