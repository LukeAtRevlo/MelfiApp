// The app's view of a client, built from the backend's record.
// Privacy: client details must never be saved on the phone or sent to an AI model. See DESIGN.md section 8.

import type { ApiClientRecord } from "@/api/clients";
import type { Session } from "@/data/sessions";
import { minutesSinceMidnight } from "@/lib/dates";

export type Client = {
  id: string;
  firstName: string;
  lastName: string;
  /** "First Last", as shown everywhere */
  name: string;
  email: string;
  phone?: string;
};

export const clientFromApi = (record: ApiClientRecord): Client => ({
  id: record.id,
  firstName: record.firstName,
  lastName: record.lastName,
  name: `${record.firstName} ${record.lastName}`.trim(),
  email: record.email,
  phone: record.phone ?? undefined,
});

export function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** The client's soonest session that hasn't happened yet. */
export function nextSessionFor(client: Client, sessions: Session[]) {
  return sessions
    .filter((s) => s.clientId === client.id && s.status === "upcoming")
    .sort((a, b) => a.date.localeCompare(b.date) || minutesSinceMidnight(a.startsAt) - minutesSinceMidnight(b.startsAt))[0];
}
