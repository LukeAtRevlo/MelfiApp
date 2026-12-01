// Today's "Next up" line and the free gaps between sessions, as small testable pieces.

import { minutesSinceMidnight } from "@/lib/dates";

/** A stretch of free working time, in minutes since midnight */
export type Gap = { start: number; end: number };

/**
 * Free time inside the working hours, between sessions, at least `minLength` long (room for a
 * session). Only from `from` on (now, on today), so time that's already passed isn't offered.
 */
export function freeGaps(
  hours: readonly { start: number; end: number }[],
  sessions: readonly { startsAt: string; durationMinutes: number }[],
  minLength: number,
  from = 0,
): Gap[] {
  const busy = sessions
    .map((s) => ({ start: minutesSinceMidnight(s.startsAt), end: minutesSinceMidnight(s.startsAt) + s.durationMinutes }))
    .sort((a, b) => a.start - b.start);
  const gaps: Gap[] = [];
  for (const slot of [...hours].sort((a, b) => a.start - b.start)) {
    let cursor = Math.max(slot.start, from);
    for (const b of busy) {
      if (b.end <= cursor || b.start >= slot.end) continue;
      if (b.start - cursor >= minLength) gaps.push({ start: cursor, end: b.start });
      cursor = Math.max(cursor, b.end);
    }
    if (slot.end - cursor >= minLength) gaps.push({ start: cursor, end: slot.end });
  }
  return gaps;
}

/** "09:05": the same way session times are shown */
export const clockTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * "Next up · Priya at 11:15, in 25 minutes", "…in 1 hour 10 minutes", or once it has started,
 * "Now · Priya, until 12:05". Uses the first name only: Today is often glanced at in company.
 */
export function describeNextUp(clientName: string, startsAt: string, durationMinutes: number, nowMinutes: number) {
  const firstName = clientName.split(" ")[0] || "A client";
  const start = minutesSinceMidnight(startsAt);
  const away = start - nowMinutes;
  if (away <= 0) return `Now · ${firstName}, until ${clockTime(start + durationMinutes)}`;
  const hours = Math.floor(away / 60);
  const minutes = away % 60;
  const when =
    hours === 0
      ? plural(minutes, "minute")
      : minutes === 0
        ? plural(hours, "hour")
        : `${plural(hours, "hour")} ${plural(minutes, "minute")}`;
  return `Next up · ${firstName} at ${startsAt}, in ${when}`;
}
