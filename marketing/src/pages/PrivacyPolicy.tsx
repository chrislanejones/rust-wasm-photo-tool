import LegalDoc, { type LegalSection } from "../components/LegalDoc";
import LegalSummary, { readsSummary, type Summary } from "../components/LegalSummary";
import { GITHUB_URL, WEB3FORMS_KEY, external } from "../config";

/* /privacy-policy — what leaves your machine, named one thing at a time.
 *
 * Written against the code, not from a template. Every claim below has a file
 * behind it: the local-first parts are `lib/dexie/*` and the engine, and each
 * exception is a real dependency in `app/package.json` or `convex/`.
 *
 * ⚠️ The analytics paragraph is the one a boilerplate policy gets wrong. GA4 is
 * UNGATED on both hosts and sets cookies — `lib/analytics.ts` says so in its own
 * header, including that this sits in tension with the site's "nothing leaves
 * your tab by accident" line. That tension belongs in the policy rather than
 * out of it, so it is stated plainly here.
 *
 * The layout is the 2026-12 mock-up's. The WORDING is the policy's own: a legal
 * page does not change its meaning as a side effect of a restyle. The two
 * summary cards quote the body word for word for the same reason.
 *
 * Spanish and French readers get SUMMARY, whose words are in
 * i18n/<language>/legal.ts: change them with the policy. */

const STAYS =
  "Your photos, your edits, your layers and your gallery are stored in your browser’s own database (IndexedDB) on the machine you are using. We receive a photo only while online features are on and something sends it: the backup of your edits when you are signed in, a share link, a photo sent from your phone, or an AI tool. While “Everything in your browser” is on, we receive none.";
const LEAVES =
  "Anonymous usage analytics, your account details if you make an account, the cloud features that run when you are signed in or pair a phone, the AI tools, which are off until you switch them on, and the audio of voice commands, which your browser can send to its maker to turn into text, only while you are speaking one.";

const SECTIONS: (LegalSection | false)[] = [
  {
    title: "The short version",
    body: (
      <>
        <p>
          Image Horse opens your photos in your browser and edits them there. The image engine is Rust compiled to
          WebAssembly and it runs on your own processor, so the pictures you open are not uploaded to edit them, resize
          them, compress them or annotate them. You do not need an account to use it.
        </p>
        <p>
          Five things can leave your device, and each one is listed below: anonymous usage analytics, your account
          details if you make an account, the cloud features that run when you are signed in or pair a phone, the AI
          tools, which are off until you switch them on, and the audio of voice commands, which your browser can send to
          its maker to turn into text, only while you are speaking one.
        </p>
      </>
    ),
  },
  {
    title: "What stays on your device",
    body: (
      <>
        <p>
          {STAYS}
        </p>
        <p>
          Your gallery itself is not backed up. If you clear your browser’s site data for Image Horse, it is gone and we
          have no way to restore it, even where the backup of your edits holds a copy, so export anything you want to
          keep.
        </p>
        <p>
          Because this storage belongs to the browser and the address, a gallery saved on one browser or one device does
          not appear on another.
        </p>
      </>
    ),
  },
  {
    title: "Analytics",
    body: (
      <>
        <p>
          <strong>Both the website and the editor run Google Analytics 4</strong>, and it runs for everyone — there is
          no switch for it and we do not ask first. It sets cookies and it contacts Google on every page load. It
          records pages viewed, rough location derived from the network address, and general device and browser
          details. It does not receive your photos or anything you type into the editor. The website and the editor are
          separate properties.
        </p>
        <p>
          The editor also carries Vercel Web Analytics, which would count page views without cookies and without
          identifying you. It is switched off for the editor, so today it collects nothing.
        </p>
      </>
    ),
  },
  {
    title: "The language you pick",
    body: (
      <p>
        If you pick a language on this website or in the editor’s Settings, a cookie called <code>ih_lang</code>{" "}
        remembers it, so the other one can open in that language too. It holds the code of the language and nothing
        else: <code>en-US</code>, <code>en-GB</code>, <code>es</code> or <code>fr</code>. It is set only when you pick
        one, here or on another device whose settings sync with this one. It is not used to identify or follow you, and
        it lasts a year. Choosing Match browser in the editor, or
        clearing your cookies, removes it. Answering the website’s offer to change language is remembered in your
        browser’s storage, so it is not asked again.
      </p>
    ),
  },
  // Only while the contact form actually relays through Web3Forms (config.ts).
  !!WEB3FORMS_KEY && {
    title: "The contact form",
    body: (
      <p>
        Messages sent from the contact form go through Web3Forms, a form relay, which emails them to one inbox. It
        receives what you type into the form, including your name and email address if you give them. Nothing from the
        form is stored on this site.
      </p>
    ),
  },
  {
    title: "Accounts",
    body: (
      <p>
        Accounts are optional and the editor works fully without one. If you do make an account, it is handled by
        Clerk, which stores your email address, your name and picture if you provide them, and the identity from
        whichever provider you signed in with. If you sign in with Google or GitHub we receive your email address, name
        and avatar from them, and nothing else — we never see your password with either.
      </p>
    ),
  },
  {
    title: "Cloud features, when you are signed in or pair a phone",
    body: (
      <>
        <p>
          Signing in enables features that need a server: share links, syncing your settings across devices, your saved
          colors, and keeping a backup of your edits off-device. These run on Convex. What is stored there is the material those
          features need — the document you chose to share or sync, the colors you saved, and the account it belongs to.
          Signed out, none of it runs, apart from pairing a phone, described below.
        </p>
        <p>
          Keeping a backup of your edits off-device means the latest uploaded copy of each photo you edit, stored under your
          account. It is the editable copy, not a flat picture: its layers, text and shapes are in it, hidden ones included, and
          so is whatever a layer, a shape or a mask covers. Its undo steps are not: earlier versions of the photo stay in
          your browser. A copy uploaded before January 2027 has its undo steps too, until that photo is backed up again or
          you delete it. No other device can open a backup today. It is governed by the “Everything in your browser” switch, like the AI tools: while
          that switch is on, no copy of a photo is uploaded, signed in or not. Deleting a copy you already uploaded
          works either way — that sends nothing, and it is how you take something back.
        </p>
        <p>
          A share link keeps the flattened image you shared, a count of how many times it was opened, and the time of
          each opening — the time only. Nothing about who opened it is recorded: no address, no browser, no account.
          Settings › Shared shows every link you have made with those counts, lets you stop a link after a number of
          views or on a date, pause and resume it, or delete it, which removes the image too. With the Trash for share
          links Beta on, Delete moves a link to a Trash instead: it stops working at once, and its image is kept so you
          can bring it back. Delete now in the Trash, or Empty trash, removes the image. Each link in the Trash says how
          long it has left, 7 days on the free tier and 30 on paid, but the job that removes it when that runs out is not
          switched on yet, so until it is, a link stays in the Trash until you delete it there.
        </p>
        <p>
          Photos you send from your phone to the editor (a Beta, off unless you turn it on) are kept under your account
          exactly as the phone sent them, with the file name, its size and which kind of phone it came from. They count
          toward your storage while they wait. Adding one to the gallery on your computer removes the server copy, and so
          does deleting it from the Inbox. The Inbox gives each photo 7 days, but the job that removes a photo when its 7
          days run out is not switched on yet, so until it is, a photo stays until you add it or delete it. Nothing is
          sent while the “Everything in your browser” switch is on, and that switch is set on each device.
        </p>
        <p>
          You can also pair a phone with the editor on your computer (a Beta, off unless you turn it on), signed in or
          not. The computer shows a QR code, the phone scans it, and the two connect straight to each other. To introduce
          them, our server holds their connection details: the network addresses each one can be reached at, and a
          scrambled form of the code’s key, never the key itself. That record is deleted when the two connect, or after 5
          minutes if nobody scans the code, and 35 minutes after the code is made at most. Each device also asks a public
          STUN server run by Cloudflare for its own address, so Cloudflare sees that address and nothing else. Photos
          never go through our server or Cloudflare. Pairing is off while the “Everything in your browser” switch is on.
        </p>
        <p>
          The settings sync is named in full because it is the one that happens without you asking each time. Three
          things travel: your preferences (the Settings dialog), which panels and tabs you last had open along with the
          command palette's recent list, and which mode each tool was left in. That is the whole list. The
          online-features switch is not on it, because agreeing to send data to a server is something you do on each
          device, and nothing that identifies your device or browser is sent along. Your photos, your edits and your
          gallery are not in it: settings sync never sends them. The backup of your edits, described above, is separate.
        </p>
        <p>
          Settings › Sync shows what sync is doing, on a phone too. It has a switch that turns sync off for that device
          alone: nothing is fetched or sent from it until you turn it back on. It also has a button that deletes the
          synced copy from your account. What is left afterwards is a note that each item was deleted and when, so your
          other devices do not send it straight back. Nothing is sent again until you change one of those settings, or
          press “Send this device’s settings”, on a device where you are signed in.
        </p>
      </>
    ),
  },
  {
    title: "The AI tools",
    body: (
      <p>
        <strong>
          These are off by default and they are the only part of the editor where a picture is processed on a server.
        </strong>{" "}
        The switch for online features is in the New dialog and in Settings › Security; while it is off, the AI tools are
        not offered. When you turn it on and use one, the prompt you wrote and the image or mask you are working on are
        sent to our server and processed by Replicate, which runs the model. They are used to produce your result and
        are not used to train anything by us.
      </p>
    ),
  },
  {
    title: "Voice commands",
    body: (
      <p>
        Voice commands are a Beta. You can press Voice in the top bar, or Alt+M, and say a command such as “zoom in” or
        “open the gallery”. Turning speech into text is done by your browser, not by us: Chrome sends the audio of what
        you say to Google and Edge sends it to Microsoft, under their own privacy terms. Safari uses Apple’s speech
        recognition, which can run on your device or send the audio to Apple. If you choose “This device only” in
        Settings › Security and your browser can do it, speech is turned into text on your device and the audio goes
        nowhere. Whatever is sent is only the audio from the moment you press the button to the end of the phrase (or
        until you let go, if you hold it), and only to them. Your photos never leave the tab for this, nothing goes to
        our server, and no AI of ours is involved: the words that come back are matched against the editor’s own list of
        commands. The last few commands heard are kept in the tab’s memory for the voice help sheet, never saved or
        sent, and are gone when you reload. Firefox has no speech recognizer, so there the button opens a field to type a
        command instead and never asks for the microphone. The microphone is allowed for the editor’s own pages only.
        Settings › Security › Voice commands turns voice commands off on that device, which removes the button and the
        shortcut.
      </p>
    ),
  },
  {
    title: "Payment",
    body: (
      <p>
        The paid tier is billed by Stripe. Stripe handles the card details and we never see them. We keep the
        subscription status Stripe reports so the app knows which tier your account is on.
      </p>
    ),
  },
  {
    title: "What you can switch off",
    kind: "list",
    body: (
      <ul className="lg-board__cards">
        <li className="lg-board__card">
          <strong>Use the editor signed out.</strong> Everything except the cloud and AI features works, and nothing is
          tied to a person.
        </li>
        <li className="lg-board__card">
          <strong>Leave online features off.</strong> That is the shipped default, and it keeps every picture in the tab.
        </li>
        <li className="lg-board__card">
          <strong>Turn voice commands off.</strong> Settings › Security › Voice commands removes the Voice button on that
          device, so no audio is ever sent.
        </li>
        <li className="lg-board__card">
          <strong>Strip metadata on export.</strong> Camera info in the Download dialog, the same setting as Settings ›
          Security, removes EXIF, GPS, XMP and IPTC from what you save, or removes only the location and keeps the camera
          details. Removing all of it is the default. Batch › Strip info does the same to every photo you have stored.
        </li>
        <li className="lg-board__card">
          <strong>Clear your site data</strong> to delete the local gallery, or block cookies for this site to stop the
          analytics cookies.
        </li>
      </ul>
    ),
  },
  {
    title: "Children",
    kind: "minor",
    body: (
      <p>Image Horse is not directed at children under 13 and we do not knowingly collect their information.</p>
    ),
  },
  {
    title: "Changes",
    kind: "minor",
    body: (
      <p>
        When this policy changes the date at the top of the page changes with it. The page is in the same public
        repository as the software, so its whole history is readable there.
      </p>
    ),
  },
  {
    title: "Contact",
    kind: "minor",
    body: (
      <p>
        Questions about any of this, or a request to delete an account and what is stored with it, can go to{" "}
        <a href="mailto:chrislanejones@gmail.com">chrislanejones@gmail.com</a> or to the{" "}
        <a href={`${GITHUB_URL}/issues`} {...external}>
          issue tracker
        </a>
        .
      </p>
    ),
  },
];

const UPDATED = "2026-12-31";

const SUMMARY: Summary = {
  page: "/privacy-policy",
  updated: UPDATED,
  name: "privacy.name",
  title: "privacy.title",
  deck: "privacy.deck",
  cards: [
    { tab: "privacy.stays.tab", text: "privacy.stays.text" },
    { tab: "privacy.leaves.tab", text: "privacy.leaves.text", out: true },
  ],
  sections: [
    { title: "privacy.device.title", body: ["privacy.device.body"] },
    { title: "privacy.analytics.title", body: ["privacy.analytics.body"] },
    { title: "privacy.language.title", body: ["privacy.language.body"] },
    ...(WEB3FORMS_KEY ? ([{ title: "privacy.form.title", body: ["privacy.form.body"] }] as const) : []),
    { title: "privacy.accounts.title", body: ["privacy.accounts.body"] },
    { title: "privacy.cloud.title", body: ["privacy.cloud.1", "privacy.cloud.2", "privacy.cloud.3"] },
    { title: "privacy.ai.title", body: ["privacy.ai.body"] },
    { title: "privacy.voice.title", body: ["privacy.voice.body"] },
    { title: "privacy.payment.title", body: ["privacy.payment.body"] },
    { title: "privacy.children.title", body: ["privacy.children.body"], minor: true },
    { title: "contact.title", body: ["privacy.contact.body"], minor: true },
  ],
};

export default function PrivacyPolicy() {
  if (readsSummary()) return <LegalSummary {...SUMMARY} />;
  return (
    <LegalDoc
      name="Privacy Policy"
      updated={UPDATED}
      title="Five things can leave your device. Here they are."
      deck="Editing happens on your machine. This page is about the exceptions, and there are only a few of them."
      summary={[
        { tab: "Stays on your device", text: STAYS },
        { tab: "Leaves your device", text: LEAVES, out: true },
      ]}
      sections={SECTIONS.filter((s): s is LegalSection => !!s)}
      close={{
        line: "The editor is free and needs no account.",
        sub: "It runs on your own machine. Nothing you open is uploaded to edit it.",
      }}
    />
  );
}
