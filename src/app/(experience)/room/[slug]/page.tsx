import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { FICTION_LABEL, SPACES } from "@content/world/spaces";
import { isRoomId, LOCKED_SPACES, ROOM_STAGES } from "@content/world/stage";
import { FloorPicker } from "@/features/explore/FloorPicker";
import { LockedGate } from "@/features/explore/LockedGate";
import { RoomControls } from "@/features/explore/RoomControls";
import { RoomIntro } from "@/features/explore/RoomIntro";
import { ThingsHere } from "@/features/explore/ThingsHere";
import styles from "./page.module.css";

type Props = PageProps<"/room/[slug]">;

/** CP43: the way down from the roof, out to the stairs elsewhere, none in the stairwell. */
const stairsLink = (slug: string) =>
  slug === "stairwell" ? undefined : slug === "rooftop" ? "Down the stairs" : "Out to the stairs";

export function generateStaticParams() {
  return Object.keys(ROOM_STAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isRoomId(slug)) return { title: "Not found", robots: { index: false } };
  const space = SPACES[slug];
  return {
    title: `${space.title} · Fiction`,
    description: `${space.kind}. ${FICTION_LABEL}.`,
    alternates: { canonical: `/room/${slug}` },
    // CP44: a hidden space is found in the building, not by search.
    ...(LOCKED_SPACES.has(slug) ? { robots: { index: false } } : {}),
  };
}

/**
 * A room in the building (07 §4, CP39): the DOM twin of the 3D room. Everything here
 * is fiction and labelled as such; the same page works without WebGL.
 */
async function Room({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  if (!isRoomId(slug)) notFound();
  const space = SPACES[slug];
  const standpoints = ROOM_STAGES[slug].standpoints.map((s) => ({
    id: s.id,
    label: space.standpoints[s.id] ?? s.id,
  }));
  const room = (
    <>
      <section className={styles.room} aria-labelledby="room-title">
        <p className={styles.label}>{FICTION_LABEL}</p>
        <h1 id="room-title" className={styles.title}>
          {space.title}
        </h1>
        <p className={styles.kind}>{space.kind}</p>
        <RoomIntro room={slug} text={space.intro} />
        <RoomControls room={slug} standpoints={standpoints} stairs={stairsLink(slug)} />
        {slug === "stairwell" ? <FloorPicker /> : null}
      </section>
      <div className={styles.side}>
        <ThingsHere room={slug} />
      </div>
    </>
  );
  return LOCKED_SPACES.has(slug) ? <LockedGate space={slug}>{room}</LockedGate> : room;
}

export default function RoomPage({ params }: Props) {
  return (
    <main className={styles.page}>
      <Suspense fallback={null}>
        <Room params={params} />
      </Suspense>
    </main>
  );
}
