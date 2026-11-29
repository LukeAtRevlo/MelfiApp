// A client's previous sessions, for their page: newest first, including the ones that didn't happen.

import type { ApiSession } from "@/api/sessions";
import type { Place } from "@/data/schedule";
import { formatTime, toDateKey } from "@/lib/dates";

export type PastSessionOutcome = "attended" | "cancelled" | "no-show";

export type PastSession = {
  id: string;
  /** Local date, "YYYY-MM-DD" */
  date: string;
  /** Local start, "HH:mm" */
  startsAt: string;
  durationMinutes: number;
  /** The place's name, "Online", or "A removed place" */
  where: string;
  outcome: PastSessionOutcome;
  /** Kept so the next page can start after it */
  startDateTime: string;
};

/** How many each page loads; the sheet shows the first few of the first page */
export const HISTORY_PAGE_SIZE = 20;

/** A past session as the client page shows it. A booked one that's in the past counts as attended. */
export function pastSessionFromApi(session: ApiSession, place: Place | undefined): PastSession {
  const start = new Date(session.startDateTime);
  const end = new Date(session.endDateTime);
  return {
    id: session.id,
    date: toDateKey(start),
    startsAt: formatTime(start.getHours() * 60 + start.getMinutes()),
    durationMinutes: Math.round((end.getTime() - start.getTime()) / 60_000),
    where: place?.kind === "remote" ? "Online" : (place?.name ?? "A removed place"),
    outcome: session.status === "CANCELLED" ? "cancelled" : session.status === "NO_SHOW" ? "no-show" : "attended",
    startDateTime: session.startDateTime,
  };
}

/** "Tue 18 Nov", or "Tue 18 Nov 2025" when it wasn't this year */
export function describePastDate(dateKey: string, now = new Date()) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const day = new Date(y, m - 1, d);
  const short = day.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  // The year added by hand: with it, the formatter also adds a comma ("Tue, 18 Nov 2025")
  return y === now.getFullYear() ? short : `${short} ${y}`;
}

/** The words for a session that didn't happen; attended ones need none */
export const OUTCOME_LABEL: Record<Exclude<PastSessionOutcome, "attended">, string> = {
  cancelled: "Cancelled",
  "no-show": "Did not attend",
};
