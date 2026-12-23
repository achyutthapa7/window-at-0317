"use client";

import Link from "next/link";
import { useEffect } from "react";
import { StatusPage } from "@/ui/StatusPage/StatusPage";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorBoundary({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Replaced by Sentry reporting in CP33. Never logs user-written text.
    console.error(error.digest ?? error.message);
  }, [error]);

  return (
    <StatusPage
      eyebrow="Something went wrong"
      title="The building is momentarily out of reach."
      actions={
        <>
          <button type="button" onClick={reset}>
            Try again
          </button>
          <Link href="/">Return to the building</Link>
        </>
      }
    >
      <p>Please try again in a moment.</p>
    </StatusPage>
  );
}
