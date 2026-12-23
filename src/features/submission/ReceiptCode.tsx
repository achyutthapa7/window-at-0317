"use client";

import { useState } from "react";
import { Button } from "@/ui/Button/Button";
import styles from "./submission.module.css";

export function ReceiptCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={styles.receipt}>
      <p className={styles.code} aria-label={`Receipt code ${code.split("").join(" ")}`}>
        {code}
      </p>
      <Button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
          } catch {
            setCopied(false);
          }
        }}
      >
        {copied ? "Copied" : "Copy code"}
      </Button>
    </div>
  );
}
