import { TextLink } from "@/ui/TextLink/TextLink";
import styles from "./submission.module.css";

/** Consent text, version CONSENT_VERSION (04 §7). Changing it requires a new version. */
export function ConsentNotice() {
  return (
    <div className={styles.notice}>
      <p>Before you send it, please know:</p>
      <ul>
        <li>Your moment may be chosen to open one day&apos;s window, for everyone in the world.</li>
        <li>Publication is not guaranteed. Every moment is read by a person first.</li>
        <li>
          Editors may correct spelling, length or formatting, or remove details for safety, while
          keeping your meaning.
        </li>
        <li>Once published, it stays in the building&apos;s archive after its day ends.</li>
        <li>It may be removed if it breaks our guidelines or creates a safety concern.</li>
        <li>
          It is anonymous to other visitors. That is not the same as untraceable: we keep a
          short-lived, scrambled signal of your connection to prevent abuse.
        </li>
        <li>You are at least 16, and your moment is in English.</li>
      </ul>
      <p>
        Read the <TextLink href="/guidelines">guidelines</TextLink> and the{" "}
        <TextLink href="/privacy">privacy policy</TextLink>.
      </p>
    </div>
  );
}
