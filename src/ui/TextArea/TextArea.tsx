"use client";

import { useId, useState, type TextareaHTMLAttributes } from "react";
import styles from "./TextArea.module.css";

type TextAreaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id"> & {
  label: string;
  /** Guidance shown under the label (e.g. what to avoid writing). */
  hint?: string;
  /** Validation message; marks the field invalid. */
  error?: string;
  /** Soft limit shown as a live counter; hard limit is enforced server-side. */
  maxLength?: number;
};

export function TextArea({ label, hint, error, maxLength, onChange, ...rest }: TextAreaProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const countId = `${id}-count`;
  const initial = typeof rest.defaultValue === "string" ? rest.defaultValue.length : 0;
  const [length, setLength] = useState(
    typeof rest.value === "string" ? rest.value.length : initial,
  );
  const describedBy = [hint ? hintId : null, error ? errorId : null, maxLength ? countId : null]
    .filter(Boolean)
    .join(" ");
  const over = maxLength !== undefined && length > maxLength;

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      <textarea
        id={id}
        className={styles.input}
        aria-invalid={error || over ? true : undefined}
        aria-describedby={describedBy || undefined}
        onChange={(event) => {
          setLength(event.target.value.length);
          onChange?.(event);
        }}
        {...rest}
      />
      <div className={styles.footer}>
        {error ? (
          <p id={errorId} className={styles.error}>
            {error}
          </p>
        ) : (
          <span />
        )}
        {maxLength ? (
          <p id={countId} className={over ? styles.countOver : styles.count}>
            {length} / {maxLength}
          </p>
        ) : null}
      </div>
    </div>
  );
}
