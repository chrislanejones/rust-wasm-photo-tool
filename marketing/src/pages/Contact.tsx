import { Fragment, useEffect, useState, type FormEvent } from "react";
import { useLocation } from "react-router";
import { readCorrection, type Correction } from "../../../shared/i18n/correction";
import { CODEBERG_URL, GITHUB_URL, WEB3FORMS_KEY, external } from "../config";
import { contact } from "../i18n/en-US/contact";
import { site } from "../i18n/en-US/site";
import { Link, editorUrl } from "../i18n/Link";
import Rich from "../i18n/Rich";
import { locale } from "../i18n/locale";
import { words } from "../i18n/words";

/* /contact — one inbox, sorted by what the message is about.
 *
 * This site is static files with no server behind them, so the form has two
 * ways out, chosen at build time by WEB3FORMS_KEY:
 *
 *  - Key set: "Send" POSTs to Web3Forms, a form relay that emails the message
 *    to the inbox the key was made for. The reader never needs a mail app —
 *    which matters, because on a machine with none set up (common on Windows,
 *    and for anyone who only uses webmail) a mailto: opens nothing and the
 *    message is silently lost.
 *  - No key: "Send" builds a mailto: to the published address and hands it to
 *    the reader's mail app.
 *
 * Either way nothing is stored on this site, and nothing says "sent" until it
 * was: a failed POST shows the error and offers the mailto: as the way out.
 *
 * Files are the one thing neither path carries, so the Bug topic asks for the
 * screenshot in a reply instead.
 *
 * The message itself (its subject, topic and field names) is in English
 * whatever the page's language: it goes to one inbox, read in English.
 */

const EMAIL = "chrislanejones@gmail.com";

type Key = keyof typeof contact.messages;
type TopicId = "question" | "bug" | "feature" | "security" | "account" | "words";

interface Topic {
  key: TopicId;
  askBrowser?: boolean;
  attach?: boolean;
  links: { label: Extract<Key, `topic.${string}`>; href: string }[];
}

/** Their words are `topic.<key>.…` in the dictionary. */
const TOPICS: Topic[] = [
  { key: "question", links: [] },
  {
    key: "bug",
    askBrowser: true,
    attach: true,
    links: [
      { label: "topic.bug.github", href: `${GITHUB_URL}/issues` },
      { label: "topic.bug.codeberg", href: `${CODEBERG_URL}/issues` },
    ],
  },
  { key: "feature", links: [{ label: "topic.feature.coming", href: "/in-the-works" }] },
  { key: "security", askBrowser: true, links: [] },
  { key: "account", links: [{ label: "topic.account.privacy", href: "/privacy-policy" }] },
];

/** A correction to a translation. Only a "Send a correction" link brings it, so
 *  the page as sent, and as anyone else sees it, has the five above. */
const WORDS: Topic = { key: "words", links: [] };

/** What the inbox reads: which line, what it says, what it should say. */
const correctionMessage = (f: Record<string, string>) =>
  [`Language: ${locale()}`, `Where: ${f.page}`, `Line: ${f.line || "not known"}`, `Now: ${f.text}`, `Should say: ${f.message}`].join("\n");

/** The topic's name as the inbox gets it. */
const englishLabel = (topic: Topic) => contact.messages[`topic.${topic.key}.label`];

/** Where a message goes, drawn as the site's diagram: solid = on your
 *  machine, dashed = a server. */
const ROUTE_STEPS = [
  { id: "write", body: WEB3FORMS_KEY ? "route.write.body.form" : "route.write.body.mail", server: false },
  { id: "inbox", body: "route.inbox.body", server: true },
  { id: "read", body: "route.read.body", server: false },
] as const;

type Status = "idle" | "sending" | "sent" | "mailto" | "error";

function mailtoFor(topic: Topic, fields: Record<string, string>) {
  const lines = [fields.message ?? "", "", "—"];
  if (fields.name) lines.push(`Name: ${fields.name}`);
  if (fields.email) lines.push(`Reply to: ${fields.email}`);
  if (topic.askBrowser && fields.browser) lines.push(`Browser and device: ${fields.browser}`);
  const subject = `Image Horse — ${englishLabel(topic)}`;
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

function TopicLinkPill({ link }: { link: Topic["links"][number] }) {
  const t = words(contact);
  return link.href.startsWith("/") ? (
    <Link className="ct-pill" to={link.href}>
      {t(link.label)} &#8599;
    </Link>
  ) : (
    <a className="ct-pill" href={link.href} {...external}>
      {t(link.label)} &#8599;
    </a>
  );
}

function MessageForm({
  topic,
  correction,
  status,
  fallback,
  onSubmit,
}: {
  topic: Topic;
  correction: Correction | null;
  status: Status;
  fallback: string;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  const t = words(contact);
  return (
    // Keyed on the topic, so switching topics starts a clean form.
    <form className="ct-form" onSubmit={onSubmit} key={topic.key}>
      <div className="ct-row">
        <label className="ct-f">
          {t("form.name")}
          <input type="text" name="name" autoComplete="name" placeholder={t("form.name.hint")} />
        </label>
        <label className="ct-f">
          {t("form.email")}
          <input type="email" name="email" autoComplete="email" placeholder={t("form.email.hint")} />
        </label>
      </div>
      {topic.askBrowser && (
        <label className="ct-f">
          {t("form.browser")}
          <input type="text" name="browser" placeholder={t("form.browser.hint")} />
        </label>
      )}
      {topic === WORDS && (
        <>
          <div className="ct-row">
            <label className="ct-f">
              {t("words.page")}
              <input type="text" name="page" defaultValue={correction?.page} />
            </label>
            <label className="ct-f">
              {t("words.line")}
              <input type="text" name="line" defaultValue={correction?.line} />
            </label>
          </div>
          <label className="ct-f">
            {t("words.text")}
            <textarea name="text" rows={3} defaultValue={correction?.text} />
          </label>
        </>
      )}
      <label className="ct-f">
        {t(`topic.${topic.key}.message`)}
        <textarea
          name="message"
          required
          rows={topic.key === "words" ? 3 : 6}
          placeholder={topic.key === "words" ? undefined : t(`topic.${topic.key}.hint`)}
        />
      </label>
      {/* Honeypot: hidden from people and screen readers, filled in by bots.
          Web3Forms drops any submission where it is ticked. */}
      {WEB3FORMS_KEY && (
        <input type="checkbox" name="botcheck" className="ct-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      )}
      {topic.attach && (
        <p className="ct-small">
          {t(WEB3FORMS_KEY ? "form.screenshot.form" : "form.screenshot.mail")}
        </p>
      )}
      {status === "error" && (
        <p className="ct-error" role="alert">
          <Rich text={t("form.error")} tags={{ a: (x) => <a href={fallback}>{x}</a> }} />
        </p>
      )}
      <p className="ct-foot">
        <button type="submit" className="cta cta--ink cta--lg" disabled={status === "sending"}>
          {t(status === "sending" ? "form.sending" : `topic.${topic.key}.cta`)}
        </button>
        <span>
          {t(`topic.${topic.key}.note`)} {t(WEB3FORMS_KEY ? "form.foot.form" : "form.foot.mail")}
        </span>
      </p>
    </form>
  );
}

function Sent({ status, onAgain }: { status: "sent" | "mailto"; onAgain: () => void }) {
  const t = words(contact);
  return (
    <div className="ct-sent" role="status">
      {status === "sent" ? (
        <>
          <p className="ct-sent__kicker">{t("sent.kicker")}</p>
          <p className="ct-sent__title">{t("sent.title")}</p>
          <p className="ct-sent__body">{t("sent.body")}</p>
        </>
      ) : (
        <>
          <p className="ct-sent__kicker">{t("ready.kicker")}</p>
          <p className="ct-sent__title">{t("ready.title")}</p>
          <p className="ct-sent__body">
            <Rich
              text={t("ready.body", { email: EMAIL })}
              tags={{ a: (x) => <a href={`mailto:${EMAIL}`}>{x}</a> }}
            />
          </p>
        </>
      )}
      <button type="button" className="ct-sent__again" onClick={onAgain}>
        {t(status === "sent" ? "sent.again" : "ready.again")}
      </button>
    </div>
  );
}

export default function Contact() {
  const t = words(contact);
  const [key, setKey] = useState<TopicId>("question");
  const [status, setStatus] = useState<Status>("idle");
  const [fallback, setFallback] = useState(`mailto:${EMAIL}`);
  // Read after the page is up: what the server sent can't know what is after the #.
  const { hash, state } = useLocation();
  const [correction, setCorrection] = useState<Correction | null>(null);
  useEffect(() => {
    const asked = readCorrection(hash) ?? (state as { correction?: Correction } | null)?.correction ?? null;
    setCorrection(asked);
    if (!asked) return setKey((k) => (k === "words" ? "question" : k));
    setKey("words");
    setStatus("idle");
    // In the form now, so out of the address, where analytics could read it.
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    document.querySelector(".ct-write")?.scrollIntoView();
  }, [hash, state]);
  const topics = correction ? [WORDS, ...TOPICS] : TOPICS;
  const topic = topics.find((x) => x.key === key) ?? TOPICS[0];

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (topic === WORDS) data.message = correctionMessage(data);
    const mailto = mailtoFor(topic, data);
    setFallback(mailto);

    if (!WEB3FORMS_KEY) {
      window.location.href = mailto;
      setStatus("mailto");
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `Image Horse — ${englishLabel(topic)}`,
          from_name: data.name || "Image Horse contact form",
          // Web3Forms sets Reply-To from `email`, so answering the notification
          // answers the sender. Omitted when blank rather than sent empty.
          ...(data.email ? { email: data.email } : {}),
          topic: englishLabel(topic),
          ...(topic.askBrowser && data.browser ? { browser: data.browser } : {}),
          message: data.message ?? "",
          botcheck: data.botcheck ?? "",
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { success?: boolean };
      setStatus(res.ok && json.success ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      <header
        className="ih-opening"
        style={{
          padding: "var(--space-xl) var(--page-gutter) var(--space-lg)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "var(--space-md) var(--space-2xl)",
        }}
      >
        <div style={{ flex: "1 1 30rem", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
          <p className="ct-eyebrow">{t("eyebrow")}</p>
          <h1 className="ih-h1 ct-h1">{t("heading")}</h1>
        </div>
        <p className="ct-lede">{t("lede")}</p>
      </header>

      <section className="ih-pad-b2xl ct-write" aria-label={t("write.label")}>
        <div className="ct-topics" role="group" aria-labelledby="ct-topics-tab">
          <p className="ih-tab" id="ct-topics-tab">
            {t("topics")}
          </p>
          {topics.map((x, i) => (
            <button
              key={x.key}
              type="button"
              className={`ct-pick${x.key === key ? " ct-on" : ""}`}
              aria-pressed={x.key === key}
              onClick={() => {
                setKey(x.key);
                setStatus("idle");
              }}
            >
              <em>{String(i + 1).padStart(2, "0")}</em>
              <strong>{t(`topic.${x.key}.label`)}</strong>
              <span>{t(`topic.${x.key}.count`)}</span>
            </button>
          ))}
        </div>

        <div className="ct-box">
          <p className="ih-tab">
            {t(`topic.${topic.key}.label`)} &middot; {t(`topic.${topic.key}.count`)}
          </p>
          <h2 className="ct-title">{t(`topic.${topic.key}.title`)}</h2>
          <p className="ct-blurb">{t(`topic.${topic.key}.blurb`)}</p>
          {topic.links.length > 0 && (
            <p className="ct-links">
              {topic.links.map((l) => (
                <TopicLinkPill key={l.href} link={l} />
              ))}
            </p>
          )}
          {status === "sent" || status === "mailto" ? (
            <Sent status={status} onAgain={() => setStatus("idle")} />
          ) : (
            <MessageForm key={JSON.stringify(correction)} topic={topic} correction={correction} status={status} fallback={fallback} onSubmit={submit} />
          )}
        </div>
      </section>

      <section className="ih-pad-2xl ct-band">
        <div className="ct-band__head">
          <h2 className="ct-h2">{t("route.heading")}</h2>
          <p>{t("route.key")}</p>
        </div>
        <figure className="ct-sheet">
          <div className="ct-flow">
            {ROUTE_STEPS.map((step, i) => (
              <Fragment key={step.id}>
                {i > 0 && <span className="ct-wire" aria-hidden="true" />}
                <div className={`ct-node${step.server ? " ct-node--srv" : ""}`}>
                  <p className="ih-tab">{t(`route.${step.id}.tab`)}</p>
                  <h3>{t(`route.${step.id}.title`)}</h3>
                  <p>{t(step.body)}</p>
                </div>
              </Fragment>
            ))}
          </div>
          <figcaption className="ct-tb">
            <span>
              {t("sheet.fig")}<b>{t("sheet.fig.value")}</b>
            </span>
            <span>
              {t("sheet.title")}<b>{t("sheet.title.value")}</b>
            </span>
            <span>
              {t("sheet.tickets")}<b>{t("sheet.tickets.value")}</b>
            </span>
            <span className="ct-tb__end">
              {t("sheet.reply")}<b>{t("sheet.reply.value")}</b>
            </span>
          </figcaption>
        </figure>
      </section>

      <section className="ih-pad-2xl ct-band ct-band--row">
        <div className="ct-skip">
          <h2 className="ct-big">{t("skip.heading")}</h2>
          <a className="cta cta--ink cta--lg" href={editorUrl()}>
            {words(site)("editor.open")}
          </a>
        </div>
        <div className="ct-note">
          <strong>{t("skip.note")}</strong>
          <p>
            <Rich
              text={t("skip.email", { email: EMAIL })}
              tags={{ a: (x) => <a href={`mailto:${EMAIL}`}>{x}</a> }}
            />
          </p>
        </div>
      </section>
    </>
  );
}
