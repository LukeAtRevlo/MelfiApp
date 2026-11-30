// The Updates list (APP-27) and Today's updates card (APP-26), as small testable pieces.
// One list from three places: the server's "needs you" (sessions on a day off or outside hours), the
// phone's own (payment, trial, busy days) and the server's recent news (bookings through a link, links
// that ended unused). Privacy: entries carry client ids only; names are looked up on screen.

import type { ApiNeedsYouItem, ApiRecentItem } from "@/api/insights";
import type { ApiUpdates } from "@/api/updates";
import { toDateKey } from "@/lib/dates";
import type { AppNotification } from "@/state/notifications";

export type UpdateEntry =
  | { key: string; needsYou: true; source: "server"; item: ApiNeedsYouItem }
  | { key: string; needsYou: true; source: "phone"; notification: AppNotification }
  | { key: string; needsYou: false; source: "recent"; item: ApiRecentItem };

export type UpdateFilter = "all" | "needs-you" | "bookings" | "links";

export type UpdateSection = { label: string; entries: UpdateEntry[] };

/**
 * Everything, in order: what needs you first (the server's soonest first, then the phone's), then
 * what happened, newest first. Dismissed items and reminders (routine, not news) are left out.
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
  const fromPhone: UpdateEntry[] = phone.map((notification) => ({
    key: `phone:${notification.id}`,
    needsYou: true,
    source: "phone",
    notification,
  }));
  const recent: UpdateEntry[] = [...(server?.recent ?? [])]
    .filter((item) => item.type !== "REMINDER_SENT")
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((item) => ({
      key: `${item.type}:${item.sessionId ?? item.bookingLinkId ?? item.at}`,
      needsYou: false,
      source: "recent",
      item,
    }));
  return [...needs, ...fromPhone, ...recent];
}

export function filterUpdates(entries: readonly UpdateEntry[], filter: UpdateFilter): UpdateEntry[] {
  switch (filter) {
    case "all":
      return [...entries];
    case "needs-you":
      return entries.filter((e) => e.needsYou);
    case "bookings":
      return entries.filter((e) => e.source === "recent" && e.item.type === "BOOKED_VIA_LINK");
    case "links":
      return entries.filter((e) => e.source === "recent" && e.item.type === "LINK_ENDED_UNUSED");
  }
}

/** "Needs you", then the news by day: "Today", "Yesterday", "Earlier". Empty sections are left out */
export function groupUpdates(entries: readonly UpdateEntry[], now = new Date()): UpdateSection[] {
  const today = toDateKey(now);
  const yesterday = toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const sections: UpdateSection[] = [
    { label: "Needs you", entries: [] },
    { label: "Today", entries: [] },
    { label: "Yesterday", entries: [] },
    { label: "Earlier", entries: [] },
  ];
  for (const entry of entries) {
    if (entry.source !== "recent") {
      sections[0].entries.push(entry);
      continue;
    }
    const day = toDateKey(new Date(entry.item.at));
    sections[day === today ? 1 : day === yesterday ? 2 : 3].entries.push(entry);
  }
  return sections.filter((s) => s.entries.length > 0);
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
