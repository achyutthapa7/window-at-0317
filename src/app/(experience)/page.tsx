import { Suspense } from "react";
import { CurrentWindow, CurrentWindowFallback } from "@/features/release/CurrentWindow";
import { site } from "@/shared/site";
import { SPACES } from "@content/world/spaces";
import { LOCKED_SPACES, type RoomId } from "@content/world/stage";
import { RoomLink } from "@/features/explore/RoomLink";
import { GlimpseList } from "@/features/explore/Glimpse";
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
        {/* CP39: the rooms you can enter (fiction); the same links work without WebGL. */}
        <nav aria-labelledby="inside" className={styles.inside}>
          <h2 id="inside" className={styles.insideTitle}>
            Inside the building <span className={styles.fiction}>(fiction)</span>
          </h2>
          <ul>
            {/* CP44: a hidden space is found in the building, never listed here. */}
            {(Object.entries(SPACES) as [RoomId, (typeof SPACES)[RoomId]][])
              .filter(([slug]) => !LOCKED_SPACES.has(slug))
              .map(([slug, space]) => (
                <li key={slug}>
                  <RoomLink slug={slug} point>
                    {space.title}
                  </RoomLink>{" "}
                  · {space.kind}
                </li>
              ))}
          </ul>
          {/* CP58: the building's other lit windows, the keyboard route to the glimpses. */}
          <h3 id="windows" className={styles.insideTitle}>
            Through other windows <span className={styles.fiction}>(fiction)</span>
          </h3>
          <GlimpseList />
        </nav>
      </section>
    </main>
  );
}
