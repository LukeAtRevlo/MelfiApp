// The week view on Today: every session of one week, day by day, with days off folded together.

import { hoursForDate, type WeeklySchedule } from "@/data/schedule";
import { sortByStartTime, type Session } from "@/data/sessions";
import { fromDateKey, toDateKey } from "@/lib/dates";

export type WeekGroup =
  /** A day with sessions or working hours. `working` is false for a day off that has sessions anyway */
  | { kind: "day"; date: string; sessions: Session[]; working: boolean }
  /** One or more days in a row with no hours and nothing booked */
  | { kind: "off"; dates: string[] };

/** The week's days in order, with neighbouring days off merged into one quiet line */
export function groupWeek(days: Date[], sessions: Session[], schedule: WeeklySchedule): WeekGroup[] {
  const groups: WeekGroup[] = [];
  for (const day of days) {
    const date = toDateKey(day);
    const daySessions = sortByStartTime(sessions.filter((s) => s.date === date));
    const working = hoursForDate(schedule, date).length > 0;
    if (!working && daySessions.length === 0) {
      const last = groups[groups.length - 1];
      if (last?.kind === "off") last.dates.push(date);
      else groups.push({ kind: "off", dates: [date] });
    } else {
      groups.push({ kind: "day", date, sessions: daySessions, working });
    }
  }
  return groups;
}

const weekday = (date: string) => fromDateKey(date).toLocaleDateString("en-GB", { weekday: "long" });

/** "Monday 17" */
export const describeWeekDay = (date: string) =>
  fromDateKey(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric" });

/** "Wednesday 19", "Saturday 22 and Sunday 23", or "Thursday 20 to Sunday 23" */
export function describeDaysOff(dates: string[]) {
  const first = describeWeekDay(dates[0]);
  if (dates.length === 1) return first;
  const last = describeWeekDay(dates[dates.length - 1]);
  return dates.length === 2 ? `${first} and ${last}` : `${first} to ${last}`;
}

/** "a and b", "a, b and c" */
const listed = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/**
 * The line under the week's heading: its fullest day (when one stands out) and the days that are free.
 * E.g. "Thursday is your fullest. Wednesday and the weekend are free." Empty when there's nothing to say.
 */
export function describeWeek(groups: WeekGroup[]) {
  const days = groups.filter((g) => g.kind === "day");
  const counts = days.map((d) => d.sessions.length);
  const most = Math.max(0, ...counts);
  const fullest = days.filter((d) => d.sessions.length === most);

  const free = groups.flatMap((g) => (g.kind === "off" ? g.dates : [])).map(weekday);
  // Saturday and Sunday together read better as "the weekend"
  const weekend = free.includes("Saturday") && free.includes("Sunday");
  const freeNames = weekend ? [...free.filter((d) => d !== "Saturday" && d !== "Sunday"), "the weekend"] : free;

  const parts: string[] = [];
  if (most >= 2 && fullest.length === 1) parts.push(`${weekday(fullest[0].date)} is your fullest.`);
  if (freeNames.length) {
    const sentence = listed(freeNames);
    const plural = freeNames.length > 1 || weekend;
    parts.push(`${sentence[0].toUpperCase()}${sentence.slice(1)} ${plural ? "are" : "is"} free.`);
  }
  return parts.join(" ");
}
