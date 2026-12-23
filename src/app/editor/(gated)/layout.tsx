import { Suspense } from "react";
import { EditorBar } from "@/features/editor/EditorBar";
import { requireOperator } from "@/server/auth/requireOperator";

async function Gate({ children }: { children: React.ReactNode }) {
  const operator = await requireOperator();
  return (
    <>
      <EditorBar email={operator.email} />
      {children}
    </>
  );
}

/** Every gated editor page renders only after the session AND the allow-list pass. */
export default function GatedLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p>Checking your session…</p>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
