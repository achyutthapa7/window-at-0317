"use client";

import { useActionState, useState } from "react";
import { useTrack } from "@/shared/analytics/useTrack";
import { LIMITS } from "@/shared/schemas/limits";
import { Button } from "@/ui/Button/Button";
import { Dialog } from "@/ui/Dialog/Dialog";
import { LiveRegion } from "@/ui/LiveRegion/LiveRegion";
import { TextArea } from "@/ui/TextArea/TextArea";
import { submitReport } from "./actions";
import styles from "./reports.module.css";

const REASONS = [
  { value: "privacy", label: "It reveals someone\u2019s identity or private details" },
  { value: "harmful", label: "It is harmful or abusive" },
  { value: "illegal", label: "It may be illegal" },
  { value: "other", label: "Something else" },
] as const;

type ReportDialogProps = {
  targetType: "moment" | "response";
  /** Cycle date for a moment, public id for a response. */
  targetId: string;
  /** Visible trigger text, e.g. "Report this moment". */
  label: string;
};

/** Report in three steps: open, choose a reason, send (CP25). Private; read by a person. */
export function ReportDialog({ targetType, targetId, label }: ReportDialogProps) {
  const [open, setOpen] = useState(false);
  const [result, action, pending] = useActionState(submitReport, null);
  const done = result?.ok === true;
  useTrack(done ? { name: "report_sent", target: targetType } : null);

  const fieldErrors = result && !result.ok ? result.fieldErrors : undefined;
  return (
    <>
      {done ? (
        <p className={styles.thanks}>
          Thank you. Your report was received and will be read by a person.
        </p>
      ) : (
        <button type="button" className={styles.trigger} onClick={() => setOpen(true)}>
          {label}
        </button>
      )}
      <Dialog
        open={open && !done}
        onClose={() => setOpen(false)}
        title={label}
        description="Reports are private. They are read by a person, and nothing about them is shown publicly."
      >
        <form action={action} className={styles.form} noValidate>
          <input type="hidden" name="targetType" value={targetType} />
          <input type="hidden" name="targetId" value={targetId} />
          <fieldset
            className={styles.reasons}
            aria-invalid={fieldErrors?.reason ? true : undefined}
            aria-describedby={fieldErrors?.reason ? `${targetId}-reason-error` : undefined}
          >
            <legend>Why are you reporting it?</legend>
            {REASONS.map((reason) => (
              <label key={reason.value} className={styles.reason}>
                <input type="radio" name="reason" value={reason.value} required />
                <span>{reason.label}</span>
              </label>
            ))}
          </fieldset>
          {fieldErrors?.reason ? (
            <p id={`${targetId}-reason-error`} className={styles.error}>
              {fieldErrors.reason}
            </p>
          ) : null}
          <TextArea
            label="Anything we should know? (optional)"
            name="note"
            rows={3}
            maxLength={LIMITS.reportNote.max}
            error={fieldErrors?.note}
          />
          <div className={styles.honeypot} aria-hidden="true">
            <label>
              Website <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          {result && !result.ok && result.error !== "invalid" ? (
            <p role="alert" className={styles.error}>
              {result.message}
            </p>
          ) : null}
          <div>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? "Sending…" : "Send report"}
            </Button>
          </div>
        </form>
      </Dialog>
      <LiveRegion message={done ? "Thank you. Your report was received." : ""} />
    </>
  );
}
