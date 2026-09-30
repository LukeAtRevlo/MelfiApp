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
  clientName: string;
  /** Local date, "YYYY-MM-DD" */
  date: string;
  /** Start time, 24-hour "HH:mm" */
  startsAt: string;
  durationMinutes: number;
  location: SessionLocation;
  status: SessionStatus;
};

const SESSION_LENGTH = 50;

/** Sessions a day that feels right. Placeholder until it comes from the therapist's settings. */
export const DAILY_CAPACITY = 4;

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
  const today = toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  return sampleWeek.flatMap((bookings, dayIndex) => {
    const dateKey = toDateKey(addDays(monday, dayIndex));

    return bookings.map(([clientName, startsAt, where]) => {
      const endsAt = minutesSinceMidnight(startsAt) + SESSION_LENGTH;
      const hasEnded =
        dateKey < today || (dateKey === today && endsAt <= nowMinutes);

      return {
        id: `${dateKey}-${startsAt}`,
        clientName,
        date: dateKey,
        startsAt,
        durationMinutes: SESSION_LENGTH,
        location: toLocation(where),
        status: hasEnded ? "completed" : "upcoming",
      };
    });
  });
}

export function sortByStartTime(sessions: Session[]) {
  return [...sessions].sort(
    (a, b) =>
      minutesSinceMidnight(a.startsAt) - minutesSinceMidnight(b.startsAt),
  );
}

export function describeLocation(location: SessionLocation) {
  return location.kind === "remote" ? "Remote" : location.place;
}
