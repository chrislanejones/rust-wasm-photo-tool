import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { site } from "../i18n/en-US/site";
import { words } from "../i18n/words";

/**
 * One narration player for the whole site (Chris, 10-15-2026: "make it so that
 * the audio from blogs keeps playing if I change pages").
 *
 * Each post used to own its <audio>, so following any link unmounted the page
 * and the narration stopped mid-sentence. The element now lives here, above the
 * routes, and never unmounts. A post's PostAudio is a remote for it, and the
 * MiniPlayer docks at the foot of every other page while a narration is
 * loaded, with a link back to the post it belongs to.
 *
 * Only client-side navigations keep it alive. A plain <a href="/…"> is a full
 * page load and takes the audio with it, so internal links must be <Link>.
 *
 * Look: the 2026-12 narration player (`.au-box` in the post, `.au-dock` at the
 * foot of other pages). Styles are in pages/BlogPost.css.
 */

export interface Track {
  src: string;
  /** Short name for the mini player (the post's <title>, not its headline). */
  title: string;
  /** The post's own path; the mini player links back to it. */
  href: string;
  minutes: number;
  /** Another language's recording on this page: the bar says it is English. */
  english?: boolean;
}

interface Narration {
  track: Track | null;
  playing: boolean;
  t: number;
  dur: number;
  volume: number;
  muted: boolean;
  /** Load `track` if it isn't the current one, then play or pause. */
  toggle: (track: Track) => void;
  seek: (v: number) => void;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  /** Stop and unload: the mini player's close button. */
  close: () => void;
}

const NarrationContext = createContext<Narration | null>(null);

export function useNarration(): Narration {
  const n = useContext(NarrationContext);
  if (!n) throw new Error("useNarration needs a <NarrationProvider>");
  return n;
}

const VOLUME_KEY = "ih-narration-volume";

function savedVolume(): number {
  try {
    const v = Number(localStorage.getItem(VOLUME_KEY));
    return localStorage.getItem(VOLUME_KEY) !== null && v >= 0 && v <= 1 ? v : 1;
  } catch {
    return 1;
  }
}

export function NarrationProvider({ children }: { children: ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  // 1 on the server and on the first client render, so hydration matches; the
  // saved level is applied in an effect.
  const [volume, setVolumeState] = useState(1);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const v = savedVolume();
    setVolumeState(v);
    if (audio.current) audio.current.volume = v;
  }, []);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const time = () => setT(a.currentTime);
    const meta = () => Number.isFinite(a.duration) && setDur(a.duration);
    const play = () => setPlaying(true);
    const pause = () => setPlaying(false);
    const vol = () => {
      setVolumeState(a.volume);
      setMuted(a.muted);
    };
    a.addEventListener("timeupdate", time);
    a.addEventListener("loadedmetadata", meta);
    a.addEventListener("play", play);
    a.addEventListener("pause", pause);
    a.addEventListener("ended", pause);
    a.addEventListener("volumechange", vol);
    return () => {
      a.removeEventListener("timeupdate", time);
      a.removeEventListener("loadedmetadata", meta);
      a.removeEventListener("play", play);
      a.removeEventListener("pause", pause);
      a.removeEventListener("ended", pause);
      a.removeEventListener("volumechange", vol);
    };
  }, []);

  const toggle = useCallback(
    (next: Track) => {
      const a = audio.current;
      if (!a) return;
      if (track?.src !== next.src) {
        a.src = next.src;
        setTrack(next);
        setT(0);
        setDur(next.minutes * 60);
        void a.play();
        return;
      }
      if (a.paused) void a.play();
      else a.pause();
    },
    [track],
  );

  const seek = useCallback((v: number) => {
    const a = audio.current;
    if (!a) return;
    a.currentTime = v;
    setT(v);
  }, []);

  const setVolume = useCallback((v: number) => {
    const a = audio.current;
    if (!a) return;
    a.volume = v;
    // Dragging up from zero should be heard.
    if (v > 0 && a.muted) a.muted = false;
    try {
      localStorage.setItem(VOLUME_KEY, String(v));
    } catch {
      /* private window: the level just isn't remembered */
    }
  }, []);

  const toggleMute = useCallback(() => {
    const a = audio.current;
    if (a) a.muted = !a.muted;
  }, []);

  const close = useCallback(() => {
    const a = audio.current;
    if (a) {
      a.pause();
      a.removeAttribute("src");
      a.load();
    }
    setTrack(null);
    setPlaying(false);
    setT(0);
  }, []);

  // The phone's lock screen and the OS media keys drive the same player.
  useEffect(() => {
    if (!track || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    ms.metadata = new MediaMetadata({ title: track.title, artist: words(site)("narration.artist") });
    const a = audio.current;
    const set = (action: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, fn);
      } catch {
        /* an action this browser doesn't support */
      }
    };
    set("play", () => void a?.play());
    set("pause", () => a?.pause());
    set("seekbackward", () => a && (a.currentTime = Math.max(0, a.currentTime - 15)));
    set("seekforward", () => a && (a.currentTime = Math.min(a.duration || 0, a.currentTime + 15)));
    return () => {
      for (const action of ["play", "pause", "seekbackward", "seekforward"] as const) set(action, null);
    };
  }, [track]);

  const value = useMemo(
    () => ({ track, playing, t, dur, volume, muted, toggle, seek, setVolume, toggleMute, close }),
    [track, playing, t, dur, volume, muted, toggle, seek, setVolume, toggleMute, close],
  );

  return (
    <NarrationContext.Provider value={value}>
      {children}
      {/* preload="none": a narration is 5–6 MB and is fetched only on Play. */}
      <audio ref={audio} preload="none" />
    </NarrationContext.Provider>
  );
}

/* ── the parts both players share ─────────────────────────────────────────── */

export function PlayIcon({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      {playing ? (
        <>
          <rect x="6.5" y="5" width="4" height="14" rx="1" />
          <rect x="13.5" y="5" width="4" height="14" rx="1" />
        </>
      ) : (
        <path d="M8 5.5v13l11-6.5z" />
      )}
    </svg>
  );
}

function SpeakerIcon({ level }: { level: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4z" />
      {level === 0 ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <>
          <path d="M16 9a4 4 0 0 1 0 6" />
          {level >= 0.5 && <path d="M18.5 6.5a7.5 7.5 0 0 1 0 11" />}
        </>
      )}
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function clock(s: number): string {
  const v = Math.max(0, Math.floor(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
}

/** The seek line. A real range input, so arrow keys, Home and End work; the
 *  fill is a custom property the stylesheet paints. */
export function SeekBar({ t, dur, onSeek }: { t: number; dur: number; onSeek: (v: number) => void }) {
  const pct = dur > 0 ? (t / dur) * 100 : 0;
  const say = words(site);
  return (
    <input
      type="range"
      className="au-track"
      min={0}
      max={dur || 0}
      step={1}
      value={t}
      onChange={(e) => onSeek(Number(e.target.value))}
      aria-label={say("narration.seek")}
      aria-valuetext={say("narration.at", { at: clock(t), length: clock(dur) })}
      style={{ "--au-fill": `${pct}%` } as CSSProperties}
    />
  );
}

/** The speaker button, which opens a small level panel with Mute in it.
 *  iOS ignores `volume` (the hardware buttons own it), so there the slider
 *  moves and the level doesn't; mute still works everywhere. On a phone the
 *  button is hidden and the phone's own buttons do volume. */
export function VolumeControl() {
  const { volume, muted, setVolume, toggleMute } = useNarration();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const level = muted ? 0 : volume;
  const say = words(site);

  return (
    <div
      className="au-vol"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className="au-ic"
        aria-label={say("narration.volume")}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        <SpeakerIcon level={level} />
      </button>
      <div className="au-vol__panel" id={panelId} hidden={!open}>
        <button
          type="button"
          className="au-ic"
          onClick={toggleMute}
          aria-label={say(muted ? "narration.unmute" : "narration.mute")}
          aria-pressed={muted}
        >
          <SpeakerIcon level={muted ? 0 : 1} />
        </button>
        <input
          type="range"
          className="au-track"
          min={0}
          max={1}
          step={0.05}
          value={level}
          onChange={(e) => setVolume(Number(e.target.value))}
          aria-label={say("narration.level")}
          aria-valuetext={`${Math.round(level * 100)}%`}
          style={{ "--au-fill": `${level * 100}%` } as CSSProperties}
        />
      </div>
    </div>
  );
}

/** Docked at the foot of every page except the narration's own post, where
 *  the box in the post is the player. */
export function MiniPlayer() {
  const { track, playing, t, dur, toggle, seek, close } = useNarration();
  const { pathname } = useLocation();
  if (!track || pathname === track.href) return null;
  const say = words(site);
  const pct = dur > 0 ? (t / dur) * 100 : 0;

  return (
    <section className="au-dock" aria-label={say("narration.now")}>
      <div className="au-dock__line" aria-hidden="true">
        <i style={{ width: `${pct}%` }} />
      </div>
      <div className="au-dock__in">
        <button
          type="button"
          className="au-play"
          onClick={() => toggle(track)}
          aria-label={say(playing ? "narration.pause" : "narration.play")}
        >
          <PlayIcon playing={playing} />
        </button>
        <div className="au-dock__t">
          <span>
            {say("narration.now")}
            <span className="au-dock__wide">{say(track.english ? "narration.voiceEnglish" : "narration.voice")}</span>
          </span>
          <Link to={track.href}>{track.title}</Link>
        </div>
        <span className="au-time au-dock__wide">{clock(t)}</span>
        <SeekBar t={t} dur={dur} onSeek={seek} />
        <span className="au-time au-dock__wide">{clock(dur)}</span>
        {/* The phone keeps the time and drops the line: one readout instead. */}
        <span className="au-time au-dock__narrow">
          {clock(t)} / {clock(dur)}
        </span>
        <VolumeControl />
        <button type="button" className="au-ic" onClick={close} aria-label={say("narration.close")}>
          <CloseIcon />
        </button>
      </div>
    </section>
  );
}
