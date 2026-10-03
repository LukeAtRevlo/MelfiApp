// Free times for booking: inside working hours, clear of sessions (with the buffer either side)
// and of busy times from other calendars, and not already past.
// Times are minutes since midnight.

import { hoursForDate, type WeeklySchedule } from "@/data/schedule";
import { minutesSinceMidnight, toDateKey } from "@/lib/dates";

/** Free times are offered on the hour and half hour */
export const OFFER_STEP = 30;

type Busy = { startsAt: string; durationMinutes?: number; endsAt?: string };

/**
 * Start times on `dateKey` where a session of `length` minutes fits.
 * @param busy Sessions and other calendars' events on that date
 */
export function freeStartTimes(
  schedule: WeeklySchedule,
  dateKey: string,
  length: number,
  busy: Busy[],
  now = new Date(),
): number[] {
  const today = toDateKey(now);
  if (dateKey < today) return [];
  const earliest = dateKey === today ? now.getHours() * 60 + now.getMinutes() : 0;
  const buffer = schedule.bufferMinutes;

  const taken = busy.map((b) => {
    const start = minutesSinceMidnight(b.startsAt);
    const end = b.endsAt ? minutesSinceMidnight(b.endsAt) : start + (b.durationMinutes ?? 0);
    return { start, end };
  });

  const times: number[] = [];
  for (const slot of hoursForDate(schedule, dateKey)) {
    const first = Math.ceil(slot.start / OFFER_STEP) * OFFER_STEP;
    for (let start = first; start + length <= slot.end; start += OFFER_STEP) {
      if (start < earliest) continue;
      const end = start + length;
      // Keep the buffer clear on both sides of every other booking
      if (taken.some((t) => start < t.end + buffer && end + buffer > t.start)) continue;
      times.push(start);
    }
  }
  return times;
}
