/* "Bend the whole layer. The words stay words."
 *
 * Body only — the headline, the deck, the dateline and the footer are the
 * shell's (pages/BlogPost.tsx). No Topper: the plain header is the point of a
 * short post.
 *
 * WHAT IT DESCRIBES, and where each claim is checked:
 *   - Target: Layer | Object, the one-step layer warp, no pixel fallback in
 *     Object scope, a hidden layer refused —
 *       app/src/hooks/usePerspectiveTool.ts, app/src/lib/perspectiveLayer.ts,
 *       e2e/perspective-vector.spec.ts (all three drag rules, raster + text +
 *       shape on one layer, one undo puts all three back).
 *   - "exact, not an approximation" — perspectiveLayer.test.ts checks an
 *     interior point of a warped shape against the layer's own homography.
 *   - "no new file format" — the op log records the same PerspectiveWarp /
 *     TextPerspective / ShapePerspective ops it always has (ADR-088 joins them).
 *
 * THE CHROME SECTION IS ABOUT CHROME, NOT ABOUT US. Image Horse does not use
 * HTML-in-Canvas: the layer warp is the engine's own homography and runs in
 * every browser. Chrome's feature is an origin trial whose details have
 * already changed once (the opt-in attribute was renamed during the trial), so
 * the post names the API and links Google's own pages rather than pinning
 * version numbers that will be stale by the next release.
 */

import PostAudio from "../components/PostAudio";
import { external, repoFile } from "../config";

/* FIG 1 — one layer, before and after. The right-hand polygons are the left
 * rectangles pushed through the SAME homography (unit square → the keystone
 * 45,0 155,0 200,130 0,130), computed once and written down, so the figure is
 * the claim rather than a sketch of it. */
function LayerFigure() {
  const frame = "var(--color-rule-strong)";
  const ink = "var(--color-accent)";
  return (
    <svg
      viewBox="0 0 470 150"
      role="img"
      aria-label="Left: a layer with a photo, a caption and a square. Right: the same layer after a keystone warp. The photo, the caption's box and the square have all moved by the same perspective."
      style={{ width: "100%", height: "auto" }}
    >
      <g transform="translate(10,10)" fill="none" strokeWidth="1.5">
        <rect x="0" y="0" width="200" height="130" stroke={frame} />
        <path d="M66.7 0V130M133.3 0V130M0 43.3H200M0 86.7H200" stroke={frame} strokeDasharray="3 4" />
        <rect x="18" y="18" width="100" height="34" stroke={ink} />
        <text x="24" y="42" fill="currentColor" stroke="none" fontSize="20" fontFamily="inherit" fontWeight="700">
          SALE
        </text>
        <rect x="122" y="64" width="54" height="48" stroke={ink} />
      </g>
      <path d="M222 75h22m-6-6 6 6-6 6" stroke="currentColor" fill="none" strokeWidth="1.5" />
      <g transform="translate(258,10)" fill="none" strokeWidth="1.5">
        <polygon points="45,0 155,0 200,130 0,130" stroke={frame} />
        <path d="M81.7 0 66.7 130M118.3 0 133.3 130M35.3 28 164.7 28M21.4 68.1 178.6 68.1" stroke={frame} strokeDasharray="3 4" />
        <polygon points="51.9,10.6 110.6,10.6 112.1,34.9 45.0,34.9" stroke={ink} />
        {/* Fitted to the warped baseline (50.7 → 107.8 at y 28.5). */}
        <text x="51" y="29" textLength="57" lengthAdjust="spacingAndGlyphs" fill="currentColor" stroke="none" fontSize="16" fontFamily="inherit" fontWeight="700">
          SALE
        </text>
        <polygon points="115.5,45.2 153.7,45.2 168.3,100.6 119.8,100.6" stroke={ink} />
      </g>
    </svg>
  );
}

export default function WarpTheLayerKeepTheWords() {
  return (
    <>
      <p className="post__sourcenote">
        Describes the Perspective, Distort and Skew tools as of December 2nd, 2026. The behavior
        below is pinned by{" "}
        <a href={repoFile("e2e/perspective-vector.spec.ts")} {...external}>
          perspective-vector.spec.ts
        </a>
        , which drives the real editor through all three.
      </p>
      <PostAudio src="/audio/warp-the-layer-keep-the-words.mp3" minutes={5} />

      <p>
        Image Horse has had a perspective tool for a while: four corners, drag them, Apply. It came in
        three flavors that share the same box. <strong>Perspective</strong> mirrors the corner you
        drag, so a rectangle becomes a trapezoid the way a building does when you look up at it.{" "}
        <strong>Distort</strong> lets every corner go anywhere. <strong>Skew</strong> slides a corner
        along its edge.
      </p>

      <p>
        It also had a blind spot, and it was a big one. If you clicked a square or a caption first, the
        warp landed on that one object and the object stayed editable. If you didn't click anything,
        the box went over the photo and the warp moved <em>only the pixels</em>. The caption you had
        typed on top stayed exactly where it was, now floating over a photo that had tilted out from
        under it. The only way to move the two together was to flatten the text into the picture, and
        a flattened word is a picture of a word. You can't fix a typo in it.
      </p>

      <h2 id="target">Pick a target: the layer, or one thing on it</h2>

      <p>
        The panel now has a <strong>Target</strong> row with two choices, using the same tile row every
        other choice in the editor uses.
      </p>

      <ul>
        <li>
          <strong>Layer</strong> is the default. The box goes around everything on the active layer:
          the photo, every text and every shape. Apply warps all of it, and it is{" "}
          <strong>one undo step</strong>. Press Ctrl+Z once and the photo, the caption and the square
          all come back together.
        </li>
        <li>
          <strong>Object</strong> warps one thing. Click it on the canvas, pick it from the Reselect
          list, or right-click a shape and choose <em>Transform object</em>. If nothing is picked, there
          is no box and no Apply button, only the objects to click.
        </li>
      </ul>

      <p>
        That last line is the rule I care about most. The old tool fell back to a pixel warp when it
        had no object, without saying so. Now Object never quietly turns into Layer, and Layer never
        flattens anything. A hidden layer isn't transformed at all; the panel says{" "}
        <em>The layer is hidden</em> and Apply stays off.
      </p>

      <figure className="post__figure">
        <LayerFigure />
        <figcaption className="post__caption post__caption--numbered">
          <span className="post__fignum">FIG 1</span>
          <span>
            One layer, one warp. The caption's box and the square on the right are the left-hand
            rectangles pushed through the same perspective as the photo. The caption is still text:
            each object gets its own four new corners, and the words are drawn through them.
          </span>
        </figcaption>
      </figure>

      <h2 id="how">How the words survive</h2>

      <p>
        A four-corner warp is a specific kind of math called a homography. The useful thing about a
        homography is that four points decide it completely: tell me where four corners go and every
        other point follows.
      </p>

      <p>
        Every text and shape in Image Horse already keeps its own four corners, stored as fractions of
        its own box. That's how a warped caption stays editable: the engine draws the words, then bends
        them through those corners. So a layer warp doesn't need anything new from the engine. For each
        object it takes the four corners where the object is drawn <em>right now</em>, pushes them
        through the layer's warp, and saves the four answers back onto the object.
      </p>

      <p>
        Because four points decide a homography, that isn't an approximation. A point in the middle of
        the caption lands exactly where the same point of the photo lands. One of the unit tests checks
        exactly that. An object you'd already tilted gets the new warp on top of the old one instead of
        losing it.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">What didn't change</p>
        <p>
          The save format. The edit log records the same three kinds of step it always has: warp these
          pixels, give this text these corners, give that shape those corners. They're just joined into
          one undo step. A file saved today opens in yesterday's build, and replaying the log rebuilds
          the same picture.
        </p>
      </aside>

      <h2 id="tested">Tested the boring way</h2>

      <p>
        The end-to-end test puts a photo, a caption and a square on one layer, then runs each of the
        three modes through the real editor in Chromium: drag a corner, press Apply, and ask the engine
        what it now holds. The photo has changed, the square carries a warp, the caption carries a warp
        and still reads <code>Hello</code>, the undo count went up by exactly one, and one Ctrl+Z puts
        all three back. Two more tests check the refusals: Object with nothing picked has no box, and a
        hidden layer can't be applied.
      </p>

      <h2 id="chrome">Meanwhile, in Chrome</h2>

      <p>
        The browser is starting to go the same way. Chrome is running an origin trial called{" "}
        <a href="https://developer.chrome.com/blog/html-in-canvas-origin-trial" {...external}>
          HTML-in-Canvas
        </a>
        . It lets a page draw real HTML elements (text, form controls, whole layouts) into a{" "}
        <code>&lt;canvas&gt;</code> with <code>drawElementImage()</code>, and then transform them like
        anything else on the canvas. Google's{" "}
        <a
          href="https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/expose-canvas-content-to-browser-features.md.txt"
          {...external}
        >
          guidance
        </a>{" "}
        is about the part I care about here: keeping that drawn content visible to the browser's own
        features instead of turning it into anonymous pixels.
      </p>

      <p>
        To be clear about what ships: <strong>Image Horse doesn't use HTML-in-Canvas.</strong> The
        layer warp above is our own engine's math, and it works in every browser the editor runs in.
        HTML-in-Canvas is still an experiment, and it's still changing: the attribute that opts a canvas
        in was{" "}
        <a href="https://developer.chrome.com/blog/html-in-canvas-ot-changes" {...external}>
          renamed during the trial
        </a>
        . It's on my list to try for templated graphics built from real HTML, and it won't go in the
        editor while it's a trial. If it ever does, the rule from this post still holds: transform it,
        but keep the words as words.
      </p>

      <p className="post__sources">
        Sources:{" "}
        <a href={repoFile("app/src/lib/perspectiveLayer.ts")} {...external}>
          perspectiveLayer.ts
        </a>{" "}
        ·{" "}
        <a href={repoFile("app/src/hooks/usePerspectiveTool.ts")} {...external}>
          usePerspectiveTool.ts
        </a>{" "}
        ·{" "}
        <a href={repoFile("e2e/perspective-vector.spec.ts")} {...external}>
          perspective-vector.spec.ts
        </a>{" "}
        ·{" "}
        <a href="https://developer.chrome.com/blog/html-in-canvas-origin-trial" {...external}>
          HTML-in-Canvas origin trial
        </a>{" "}
        ·{" "}
        <a href="https://groups.google.com/a/chromium.org/g/Blink-dev/c/t_nGEmJ_v4s" {...external}>
          Intent to Experiment (blink-dev)
        </a>
      </p>
    </>
  );
}
