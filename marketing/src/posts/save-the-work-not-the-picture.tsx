/* "Save the work, not just the picture." — DRAFT.
 *
 * Mapped in posts/registry.tsx and NOT in POSTS (data/posts.ts), which is the
 * registry's own convention for a post written before it is published: the
 * body exists, nothing links to it, /blog/save-the-work-not-the-picture is a
 * 404. Adding this entry to the top of POSTS is the act of publishing:
 *
 *   {
 *     slug: "save-the-work-not-the-picture",
 *     headline: "Save the work, not just the picture.",
 *     title: "A project file that keeps your text editable",
 *     deck: "Image Horse now has its own save file. A .ihorse keeps every layer, mask and overlay, and the text, arrows and pins you added still as objects — and it tells you what it holds that the picture doesn't show.",
 *     description:
 *       "The .ihorse project file keeps layers, masks and editable text in one ZIP. What's inside, why it has no undo history, and how we test the round trip.",
 *     published: "<the day it goes live>",
 *     version: "<the release it ships in>",
 *     tag: "engineering",
 *     sources: [
 *       "marketing/src/posts/save-the-work-not-the-picture.tsx",
 *       "docs/21-Ihorse-Project-Format.md",
 *       "docs/adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md",
 *       "app/src/lib/ihorse/format.ts",
 *       "e2e/ihorse-roundtrip.spec.ts",
 *     ],
 *   },
 *
 * WHERE EACH CLAIM IS CHECKED:
 *   - ".ora paints text into the layer" — the /openraster page's own FAQ, and
 *     app/src/lib/openraster/export.ts (flattenAllLayersInPlace).
 *   - ".ora leaves the tint and the mask behind" — app/src/lib/openraster/
 *     export.ts writes each layer with get_layer_png (src/layer.rs: "raw
 *     pixels, NOT composited, NOT including overlays"); flatten_text_annotations
 *     bakes only text and shapes; mergedimage.png is export_png (composited).
 *   - The ZIP layout, the 126 KB sample, Warm tone's pixels being byte-for-byte
 *     the photo's — app/public/samples/sample-project.ihorse, read with a ZIP
 *     tool on 2026-12-15 (layers/1.png and layers/2.png: 572,224 B, equal).
 *   - Two engine calls, no history step — src/layer.rs get_layer_mask /
 *     restore_layer_mask, tests/layer_mask_restore.rs.
 *   - The privacy note — lib/ihorse/format.ts projectPrivacyNotes;
 *     e2e/ihorse-roundtrip.spec.ts expects "1 hidden layer, 1 mask".
 *   - The allowlist history — ADR-060 (#22) and the comment on numericArray in
 *     lib/ihorse/format.ts. The perspective field being dropped by the first
 *     checker was caught by format.test.ts before Night 1 shipped.
 *   - The round trip — e2e/ihorse-roundtrip.spec.ts; turning the mask restore
 *     off made it fail (checked during Night 1).
 *   - The full-gallery bug — lib/ihorse/open.ts (Night 2), ADR-117.
 *   - The /ihorse viewer within 2 levels — marketing/e2e/ihorse.spec.ts.
 *   - Masks not surviving a reload — ADR-041, ADR-117 Consequences.
 */

import { Link } from "react-router";
import { external, repoFile } from "../config";

export default function SaveTheWorkNotThePicture() {
  return (
    <>
      <p className="post__sourcenote">
        Describes version 1 of the .ihorse format as of December 15th, 2026. The round trip below is
        pinned by{" "}
        <a href={repoFile("e2e/ihorse-roundtrip.spec.ts")} {...external}>
          ihorse-roundtrip.spec.ts
        </a>
        , which saves a project in the real editor, opens it again, and compares the two documents.
      </p>

      <p>
        Until this release, Image Horse had two ways to save your work, and neither one saved all of it.
        A <strong>PNG</strong> keeps the picture and nothing else. An{" "}
        <Link to="/openraster">OpenRaster .ora</Link> keeps the layers apart, which is why Krita and GIMP can
        open it, but the format has no idea what a text box is. So when Image Horse writes one, every
        caption, arrow and numbered pin gets painted into its layer. Open that file again and the caption is
        a picture of a caption. If it had a typo, it's a picture of a typo.
      </p>

      <p>
        A <strong>.ihorse</strong> file is the editor&rsquo;s own save file, and it fixes that. Save a
        project, open it on another machine next week, and the text is still text: click it, retype it,
        change the font. The arrows still have their two ends. The masks are still masks, and the color
        overlays are still overlays you can turn off. You can{" "}
        <Link to="/ihorse">open a sample project in your browser</Link> right now and take it apart.
      </p>

      <h2 id="inside">What&rsquo;s in the file</h2>

      <p>
        It&rsquo;s a ZIP, like a .ora, and that was a deliberate choice. Nothing about it is secret: rename
        one to .zip and you can read every part.
      </p>

      <pre className="post__code">
        {`mimetype                  first, uncompressed: application/vnd.imagehorse.project
project.json              the layer list, and every object on each layer
layers/0.png …            one PNG per layer
masks/2.png               a layer's mask, white shows, black hides
mergedimage.png           the whole picture, exactly as the editor drew it
Thumbnails/thumbnail.png  a small preview`}
      </pre>

      <p>
        The interesting part is <code>project.json</code>. Each text and shape in it is written in the
        engine&rsquo;s own words, the same JSON the editor&rsquo;s autosave already keeps. That matters
        because there&rsquo;s no translation step to get wrong. Nothing is rewritten into a format that
        knows about fewer things than the editor does.
      </p>

      <p>
        The sample project shows what this buys. Its <em>Warm tone</em> layer is an orange tint over the
        photo, masked so it only covers the right half. Export it as a .ora and the layer goes out as the
        photo&rsquo;s plain pixels: the tint and the mask are left behind, and you&rsquo;d only see them in
        the flattened preview the file carries alongside. In the .ihorse, <code>layers/2.png</code> is byte-for-byte the same 572 KB as the photo&rsquo;s own layer.
        The tint is a color and an opacity in the JSON, and the half-screen is a separate mask. Turn either
        one off after you reopen the file and the photo underneath is untouched. The whole project, five
        layers and six editable objects, is 126 KB.
      </p>

      <h2 id="masks">Two new engine calls, and no history</h2>

      <p>
        Most of what a project needs, the engine could already hand over and take back: layers, their
        names and order, their opacity, every object. Masks were the exception. They live only for the
        session, so there was no call to read one out as data or to put one back. Version 1 adds two calls to the Rust
        engine, one that returns a layer&rsquo;s mask and one that restores it. The restore deliberately
        doesn&rsquo;t record an undo step, because opening a file isn&rsquo;t an edit you&rsquo;d want to
        undo.
      </p>

      <p>
        That points at the bigger decision: <strong>a project doesn&rsquo;t include your undo history</strong>
        . It saves the document as it is now, not how it got there. Part of that is size. The bigger
        reason is privacy. An undo history is a record of everything you took back: the name you blurred,
        the crop that cut someone out. That shouldn&rsquo;t leave your machine just because you sent a file
        to a friend. An opened project starts with a clean history.
      </p>

      <h2 id="privacy">The file says what it&rsquo;s holding</h2>

      <p>
        Not having a history doesn&rsquo;t make a project file innocent. To be a project at all, it has to
        keep things the picture doesn&rsquo;t show. That means hidden layers, layers faded to 0%, and the
        pixels under a mask. Hiding something isn&rsquo;t deleting it, and that&rsquo;s the whole point
        when you want to pick the work up again. It&rsquo;s also exactly how a document leaks.
      </p>

      <p>
        So Save says so. If the project holds any of those, the message after saving names them. For the
        sample, that reads:{" "}
        <em>
          &ldquo;This project also holds 1 hidden layer, 1 mask (what a mask hides is still in the file).
          Anyone you send it to can see them in Image Horse.&rdquo;
        </em> The Settings section says the same thing beside the button, before you
        press it. The advice is the boring one: send a PNG when you mean to send the picture.
      </p>

      <h2 id="untrusted">Reading a file you didn&rsquo;t write</h2>

      <p>
        A save format is also an input format, and the file someone hands you might not have come from
        Image Horse. So Open treats <code>project.json</code> as untrusted. It checks the format and the
        version, and it refuses a file from a newer version instead of guessing. Every path inside must
        point into the archive, sizes and layer counts are capped, and any number that isn&rsquo;t a
        finite number makes that object unreadable.
      </p>

      <p>
        The tempting way to clean an object is a list of the fields you expect, dropping everything else.
        We&rsquo;ve been bitten by exactly that before. A list like that in the autosave quietly dropped
        text wrapping and the shadow settings for several releases (
        <a
          href={repoFile("docs/adr/060-an-edit-op-merges-the-fields-it-cannot-carry-and-the-archive-stops-being-an-allowlist.md")}
          {...external}
        >
          ADR-060
        </a>
        ). The first version of this checker did it again on a smaller scale. It kept numbers and dropped
        lists, and an object&rsquo;s four perspective corners are a list. Every caption you&rsquo;d{" "}
        <Link to="/blog/warp-the-layer-keep-the-words">bent with the Perspective tool</Link> would have
        come back flat. A unit test caught it before it shipped. The checker now keeps an object&rsquo;s
        fields by their shape (numbers, strings, lists of numbers) rather than by their names, so a field
        the engine adds next year passes through without anyone remembering to add it.
      </p>

      <h2 id="tested">Tested the boring way</h2>

      <p>
        The end-to-end test builds a document with every kind of thing the format promises to keep: a
        text, an arrow, a pin, a painted mask, a color overlay and a hidden layer. It saves through the real
        Settings button and opens the file again. Then it asks the engine for everything. That means every
        layer&rsquo;s name, order, opacity and visibility, every text and shape field except the ids, a hash
        of every mask, and a hash of the final picture. All of it must match, and the undo count must be
        zero. When we switched the mask restore off on purpose, the test failed, which is how we know it
        checks masks at all.
      </p>

      <p>
        Wiring Open into the rest of the editor (dropping a file on the window, Browse Files, the command
        palette) turned up a bug in the first version, worth admitting even though it never reached a
        release. Opening a project adds its picture to your gallery as a new photo, then rebuilds the
        layers on top. With a full gallery, the add was refused, but nothing stopped the rebuild, and it
        would have landed on the photo you already had open. Now the rebuild runs only if the add actually
        happened, and a full gallery gets a plain message instead.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">What version 1 doesn&rsquo;t do</p>
        <p>
          No undo history, on purpose. No layer groups, because the editor has none yet. Every layer is the
          size of the canvas. And one gap that this file makes more obvious: masks still don&rsquo;t survive
          an ordinary reload of the editor, because the autosave never learned to keep them. For now, a
          project file is the way to keep a mask overnight. That should be fixed in the autosave, not by
          making this file do more.
        </p>
      </aside>

      <h2 id="viewer">Open one without the editor</h2>

      <p>
        The <Link to="/ihorse">.ihorse page</Link> on this site has a viewer that opens the sample, or any
        project you drop on it, with nothing uploaded. You can hide and fade layers, look at a mask on its
        own, and pick out each text and pin. It doesn&rsquo;t load the editor&rsquo;s engine. It reads the
        ZIP and draws with the browser&rsquo;s canvas, and it follows the engine&rsquo;s order exactly:
        pixels, objects, overlay, mask, opacity. Away from the text, the picture it draws matches the
        editor&rsquo;s saved one to within 2 levels out of 255. The text itself is close but not exact,
        since only the engine draws its fonts. The page says so, and its <em>As saved</em> button shows
        the real thing.
      </p>

      <p className="post__sources">
        Sources:{" "}
        <a href={repoFile("docs/21-Ihorse-Project-Format.md")} {...external}>
          The project file (docs)
        </a>{" "}
        ·{" "}
        <a
          href={repoFile("docs/adr/117-ihorse-is-the-native-project-file-a-zip-of-pngs-and-the-engines-own-json-without-history.md")}
          {...external}
        >
          ADR-117
        </a>{" "}
        ·{" "}
        <a href={repoFile("app/src/lib/ihorse/format.ts")} {...external}>
          format.ts
        </a>{" "}
        ·{" "}
        <a href={repoFile("e2e/ihorse-roundtrip.spec.ts")} {...external}>
          ihorse-roundtrip.spec.ts
        </a>{" "}
        ·{" "}
        <a href={repoFile("marketing/e2e/ihorse.spec.ts")} {...external}>
          the viewer&rsquo;s tests
        </a>
      </p>
    </>
  );
}
