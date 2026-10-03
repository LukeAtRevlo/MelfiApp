// Placeholder clients until they come from the real diary.
// Names match the sample sessions; phone numbers use Ofcom's reserved drama range (07700 900xxx).
// Privacy: client details must never be sent to an AI model. See DESIGN.md section 8.

import { minutesSinceMidnight } from "@/lib/dates";
import type { Session } from "@/data/sessions";

export type Client = {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** "YYYY-MM" the client first booked */
  since: string;
  sessionsSoFar: number;
};

type SampleClient = [name: string, since: string, sessionsSoFar: number];

const sampleClients: SampleClient[] = [
  ["Amelia Hart", "2025-11", 14],
  ["Noah Clarke", "2026-06", 6],
  ["Isla Morgan", "2024-09", 38],
  ["Oliver Bennett", "2026-02", 11],
  ["Freya Walsh", "2026-08", 3],
  ["Carmen Ciutuza", "2025-04", 22],
  ["Luke Padula", "2026-03", 12],
  ["James Smith", "2026-09", 1],
  ["Sophie Turner", "2025-01", 29],
  ["Harry Evans", "2026-05", 8],
  ["Grace Hughes", "2025-10", 17],
  ["Jack Wilson", "2026-07", 5],
  ["Ella Brooks", "2026-04", 9],
  ["Mia Roberts", "2025-06", 20],
  ["Ruby Patel", "2025-12", 10],
  ["Daniel Okafor", "2026-01", 7],
];

export const clients: Client[] = sampleClients.map(([name, since, sessionsSoFar], i) => ({
  id: String(i + 1),
  name,
  email: `${name.toLowerCase().replace(" ", ".")}@example.com`,
  phone: `07700 900${String(100 + i * 7).padStart(3, "0")}`,
  since,
  sessionsSoFar,
}));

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
    .filter((s) => s.clientName === client.name && s.status === "upcoming")
    .sort((a, b) => a.date.localeCompare(b.date) || minutesSinceMidnight(a.startsAt) - minutesSinceMidnight(b.startsAt))[0];
}
