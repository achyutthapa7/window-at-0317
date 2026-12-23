import type { ReactNode } from "react";
import styles from "./StatusPage.module.css";

type StatusPageProps = {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  /** Actions such as a link home or a retry button. */
  actions?: ReactNode;
};

/** Calm full-page state for not-found, error and (later) unavailable views. */
export function StatusPage({ eyebrow, title, children, actions }: StatusPageProps) {
  return (
    <main className={styles.page}>
      <div className={styles.body}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 className={styles.title}>{title}</h1>
        {children ? <div className={styles.text}>{children}</div> : null}
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </div>
    </main>
  );
}
