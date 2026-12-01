// Events from the therapist's other calendars (their own commitments, not client data).
// Nothing produces these yet: busy times from the phone's calendars, then Google and Outlook sync,
// will fill them in (APP-30, SH-28). The Today timeline already knows how to show them.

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
