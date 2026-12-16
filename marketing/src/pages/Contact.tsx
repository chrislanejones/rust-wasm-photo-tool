import { Fragment, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { CODEBERG_URL, EDITOR_URL, GITHUB_URL, WEB3FORMS_KEY, external } from "../config";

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
 */

const EMAIL = "chrislanejones@gmail.com";

type TopicLink = { label: string; href: string };

interface Topic {
  key: string;
  label: string;
  count: string;
  title: string;
  blurb: string;
  messageLabel: string;
  placeholder: string;
  cta: string;
  note: string;
  askBrowser?: boolean;
  attach?: boolean;
  links: TopicLink[];
}

const TOPICS: Topic[] = [
  {
    key: "question",
    label: "Question",
    count: "or feedback",
    title: "Ask anything, or tell me what you think.",
    blurb: "Questions, feedback, a tool you wish it had. Short is fine.",
    messageLabel: "Your message",
    placeholder: "What's on your mind?",
    cta: "Send",
    note: "Replies come from the one person who wrote the code, usually within a few days.",
    links: [],
  },
  {
    key: "bug",
    label: "Bug",
    count: "something broke",
    title: "Something broke.",
    blurb:
      "A screenshot and the name of your browser make a bug much quicker to find. If you'd rather it be public, open an issue instead — but leave out anything private.",
    messageLabel: "What happened, and what you expected",
    placeholder: "I clicked … and then …",
    cta: "Report it",
    askBrowser: true,
    attach: true,
    note: "Issues on GitHub and Codeberg are public. This form is not.",
    links: [
      { label: "Open an issue on GitHub", href: `${GITHUB_URL}/issues` },
      { label: "…or on Codeberg", href: `${CODEBERG_URL}/issues` },
    ],
  },
  {
    key: "feature",
    label: "Feature",
    count: "a tool you wish it had",
    title: "A tool you wish it had.",
    blurb:
      "Say what you were trying to do, not just the button you wanted. The What's coming page shows what's already decided.",
    messageLabel: "What were you trying to do?",
    placeholder: "I had forty photos and needed to …",
    cta: "Suggest it",
    note: "Ideas that fit the no-upload principle get the most attention.",
    links: [{ label: "See what's already coming", href: "/in-the-works" }],
  },
  {
    key: "security",
    label: "Security",
    count: "private report",
    title: "You found a way in.",
    blurb:
      "If you can reach something you shouldn't be able to, send it here rather than opening an issue, so it can be fixed before it is public.",
    messageLabel: "What you found, and how to reproduce it",
    placeholder: "Steps, URLs, and what you saw",
    cta: "Report privately",
    askBrowser: true,
    note: "Private by default. You'll hear back, and be credited if you want to be.",
    links: [],
  },
  {
    key: "account",
    label: "Account",
    count: "your data",
    title: "Your account and your data.",
    blurb:
      "Without an account, your photos and edits live in your browser and never reach me. If you made one, write from the address you signed in with to have it — and everything stored with it — deleted.",
    messageLabel: "What would you like done?",
    placeholder: "Please delete my account and everything with it",
    cta: "Send request",
    note: "The Privacy Policy lists exactly what is stored with an account.",
    links: [{ label: "Privacy Policy", href: "/privacy-policy" }],
  },
];

/** Where a message goes, drawn as the site's diagram: solid = on your
 *  machine, dashed = a server. */
const ROUTE_STEPS = [
  {
    tab: "Step 1",
    title: "You write it here",
    body: WEB3FORMS_KEY
      ? "Nothing is stored on this site. If the form can’t send, it opens your own mail app instead."
      : "Nothing is stored on this site. Send opens your own mail app, already addressed.",
    server: false,
  },
  {
    tab: "Server 2",
    title: "It goes to one inbox",
    body: "Straight there. A form can’t carry files, so a screenshot follows in the reply.",
    server: true,
  },
  {
    tab: "Step 3",
    title: "One person reads it",
    body: "The same person who wrote the code. Replies usually come within a few days.",
    server: false,
  },
];

type Status = "idle" | "sending" | "sent" | "mailto" | "error";

function mailtoFor(topic: Topic, fields: Record<string, string>) {
  const lines = [fields.message ?? "", "", "—"];
  if (fields.name) lines.push(`Name: ${fields.name}`);
  if (fields.email) lines.push(`Reply to: ${fields.email}`);
  if (topic.askBrowser && fields.browser) lines.push(`Browser and device: ${fields.browser}`);
  const subject = `Image Horse — ${topic.label}`;
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

function TopicLinkPill({ link }: { link: TopicLink }) {
  return link.href.startsWith("/") ? (
    <Link className="ct-pill" to={link.href}>
      {link.label} &#8599;
    </Link>
  ) : (
    <a className="ct-pill" href={link.href} {...external}>
      {link.label} &#8599;
    </a>
  );
}

function MessageForm({
  topic,
  status,
  fallback,
  onSubmit,
}: {
  topic: Topic;
  status: Status;
  fallback: string;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    // Keyed on the topic, so switching topics starts a clean form.
    <form className="ct-form" onSubmit={onSubmit} key={topic.key}>
      <div className="ct-row">
        <label className="ct-f">
          Name
          <input type="text" name="name" autoComplete="name" placeholder="Optional, but nicer" />
        </label>
        <label className="ct-f">
          Email to reply to
          <input type="email" name="email" autoComplete="email" placeholder="you@example.com" />
        </label>
      </div>
      {topic.askBrowser && (
        <label className="ct-f">
          Browser and device
          <input type="text" name="browser" placeholder="e.g. Chrome 130 on a MacBook" />
        </label>
      )}
      <label className="ct-f">
        {topic.messageLabel}
        <textarea name="message" required rows={6} placeholder={topic.placeholder} />
      </label>
      {/* Honeypot: hidden from people and screen readers, filled in by bots.
          Web3Forms drops any submission where it is ticked. */}
      {WEB3FORMS_KEY && (
        <input type="checkbox" name="botcheck" className="ct-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      )}
      {topic.attach && (
        <p className="ct-small">
          {WEB3FORMS_KEY
            ? "Got a screenshot? Leave an email above and you’ll be asked for it in the reply — this form can’t carry files."
            : "Got a screenshot? Attach it in your mail app when it opens — this form can’t carry files."}
        </p>
      )}
      {status === "error" && (
        <p className="ct-error" role="alert">
          That didn&rsquo;t go through. Try again, or <a href={fallback}>send it from your mail app</a>{" "}
          instead.
        </p>
      )}
      <p className="ct-foot">
        <button type="submit" className="cta cta--ink cta--lg" disabled={status === "sending"}>
          {status === "sending" ? "Sending…" : topic.cta}
        </button>
        <span>
          {topic.note}{" "}
          {WEB3FORMS_KEY
            ? "Goes straight to one inbox. Nothing is stored on this site."
            : "Opens your mail app, addressed to one inbox. Nothing is stored on this site."}
        </span>
      </p>
    </form>
  );
}

function Sent({ status, onAgain }: { status: "sent" | "mailto"; onAgain: () => void }) {
  return (
    <div className="ct-sent" role="status">
      {status === "sent" ? (
        <>
          <p className="ct-sent__kicker">Sent</p>
          <p className="ct-sent__title">It&rsquo;s in the inbox.</p>
          <p className="ct-sent__body">
            If you left an email, the reply comes from the same person who wrote the code, usually
            within a few days.
          </p>
        </>
      ) : (
        <>
          <p className="ct-sent__kicker">Ready to send</p>
          <p className="ct-sent__title">Your mail app should have opened.</p>
          <p className="ct-sent__body">
            Send it from there. If nothing opened, write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>{" "}
            &mdash; replies come from the same person who wrote the code, usually within a few days.
          </p>
        </>
      )}
      <button type="button" className="ct-sent__again" onClick={onAgain}>
        {status === "sent" ? "Write another" : "Start over"}
      </button>
    </div>
  );
}

export default function Contact() {
  const [key, setKey] = useState("question");
  const [status, setStatus] = useState<Status>("idle");
  const [fallback, setFallback] = useState(`mailto:${EMAIL}`);
  const topic = TOPICS.find((t) => t.key === key) ?? TOPICS[0];

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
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
          subject: `Image Horse — ${topic.label}`,
          from_name: data.name || "Image Horse contact form",
          // Web3Forms sets Reply-To from `email`, so answering the notification
          // answers the sender. Omitted when blank rather than sent empty.
          ...(data.email ? { email: data.email } : {}),
          topic: topic.label,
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
          <p className="ct-eyebrow">Contact &middot; one inbox</p>
          <h1 className="ih-h1 ct-h1">It reaches the person who wrote the code.</h1>
        </div>
        <p className="ct-lede">
          Image Horse is one person&rsquo;s project. Questions, feedback, a tool you wish it had &mdash;
          pick what it&rsquo;s about and it lands in the right place.
        </p>
      </header>

      <section className="ih-pad-b2xl ct-write" aria-label="Write a message">
        <div className="ct-topics" role="group" aria-labelledby="ct-topics-tab">
          <p className="ih-tab" id="ct-topics-tab">
            What is this about
          </p>
          {TOPICS.map((t, i) => (
            <button
              key={t.key}
              type="button"
              className={`ct-pick${t.key === key ? " ct-on" : ""}`}
              aria-pressed={t.key === key}
              onClick={() => {
                setKey(t.key);
                setStatus("idle");
              }}
            >
              <em>{String(i + 1).padStart(2, "0")}</em>
              <strong>{t.label}</strong>
              <span>{t.count}</span>
            </button>
          ))}
        </div>

        <div className="ct-box">
          <p className="ih-tab">
            {topic.label} &middot; {topic.count}
          </p>
          <h2 className="ct-title">{topic.title}</h2>
          <p className="ct-blurb">{topic.blurb}</p>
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
            <MessageForm topic={topic} status={status} fallback={fallback} onSubmit={submit} />
          )}
        </div>
      </section>

      <section className="ih-pad-2xl ct-band">
        <div className="ct-band__head">
          <h2 className="ct-h2">Where your message goes</h2>
          <p>Solid box: on your machine. Dashed: a server. There is no ticket system behind this.</p>
        </div>
        <figure className="ct-sheet">
          <div className="ct-flow">
            {ROUTE_STEPS.map((step, i) => (
              <Fragment key={step.tab}>
                {i > 0 && <span className="ct-wire" aria-hidden="true" />}
                <div className={`ct-node${step.server ? " ct-node--srv" : ""}`}>
                  <p className="ih-tab">{step.tab}</p>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </Fragment>
            ))}
          </div>
          <figcaption className="ct-tb">
            <span>
              Fig.<b>1 of 1</b>
            </span>
            <span>
              Title<b>One inbox</b>
            </span>
            <span>
              Tickets<b>None</b>
            </span>
            <span className="ct-tb__end">
              Reply<b>A few days</b>
            </span>
          </figcaption>
        </figure>
      </section>

      <section className="ih-pad-2xl ct-band ct-band--row">
        <div className="ct-skip">
          <h2 className="ct-big">Or skip the message and try it.</h2>
          <a className="cta cta--ink cta--lg" href={EDITOR_URL}>
            Open the editor
          </a>
        </div>
        <div className="ct-note">
          <strong>No account, no upload, nothing to sign.</strong>
          <p>
            Prefer plain email? <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </p>
        </div>
      </section>
    </>
  );
}
