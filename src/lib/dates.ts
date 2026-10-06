/** Local calendar date as "YYYY-MM-DD" (not toISOString, which shifts to UTC). */
export function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** "YYYY-MM-DD" back to a local Date at midnight. */
export function fromDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** "Today", "Tomorrow", or a short date like "Fri 2 Oct". */
export function describeDay(key: string, now = new Date()) {
  if (key === toDateKey(now)) return "Today";
  if (key === toDateKey(addDays(now, 1))) return "Tomorrow";
  return fromDateKey(key).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Monday of the week containing `date`, at midnight. */
export function startOfWeek(date: Date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (monday.getDay() + 6) % 7;
  return addDays(monday, -daysSinceMonday);
}

/** Monday to Sunday of the week containing `date`. */
export function weekDays(date: Date) {
  const monday = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Minutes since midnight to 24-hour "HH:mm". */
export function formatTime(minutes: number) {
  const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
  return `${hours}:${String(minutes % 60).padStart(2, "0")}`;
}

/** A length of time for people: "3h", "30 min", "7h 30m". */
export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

/** "HH:mm" to minutes since midnight, for sorting and comparing times. */
export function minutesSinceMidnight(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * How far a date is from today, in words: "Today", "Tomorrow", "Yesterday", "In 5 days", "3 days ago",
 * and in weeks from two weeks out ("In 3 weeks").
 */
export function relativeDay(key: string, now = new Date()) {
  const days = Math.round((fromDateKey(key).getTime() - fromDateKey(toDateKey(now)).getTime()) / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  const size = Math.abs(days);
  const amount = size < 14 ? `${size} days` : `${Math.round(size / 7)} weeks`;
  return days > 0 ? `In ${amount}` : `${amount} ago`;
}
