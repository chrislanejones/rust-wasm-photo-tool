/* "We counted every pixel of height. The window was too narrow."
 *
 * Body only — the headline, the deck, the dateline and the footer are the
 * shell's (pages/BlogPost.tsx). No Topper.
 *
 * WHERE THE NUMBERS COME FROM: a one-off Playwright probe run on 2026-12-09
 * against a production build of master (0e8c2a9) in Chromium, device scale 1.
 * Each window loads e2e/fixtures/sky-building.png (1200×800), dismisses the
 * compact-version notice if it shows, and opens Create → Brush. "Photo on
 * screen" is the CSS box of canvas.main-canvas; "share" is that box over the
 * window's area. The probe is not in the repo; rerun it before quoting a number
 * from this post somewhere new, because any layout change moves them.
 *
 * WHAT THE CODE CLAIMS ARE CHECKED AGAINST:
 *   - 260px panel, 284px gutter, BP_COMPACT 1000, BP_NARROW 900, BP_MOBILE 600,
 *     the icon-only top bar rule — app/src/lib/layout.ts.
 *   - dock = width ≤ 1000, narrow = width < 900 — app/src/lib/useBreakpoint.ts.
 *   - the drawer scrim needs `bp.narrow && !bp.dock`, and narrow is a subset of
 *     dock, so it never renders; the dock pushes the canvas by
 *     MASTER_BAR_WIDTH + 16 — app/src/app/AppShell.tsx.
 *   - the master bar had no Undo, Redo or zoom buttons (measured before the
 *     fix that shipped with this post; the third row is now in
 *     app/src/components/master-bar/MasterBar.tsx, checked by
 *     e2e/master-bar-appwide-row.spec.ts).
 *   - test viewports — the e2e/*.spec.ts files; specs that set none run at the
 *     Desktop Chrome device size, 1280×720 (playwright.config.ts).
 *
 * The screenshots in public/blog/narrow-windows/ are from the same run.
 *
 * THE DECEMBER 10 UPDATE (the 36px row, 640×400 settings of 2–37px) is from a
 * later probe: a production build of master after v9.97 plus the
 * commit-at-the-foot change, the same fixtures, 13 tools in each window. The
 * table and its method are in docs/day-logs/2026-12-10-ui-closeout.md. The
 * numbers above it are still the 12-09 ones, from before the fix.
 */

import { external, repoFile } from "../config";

function Shot({
  src,
  width,
  height,
  alt,
  maxWidth,
}: {
  src: string;
  width: number;
  height: number;
  alt: string;
  maxWidth?: number;
}) {
  return (
    <img
      src={src}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
      style={{
        display: "block",
        width: "100%",
        maxWidth,
        height: "auto",
        marginInline: "auto",
        border: "1px solid var(--color-rule)",
        borderRadius: "var(--radius-sm)",
      }}
    />
  );
}

export default function NarrowWindows() {
  return (
    <>
      <p className="post__sourcenote">
        Measured on December 9th, 2026, against the editor on master in Chromium, with a 1200×800
        test photo open and the Brush tool selected. Any layout change will move these numbers, so
        read them as a snapshot.
      </p>

      <p>
        For the last few weeks of layout work I've been counting pixels of <em>height</em>. How
        short can the window get before the Brush panel needs a scroll bar? Does the Crop panel fit
        in 650 pixels? Which rows can fold into a disclosure? It was useful work, and it was
        measured at 1366 to 1440 pixels wide almost every time.
      </p>

      <p>
        Then someone pointed out the other shape of screen. A monitor turned on its side. A laptop
        with the editor snapped to half the screen and a reference photo in the other half. Those
        windows have plenty of height. What they don't have is width, and nobody had measured what
        happens to the editor when the width goes.
      </p>

      <p>So I measured it.</p>

      <h2 id="numbers">Twelve windows, one photo</h2>

      <p>
        The test opens the same 1200×800 photo in twelve window sizes and records how big the photo
        ends up on screen, how much of the window that is, and whether the everyday buttons are
        still there. The photo is landscape, which is most photos. That matters: in a narrow window a
        landscape photo fits by its <em>width</em>, so every pixel the side panel takes is a pixel
        the photo loses, and extra height doesn't buy any of it back.
      </p>

      <table className="spec">
        <caption className="spec__caption">
          A 1200×800 photo, fitted to the window. "Layout" is which version of the editor that width
          gets. The last column is as measured, before the fix described below.
        </caption>
        <thead>
          <tr>
            <th scope="col">Window</th>
            <th scope="col">Layout</th>
            <th scope="col">Photo on screen</th>
            <th scope="col">Share of window</th>
            <th scope="col">Undo and zoom buttons</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">1920×1080</th>
            <td>Desktop</td>
            <td>1220×820</td>
            <td>48%</td>
            <td>Yes</td>
          </tr>
          <tr>
            <th scope="row">1440×900</th>
            <td>Desktop</td>
            <td>1024×688</td>
            <td>54%</td>
            <td>Yes</td>
          </tr>
          <tr>
            <th scope="row">1280×800</th>
            <td>Desktop</td>
            <td>875×588</td>
            <td>50%</td>
            <td>Yes</td>
          </tr>
          <tr>
            <th scope="row">1080×1920 (portrait monitor)</th>
            <td>Desktop</td>
            <td>732×492</td>
            <td>17%</td>
            <td>Yes</td>
          </tr>
          <tr>
            <th scope="row">1024×768</th>
            <td>Desktop</td>
            <td>676×454</td>
            <td>39%</td>
            <td>Yes</td>
          </tr>
          <tr>
            <th scope="row">1001×900</th>
            <td>Desktop</td>
            <td>653×439</td>
            <td>32%</td>
            <td>Yes</td>
          </tr>
          <tr>
            <th scope="row">1000×900</th>
            <td>Compact</td>
            <td>668×449</td>
            <td>33%</td>
            <td>No</td>
          </tr>
          <tr>
            <th scope="row">960×1080 (half of a 1080p screen)</th>
            <td>Compact</td>
            <td>628×422</td>
            <td>26%</td>
            <td>No</td>
          </tr>
          <tr>
            <th scope="row">900×1000</th>
            <td>Compact</td>
            <td>568×382</td>
            <td>24%</td>
            <td>No</td>
          </tr>
          <tr>
            <th scope="row">800×1000</th>
            <td>Compact</td>
            <td>468×315</td>
            <td>18%</td>
            <td>No</td>
          </tr>
          <tr>
            <th scope="row">768×1024</th>
            <td>Compact</td>
            <td>436×293</td>
            <td>16%</td>
            <td>No</td>
          </tr>
          <tr>
            <th scope="row">640×1000</th>
            <td>Compact</td>
            <td>308×207</td>
            <td>10%</td>
            <td>No</td>
          </tr>
        </tbody>
      </table>

      <p>
        The good news first: nothing spills off the side. At every one of these sizes the page has
        no sideways scroll, no button is pushed past the edge, and no label is cut in half. The
        editor doesn't <em>break</em> when it gets narrow. It shrinks the one thing you came to look
        at.
      </p>

      <h2 id="panel">The panel doesn't shrink</h2>

      <p>
        The tool panel is 260 pixels wide, always, and it keeps a 12-pixel margin on each side. That
        width was picked for a wide window, and in a wide window it's modest. It doesn't scale down,
        so its share of the window climbs as the window narrows:
      </p>

      <ul>
        <li>
          <strong>1440 wide:</strong> 284 pixels, about a fifth of the window.
        </li>
        <li>
          <strong>1024 wide:</strong> the same 284, now 28%.
        </li>
        <li>
          <strong>800 wide:</strong> 268 pixels in the compact layout, a third of the window.
        </li>
        <li>
          <strong>640 wide:</strong> 268 again, 42%. The photo gets 308 pixels across.
        </li>
      </ul>

      <h2 id="portrait">A monitor on its side</h2>

      <figure className="post__figure">
        <Shot
          src="/blog/narrow-windows/1080x1920.webp"
          width={720}
          height={1280}
          maxWidth={420}
          alt="The editor in a 1080 by 1920 portrait window. A band of photo sits in the middle of a tall, mostly empty canvas. The tool panel on the left runs the full height with its controls in the top third and empty space below."
        />
        <figcaption className="post__caption post__caption--numbered">
          <span className="post__fignum">FIG 1</span>
          <span>
            1080×1920. The photo fills 17% of the window. The panel is 1,860 pixels tall, and the
            bottom 1,255 of them are empty.
          </span>
        </figcaption>
      </figure>

      <p>
        A portrait 1080p monitor is 1080 pixels wide, which is more than the 1000-pixel line where
        the editor switches to its compact layout. So it gets the full desktop editor, built for a
        landscape screen, stood on end. The photo is 732 pixels wide and sits in a band across the
        middle, with a tall stripe of empty canvas above and below it. The panel stretches the full
        height of the window, so two-thirds of it is blank. The top bar has also dropped its labels
        and gone to icons only, because with the panel open there are fewer than 1,276 pixels across
        to fit them in.
      </p>

      <p>
        None of that is wrong exactly. Every rule involved is doing what it was written to do. But
        no rule anywhere asks "is this window taller than it is wide?", and on this monitor that's
        the only question that matters.
      </p>

      <h2 id="half">Half a screen</h2>

      <figure className="post__figure">
        <Shot
          src="/blog/narrow-windows/960x1080.webp"
          width={960}
          height={1080}
          maxWidth={560}
          alt="The editor in a 960 by 1080 window, the compact layout. A column on the left holds the Voice, Tools, Gallery and Review buttons, then the Brush controls. There are no Undo, Redo or zoom buttons anywhere on screen."
        />
        <figcaption className="post__caption post__caption--numbered">
          <span className="post__fignum">FIG 2</span>
          <span>
            960×1080, half of a 1080p screen, before the fix. The compact layout. Look for Undo:
            it's in the status bar as a keyboard hint, and nowhere else.
          </span>
        </figcaption>
      </figure>

      <p>
        Snap a window to half of a 1920×1080 screen and you get 960×1080. At 1000 pixels and below
        the editor switches to its compact layout: the top bar goes away and a single column on the
        left holds the main buttons, the tool panel and a Gallery tab. That switch is fine, and the
        photo even gets 15 pixels wider the moment it happens (the 1001 and 1000 rows in the table).
        Two things about it are not fine.
      </p>

      <p>
        <strong>Undo, Redo and zoom disappear.</strong> The top bar held them, and the compact
        column doesn't. At 1001 pixels wide there's an Undo button; at 1000 there isn't one on
        screen. Ctrl+Z still works, and the status bar shows the hint, but if you use a mouse or a
        pen you've lost the two buttons you press most.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Fixed</p>
        <p>
          This one went out with the post. The compact column has a third row now: Undo, Redo, Zoom
          out and Zoom in, the same buttons with the same shortcuts as the top bar. A browser test
          checks them at 960×1080, 1000×900, 800×1000 and a short 1000×640, and runs a real brush
          stroke through Undo and Redo.
        </p>
        <p>
          <em>Update, December 10.</em> The row isn't free. It's 36 pixels of height, so the docked
          panel now starts 124 pixels down instead of 88. In most narrow windows that's fine. At
          640×400, which is what a 1280×800 laptop gives the page at 200% zoom, it isn't: the
          settings get between 2 and 37 pixels, depending on the tool, and you scroll for every
          control. I measured that after the fix shipped. It's on the list below.
        </p>
      </aside>

      <p>
        <strong>The narrow layout we planned never turns on.</strong> The layout code says that
        below 900 pixels the side panels should stop pushing the photo aside and float over it as a
        drawer instead, so a narrow window keeps a usable canvas. That drawer only appears when the
        window is narrow <em>and not</em> in the compact layout. But the compact layout starts at
        1000, so every window under 900 is already in it. The drawer can't happen. Instead the
        compact column keeps its 268 pixels all the way down to 600, where the phone version takes
        over.
      </p>

      <aside className="post__callout">
        <p className="post__callout-title">Wide windows have their own version of this</p>
        <p>
          While measuring I found the opposite problem at the common sizes. At 1440×900 the photo
          is fitted to an area that runs <em>under</em> the floating top bar and the gallery card:
          46 pixels of the top of the photo sit behind the bar and 55 pixels of the bottom sit
          behind the gallery. That's 15% of the photo covered at the size I test at most. The narrow
          and portrait windows don't have this problem, because there the photo is limited by width
          and has room above and below.
        </p>
      </aside>

      <h2 id="why">Why we missed it</h2>

      <p>
        Tests catch what they look at. The editor's main browser suite has 118 test files. The ones that don't
        set a window size run at 1280×720, and the most common sizes the rest pick are 1600×1100
        and 1280×800. Only eight files ever load the editor at 1000 pixels wide or less. One uses a
        portrait size, and it's a tablet (768×1024). None of them is a portrait monitor or a
        half-screen window.
      </p>

      <p>
        The layout reviews had the same blind spot. When I asked "does this fit?", I meant "does
        this fit vertically?", and I checked it in a short, wide window. Nobody was testing in the
        shape of screen this post is about, so nothing ever failed in it.
      </p>

      <h2 id="next">What's next</h2>

      <p>One item is done and one is partly done. Here's the list, in the order I'd do it:</p>

      <ol>
        <li>
          <strong>Put Undo, Redo and zoom back on screen</strong> in the compact layout. That one
          was a plain bug, and it's fixed: they're the compact column's third row.
        </li>
        <li>
          <strong>Make the narrow drawer real, or remove it.</strong> Either the panel floats over
          the photo below 900 pixels as the code says it does, or the comment and the dead branch
          go. Right now the code describes a layout nobody can see.
        </li>
        <li>
          <strong>Give a tall window's spare height to something.</strong> On a portrait monitor
          the panel has more than a thousand empty pixels, and the gallery could sit there instead
          of taking a strip of the canvas. Partly done since this post: in a tall window the
          panel's settings now spread out to a roomier layout, and a panel's Apply button sits at
          the bottom of the panel instead of right under the last setting. The gallery idea is still
          open.
        </li>
        <li>
          <strong>Give the docked panel room at 200% zoom.</strong> At 640×400 the rows of buttons
          above the settings take nearly all of the panel's height. Something has to give way
          there, and it shouldn't be the settings.
        </li>
        <li>
          <strong>Stop covering the photo in wide windows.</strong> Fit it to the space the top bar
          and the gallery card leave, not the space under them.
        </li>
        <li>
          <strong>Test the shapes we missed.</strong> Add 1080×1920, 960×1080 and 800×1000 to the
          browser tests, with a check on how much of the window the photo gets, so the next
          layout change has to answer for it.
        </li>
      </ol>

      <p>
        The lesson I'm taking is simple. A window has two dimensions. I measured one of them very
        carefully, and the other one is where people were getting squeezed.
      </p>

      <p className="post__sources">
        Sources:{" "}
        <a href={repoFile("app/src/lib/layout.ts")} {...external}>
          layout.ts
        </a>{" "}
        ·{" "}
        <a href={repoFile("app/src/lib/useBreakpoint.ts")} {...external}>
          useBreakpoint.ts
        </a>{" "}
        ·{" "}
        <a href={repoFile("app/src/app/AppShell.tsx")} {...external}>
          AppShell.tsx
        </a>{" "}
        ·{" "}
        <a href={repoFile("app/src/components/master-bar/MasterBar.tsx")} {...external}>
          MasterBar.tsx
        </a>{" "}
        ·{" "}
        <a href={repoFile("playwright.config.ts")} {...external}>
          playwright.config.ts
        </a>
      </p>
    </>
  );
}
