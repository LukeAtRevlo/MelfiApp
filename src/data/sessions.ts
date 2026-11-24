// Sessions in the diary, as the app shows them. They come from the backend's /sessions
// (see state/sessions.tsx). A booked session that has ended counts as completed.

import { minutesSinceMidnight, toDateKey } from "@/lib/dates";

export type SessionLocation =
  { kind: "remote" } | { kind: "in-person"; place: string };

/** "no-show" is a session the client didn't attend. Cancelled sessions aren't shown at all */
export type SessionStatus = "upcoming" | "completed" | "no-show";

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
  /** The place's id, for moving it or offering it again */
  placeId: string;
  /** The kind of session it was booked as, if any */
  sessionTypeId?: string;
  /** When the client's reminder email went out (UTC), if it has */
  reminderSentAt?: string;
  /** When it will go out (UTC), if one will: 9am the day before, the therapist's time */
  reminderDueAt?: string;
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
