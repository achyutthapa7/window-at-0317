import type { Metadata } from "next";
import { Suspense } from "react";
import { ArchiveIndex, ArchiveIndexFallback } from "@/features/archive/ArchiveIndex";
import styles from "./archive.module.css";

export const metadata: Metadata = {
  title: "Archive",
  description: "The windows that opened before today.",
};

/** Archive (Flow G): the list beside the building, in the archive-wide shot (CP20). */
export default function ArchivePage() {
  return (
    <main className={styles.archive}>
      <header className={styles.header}>
        <h1>The windows that came before</h1>
        <p>Every window that has opened stays part of the building. Choose a night to visit.</p>
      </header>
      <Suspense fallback={<ArchiveIndexFallback />}>
        <ArchiveIndex />
      </Suspense>
    </main>
  );
}
