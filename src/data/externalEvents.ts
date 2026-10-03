// Placeholder events from the therapist's other calendars, until real sync exists.
// These are the therapist's own events, not client data.

import { addDays, startOfWeek, toDateKey } from "@/lib/dates";
import type { CalendarProvider } from "@/state/calendars";

export type ExternalEvent = {
  id: string;
  title: string;
  /** Local date, "YYYY-MM-DD" */
  date: string;
  /** 24-hour "HH:mm" */
  startsAt: string;
  endsAt: string;
  provider: CalendarProvider;
};

/** Day of the week (Monday 0), start, end, title, calendar */
type SampleEvent = [day: number, startsAt: string, endsAt: string, title: string, provider: CalendarProvider];

const sampleEvents: SampleEvent[] = [
  [0, "08:15", "08:45", "School run", "google"],
  [2, "16:00", "16:45", "Dentist", "google"],
  [3, "12:30", "13:15", "Supervision", "outlook"],
  [4, "14:00", "15:30", "CPD webinar", "outlook"],
];

/** Events this week from the calendars that are connected. */
export function getExternalEventsForWeek(date: Date, connected: CalendarProvider[]): ExternalEvent[] {
  const monday = startOfWeek(date);

  return sampleEvents
    .filter(([, , , , provider]) => connected.includes(provider))
    .map(([day, startsAt, endsAt, title, provider]) => {
      const dateKey = toDateKey(addDays(monday, day));
      return { id: `${provider}-${dateKey}-${startsAt}`, title, date: dateKey, startsAt, endsAt, provider };
    });
}
