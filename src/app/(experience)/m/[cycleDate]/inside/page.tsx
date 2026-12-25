import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { MOMENT_STAGES } from "@content/world/stage";
import { RoomControls } from "@/features/explore/RoomControls";
import { RoomIntro } from "@/features/explore/RoomIntro";
import { MomentPage } from "@/features/reader/MomentPage";
import { readMoment } from "@/server/queries";
import styles from "../../../room/[slug]/page.module.css";

type Props = PageProps<"/m/[cycleDate]/inside">;

const STANDS: Record<string, string> = {
  inside: "Inside the window",
  table: "The table",
  armchair: "The armchair",
  doorway: "The doorway",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cycleDate } = await params;
  const found = await readMoment(cycleDate);
  if (!found?.isCurrent) return { title: "Not found", robots: { index: false } };
  return {
    title: "Inside today's window",
    alternates: { canonical: `/m/${found.moment.cycleDate}` },
    robots: { index: false },
  };
}

/**
 * CP63 (D91): inside the room behind today's window. The room is part of the building
 * (no story is told in it); the page on its table is today's moment, shown here in the
 * DOM, the same words as its own page. Only the current moment has a room: an archived
 * or unknown date goes to its own page (which decides what exists, server-side).
 */
async function Inside({ params }: Pick<Props, "params">) {
  const { cycleDate } = await params;
  const found = await readMoment(cycleDate);
  if (!found) notFound();
  if (!found.isCurrent) redirect(`/m/${found.moment.cycleDate}`);
  const { moment } = found;
  const standpoints = MOMENT_STAGES.moment.standpoints.map((s) => ({
    id: s.id,
    label: STANDS[s.id] ?? s.id,
  }));
  return (
    <>
      <section className={styles.room} aria-labelledby="room-title">
        <p className={styles.label}>Today&apos;s window</p>
        <h1 id="room-title" className={styles.title}>
          The room behind the window
        </h1>
        {/* CP64: folded inside the 3D room, as in the story rooms, so the room keeps the frame. */}
        <RoomIntro
          room="moment"
          text="A room at night. On the table by the window, under the lamp, a page."
        />
        <RoomControls room="moment" standpoints={standpoints} />
      </section>
      <div className={styles.side}>
        <MomentPage
          cycleDate={moment.cycleDate}
          title={moment.title}
          body={moment.body}
          source={moment.source}
        />
      </div>
    </>
  );
}

export default function InsidePage({ params }: Props) {
  return (
    <main className={styles.page}>
      <Suspense fallback={null}>
        <Inside params={params} />
      </Suspense>
    </main>
  );
}
