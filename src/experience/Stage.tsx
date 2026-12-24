import { readArchive, readCurrentRelease } from "@/server/queries";
import { ExperienceShell } from "./ExperienceShell";

/**
 * The persistent stage (CP14), mounted once in the experience layout so route
 * changes never remount the canvas. Only the released slot and date reach the
 * client; on a read failure the layout's static poster stays.
 */
export async function Stage() {
  let current: { slot: string; date: string } | null = null;
  let archived: string[] = [];
  try {
    const [state, archive] = await Promise.all([readCurrentRelease(), readArchive()]);
    // Slot ids only: the scene needs no dates, previews or text (CLAUDE.md boundaries).
    archived = archive.map((e) => e.windowSlot);
    if (state.state !== "holding") {
      current = { slot: state.moment.windowSlot, date: state.moment.cycleDate };
    }
  } catch {
    return null;
  }
  return (
    <ExperienceShell
      currentSlot={current?.slot ?? null}
      currentDate={current?.date ?? null}
      archivedSlots={archived}
      href={current ? `/m/${current.date}` : undefined}
    />
  );
}
