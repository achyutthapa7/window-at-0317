"use client";

import { useActionState, useState } from "react";
import { useTrack } from "@/shared/analytics/useTrack";
import { LIMITS } from "@/shared/schemas/limits";
import { Button } from "@/ui/Button/Button";
import { TextArea } from "@/ui/TextArea/TextArea";
import { Turnstile } from "@/features/submission/Turnstile";
import { submitResponse } from "./actions";
import styles from "./responses.module.css";

/** Flow E (03 §8): a compact composer, opened on request, pre-moderated (Q6). */
export function ResponseComposer({ cycleDate }: { cycleDate: string }) {
  const [open, setOpen] = useState(false);
  const [result, action, pending] = useActionState(submitResponse, null);
  useTrack(result?.ok ? { name: "response_sent" } : null);

  if (result?.ok) {
    return (
      <p className={styles.confirmation} role="status">
        Thank you. Your response has been received. It will be read before it can appear here, and
        not every response is shown.
      </p>
    );
  }

  if (!open) {
    return (
      <div>
        <Button onClick={() => setOpen(true)}>Leave a response</Button>
      </div>
    );
  }

  const fieldErrors = result && !result.ok ? result.fieldErrors : undefined;
  return (
    <form action={action} className={styles.composer} noValidate>
      <input type="hidden" name="cycleDate" value={cycleDate} />
      <TextArea
        label="Your response"
        name="body"
        rows={4}
        required
        autoFocus
        maxLength={LIMITS.responseBody.max}
        hint="Responses are read before they appear, and not every response is shown. Please leave out names, links and contact details."
        error={fieldErrors?.body}
      />
      <div className={styles.honeypot} aria-hidden="true">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Turnstile />
      {result && !result.ok && result.error !== "invalid" ? (
        <p role="alert" className={styles.error}>
          {result.message}
        </p>
      ) : null}
      <div className={styles.actions}>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Sending…" : "Send response"}
        </Button>
        <Button onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}
