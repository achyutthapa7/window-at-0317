import type { Metadata } from "next";
import { DraftNotice } from "@/features/editorial/DraftNotice";
import { TextLink } from "@/ui/TextLink/TextLink";
import styles from "../quiet.module.css";

export const metadata: Metadata = {
  title: "Guidelines",
  description: "What belongs behind a window, and what does not.",
};

/** Community guidelines (04 §2, §4, §5). Draft for owner review (CP34). */
export default function GuidelinesPage() {
  return (
    <main className={styles.quiet}>
      <header className={styles.header}>
        <h1>Guidelines</h1>
        <p>What belongs behind a window, and what does not.</p>
        <DraftNotice />
      </header>
      <section className={styles.prose} aria-labelledby="welcome">
        <h2 id="welcome">What we hope you will share</h2>
        <ul>
          <li>A memory or reflection of your own, in your own words.</li>
          <li>A small kindness, a regret, a hope, a lesson or a strange coincidence.</li>
          <li>Something you are comfortable with the whole world reading.</li>
        </ul>
        <p>
          Short and true is enough. The best moments stand on their own and are kind to the people
          in them.
        </p>
      </section>
      <section className={styles.prose} aria-labelledby="not">
        <h2 id="not">What we will not publish</h2>
        <ul>
          <li>Names, addresses, phone numbers, links or other details that identify anyone.</li>
          <li>Private information about other people without their consent.</li>
          <li>Threats, harassment, or hate against any person or group.</li>
          <li>Any sexual content involving minors, or intimate content shared without consent.</li>
          <li>Instructions for, or encouragement of, self-harm or violence.</li>
          <li>Accusations against people who could be recognized.</li>
          <li>Impersonation, or invented claims presented as verified fact.</li>
          <li>Advertising, spam, scams or harmful links.</li>
        </ul>
      </section>
      <section className={styles.prose} aria-labelledby="review">
        <h2 id="review">How moments are chosen</h2>
        <p>
          A person reads every moment and every response before anything appears. Moments are chosen
          by editorial judgement, never by votes or popularity. We look for a clear, self-contained
          story, a length that suits a quiet read, and care for everyone it mentions.
        </p>
        <p>
          Editors may correct spelling, punctuation, formatting or length, and may remove details
          for safety, while keeping your meaning. If a bigger change seems needed, we ask you first
          through your receipt code. Publication is never guaranteed, and a published moment can be
          removed later if it causes harm.
        </p>
        <p>
          For now, moments and responses are accepted in English only, so that every one can be read
          carefully. You must be at least 16 to leave a moment.
        </p>
      </section>
      <section className={styles.prose} aria-labelledby="labels">
        <h2 id="labels">Stories we wrote ourselves</h2>
        <p>
          Some windows hold stories written by our editors, or fiction. They are always labeled as
          such. We never present them as moments sent by visitors.
        </p>
      </section>
      <section className={styles.prose} aria-labelledby="report">
        <h2 id="report">If something is wrong</h2>
        <p>
          Every moment and response has a quiet &quot;Report&quot; link. Reports are private and
          read by a person. See also our <TextLink href="/privacy">privacy policy</TextLink>.
        </p>
      </section>
    </main>
  );
}
