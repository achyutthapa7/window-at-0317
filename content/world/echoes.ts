import { availableIn, dayNumber } from "@/world/discovery";
import type { Discovery, Progress, PublicContext } from "@/world/types";

/**
 * Daily-release echoes (07 §6, CP46): after each release, a few connected objects in
 * the building change. What changes, and how, comes only from the public cycle date
 * (YYYY-MM-DD) and the public "released" flag: never from the day's moment, its slot
 * or anything unreleased (CLAUDE.md invariant). Fiction, like every room's text.
 *
 * - every released day: a new line in the caretaker's notebook on the roof;
 * - even days: a new print on 203's drying line (and in 3D, the print itself);
 * - odd days: new numbers on 905's notepad (the voice read different numbers).
 */
const DIGIT = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const MONTH = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const FLOOR = [
  "first",
  "second",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "eighth",
  "ninth",
  "tenth",
  "eleventh",
];
const WEATHER = [
  "Dry, a little wind from the river.",
  "Rain after midnight. Buckets out.",
  "Clear and cold. Stars over the tanks.",
  "Fog on the river; the mast lost in it.",
  "Drizzle. The bench left wet.",
  "Warm for the time of year. Tomatoes watered twice.",
];

type DateParts = { day: number; month: number; weekday: string; n: number };

function parts(cycleDate: string): DateParts | null {
  const n = dayNumber(cycleDate);
  if (n === null) return null;
  const d = new Date(n * 86_400_000);
  return { day: d.getUTCDate(), month: d.getUTCMonth(), weekday: WEEKDAY[d.getUTCDay()]!, n };
}

const spoken = (k: number) =>
  String(k)
    .padStart(2, "0")
    .split("")
    .map((c) => DIGIT[Number(c)])
    .join(" ");

/** The echo's body for a cycle date, by discovery id; null for anything else. */
export function echoBody(id: string, cycleDate: string | null): string | null {
  const p = cycleDate === null ? null : parts(cycleDate);
  if (!p) return null;
  const date = `${p.day} ${MONTH[p.month]}`;
  switch (id) {
    case "rooftop-echo-line":
      return `The newest line, in the caretaker's hand: “${p.weekday} ${date}. ${WEATHER[p.n % WEATHER.length]} A new window lit at 03:17, as every night.”`;
    case "203-echo-print":
      return `A print you have not seen before, still damp on the line: the courtyard at night, and on the ${FLOOR[p.n % FLOOR.length]} floor one window warmly lit. On the border, in pencil: “${date}.”`;
    case "905-echo-numbers":
      return `Under the old pairs, a new line in fresh pencil: “${spoken(p.day)}. ${spoken(p.month + 1)}.” Not the voice's pair: read as a day and a month, it is today's date.`;
    default:
      return null;
  }
}

/** A discovery's text as shown now: an echo's body follows the public cycle date. */
export function contentOf(d: Discovery, context: PublicContext): Discovery["content"] {
  if (!d.echo) return d.content;
  const body = echoBody(d.id, context.cycleDate);
  return body ? { ...d.content, body } : d.content;
}

/** Scene states for the echoes that show today (ids only: the 3D print in 203). */
const ECHO_NODES: Readonly<Record<string, { node: string; state: string }>> = {
  "203-echo-print": { node: "interactive_new_print", state: "shown" },
};

export function echoStates(
  all: readonly Discovery[],
  progress: Progress,
  context: PublicContext,
): Record<string, string> {
  const states: Record<string, string> = {};
  for (const [id, s] of Object.entries(ECHO_NODES)) {
    const d = all.find((x) => x.id === id);
    if (d && availableIn(d.space, all, progress, context).some((x) => x.id === id)) {
      states[s.node] = s.state;
    }
  }
  return states;
}
