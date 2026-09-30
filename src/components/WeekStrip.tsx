import { View } from "react-native";

import { DayPill } from "@/components/DayPill";
import { toDateKey } from "@/lib/dates";

type WeekStripProps = {
  /** Monday to Sunday */
  days: Date[];
  selectedDate: string;
  today: string;
  /** Number of sessions per "YYYY-MM-DD", shown as a small capacity bar under each day */
  sessionCounts: Record<string, number>;
  /** Daily session limit: one bar segment each */
  capacity: number;
  onSelect: (date: string) => void;
};

function describeCount(count: number, capacity: number) {
  if (count === 0) return "no sessions";
  const sessions = `${count} ${count === 1 ? "session" : "sessions"}`;
  if (count > capacity) return `${sessions}, ${count - capacity} over your daily limit`;
  return count === capacity ? `${sessions}, full` : sessions;
}

/** Room for extra segments past capacity; beyond this the bar stops growing. */
const MAX_OVERFLOW_SEGMENTS = 2;

/**
 * One segment per session of daily capacity, so a free day reads as an empty track.
 * Sessions past capacity extend the bar in yellow after a small gap.
 */
function CapacityBar({ count, capacity }: { count: number; capacity: number }) {
  const overflow = Math.min(Math.max(count - capacity, 0), MAX_OVERFLOW_SEGMENTS);

  return (
    <View className="mt-sm flex-row items-center">
      <View className="flex-row gap-0.5">
        {Array.from({ length: capacity }, (_, i) => (
          <View key={i} className={`h-1 w-1.5 rounded-pill ${i < count ? "bg-ink" : "bg-ink-line"}`} />
        ))}
      </View>
      {overflow > 0 && (
        <View className="ml-1 flex-row gap-0.5">
          {Array.from({ length: overflow }, (_, i) => (
            <View key={i} className="h-1 w-1.5 rounded-pill bg-yellow" />
          ))}
        </View>
      )}
    </View>
  );
}

/** The current week, Monday to Sunday, with today soft grey when another day is selected. */
export function WeekStrip({ days, selectedDate, today, sessionCounts, capacity, onSelect }: WeekStripProps) {
  return (
    <View className="flex-row justify-between">
      {days.map((day) => {
        const key = toDateKey(day);
        const isToday = key === today;
        const count = sessionCounts[key] ?? 0;
        const fullDate = day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

        return (
          <DayPill
            key={key}
            initial={day.toLocaleDateString("en-GB", { weekday: "short" }).charAt(0)}
            value={String(day.getDate())}
            selected={key === selectedDate}
            highlighted={isToday}
            onPress={() => onSelect(key)}
            accessibilityLabel={`${isToday ? "Today, " : ""}${fullDate}, ${describeCount(count, capacity)}`}
            footer={<CapacityBar count={count} capacity={capacity} />}
          />
        );
      })}
    </View>
  );
}
