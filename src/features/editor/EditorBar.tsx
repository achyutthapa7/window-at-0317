import Link from "next/link";
import styles from "@/features/editor/editor.module.css";
import { Button } from "@/ui/Button/Button";
import { signOut } from "./authActions";

export function EditorBar({ email }: { email: string }) {
  return (
    <header className={styles.bar}>
      <strong>Editor</strong>
      <nav aria-label="Editor">
        <Link href="/editor">Overview</Link>
      </nav>
      <span className={styles.who}>Signed in as {email}</span>
      <form action={signOut}>
        <Button type="submit">Sign out</Button>
      </form>
    </header>
  );
}
