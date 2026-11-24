// Between the backend's sessions (exact UTC times) and the app's (a local date, "HH:mm" and a length).

import type { ApiSession, NewSession } from "@/api/sessions";
import type { Place } from "@/data/schedule";
import { statusAt, type Session, type SessionLocation } from "@/data/sessions";
import { formatTime, fromDateKey, toDateKey } from "@/lib/dates";

/** The phone's time zone (IANA, e.g. "Europe/London"), so the backend splits days where the therapist does */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London";
  } catch {
    return "Europe/London";
  }
}

const locationOf = (place: Place | undefined): SessionLocation =>
  place?.kind === "remote" ? { kind: "remote" } : { kind: "in-person", place: place?.name ?? "A removed place" };

/**
 * The app's view of a session, in local time. Cancelled sessions return undefined: the diary leaves them out.
 * @param clientName looked up from the client list, which is only ever held in memory
 */
export function sessionFromApi(
  session: ApiSession,
  clientName: string,
  place: Place | undefined,
  now = new Date(),
): Session | undefined {
  if (session.status === "CANCELLED") return undefined;
  const start = new Date(session.startDateTime);
  const end = new Date(session.endDateTime);
  const date = toDateKey(start);
  const startsAt = formatTime(start.getHours() * 60 + start.getMinutes());
  const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60_000);

  return {
    id: session.id,
    clientId: session.clientId,
    clientName,
    date,
    startsAt,
    durationMinutes,
    placeId: session.locationId,
    sessionTypeId: session.sessionTypeId ?? undefined,
    reminderSentAt: session.reminderSentAt ?? undefined,
    reminderDueAt: session.reminderDueAt ?? undefined,
    location: locationOf(place),
    status:
      session.status === "NO_SHOW"
        ? "no-show"
        : session.status === "COMPLETED"
          ? "completed"
          : statusAt(date, startsAt, durationMinutes, now),
  };
}

/** A booking at a local date and time, as exact moments the backend can't misread */
export function newSessionToApi(input: {
  clientId: string;
  placeId: string;
  sessionTypeId?: string;
  date: string;
  startMinutes: number;
  durationMinutes: number;
}): NewSession {
  const day = fromDateKey(input.date);
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, input.startMinutes);
  const end = new Date(start.getTime() + input.durationMinutes * 60_000);
  return {
    clientId: input.clientId,
    locationId: input.placeId,
    ...(input.sessionTypeId && { sessionTypeId: input.sessionTypeId }),
    startDateTime: start.toISOString(),
    endDateTime: end.toISOString(),
  };
}
