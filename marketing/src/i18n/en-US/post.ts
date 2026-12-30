import { defineCopy } from "../words";

// What stands around a post: the shell (pages/BlogPost.tsx) and the figures'
// controls. The posts' own text is in src/posts, src/posts/es and src/posts/fr.
export const post = defineCopy("post", {
  "index": "In this post",
  "updated": "updated <time>{date}</time>",
  "next": "Read next",
  "closing.line": "It opens in the tab you already have.",
  "closing.sub": "No account, no upload, nothing to install.",
  "scene.failed": "3D diagram unavailable — WebGL or the network did not come through. The caption says what it shows.",
  "scene.play": "Play animation",
  "scene.pause": "Pause animation",
  "scene.scrub": "Scrub the animation",
  "scene.at": "{at} seconds of {length}",
  "scene.steps": "Jump to a step",
  "scene.step": "Jump to step {step}: {name}",
  "queue.main": "Main thread",
  "queue.main.sub": "16 calls, no await between them",
  "queue.worker": "Worker queue",
  "queue.worker.sub": "drain() · FIFO · one at a time",
  "queue.log.sub": "arrival order · no sequence numbers",
  "queue.canceled": "canceled",
  "queue.flight": "in flight: {n} · replies pending",
  "queue.queued": "queued in post order · cancel({id}) received before it ran",
  "queue.appended": "appended: {n}",
  "queue.rejected": " · rejected: 1 (canceled)",
  "queue.same": "oplog sha256 ea77112d… byte-identical to the local engine",
});
