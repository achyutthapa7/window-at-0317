import type { Metadata } from "next";
import { LeaveMomentForm } from "@/features/submission/LeaveMomentForm";
import { TextLink } from "@/ui/TextLink/TextLink";
import styles from "../quiet.module.css";

export const metadata: Metadata = {
  title: "Leave a moment",
  description: "Leave a small, true moment. One day it may open a window for the whole world.",
};

export default function LeaveMomentPage() {
  return (
    <main className={styles.quiet}>
      <header className={styles.header}>
        <h1>Leave a moment</h1>
        <p>
          Something small and true that happened to you. A kindness, a regret, a coincidence, a
          moment you still think about. Each day, one moment opens a window in the building for
          everyone in the world.
        </p>
      </header>
      <LeaveMomentForm />
      <p className={styles.aside}>
        Already left one? <TextLink href="/leave/receipt">Check your receipt code</TextLink>
      </p>
    </main>
  );
}
