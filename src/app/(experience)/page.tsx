import { Suspense } from "react";
import { CurrentWindow, CurrentWindowFallback } from "@/features/release/CurrentWindow";
import { site } from "@/shared/site";
import styles from "./page.module.css";

/**
 * Building (home). The static editorial frame prerenders; today's window streams in
 * at request time. The 3D building replaces the stage background after gate G1.
 */
export default function BuildingPage() {
  return (
    <main className={styles.page}>
      <section className={styles.intro} aria-labelledby="promise">
        <p className={styles.eyebrow}>Daily at 03:17 UTC</p>
        <h1 id="promise" className={styles.promise}>
          {site.promise}
        </h1>
        <p className={styles.lede}>{site.description}</p>
        <Suspense fallback={<CurrentWindowFallback />}>
          <CurrentWindow />
        </Suspense>
      </section>
    </main>
  );
}
