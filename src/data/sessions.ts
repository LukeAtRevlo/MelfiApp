// Sessions in the diary. Until the backend has /sessions, they're booked and kept on the phone
// (see state/sessions.tsx). Sessions that have already ended are marked completed.

import { minutesSinceMidnight, toDateKey } from "@/lib/dates";

export type SessionLocation =
  { kind: "remote" } | { kind: "in-person"; place: string };

export type SessionStatus = "upcoming" | "completed";

export type Session = {
  id: string;
  clientId: string;
  /** Looked up from the client list when shown; never stored on the phone */
  clientName: string;
  /** Local date, "YYYY-MM-DD" */
  date: string;
  /** Start time, 24-hour "HH:mm" */
  startsAt: string;
  durationMinutes: number;
  location: SessionLocation;
  status: SessionStatus;
  /** The session type booked */
  sessionTypeId?: string;
};

/** Completed once it has ended, otherwise upcoming. */
export function statusAt(date: string, startsAt: string, durationMinutes: number, now = new Date()): SessionStatus {
  const today = toDateKey(now);
  const endsAt = minutesSinceMidnight(startsAt) + durationMinutes;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return date < today || (date === today && endsAt <= nowMinutes) ? "completed" : "upcoming";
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
