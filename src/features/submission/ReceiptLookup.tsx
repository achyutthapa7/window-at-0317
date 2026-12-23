"use client";

import { useActionState } from "react";
import type { ReceiptStatus } from "@/server/moments/submissions";
import { LIMITS } from "@/shared/schemas/limits";
import { Button } from "@/ui/Button/Button";
import { TextArea } from "@/ui/TextArea/TextArea";
import { TextLink } from "@/ui/TextLink/TextLink";
import { lookupReceipt } from "./actions";
import styles from "./submission.module.css";

const describe: Record<ReceiptStatus["kind"], string> = {
  waiting: "Your moment is waiting to be read by an editor.",
  changes_requested: "An editor would like you to change something before it can be considered.",
  approved: "Your moment has been approved. It may be chosen for a future window.",
  selected: "Your moment has been chosen for a future window. Its day will be a surprise.",
  published: "Your moment has been published.",
  not_selected: "Your moment was not selected. Thank you for leaving it with us.",
  withdrawn: "You withdrew this moment. It will not be published.",
  removed: "This moment is no longer available.",
};

const withdrawable: ReceiptStatus["kind"][] = [
  "waiting",
  "changes_requested",
  "approved",
  "selected",
];

export function ReceiptLookup() {
  const [result, action, pending] = useActionState(lookupReceipt, null);
  const status = result?.ok ? result.data.status : null;
  const code = result?.ok ? result.data.code : "";

  return (
    <div className={styles.form}>
      <form action={action} className={styles.form}>
        <div className={styles.titleField}>
          <label htmlFor="receipt-code">Receipt code</label>
          <input
            id="receipt-code"
            name="code"
            defaultValue={code}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="XXXX-XXXX-XXXX-XXXX"
          />
        </div>
        <div>
          <Button type="submit" disabled={pending}>
            Check
          </Button>
        </div>
      </form>

      {result && !result.ok ? (
        <p role="alert" className={styles.error}>
          {result.fieldErrors?.code ?? result.fieldErrors?.body ?? result.message}
        </p>
      ) : null}

      {status ? (
        <section className={styles.status} aria-live="polite">
          <p>{describe[status.kind]}</p>
          {status.kind === "published" ? (
            <p>
              <TextLink href={`/m/${status.cycleDate}`}>Read it in its window</TextLink>
            </p>
          ) : null}
          {status.kind === "changes_requested" ? (
            <form action={action} className={styles.form}>
              {status.note ? <blockquote className={styles.note}>{status.note}</blockquote> : null}
              <input type="hidden" name="code" value={code} />
              <input type="hidden" name="intent" value="resubmit" />
              <TextArea
                label="Your revised moment"
                name="body"
                defaultValue={status.body}
                maxLength={LIMITS.momentBody.max}
              />
              <div>
                <Button type="submit" variant="primary" disabled={pending}>
                  Send revision
                </Button>
              </div>
            </form>
          ) : null}
          {withdrawable.includes(status.kind) ? (
            <form action={action}>
              <input type="hidden" name="code" value={code} />
              <input type="hidden" name="intent" value="withdraw" />
              <Button type="submit" disabled={pending}>
                Withdraw my moment
              </Button>
            </form>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
