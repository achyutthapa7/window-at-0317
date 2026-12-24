import Link from "next/link";
import { Suspense } from "react";
import { ReleaseWatcher } from "@/features/release/ReleaseWatcher";
import { site } from "@/shared/site";
import { NavLink } from "./NavLink";
import { SimpleToggle } from "./SimpleToggle";
import styles from "./Chrome.module.css";

const links = [
  { href: "/archive", label: "Archive" },
  { href: "/leave", label: "Leave a moment" },
  { href: "/about", label: "About" },
] as const;

/**
 * Minimal persistent controls (02 §5, 03 §3): the way home is always visible.
 * No navbar slab: a quiet line of text at the top edge, clear of the focal window.
 * The simple-view toggle is here (CP14); the sound toggle joins with CP30.
 */
export function Chrome() {
  // The current-page marker reads the URL, so it streams; the fallback is the same
  // links without the marker, so navigation works before hydration.
  const plain = links.map(({ href, label }) => (
    <Link key={href} href={href} className={styles.link}>
      {label}
    </Link>
  ));
  return (
    <header className={styles.chrome}>
      <Link href="/" className={styles.wordmark}>
        {site.name}
      </Link>
      <nav aria-label="Main" className={styles.nav}>
        <Suspense fallback={plain}>
          {links.map(({ href, label }) => (
            <NavLink key={href} href={href}>
              {label}
            </NavLink>
          ))}
        </Suspense>
        <SimpleToggle />
      </nav>
      <Suspense fallback={<p className={styles.fallbackClock}>Next window · 03:17 UTC</p>}>
        <ReleaseWatcher />
      </Suspense>
    </header>
  );
}
