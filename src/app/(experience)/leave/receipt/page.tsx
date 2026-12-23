import type { Metadata } from "next";
import { ReceiptLookup } from "@/features/submission/ReceiptLookup";
import { TextLink } from "@/ui/TextLink/TextLink";
import styles from "../../quiet.module.css";

export const metadata: Metadata = { title: "Your receipt", robots: { index: false } };

export default function ReceiptPage() {
  return (
    <main className={styles.quiet}>
      <header className={styles.header}>
        <h1>Your receipt</h1>
        <p>
          Enter the code you received when you left your moment to see where it is, answer an
          editor, or withdraw it before it is published.
        </p>
      </header>
      <ReceiptLookup />
      <p className={styles.aside}>
        <TextLink href="/leave">Leave a new moment</TextLink>
      </p>
    </main>
  );
}
