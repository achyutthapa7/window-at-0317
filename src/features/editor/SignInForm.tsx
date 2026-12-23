"use client";

import { useActionState } from "react";
import styles from "@/features/editor/editor.module.css";
import { Button } from "@/ui/Button/Button";
import { requestMagicLink, signInWithGitHub } from "./authActions";

type SignInFormProps = { magicLink: boolean; github: boolean; error?: string };

export function SignInForm({ magicLink, github, error }: SignInFormProps) {
  const [result, action, pending] = useActionState(requestMagicLink, null);
  if (!magicLink && !github) {
    return <p role="alert">Sign-in is not configured for this deployment.</p>;
  }
  return (
    <div className={styles.panel}>
      {error ? (
        <p role="alert" className={styles.error}>
          {error === "denied"
            ? "That account is not an operator."
            : "Sign-in failed. Please try again."}
        </p>
      ) : null}
      {magicLink ? (
        result?.ok ? (
          <p role="status">
            If that address belongs to an operator, a sign-in link is on its way. It expires in 10
            minutes.
          </p>
        ) : (
          <form action={action} className={styles.panel} noValidate>
            <label htmlFor="operator-email">Operator email</label>
            <input id="operator-email" name="email" type="email" autoComplete="email" required />
            {result && !result.ok ? (
              <p role="alert" className={styles.error}>
                {result.fieldErrors?.email ?? result.message}
              </p>
            ) : null}
            <div>
              <Button type="submit" variant="primary" disabled={pending}>
                {pending ? "Sending…" : "Email me a sign-in link"}
              </Button>
            </div>
          </form>
        )
      ) : null}
      {github ? (
        <form action={signInWithGitHub}>
          <Button type="submit">Sign in with GitHub</Button>
        </form>
      ) : null}
    </div>
  );
}
