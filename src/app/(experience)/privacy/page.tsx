import type { Metadata } from "next";
import { DraftNotice } from "@/features/editorial/DraftNotice";
import { TextLink } from "@/ui/TextLink/TextLink";
import styles from "../quiet.module.css";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What we keep, why, and for how long.",
};

/**
 * Privacy policy (04 §3, Q18 defaults). DRAFT: needs owner approval AND qualified
 * legal review (jurisdiction, GDPR, takedown contact) before launch.
 */
export default function PrivacyPage() {
  return (
    <main className={styles.quiet}>
      <header className={styles.header}>
        <h1>Privacy</h1>
        <p>What we keep, why, and for how long.</p>
        <DraftNotice />
      </header>
      <section className={styles.prose} aria-labelledby="reading">
        <h2 id="reading">Reading needs nothing from you</h2>
        <p>
          You can visit the building and read every window without an account. We do not use
          advertising trackers, and we do not build profiles of visitors.
        </p>
      </section>
      <section className={styles.prose} aria-labelledby="anonymous">
        <h2 id="anonymous">Anonymous is not the same as untraceable</h2>
        <p>
          We never show a name, email address, IP address or device detail to other visitors. But to
          stop spam and abuse, when you send a moment, a response or a report we keep a scrambled
          signal derived from your connection. It is a one-way code: it cannot be turned back into
          your IP address, and it changes every month. We do not store your IP address itself.
        </p>
        <p>
          We cannot promise that nobody could ever connect a moment to you, for example from what
          the moment itself says. Please leave out anything you do not want the world to read.
        </p>
      </section>
      <section className={styles.prose} aria-labelledby="keep">
        <h2 id="keep">What we keep, and for how long</h2>
        <ul>
          <li>
            <strong>Your moment</strong>, its original text, the consent version you agreed to, and
            the time you sent it. A published moment stays in the archive.
          </li>
          <li>
            <strong>Your receipt code</strong>, only as a one-way code. We cannot show it to you
            again.
          </li>
          <li>
            <strong>The scrambled abuse-prevention signal</strong>: deleted after 30 days.
          </li>
          <li>
            <strong>Moments that are not chosen</strong>: deleted 90 days after the decision.
          </li>
          <li>
            <strong>Moments you withdraw</strong>: deleted promptly. You can withdraw any moment
            before it is published, with your receipt code.
          </li>
          <li>
            <strong>Responses and reports</strong>: kept while they are needed for review and for
            the safety of the archive.
          </li>
          <li>
            <strong>A record of editorial decisions</strong> (who decided what, and when), so that
            moderation can be checked later. It contains no visitor identity.
          </li>
        </ul>
      </section>
      <section className={styles.prose} aria-labelledby="removal">
        <h2 id="removal">Removing something</h2>
        <p>
          Use your receipt code at <TextLink href="/leave/receipt">Check a receipt code</TextLink>{" "}
          to withdraw a moment before it opens. If a published moment or response concerns you, use
          its &quot;Report&quot; link and a person will review it.
        </p>
      </section>
      <section className={styles.prose} aria-labelledby="age">
        <h2 id="age">Age</h2>
        <p>You must be at least 16 to leave a moment.</p>
      </section>
    </main>
  );
}
