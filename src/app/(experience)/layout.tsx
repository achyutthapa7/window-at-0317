import { Chrome } from "@/experience/Chrome";
import { Poster } from "@/experience/Poster";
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
        <Poster />
      </div>
      <div className={styles.content}>
        <Chrome />
        <div id="content">{children}</div>
      </div>
    </div>
  );
}
