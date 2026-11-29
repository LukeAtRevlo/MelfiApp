import { useCallback, useMemo } from "react";

import { countByDate } from "@/data/sessions";
import { addDays, describeDay, toDateKey } from "@/lib/dates";
import { usePersistedState } from "@/lib/storage";
import { useSchedule } from "@/state/schedule";
import { useSessions } from "@/state/sessions";
import { useSubscription } from "@/state/subscription";

/** How far ahead to look for days booked past the daily limit */
const LOOK_AHEAD_DAYS = 14;
const DAY_MS = 86_400_000;

export type NotificationKind = "payment" | "trial" | "ending" | "over-limit";

export type AppNotification = {
  /** Stable, so a notification stays read: e.g. "over-limit:2026-10-15:5" */
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  /** For "over-limit": the day to open */
  date?: string;
};

const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/**
 * Things worth knowing, worked out on the phone from the subscription and the diary. Nothing here
 * names a client. Clients booking or cancelling through a link will join this once the backend can
 * tell the app about them.
 */
export function useNotifications() {
  const { details } = useSubscription();
  const { schedule } = useSchedule();
  const { upcomingSessions } = useSessions();
  const [seen, setSeen] = usePersistedState("melfi:notifications-seen", [] as string[]);

  const notifications = useMemo(() => {
    const now = new Date();
    const items: AppNotification[] = [];

    if (details?.billingIssue) {
      items.push({
        id: "payment",
        kind: "payment",
        title: "There's a problem with your payment",
        body: "Your access carries on for now. Could you update your payment details when you have a moment?",
      });
    }
    if (details?.expiresAt) {
      const daysLeft = (new Date(details.expiresAt).getTime() - now.getTime()) / DAY_MS;
      if (details.isTrial && daysLeft >= 0 && daysLeft <= 3) {
        items.push({
          id: `trial:${details.expiresAt}`,
          kind: "trial",
          title: "Your free trial ends soon",
          body: `It ends on ${longDate(details.expiresAt)}.${details.willRenew ? " Your subscription starts then." : ""}`,
        });
      } else if (!details.isTrial && !details.willRenew && daysLeft >= 0 && daysLeft <= 7) {
        items.push({
          id: `ending:${details.expiresAt}`,
          kind: "ending",
          title: "Your subscription is ending",
          body: `You can use melfi until ${longDate(details.expiresAt)}.`,
        });
      }
    }

    const today = toDateKey(now);
    const until = toDateKey(addDays(now, LOOK_AHEAD_DAYS));
    const counts = countByDate(upcomingSessions.filter((s) => s.date >= today && s.date <= until));
    for (const [date, count] of Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))) {
      // No limit, nothing to flag
      if (schedule.dailyCapacity === null || count <= schedule.dailyCapacity) continue;
      items.push({
        id: `over-limit:${date}:${count}`,
        kind: "over-limit",
        date,
        title: `${describeDay(date)} is busier than usual`,
        body: `${count} sessions, above your limit of ${schedule.dailyCapacity}. Could one move to a quieter day?`,
      });
    }
    return items;
  }, [details, schedule.dailyCapacity, upcomingSessions]);

  const unseenCount = notifications.filter((n) => !seen.includes(n.id)).length;

  /** Marks everything showing as read; forgets ones that have gone, so the list stays small */
  const markAllSeen = useCallback(() => {
    const ids = notifications.map((n) => n.id);
    setSeen((previous) => (ids.every((id) => previous.includes(id)) && previous.length === ids.length ? previous : ids));
  }, [notifications, setSeen]);

  return { notifications, unseenCount, isUnseen: (id: string) => !seen.includes(id), markAllSeen };
}
