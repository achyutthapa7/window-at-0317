import { readMoment } from "@/server/queries";
import { shareImage, shareImageSize } from "@/features/reader/shareImage";
import { formatCycleDate } from "@/shared/time/format";

export const alt = "A window in The Window at 03:17";
export const size = shareImageSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ cycleDate: string }> }) {
  const { cycleDate } = await params;
  const found = await readMoment(cycleDate);
  if (!found) return shareImage(null);
  const date = formatCycleDate(found.moment.cycleDate);
  return shareImage({ heading: found.moment.title ?? `A moment from ${date}`, date });
}
