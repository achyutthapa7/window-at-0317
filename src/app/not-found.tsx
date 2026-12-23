import Link from "next/link";
import { StatusPage } from "@/ui/StatusPage/StatusPage";

export default function NotFound() {
  return (
    <StatusPage
      eyebrow="Not found"
      title="There is no window here."
      actions={<Link href="/">Return to the building</Link>}
    >
      <p>The page you were looking for does not exist, or has not opened yet.</p>
    </StatusPage>
  );
}
