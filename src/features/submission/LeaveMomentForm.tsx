"use client";

import { useActionState } from "react";
import { LIMITS } from "@/shared/schemas/limits";
import { useTrack } from "@/shared/analytics/useTrack";
import { Button } from "@/ui/Button/Button";
import { TextArea } from "@/ui/TextArea/TextArea";
import { TextLink } from "@/ui/TextLink/TextLink";
import { submitMoment } from "./actions";
import { ConsentNotice } from "./ConsentNotice";
import { ReceiptCode } from "./ReceiptCode";
import { Turnstile } from "./Turnstile";
import styles from "./submission.module.css";

export function LeaveMomentForm() {
  const [result, action, pending] = useActionState(submitMoment, null);
  useTrack(result?.ok ? { name: "submission_sent" } : null);

  if (result?.ok) {
    return (
      <section className={styles.confirmation} aria-labelledby="received" tabIndex={-1}>
        <h2 id="received">Your moment has been received.</h2>
        <p>
          It now waits to be read. If it is chosen, it will open a window at 03:17 UTC on a day we
          cannot promise. It may also not be chosen at all.
        </p>
        <p>
          This is your receipt code. It is shown only once. Keep it to check on your moment, answer
          an editor&apos;s request, or withdraw it before it is published.
        </p>
        <ReceiptCode code={result.data.receipt} />
        <p>
          <TextLink href="/leave/receipt">Check a receipt code</TextLink> ·{" "}
          <TextLink href="/">Return to the building</TextLink>
        </p>
      </section>
    );
  }

  const fieldErrors = result && !result.ok ? result.fieldErrors : undefined;
  return (
    <form action={action} className={styles.form} noValidate>
      <div className={styles.titleField}>
        <label htmlFor="moment-title">A few words for a title (optional)</label>
        <input
          id="moment-title"
          name="title"
          maxLength={LIMITS.momentTitle.max}
          autoComplete="off"
          aria-invalid={fieldErrors?.title ? true : undefined}
          aria-describedby={fieldErrors?.title ? "moment-title-error" : undefined}
        />
        {fieldErrors?.title ? (
          <p id="moment-title-error" className={styles.error}>
            {fieldErrors.title}
          </p>
        ) : null}
      </div>
      <TextArea
        label="Your moment"
        name="body"
        required
        maxLength={LIMITS.momentBody.max}
        hint={`Between ${LIMITS.momentBody.min} and ${LIMITS.momentBody.max} characters. Please leave out names, addresses, links and anything that could identify you or someone else.`}
        error={fieldErrors?.body}
      />
      {/* Honeypot: hidden from people and assistive technology. */}
      <div className={styles.honeypot} aria-hidden="true">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <ConsentNotice />
      <label className={styles.consent}>
        <input
          type="checkbox"
          name="consent"
          required
          aria-invalid={fieldErrors?.consent ? true : undefined}
        />
        <span>I understand and agree.</span>
      </label>
      {fieldErrors?.consent ? <p className={styles.error}>{fieldErrors.consent}</p> : null}
      <Turnstile />
      {result && !result.ok && result.error !== "invalid" ? (
        <p role="alert" className={styles.error}>
          {result.message}
        </p>
      ) : null}
      <div>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Sending…" : "Leave this moment"}
        </Button>
      </div>
    </form>
  );
}
