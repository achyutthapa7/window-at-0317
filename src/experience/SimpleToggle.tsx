"use client";

import { setSimple, useSimpleMode } from "./simpleMode";
import styles from "./Chrome.module.css";

/** "Simple view" switch in the chrome: on keeps the static building. */
export function SimpleToggle() {
  const simple = useSimpleMode();
  if (simple === null) return null;
  return (
    <button
      type="button"
      className={styles.link}
      aria-pressed={simple}
      onClick={() => setSimple(!simple)}
    >
      Simple view
    </button>
  );
}
