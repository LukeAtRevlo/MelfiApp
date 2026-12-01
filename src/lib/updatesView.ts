// The Updates list (APP-27) and Today's updates card (APP-26), as small testable pieces.
// "Needs you" is only for decisions: the server's sessions on a day off or outside hours, and the
// phone's payment and trial notices. Everything else is news under "Recently": a day going over the
// limit (once, no button: Insights owns busy days), bookings through a link, links that ended unused.
// Privacy: entries carry client ids only; names are looked up on screen.

import type { ApiNeedsYouItem, ApiRecentItem } from "@/api/insights";
import type { ApiUpdates } from "@/api/updates";
import type { AppNotification } from "@/state/notifications";

export type UpdateEntry =
  | { key: string; needsYou: true; source: "server"; item: ApiNeedsYouItem }
  | { key: string; needsYou: true; source: "phone"; notification: AppNotification }
  | { key: string; needsYou: false; source: "busy"; notification: AppNotification }
  | { key: string; needsYou: false; source: "recent"; item: ApiRecentItem };

export type UpdateSection = { label: string; entries: UpdateEntry[] };

/**
 * Everything, in order: what needs you (the server's soonest first, then the phone's), then the news:
 * days now over the limit (soonest first), then what happened, newest first. Dismissed items and
 * reminders (routine, not news) are left out.
 */
export function buildUpdates(
  server: ApiUpdates | undefined,
  phone: readonly AppNotification[],
  dismissed: ReadonlySet<string> = new Set(),
): UpdateEntry[] {
  const needs: UpdateEntry[] = [...(server?.needsYou ?? [])]
    .filter((item) => !dismissed.has(item.id))
    .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime))
    .map((item) => ({ key: `needs:${item.id}`, needsYou: true, source: "server", item }));
  const fromPhone: UpdateEntry[] = phone
    .filter((notification) => notification.kind !== "over-limit")
    .map((notification) => ({ key: `phone:${notification.id}`, needsYou: true, source: "phone", notification }));
  const busy: UpdateEntry[] = phone
    .filter((notification) => notification.kind === "over-limit")
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))
    .map((notification) => ({ key: `busy:${notification.id}`, needsYou: false, source: "busy", notification }));
  const recent: UpdateEntry[] = [...(server?.recent ?? [])]
    .filter((item) => item.type !== "REMINDER_SENT")
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((item) => ({
      key: `${item.type}:${item.sessionId ?? item.bookingLinkId ?? item.at}`,
      needsYou: false,
      source: "recent",
      item,
    }));
  return [...needs, ...fromPhone, ...busy, ...recent];
}

/** "Needs you", then "Recently". Empty sections are left out */
export function groupUpdates(entries: readonly UpdateEntry[]): UpdateSection[] {
  return [
    { label: "Needs you", entries: entries.filter((e) => e.needsYou) },
    { label: "Recently", entries: entries.filter((e) => !e.needsYou) },
  ].filter((s) => s.entries.length > 0);
}

/** For Today's card and the bell: how many haven't been seen, and how many need the therapist */
export function countUpdates(entries: readonly UpdateEntry[], seen: ReadonlySet<string>) {
  return {
    unread: entries.filter((e) => !seen.has(e.key)).length,
    needsYou: entries.filter((e) => e.needsYou).length,
  };
}

/** Today's card: "12 updates" and "2 need you". Null when there's nothing to show */
export function describeUpdatesCard({ unread, needsYou }: { unread: number; needsYou: number }) {
  if (unread === 0 && needsYou === 0) return null;
  return {
    title: unread === 0 ? "Nothing new" : unread === 1 ? "1 update" : `${unread} updates`,
    pill: needsYou === 0 ? null : needsYou === 1 ? "1 needs you" : `${needsYou} need you`,
  };
}
