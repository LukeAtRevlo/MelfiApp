// Which booked sessions a change of hours would leave outside the therapist's working hours, so the
// app can say so before saving ("2 booked sessions fall outside your new hours").

import { hoursForDate, type TimeSlot, type WeeklySchedule } from "@/data/schedule";
import type { Session } from "@/data/sessions";
import { minutesSinceMidnight } from "@/lib/dates";

/** Inside one block of that day's hours, start to end */
const fits = (session: Session, slots: readonly TimeSlot[]) => {
  const start = minutesSinceMidnight(session.startsAt);
  const end = start + session.durationMinutes;
  return slots.some((slot) => start >= slot.start && end <= slot.end);
};

/**
 * Upcoming sessions that fit the hours before the change but not after it, soonest first. Sessions
 * that were already outside the hours aren't news, so they're left out (Updates lists those).
 */
export function strandedSessions(
  sessions: readonly Session[],
  before: WeeklySchedule,
  after: WeeklySchedule,
): Session[] {
  return sessions
    .filter((s) => s.status === "upcoming")
    .filter((s) => fits(s, hoursForDate(before, s.date)) && !fits(s, hoursForDate(after, s.date)))
    .sort((a, b) => (a.date === b.date ? a.startsAt.localeCompare(b.startsAt) : a.date.localeCompare(b.date)));
}

/** "2 booked sessions fall outside your new hours" */
export function describeStranded(count: number) {
  return count === 1 ? "1 booked session falls outside your new hours" : `${count} booked sessions fall outside your new hours`;
}
