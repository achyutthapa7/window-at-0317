import { Chrome } from "@/experience/Chrome";
import { ExploreControls } from "@/features/explore/ExploreControls";
import { GlimpsePanel } from "@/features/explore/Glimpse";
import { Notebook } from "@/features/explore/Notebook";
import { Suspense } from "react";
import { Poster } from "@/experience/Poster";
import { Stage } from "@/experience/Stage";
import styles from "./layout.module.css";

/**
 * Experience frame: everything "in front of the building".
 *
 * The stage layer is where the poster and the persistent WebGL canvas mount
 * (CP03, CP11, CP14). It sits in this layout, not in a page, so route changes
 * never remount the scene. The stage is decorative and hidden from assistive
 * technology. All meaning lives in the content layer as semantic HTML.
 */
export default function ExperienceLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={styles.frame}>
      <a className={styles.skipLink} href="#content">
        Skip to content
      </a>
      <div className={styles.stage} aria-hidden="true" data-stage>
        {/* The first paint (LCP) stays in the DOM; the shell streams in over it. */}
        <Poster />
        <Suspense fallback={null}>
          <Stage />
        </Suspense>
      </div>
      <div className={styles.content}>
        <Chrome />
        <ExploreControls />
        <GlimpsePanel />
        {/* useSearchParams (?notebook) needs its own boundary under Cache Components. */}
        <Suspense fallback={null}>
          <Notebook />
        </Suspense>
        <div id="content">{children}</div>
      </div>
    </div>
  );
}
