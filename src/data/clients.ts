// The app's view of a client, built from the backend's record.
// Privacy: client details must never be saved on the phone or sent to an AI model. See DESIGN.md section 8.

import type { ApiClientRecord, ApiClientWithNext } from "@/api/clients";
import type { Session } from "@/data/sessions";
import { formatTime, fromDateKey, minutesSinceMidnight, toDateKey } from "@/lib/dates";

/** When a session starts, in local time: enough to show and sort "Coming up" */
export type NextSessionTime = Pick<Session, "date" | "startsAt">;

export type Client = {
  id: string;
  firstName: string;
  lastName: string;
  /** "First Last", as shown everywhere */
  name: string;
  email: string;
  phone?: string;
  /**
   * Their next session as the server saw it when the list loaded, however far ahead. The diary's own
   * sessions are more up to date, so this only fills in for weeks the diary hasn't loaded
   */
  serverNext?: NextSessionTime;
};

export const clientFromApi = (record: ApiClientRecord | ApiClientWithNext): Client => {
  const next = "nextSession" in record ? record.nextSession : null;
  const start = next ? new Date(next.startDateTime) : undefined;
  return {
    id: record.id,
    firstName: record.firstName,
    lastName: record.lastName,
    name: `${record.firstName} ${record.lastName}`.trim(),
    email: record.email,
    phone: record.phone ?? undefined,
    ...(start && {
      serverNext: { date: toDateKey(start), startsAt: formatTime(start.getHours() * 60 + start.getMinutes()) },
    }),
  };
};

export function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/**
 * The client's soonest session that hasn't happened yet. The diary's loaded sessions come first (they
 * follow bookings and cancellations straight away). The server's answer is used only when its date is in
 * a week the diary hasn't loaded, e.g. a booking three months ahead.
 * @param isLoaded whether the diary has loaded the week containing this date
 */
export function nextSessionFor(
  client: Client,
  sessions: Session[],
  isLoaded: (dateKey: string) => boolean = () => true,
): NextSessionTime | undefined {
  const local = sessions
    .filter((s) => s.clientId === client.id && s.status === "upcoming")
    .sort((a, b) => a.date.localeCompare(b.date) || minutesSinceMidnight(a.startsAt) - minutesSinceMidnight(b.startsAt))[0];
  if (local) return local;
  const server = client.serverNext;
  return server && !isLoaded(server.date) ? server : undefined;
}

/** For callers holding a date key rather than a Date */
export const weekLoadedFor =
  (weekStatus: (date: Date) => string) =>
  (dateKey: string) =>
    weekStatus(fromDateKey(dateKey)) === "loaded";
