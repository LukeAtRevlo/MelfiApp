// Placeholder data until sessions come from the real diary.
// Generated around the current week so the Today screen always has something to show.
// Sessions that have already ended are marked completed, so past days and earlier
// sessions today show as done.

import {
  addDays,
  minutesSinceMidnight,
  startOfWeek,
  toDateKey,
} from "@/lib/dates";

export type SessionLocation =
  { kind: "remote" } | { kind: "in-person"; place: string };

export type SessionStatus = "upcoming" | "completed";

export type Session = {
  id: string;
  /** Set for sessions booked in the app; the sample sessions only have a name */
  clientId?: string;
  clientName: string;
  /** Local date, "YYYY-MM-DD" */
  date: string;
  /** Start time, 24-hour "HH:mm" */
  startsAt: string;
  durationMinutes: number;
  location: SessionLocation;
  status: SessionStatus;
  /** The session type booked, for sessions booked in the app */
  sessionTypeId?: string;
};

/** Completed once it has ended, otherwise upcoming. */
export function statusAt(date: string, startsAt: string, durationMinutes: number, now = new Date()): SessionStatus {
  const today = toDateKey(now);
  const endsAt = minutesSinceMidnight(startsAt) + durationMinutes;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return date < today || (date === today && endsAt <= nowMinutes) ? "completed" : "upcoming";
}

/** Length of the sample sessions in minutes. Real sessions will take theirs from the session type booked. */
export const SESSION_LENGTH = 50;

/** Client, start time, and a place name or "remote" */
type Booking = [clientName: string, startsAt: string, where: string];

/** Sample bookings for Monday (0) to Sunday (6). Weekends are kept clear. */
const sampleWeek: Booking[][] = [
  [
    ["Amelia Hart", "09:00", "Harley Street, Room 2"],
    ["Noah Clarke", "11:00", "remote"],
    ["Isla Morgan", "15:00", "Harley Street, Room 2"],
  ],
  [
    ["Oliver Bennett", "10:00", "Clapham studio"],
    ["Freya Walsh", "13:00", "remote"],
  ],
  [
    ["Carmen Ciutuza", "09:30", "remote"],
    ["Luke Padula", "12:00", "Harley Street, Room 2"],
    ["James Smith", "21:00", "remote"],
  ],
  [
    ["Sophie Turner", "09:30", "Clapham studio"],
    ["Harry Evans", "11:30", "remote"],
    ["Grace Hughes", "14:00", "Clapham studio"],
    ["Jack Wilson", "16:00", "remote"],
    ["Ella Brooks", "17:30", "remote"],
  ],
  [["Mia Roberts", "10:00", "Harley Street, Room 2"]],
  [],
  [],
];

const toLocation = (where: string): SessionLocation =>
  where === "remote" ? { kind: "remote" } : { kind: "in-person", place: where };

export function getSessionsForWeek(date: Date, now = new Date()): Session[] {
  const monday = startOfWeek(date);

  return sampleWeek.flatMap((bookings, dayIndex) => {
    const dateKey = toDateKey(addDays(monday, dayIndex));

    return bookings.map(([clientName, startsAt, where]) => ({
      id: `${dateKey}-${startsAt}`,
      clientName,
      date: dateKey,
      startsAt,
      durationMinutes: SESSION_LENGTH,
      location: toLocation(where),
      status: statusAt(dateKey, startsAt, SESSION_LENGTH, now),
    }));
  });
}

export function sortByStartTime(sessions: Session[]) {
  return [...sessions].sort(
    (a, b) =>
      minutesSinceMidnight(a.startsAt) - minutesSinceMidnight(b.startsAt),
  );
}

/** Number of sessions per "YYYY-MM-DD" */
export function countByDate(sessions: Session[]) {
  const counts: Record<string, number> = {};
  for (const session of sessions) counts[session.date] = (counts[session.date] ?? 0) + 1;
  return counts;
}

export function describeLocation(location: SessionLocation) {
  return location.kind === "remote" ? "Remote" : location.place;
}
