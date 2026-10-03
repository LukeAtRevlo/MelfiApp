// The therapist's working week: hours per weekday, a daily session limit and a buffer between sessions,
// plus one-off changes for specific dates that leave the usual week alone.
// Also the booking rules clients see: the kinds of session offered and how late they can cancel.
// Times are minutes since midnight, which keeps comparisons and arithmetic simple.

import { formatDuration, formatTime, fromDateKey } from "@/lib/dates";

export type TimeSlot = { start: number; end: number };

export type SessionType = { id: string; name: string; minutes: number };

/** Where sessions happen: a room or practice, or a video call */
export type Place = { id: string; name: string; kind: "in-person" | "remote" };

export type WeeklySchedule = {
  /** Monday (0) to Sunday (6); an empty list is a day off */
  days: TimeSlot[][];
  /** One-off changes by date ("YYYY-MM-DD"), used instead of that weekday's usual hours; [] is a day off */
  overrides: Record<string, TimeSlot[]>;
  dailyCapacity: number;
  bufferMinutes: number;
  /** What clients can book. The first is the usual session, used to plan how many fit in a day. */
  sessionTypes: SessionType[];
  /** Where sessions can happen */
  places: Place[];
  /** Clients can cancel or move a session themselves until this many hours before it; 0 is any time */
  cancellationHours: number;
};

export const WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Earliest start and latest finish offered when picking times */
export const DAY_START = 6 * 60;
export const DAY_END = 22 * 60;
export const TIME_STEP = 15;

export const CAPACITY_RANGE = { min: 1, max: 12 };
export const BUFFER_OPTIONS = [0, 10, 15, 20, 30];
export const SESSION_LENGTH_OPTIONS = [30, 45, 50, 60, 75, 90, 120];
export const CANCELLATION_OPTIONS = [0, 12, 24, 48, 72];

const hours = (from: number, to: number): TimeSlot => ({ start: from * 60, end: to * 60 });

export const DEFAULT_DAY: TimeSlot[] = [hours(9, 12), hours(13, 17)];

export const defaultSchedule: WeeklySchedule = {
  days: [DEFAULT_DAY, DEFAULT_DAY, DEFAULT_DAY, DEFAULT_DAY, [hours(9, 13)], [], []],
  overrides: {},
  dailyCapacity: 4,
  bufferMinutes: 15,
  sessionTypes: [{ id: "session", name: "Session", minutes: 50 }],
  places: [
    { id: "practice", name: "Your practice", kind: "in-person" },
    { id: "video", name: "Video call", kind: "remote" },
  ],
  cancellationHours: 24,
};

const weekdays = (slots: TimeSlot[]): TimeSlot[][] => [slots, slots, slots, slots, slots, [], []];

/** Starting points offered during sign-up; each day can be fine-tuned later */
export const HOURS_PRESETS = [
  { id: "lunch", title: "Weekdays, with a lunch break", caption: "Monday to Friday, 09:00–12:00 and 13:00–17:00", days: weekdays(DEFAULT_DAY) },
  { id: "nine-five", title: "Weekdays, 9 to 5", caption: "Monday to Friday, 09:00–17:00", days: weekdays([hours(9, 17)]) },
  { id: "mornings", title: "Mornings", caption: "Monday to Friday, 09:00–13:00", days: weekdays([hours(9, 13)]) },
  { id: "later", title: "I'll set this later", caption: "Start with the usual week and change it in Schedule", days: defaultSchedule.days },
] as const;

/** Every pickable time between DAY_START and DAY_END */
export const TIME_OPTIONS = Array.from(
  { length: (DAY_END - DAY_START) / TIME_STEP + 1 },
  (_, i) => DAY_START + i * TIME_STEP,
);

/** Length of the usual session, which daily planning is based on */
export const usualSessionLength = (schedule: WeeklySchedule) => schedule.sessionTypes[0]?.minutes ?? 50;

/** "Session, 50 min · First consultation, 1h" */
export const describeSessionTypes = (types: SessionType[]) =>
  types.map((type) => `${type.name}, ${formatDuration(type.minutes)}`).join(" · ");

/** "Up to 24 hours before" */
export const describeCancellation = (hours: number) =>
  hours === 0 ? "Any time before the session" : `Up to ${hours} hours before`;

type Listed = "sessionTypes" | "places";

/** Add a session type or place, or replace the one with the same id. */
export function withListItem<K extends Listed>(
  schedule: WeeklySchedule,
  list: K,
  item: WeeklySchedule[K][number],
): WeeklySchedule {
  const items = schedule[list] as WeeklySchedule[K][number][];
  const exists = items.some((i) => i.id === item.id);
  return { ...schedule, [list]: exists ? items.map((i) => (i.id === item.id ? item : i)) : [...items, item] };
}

/** Remove a session type or place, always keeping at least one. */
export function withoutListItem(schedule: WeeklySchedule, list: Listed, id: string): WeeklySchedule {
  const items = schedule[list] as { id: string }[];
  if (items.length <= 1) return schedule;
  return { ...schedule, [list]: items.filter((i) => i.id !== id) };
}

/** Make a session type the usual one by moving it to the top. */
export function withUsualSessionType(schedule: WeeklySchedule, id: string): WeeklySchedule {
  const type = schedule.sessionTypes.find((t) => t.id === id);
  if (!type) return schedule;
  return { ...schedule, sessionTypes: [type, ...schedule.sessionTypes.filter((t) => t.id !== id)] };
}

/** "Your practice · Video call" */
export const describePlaces = (places: Place[]) => places.map((place) => place.name).join(" · ");

export function totalMinutes(slots: TimeSlot[]) {
  return slots.reduce((sum, slot) => sum + slot.end - slot.start, 0);
}

/** How many sessions of `sessionLength` fit in the slots, with `buffer` minutes between them. */
export function sessionsThatFit(slots: TimeSlot[], sessionLength: number, buffer: number) {
  return slots.reduce(
    (sum, slot) => sum + Math.floor((slot.end - slot.start + buffer) / (sessionLength + buffer)),
    0,
  );
}

/** A sensible next slot after the existing ones, or undefined if the day is full. */
export function nextSlot(slots: TimeSlot[]): TimeSlot | undefined {
  if (slots.length === 0) return hours(9, 17);
  const start = slots[slots.length - 1].end + 60;
  return start + 60 <= DAY_END ? { start, end: start + 60 } : undefined;
}

/** "09:00–12:00, 13:00–17:00" */
export const describeHours = (slots: TimeSlot[]) =>
  slots.map((slot) => `${formatTime(slot.start)}–${formatTime(slot.end)}`).join(", ");

/** Monday (0) to Sunday (6) for a "YYYY-MM-DD" date */
export const weekdayIndex = (dateKey: string) => (fromDateKey(dateKey).getDay() + 6) % 7;

/** The hours that apply on a date: its one-off change if there is one, otherwise the usual weekday. */
export function hoursForDate(schedule: WeeklySchedule, dateKey: string) {
  return schedule.overrides[dateKey] ?? schedule.days[weekdayIndex(dateKey)];
}

export const isChanged = (schedule: WeeklySchedule, dateKey: string) => dateKey in schedule.overrides;

const sameSlots = (a: TimeSlot[], b: TimeSlot[]) =>
  a.length === b.length && a.every((slot, i) => slot.start === b[i].start && slot.end === b[i].end);

/** Set a weekday's usual hours. */
export function withDaySlots(schedule: WeeklySchedule, day: number, slots: TimeSlot[]): WeeklySchedule {
  return { ...schedule, days: schedule.days.map((d, i) => (i === day ? slots : d)) };
}

/** Set one date's hours. Matching the usual weekday again removes the change, so nothing lingers. */
export function withDateSlots(schedule: WeeklySchedule, dateKey: string, slots: TimeSlot[]): WeeklySchedule {
  const overrides = { ...schedule.overrides };
  if (sameSlots(slots, schedule.days[weekdayIndex(dateKey)])) delete overrides[dateKey];
  else overrides[dateKey] = slots;
  return { ...schedule, overrides };
}

/** Put a date back to its usual weekday hours. */
export function withoutChange(schedule: WeeklySchedule, dateKey: string): WeeklySchedule {
  const overrides = { ...schedule.overrides };
  delete overrides[dateKey];
  return { ...schedule, overrides };
}
