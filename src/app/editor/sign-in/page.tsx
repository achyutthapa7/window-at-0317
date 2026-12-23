import { connection } from "next/server";
import { Suspense } from "react";
import { SignInForm } from "@/features/editor/SignInForm";
import { signInMethods } from "@/server/auth/auth";

export const metadata = { title: "Sign in" };

async function Methods({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await connection();
  const { error } = await searchParams;
  return <SignInForm {...signInMethods()} error={error} />;
}

export default function SignInPage({ searchParams }: PageProps<"/editor/sign-in">) {
  return (
    <main>
      <h1>Operator sign-in</h1>
      <Suspense fallback={null}>
        <Methods searchParams={searchParams as Promise<{ error?: string }>} />
      </Suspense>
    </main>
  );
}
