import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/server/db/client";
import { auth } from "./auth";
import { isOperatorEmail } from "./operators";

export type Operator = { id: string; email: string };

/** The current operator, or null. Re-checks the allow-list on every call (revocation is immediate). */
export async function currentOperator(): Promise<Operator | null> {
  const requestHeaders = await headers(); // request-time only: never prerendered
  const session = await auth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  if (!(await isOperatorEmail(db(), session.user.email))) return null;
  return { id: session.user.id, email: session.user.email };
}

/** For every editor page and server action. Never trust the proxy alone. */
export async function requireOperator(): Promise<Operator> {
  const operator = await currentOperator();
  if (!operator) redirect("/editor/sign-in");
  return operator;
}
