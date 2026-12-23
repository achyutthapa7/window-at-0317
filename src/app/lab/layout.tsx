import { notFound } from "next/navigation";

/**
 * /lab: developer sandboxes (UI preview now; scene tuning from CP03).
 * Never available in production unless ENABLE_LAB=1 was set at build time
 * (used only for the accessibility test build).
 */
export default function LabLayout({ children }: LayoutProps<"/lab">) {
  if (process.env.NODE_ENV === "production" && process.env.ENABLE_LAB !== "1") notFound();
  return children;
}
