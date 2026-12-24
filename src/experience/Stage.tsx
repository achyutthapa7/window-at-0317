import { readCurrentRelease } from "@/server/queries";
import { ExperienceShell } from "./ExperienceShell";

/**
 * The persistent stage (CP14), mounted once in the experience layout so route
 * changes never remount the canvas. Only the released slot and date reach the
 * client; on a read failure the layout's static poster stays.
 */
export async function Stage() {
  let current: { slot: string; date: string } | null = null;
  try {
    const state = await readCurrentRelease();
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
      href={current ? `/m/${current.date}` : undefined}
    />
  );
}
