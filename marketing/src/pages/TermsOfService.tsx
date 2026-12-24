import LegalDoc, { type LegalSection } from "../components/LegalDoc";
import LegalSummary, { readsSummary, type Summary } from "../components/LegalSummary";
import { EDITOR_URL, GITHUB_URL, external } from "../config";
import { Link, editorUrl } from "../i18n/Link";

/* /terms-of-service — the terms, in the same plain register as the rest of the
 * site.
 *
 * Kept honest about two things the software actually is: it is beta, and it is
 * local-first. The second one is why the content clause is short — we cannot
 * grant ourselves a license to pictures we never receive, and saying otherwise
 * to look thorough would contradict the privacy policy next door.
 *
 * The layout is the 2026-12 mock-up's; the wording is the terms', clause for
 * clause (see PrivacyPolicy.tsx for why). The summary cards quote the body.
 * Spanish and French readers get SUMMARY (i18n/<language>/legal.ts). */

const BETA = "Image Horse is in beta and is provided as is, with no warranty.";
const YOURS = "You keep every right you have in what you open, edit and export. We claim nothing.";

const SECTIONS: LegalSection[] = [
  {
    title: "Using Image Horse",
    body: (
      <>
        <p>
          Image Horse is a photo editor that runs in your browser at{" "}
          <a href={editorUrl()} {...external}>
            {new URL(EDITOR_URL).host}
          </a>
          . Using it means you accept these terms. If you do not, do not use it.
        </p>
        <p>
          You must be 13 or older. If you use it for work, you accept these terms on behalf of whoever you work for.
        </p>
      </>
    ),
  },
  {
    title: "It is beta software",
    body: (
      <>
        <p>
          <strong>{BETA}</strong> It may have bugs, it may lose work, and features may change or disappear. Do not use
          it as the only place a picture exists.
        </p>
        <p>
          Your gallery lives in your own browser’s storage and is not backed up by us. We cannot recover it. Export
          anything you would be upset to lose.
        </p>
      </>
    ),
  },
  {
    title: "Your pictures are yours",
    body: (
      <>
        <p>
          {YOURS} Because the editing runs on your machine, we do not receive your pictures at all, so there is no
          license for us to ask for.
        </p>
        <p>
          The exceptions are the ones named in the <Link to="/privacy-policy">Privacy Policy</Link>: the cloud features
          you use while signed in, and the AI tools, which are off by default. Turning those on sends the material they
          need to a server so the feature can run, and for no other purpose.
        </p>
      </>
    ),
  },
  {
    title: "What you agree not to do",
    kind: "list",
    body: (
      <>
        <ul className="lg-board__cards">
          <li className="lg-board__card">Break the law with it, or use it on material you have no right to use.</li>
          <li className="lg-board__card">
            Make images that sexualize children, impersonate someone to deceive, or harass a person.
          </li>
          <li className="lg-board__card">Attack the service — overload it, break into it, or work around its limits.</li>
          <li className="lg-board__card">Resell access to the paid features as if they were yours.</li>
        </ul>
        <p>
          We may suspend or close an account that does these things. Since the editor runs without an account, that
          remedy reaches the paid and cloud features rather than the software itself.
        </p>
      </>
    ),
  },
  {
    title: "Accounts",
    body: (
      <p>
        You do not need an account. If you make one, keep control of it — anything done through it is treated as done by
        you. Ask us to delete it at any time and we will delete it and what is stored with it.
      </p>
    ),
  },
  {
    title: "Paid plans",
    body: (
      <>
        <p>
          The free tier is free and stays useful. The paid tier bills monthly in advance through Stripe, which handles
          the payment; we never see your card details. Prices are on the <Link to="/pricing">Pricing</Link> page and can
          change, with notice before a change reaches a renewal.
        </p>
        <p>
          Cancel whenever you like. Your plan then runs to the end of the period you have paid for and does not renew.
          Part-months are not refunded, but if the service was broken or you were billed in error, write to us and we
          will sort it out.
        </p>
      </>
    ),
  },
  {
    title: "The source code",
    body: (
      <p>
        Image Horse is open source under the MIT license and the repository is{" "}
        <a href={GITHUB_URL} {...external}>
          public
        </a>
        . That license covers the code. It is not a license to the hosted service, the name or the horse.
      </p>
    ),
  },
  {
    title: "Availability",
    body: (
      <p>
        We do not promise the hosted service will be up. We may change it, pause it or retire it. Because the editor runs
        locally and the source is public, a shutdown does not strand you the way a purely hosted tool would.
      </p>
    ),
  },
  {
    title: "Liability",
    body: (
      <>
        <p>
          To the extent the law allows, we are not liable for lost work, lost data, lost profits or any indirect damages.
          Where liability cannot be excluded, it is limited to what you paid us in the twelve months before the claim —
          which, on the free tier, is nothing.
        </p>
        <p>Nothing here removes a right you have that cannot be waived.</p>
      </>
    ),
  },
  {
    title: "Changes to these terms",
    kind: "minor",
    body: (
      <p>
        When these terms change the date at the top of the page changes with it, and the whole history is readable in
        the public repository. Continuing to use Image Horse after a change means you accept it.
      </p>
    ),
  },
  {
    title: "Contact",
    kind: "minor",
    body: (
      <p>
        Anything about these terms: <a href="mailto:chrislanejones@gmail.com">chrislanejones@gmail.com</a>, or the{" "}
        <a href={`${GITHUB_URL}/issues`} {...external}>
          issue tracker
        </a>
        .
      </p>
    ),
  },
];

const UPDATED = "2026-09-20";

const SUMMARY: Summary = {
  page: "/terms-of-service",
  updated: UPDATED,
  name: "terms.name",
  title: "terms.title",
  deck: "terms.deck",
  cards: [
    { tab: "terms.beta.title", text: "terms.beta.text" },
    { tab: "terms.yours.title", text: "terms.yours.text" },
  ],
  sections: [
    { title: "terms.using.title", body: ["terms.using.body"] },
    { title: "terms.dont.title", body: ["terms.dont.body"] },
    { title: "terms.paid.title", body: ["terms.paid.body"] },
    { title: "terms.code.title", body: ["terms.code.body"] },
    { title: "terms.liability.title", body: ["terms.liability.body"] },
    { title: "contact.title", body: ["terms.contact.body"], minor: true },
  ],
};

export default function TermsOfService() {
  if (readsSummary()) return <LegalSummary {...SUMMARY} />;
  return (
    <LegalDoc
      name="Terms of Service"
      updated={UPDATED}
      title="Short, because the software asks little of you."
      deck="It is beta, it is free, and your pictures stay yours. The paid tier bills monthly and you can stop it whenever you like."
      summary={[
        { tab: "It is beta", text: `${BETA} Do not use it as the only place a picture exists.` },
        { tab: "Your pictures are yours", text: YOURS },
      ]}
      sections={SECTIONS}
      close={{ line: "Free, and it asks for nothing.", sub: "No account, no upload, no card." }}
    />
  );
}
