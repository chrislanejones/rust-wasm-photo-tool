import { useLocation, useParams } from "react-router";
import { narrationFor } from "../data/narrations";
import { localPost, postFor } from "../data/posts";
import { locale } from "../i18n/locale";
import { site } from "../i18n/en-US/site";
import { words } from "../i18n/words";
import { SendCorrection } from "./site/LanguagePicker";
import { PlayIcon, SeekBar, VolumeControl, clock, useNarration } from "./Narration";

/**
 * The narrated version of a blog post (Chris, 10-06-2026), under the receipts
 * line: a tabbed box whose tab says what it is and how long.
 *
 * It owns no <audio> of its own: it is a remote for the site-wide player in
 * Narration.tsx, so the narration keeps playing when you follow a link, and the
 * bar at the foot of the next page picks it up (10-15-2026).
 *
 * Each language plays its own recording when it has one (data/narrations.ts).
 * A post without one plays the US English recording, and in Spanish and French
 * the tab says so (Chris, 12-29-2026; card d30-blog-en).
 *
 * Those recordings are a machine reading the page and nobody has checked them by
 * ear, so their players say so, in Beta, with the corrections link (card
 * d01-audio, 01-01-2027). The US English box is unchanged.
 *
 * Nothing loads until Play is pressed. The duration shown before that comes
 * from `minutes`, so the label is honest from the first paint (and from the
 * prerendered HTML).
 */
export default function PostAudio(props: { src: string; minutes: number }) {
  const { src, minutes, local } = narrationFor(props.src, props.minutes, locale());
  const { track, playing, t, dur, toggle, seek } = useNarration();
  const { pathname } = useLocation();
  const { slug = "" } = useParams();
  const say = words(site);
  const post = postFor(slug);
  const current = track?.src === src;
  const shownT = current ? t : 0;
  const shownDur = current && dur > 0 ? dur : minutes * 60;
  const isPlaying = current && playing;
  const self = { src, minutes, english: !local, href: pathname, title: post ? localPost(post).title : say("narration.untitled") };

  return (
    <div className="au-box" role="group" aria-label={say("narration.box")}>
      <p className="ih-tab">{say(local ? "narration.tab" : "narration.tabEnglish", { minutes })}</p>
      <button
        type="button"
        className="au-play"
        onClick={() => toggle(self)}
        aria-label={say(isPlaying ? "narration.pause" : "narration.play")}
      >
        <PlayIcon playing={isPlaying} />
      </button>
      <span className="au-time">{clock(shownT)}</span>
      {/* Seeking a post that isn't loaded yet would move a line over nothing;
          start it first. */}
      <SeekBar t={shownT} dur={shownDur} onSeek={(v) => (current ? seek(v) : toggle(self))} />
      <span className="au-time">{clock(shownDur)}</span>
      <VolumeControl />
      {local && locale() !== "en-US" && (
        <div className="au-note au-machine">
          <span className="ih-beta">{say("language.beta")}</span> {say("narration.machine")} <SendCorrection />
        </div>
      )}
      {current && <p className="au-note">{say("narration.stays")}</p>}
    </div>
  );
}
