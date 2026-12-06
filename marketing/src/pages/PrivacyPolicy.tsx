import Footer from "../components/Footer";
import { EDITOR_URL, GITHUB_URL, WEB3FORMS_KEY, external } from "../config";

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
 * Layout is the Privacy v2 mockup (legal.css). The WORDING is not: every
 * sentence in the body is the policy as it was before the redesign. Where the
 * mockup reworded a clause, the old wording stayed and the difference went to
 * Chris to decide — a legal page does not change its meaning as a side effect
 * of a restyle. The two summary cards quote the body word for word for the
 * same reason. */
export default function PrivacyPolicy() {
  return (
    <>
      <main id="main">
        <header className="legal-head">
          <div className="legal-head__lead">
            <p className="legal-head__eyebrow">
              Privacy Policy &middot; updated <time dateTime="2026-12-04">12-04-2026</time>
            </p>
            <h1 className="legal-head__title">Four things leave your device. Here they are.</h1>
          </div>
          <p className="legal-head__deck">
            Editing happens on your machine. This page is about the exceptions, and there are only
            a few of them.
          </p>
        </header>

        <div className="legal-summary">
          <div className="legal-summary__card">
            <p className="legal-summary__label">Stays on your device</p>
            <p className="legal-summary__text">
              Your photos, your edits, your layers and your gallery are stored in your
              browser&rsquo;s own database (IndexedDB) on the machine you are using. We do not
              receive them and we cannot read them.
            </p>
          </div>
          <div className="legal-summary__card">
            <p className="legal-summary__label">Leaves your device</p>
            <p className="legal-summary__text">
              Anonymous usage analytics, your account details if you make an account, the cloud
              features that run when you are signed in or pair a phone, and the AI tools, which are
              off until you switch them on.
            </p>
          </div>
        </div>

        <article className="legal-board">
          <section className="legal-board__section">
            <h2>The short version</h2>
            <p>
              Image Horse opens your photos in your browser and edits them there. The image engine
              is Rust compiled to WebAssembly and it runs on your own processor, so the pictures you
              open are not uploaded to edit them, resize them, compress them or annotate them. You
              do not need an account to use it.
            </p>
            <p>
              Five things do leave your device, and each one is listed below: anonymous usage
              analytics, your account details if you make an account, the cloud features that
              run when you are signed in or pair a phone, the AI tools, which are off until you
              switch them on, and the audio of voice commands, which goes to your browser&rsquo;s
              maker only if you choose browser recognition, and only while you are speaking one.
            </p>
          </section>

          <section className="legal-board__section">
            <h2>What stays on your device</h2>
            <p>
              Your photos, your edits, your layers and your gallery are stored in your
              browser&rsquo;s own database (IndexedDB) on the machine you are using. We do not
              receive them and we cannot read them. They are not backed up anywhere. If you clear
              your browser&rsquo;s site data for Image Horse, that copy is gone and we have no way
              to restore it, so export anything you want to keep.
            </p>
            <p>
              Because this storage belongs to the browser and the address, a gallery saved on one
              browser or one device does not appear on another.
            </p>
          </section>

          <section className="legal-board__section">
            <h2>Analytics</h2>
            <p>
              <strong>Both the website and the editor run Google Analytics 4</strong>, and it runs
              for everyone — there is no switch for it and we do not ask first. It sets cookies and
              it contacts Google on every page load. It records pages viewed, rough location derived
              from the network address, and general device and browser details. It does not receive
              your photos or anything you type into the editor. The website and the editor are
              separate properties.
            </p>
            <p>
              The editor also carries Vercel Web Analytics, which would count page views without
              cookies and without identifying you. It is switched off for the editor, so today it
              collects nothing.
            </p>
          </section>

          {WEB3FORMS_KEY && (
            <section className="legal-board__section">
              <h2>The contact form</h2>
              <p>
                Messages sent from the contact form go through Web3Forms, a form relay, which
                emails them to one inbox. It receives what you type into the form, including your
                name and email address if you give them. Nothing from the form is stored on this
                site.
              </p>
            </section>
          )}

          <section className="legal-board__section">
            <h2>Accounts</h2>
            <p>
              Accounts are optional and the editor works fully without one. If you do make an
              account, it is handled by Clerk, which stores your email address, your name and
              picture if you provide them, and the identity from whichever provider you signed in
              with. If you sign in with Google or GitHub we receive your email address, name and
              avatar from them, and nothing else — we never see your password with either.
            </p>
          </section>

          <section className="legal-board__section">
            <h2>Cloud features, when you are signed in or pair a phone</h2>
            <p>
              Signing in enables features that need a server: share links, syncing your settings
              across devices, your saved colors, and keeping edit history off-device. These run on
              Convex. What is stored there is the material those features need — the document you
              chose to share or sync, the colors you saved, and the account it belongs to. Signed
              out, none of it runs, apart from pairing a phone, described below.
            </p>
            <p>
              Keeping edit history off-device means a flattened copy of an edited photo, stored
              under your account so another device can pick it up. It is governed by the
              &ldquo;Everything in your browser&rdquo; switch, like the AI tools: with the switch
              off, no copy of a photo is uploaded, signed in or not. Deleting a copy you already
              uploaded works either way — that sends nothing, and it is how you take something
              back.
            </p>
            <p>
              A share link keeps the flattened image you shared, a count of how many times it was
              opened, and the time of each opening — the time only. Nothing about who opened it is
              recorded: no address, no browser, no account. Settings &rsaquo; Shared shows every
              link you have made with those counts, lets you stop a link after a number of views or
              on a date, pause and resume it, or delete it, which removes the image too. With the
              Trash for share links Beta on, Delete moves a link to a Trash instead: it stops
              working at once, and its image is kept so you can bring it back. Delete now in the
              Trash, or Empty trash, removes the image. Each link in the Trash says how long it has
              left, 7 days on the free tier and 30 on paid, but the job that removes it when that
              runs out is not switched on yet, so until it is, a link stays in the Trash until you
              delete it there.
            </p>
            <p>
              Photos you send from your phone to the editor (a Beta, off unless you turn it on) are
              kept under your account exactly as the phone sent them, with the file name, its size
              and which kind of phone it came from. They count toward your storage while they wait.
              Adding one to the gallery on your computer removes the server copy, and so does
              deleting it from the Inbox. The Inbox gives each photo 7 days, but the job that
              removes a photo when its 7 days run out is not switched on yet, so until it is, a
              photo stays until you add it or delete it. Nothing is sent while the
              &ldquo;Everything in your browser&rdquo; switch is on, and that switch is set on each
              device.
            </p>
            <p>
              You can also pair a phone with the editor on your computer (a Beta, off unless you
              turn it on), signed in or not. The computer shows a QR code, the phone scans it, and
              the two connect straight to each other. To introduce them, our server holds their
              connection details: the network addresses each one can be reached at, and a scrambled
              form of the code&rsquo;s key, never the key itself. That record is deleted when the
              two connect, or after 5 minutes if nobody scans the code, and after 30 minutes at
              most. Each device also asks a public STUN server run by Cloudflare for its own
              address, so Cloudflare sees that address and nothing else. Photos never go through
              our server or Cloudflare. Pairing is off while the &ldquo;Everything in your
              browser&rdquo; switch is on.
            </p>
            <p>
              The settings sync is named in full because it is the one that happens without you
              asking each time. Three things travel: your preferences (the Settings dialog), which
              panels and tabs you last had open along with the command palette's recent list, and
              which mode each tool was left in. That is the whole list. The online-features switch
              is not on it, because agreeing to send data to a server is something you do on each
              device, and nothing that identifies your device or browser is sent along. Your
              photos, your edits and your gallery are not in it — they stay in this browser, on
              this device, exactly as they do signed out.
            </p>
            <p>
              Settings &rsaquo; Sync shows what sync is doing, on a phone too. It has a switch that
              turns sync off for that device alone: nothing is fetched or sent from it until you
              turn it back on. It also has a button that deletes the synced copy from your account.
              What is left afterwards is a note that each item was deleted and when, so your other
              devices do not send it straight back. Nothing is sent again until you change one of
              those settings, or press &ldquo;Send this device&rsquo;s settings&rdquo;, on a device
              where you are signed in.
            </p>
          </section>

          <section className="legal-board__section">
            <h2>The AI tools</h2>
            <p>
              <strong>
                These are off by default and they are the only part of the editor where a picture
                is processed on a server.
              </strong>{" "}
              The switch for online features is in the New dialog and in Settings &rsaquo;
              Security; while it is off, the AI tools are not offered. When you turn it on and use
              one, the prompt you wrote and the image or mask you are working on are sent to our
              server and processed by Replicate, which runs the model. They are used to produce your
              result and are not used to train anything by us.
            </p>
          </section>

          <section className="legal-board__section">
            <h2>Voice commands</h2>
            <p>
              You can press the microphone button, or Alt+M, and say a command such as
              &ldquo;zoom in&rdquo; or &ldquo;brush size 40&rdquo;. Voice commands are off until
              you choose how they listen, in Settings &rsaquo; Security &rsaquo; Voice commands, on
              each device. There are two ways, and they differ in where your voice goes.
            </p>
            <p>
              <strong>On-device only.</strong> Your browser recognizes the speech on your own
              device, and the audio is not sent anywhere. It needs a browser that can do this and a
              one-time language pack, which your browser downloads from its maker when you press
              the download button. It works with online features off. If your browser cannot do
              it, voice stays off: it never switches to the other way by itself.
            </p>
            <p>
              <strong>Browser recognition.</strong> Turning speech into text is done by your
              browser, not by us, and your browser may send the audio to its maker to do it:
              Chrome to Google, Edge to Microsoft, and Safari to Apple, under their own privacy
              terms. Only the audio from the moment you press the button to the end of the phrase
              is sent, and only to them. Because audio leaves your device, this way also needs
              online features switched on.
            </p>
            <p>
              Either way, your photos never leave the tab for voice commands and nothing goes to
              our server. We do not record or store the audio or the words: they are matched against
              the editor&rsquo;s own list of commands and then dropped. Recognizing speech is done
              by a speech model, in your browser or at its maker; no AI of ours is involved, and
              voice commands do not need the AI tools. Phrases you add yourself are typed, and are
              kept in your browser on that device only. Firefox has no speech recognizer, so there
              the button does nothing and never asks for the microphone. The microphone is allowed
              for the editor&rsquo;s own pages only. Choosing Off removes the button and the
              shortcut on that device.
            </p>
          </section>

          <section className="legal-board__section">
            <h2>Payment</h2>
            <p>
              The paid tier is billed by Stripe. Stripe handles the card details and we never see
              them. We keep the subscription status Stripe reports so the app knows which tier your
              account is on.
            </p>
          </section>

          <section className="legal-board__section legal-board__section--list">
            <h2>What you can switch off</h2>
            <ul className="legal-board__cards">
              <li className="legal-board__card">
                <strong>Use the editor signed out.</strong> Everything except the cloud and AI
                features works, and nothing is tied to a person.
              </li>
              <li className="legal-board__card">
                <strong>Leave online features off.</strong> That is the shipped default, and it
                keeps every picture in the tab.
              </li>
              <li className="legal-board__card">
                <strong>Keep voice commands off, or on this device.</strong> They are off until you
                choose. Settings &rsaquo; Security &rsaquo; Voice commands offers On-device only,
                which sends no audio, and Off, which removes the microphone button.
              </li>
              <li className="legal-board__card">
                <strong>Strip metadata on export.</strong> Camera info in the Download dialog, the
                same setting as Settings &rsaquo; Security, removes EXIF, GPS, XMP and IPTC from what
                you save, or removes only the location and keeps the camera details. Removing all of
                it is the default. Batch &rsaquo; Strip info does the same to every photo you have
                stored.
              </li>
              <li className="legal-board__card">
                <strong>Clear your site data</strong> to delete the local gallery, or block cookies
                for this site to stop the analytics cookies.
              </li>
            </ul>
          </section>

          <section className="legal-board__minor">
            <div>
              <h2>Children</h2>
              <p>
                Image Horse is not directed at children under 13 and we do not knowingly collect
                their information.
              </p>
            </div>
            <div>
              <h2>Changes</h2>
              <p>
                When this policy changes the date at the top of the page changes with it. The page
                is in the same public repository as the software, so its whole history is readable
                there.
              </p>
            </div>
            <div>
              <h2>Contact</h2>
              <p>
                Questions about any of this, or a request to delete an account and what is stored
                with it, can go to{" "}
                <a href="mailto:chrislanejones@gmail.com">chrislanejones@gmail.com</a> or to the{" "}
                <a href={`${GITHUB_URL}/issues`} {...external}>
                  issue tracker
                </a>
                .
              </p>
            </div>
          </section>
        </article>

        <section className="legal-close">
          <div className="legal-close__text">
            <p className="legal-close__line">The editor is free and needs no account.</p>
            <p className="legal-close__sub">
              It runs on your own machine. Nothing you open is uploaded to edit it.
            </p>
          </div>
          <a className="cta cta--fill legal-close__cta" href={EDITOR_URL} {...external}>
            Open the editor
          </a>
        </section>
      </main>

      <Footer line="Your pictures stay where you put them." />
    </>
  );
}
