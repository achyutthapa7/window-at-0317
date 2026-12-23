import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "./Button.module.css";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** `quiet` = outlined text button (default); `primary` = the one emphasized action in a view. */
  variant?: "quiet" | "primary";
  /** Icon-only buttons must pass `label`; it becomes the accessible name. */
  icon?: ReactNode;
  label?: string;
};

export function Button({
  variant = "quiet",
  icon,
  label,
  children,
  className,
  type = "button",
  ...rest
}: ButtonProps) {
  const iconOnly = icon !== undefined && children === undefined;
  if (process.env.NODE_ENV !== "production" && iconOnly && !label) {
    throw new Error("Button: icon-only buttons require a `label`.");
  }
  const classes = [styles.button, styles[variant], iconOnly ? styles.iconOnly : "", className]
    .filter(Boolean)
    .join(" ");
  return (
    <button type={type} className={classes} aria-label={iconOnly ? label : undefined} {...rest}>
      {icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </button>
  );
}
