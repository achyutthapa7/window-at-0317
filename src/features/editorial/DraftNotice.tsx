import styles from "./DraftNotice.module.css";

/**
 * Shown on policy pages until the owner (and, for legal text, a qualified reviewer)
 * approves them (CP34, Q18). Remove by setting POLICY_TEXTS_APPROVED to true.
 */
export const POLICY_TEXTS_APPROVED = false;

export function DraftNotice() {
  if (POLICY_TEXTS_APPROVED) return null;
  return (
    <p className={styles.draft} role="note">
      Draft: this text is waiting for review and may change before launch.
    </p>
  );
}
