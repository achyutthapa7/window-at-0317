import type { Metadata } from "next";
import { RELEASE_TIME_LABEL } from "@/shared/time/cycle";
import { TextLink } from "@/ui/TextLink/TextLink";
import styles from "../quiet.module.css";

export const metadata: Metadata = {
  title: "How it works",
  description: "One building. One window. One moment. Every day at 03:17 UTC.",
};

/** Draft copy. Final editorial texts are reviewed by the owner in CP34. */
export default function AboutPage() {
  return (
    <main className={styles.quiet}>
      <header className={styles.header}>
        <h1>How it works</h1>
        <p>One building. One window. One moment. Every day.</p>
      </header>
      <section className={styles.prose} aria-labelledby="when">
        <h2 id="when">Once a day, for everyone</h2>
        <p>
          Every day at {RELEASE_TIME_LABEL}, one window in the building opens. Behind it is a single
          moment that someone chose to share: small, true and anonymous.
        </p>
        <p>
          The window opens at the same instant everywhere in the world, whatever time it is where
          you are. Everyone sees the same moment until the next window opens.
        </p>
      </section>
      <section className={styles.prose} aria-labelledby="archive">
        <h2 id="archive">The windows that came before</h2>
        <p>
          When a new window opens, yesterday&apos;s does not disappear. It becomes part of the
          building&apos;s history, and you can visit it in the{" "}
          <TextLink href="/archive">archive</TextLink>.
        </p>
      </section>
      <section className={styles.prose} aria-labelledby="yours">
        <h2 id="yours">Your moment</h2>
        <p>
          Anyone can <TextLink href="/leave">leave a moment</TextLink>. A person reads every one.
          Not every moment is chosen, and no account is needed.
        </p>
      </section>
    </main>
  );
}
