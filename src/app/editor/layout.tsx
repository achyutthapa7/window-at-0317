import type { Metadata } from "next";
import styles from "@/features/editor/editor.module.css";

export const metadata: Metadata = {
  title: { default: "Editor", template: "%s · Editor" },
  robots: { index: false, follow: false },
};

/** The back office: plain, dense, never part of the public experience. */
export default function EditorLayout({ children }: LayoutProps<"/editor">) {
  return <div className={styles.editor}>{children}</div>;
}
