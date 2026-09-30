// Weekly insights for the Today screen.
// Privacy: insights are written from schedule totals only (session counts per day).
// Never pass client names or any client details in here. See DESIGN.md section 8.

import { toDateKey } from "@/lib/dates";

export type Insight = {
  label: string;
  message: string;
  /** The key fact within `message`, shown in yellow Lora italic */
  highlight?: string;
  action?: { label: string; date: string };
};

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const weekday = (day: Date) => day.toLocaleDateString("en-GB", { weekday: "long" });

/**
 * @param days Monday to Sunday
 * @param sessionCounts Number of sessions per "YYYY-MM-DD"
 * @param capacity Sessions a day that feels right
 */
export function getWeekInsight(days: Date[], sessionCounts: Record<string, number>, capacity: number): Insight {
  const counts = days.map((day) => ({ day, count: sessionCounts[toDateKey(day)] ?? 0 }));
  const total = counts.reduce((sum, { count }) => sum + count, 0);
  const workingDays = counts.filter(({ count }) => count > 0).length;
  const busiest = counts.reduce((most, current) => (current.count > most.count ? current : most));
  const label = "Week look-ahead";

  if (total === 0) {
    return { label, message: "Nothing booked this week. A good moment to rest, or to open a few times." };
  }

  if (busiest.count > capacity) {
    const name = weekday(busiest.day);
    const extra = busiest.count - capacity;
    const sessions = plural(busiest.count, "session");
    // Suggest the lightest other weekday; weekends are left alone
    const lighter = counts
      .slice(0, 5)
      .filter(({ day, count }) => day !== busiest.day && count < capacity)
      .reduce<(typeof counts)[number] | undefined>((light, c) => (!light || c.count < light.count ? c : light), undefined);

    return {
      label,
      message:
        `${name} has ${sessions}, ${extra === 1 ? "one" : extra} more than your daily limit.` +
        (lighter ? ` Could one move to ${weekday(lighter.day)}, which has room?` : " Could one move to another day?"),
      highlight: sessions,
      action: { label: `Look at ${name}`, date: toDateKey(busiest.day) },
    };
  }

  if (busiest.count === capacity) {
    const name = weekday(busiest.day);
    const sessions = plural(busiest.count, "session");
    return {
      label,
      message: `${name} is your fullest day, with ${sessions}. Could you keep a little space around it?`,
      highlight: sessions,
      action: { label: `Look at ${name}`, date: toDateKey(busiest.day) },
    };
  }

  const sessions = plural(total, "session");
  return {
    label,
    message: `A steady week: ${sessions} across ${plural(workingDays, "day")}, with room to breathe.`,
    highlight: sessions,
  };
}
