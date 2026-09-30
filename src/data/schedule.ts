// The therapist's working week: hours per weekday, a daily session limit and a buffer between sessions.
// Times are minutes since midnight, which keeps comparisons and arithmetic simple.

export type TimeSlot = { start: number; end: number };

export type WeeklySchedule = {
  /** Monday (0) to Sunday (6); an empty list is a day off */
  days: TimeSlot[][];
  dailyCapacity: number;
  bufferMinutes: number;
};

export const WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Earliest start and latest finish offered when picking times */
export const DAY_START = 6 * 60;
export const DAY_END = 22 * 60;
export const TIME_STEP = 15;

export const CAPACITY_RANGE = { min: 1, max: 12 };
export const BUFFER_OPTIONS = [0, 10, 15, 20, 30];

const hours = (from: number, to: number): TimeSlot => ({ start: from * 60, end: to * 60 });

export const DEFAULT_DAY: TimeSlot[] = [hours(9, 12), hours(13, 17)];

export const defaultSchedule: WeeklySchedule = {
  days: [DEFAULT_DAY, DEFAULT_DAY, DEFAULT_DAY, DEFAULT_DAY, [hours(9, 13)], [], []],
  dailyCapacity: 4,
  bufferMinutes: 15,
};

/** Every pickable time between DAY_START and DAY_END */
export const TIME_OPTIONS = Array.from(
  { length: (DAY_END - DAY_START) / TIME_STEP + 1 },
  (_, i) => DAY_START + i * TIME_STEP,
);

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
