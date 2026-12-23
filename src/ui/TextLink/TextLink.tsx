import Link from "next/link";
import type { ComponentProps } from "react";
import styles from "./TextLink.module.css";

type TextLinkProps = ComponentProps<typeof Link> & { tone?: "default" | "muted" };

/** Inline or standalone text link. Internal navigation via next/link. */
export function TextLink({ tone = "default", className, ...rest }: TextLinkProps) {
  return (
    <Link className={[styles.link, styles[tone], className].filter(Boolean).join(" ")} {...rest} />
  );
}
