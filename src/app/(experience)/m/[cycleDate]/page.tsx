import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NoScriptNotice } from "@/ui/NoScript/NoScript";
import { MomentReader } from "@/features/reader/MomentReader";
import { Responses } from "@/features/responses/Responses";
import { readMoment } from "@/server/queries";
import { formatCycleDate } from "@/shared/time/format";
import styles from "./page.module.css";

type Props = PageProps<"/m/[cycleDate]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cycleDate } = await params;
  const found = await readMoment(cycleDate);
  // Unknown and unreleased dates get identical metadata: nothing to learn here.
  if (!found) return { title: "Not found", robots: { index: false } };
  const date = formatCycleDate(found.moment.cycleDate);
  return {
    title: found.moment.title ?? `A moment from ${date}`,
    description: `The window that opened on ${date} at 03:17 UTC.`,
    alternates: { canonical: `/m/${found.moment.cycleDate}` },
  };
}

async function Reader({ params }: Pick<Props, "params">) {
  const { cycleDate } = await params;
  const found = await readMoment(cycleDate);
  if (!found) notFound();
  return (
    <>
      <MomentReader moment={found.moment} isCurrent={found.isCurrent} />
      <Suspense fallback={null}>
        <Responses cycleDate={found.moment.cycleDate} isCurrent={found.isCurrent} />
      </Suspense>
    </>
  );
}

export default function MomentPage({ params }: Props) {
  return (
    <main className={styles.page}>
      <Suspense
        fallback={
          <div className={styles.loading}>
            <p>The window is opening…</p>
            <NoScriptNotice />
          </div>
        }
      >
        <Reader params={params} />
      </Suspense>
    </main>
  );
}
