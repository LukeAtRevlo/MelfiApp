// Small, testable pieces of the Insights tab: which dates a period covers, and one "Needs you" list
// built from the server's items and the phone's own (subscription and busy days).
// Privacy: needs-you items carry client ids only; names are looked up on screen from the in-memory list.

import type { ApiNeedsYouItem } from "@/api/insights";
import { addDays, fromDateKey, startOfWeek, toDateKey } from "@/lib/dates";
import type { AppNotification } from "@/state/notifications";

export type InsightPeriod = "week" | "month";

export type PeriodRange = {
  /** Both included, "YYYY-MM-DD" */
  from: string;
  to: string;
  /** "This week · 24–30 November", "This month · November" */
  label: string;
};

const dayMonth = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long" });

/** This week (Monday to Sunday) or this calendar month, around `now` */
export function periodRange(period: InsightPeriod, now = new Date()): PeriodRange {
  if (period === "month") {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return {
      from: toDateKey(first),
      to: toDateKey(last),
      label: `This month · ${first.toLocaleDateString("en-GB", { month: "long" })}`,
    };
  }
  const monday = startOfWeek(now);
  const sunday = addDays(monday, 6);
  const sameMonth = monday.getMonth() === sunday.getMonth();
  return {
    from: toDateKey(monday),
    to: toDateKey(sunday),
    label: `This week · ${sameMonth ? monday.getDate() : dayMonth(monday)}–${dayMonth(sunday)}`,
  };
}

/** One row in "Needs you", whichever side noticed it */
export type NeedsYouEntry =
  | { source: "server"; key: string; item: ApiNeedsYouItem }
  | { source: "phone"; key: string; notification: AppNotification };

/**
 * The server's items (sessions on a day off or outside hours) first, soonest first, then the phone's
 * (payment, trial, busy days) in their own order. Items already dismissed are left out.
 */
export function mergeNeedsYou(
  server: readonly ApiNeedsYouItem[],
  phone: readonly AppNotification[],
  dismissed: ReadonlySet<string> = new Set(),
): NeedsYouEntry[] {
  const fromServer: NeedsYouEntry[] = [...server]
    .filter((item) => !dismissed.has(item.id))
    .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime))
    .map((item) => ({ source: "server", key: `server:${item.id}`, item }));
  const fromPhone: NeedsYouEntry[] = phone.map((notification) => ({
    source: "phone",
    key: `phone:${notification.id}`,
    notification,
  }));
  return [...fromServer, ...fromPhone];
}

/** A few words for each kind of item, with no client names: Today is often glanced at in company */
const shortWords = (entry: NeedsYouEntry): string => {
  if (entry.source === "server") {
    return entry.item.type === "DAY_OFF" ? "a session on your day off" : "a session outside your hours";
  }
  switch (entry.notification.kind) {
    case "payment":
      return "a payment problem";
    case "trial":
      return "your trial ends soon";
    case "ending":
      return "your subscription is ending";
    case "over-limit":
      return "a day over your limit";
  }
};

/**
 * For Today's "2 things need you" card: "A session on your day off and your trial ends soon".
 * Kinds that repeat are said once; past two it ends "…, a payment problem and 2 more".
 */
export function describeNeedsYou(entries: readonly NeedsYouEntry[]) {
  const words = [...new Set(entries.map(shortWords))];
  const [first, second] = words;
  const more = words.length - 2;
  const sentence = !second ? first : more > 0 ? `${first}, ${second} and ${more} more` : `${first} and ${second}`;
  return sentence ? sentence.charAt(0).toUpperCase() + sentence.slice(1) : "";
}

/** A day over the daily limit, for Insights' "Busy days ahead" */
export type BusyDay = { date: string; count: number };

/**
 * Days from today to `lookAheadDays` ahead with more sessions than the daily limit, soonest first.
 * None without a limit. Counts the sessions given (the app's upcoming ones, cancelled left out).
 */
export function busyDaysAhead(
  sessions: readonly { date: string }[],
  limit: number | null,
  today: string,
  lookAheadDays = 14,
): BusyDay[] {
  if (limit === null) return [];
  const until = toDateKey(addDays(fromDateKey(today), lookAheadDays));
  const counts = new Map<string, number>();
  for (const s of sessions) {
    if (s.date >= today && s.date <= until) counts.set(s.date, (counts.get(s.date) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, count]) => count > limit)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));
}

/** "13", "2.5": whole hours without a ".0" */
export const hoursNumber = (hours: number) => (Number.isInteger(hours) ? String(hours) : hours.toFixed(1));
