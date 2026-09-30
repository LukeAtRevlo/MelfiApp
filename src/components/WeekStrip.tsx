import { Pressable, Text, View } from "react-native";

import { DAILY_CAPACITY } from "@/data/sessions";
import { toDateKey } from "@/lib/dates";

type WeekStripProps = {
  /** Monday to Sunday */
  days: Date[];
  selectedDate: string;
  today: string;
  /** Number of sessions per "YYYY-MM-DD", shown as a small capacity bar under each day */
  sessionCounts: Record<string, number>;
  onSelect: (date: string) => void;
};

function describeCount(count: number) {
  if (count === 0) return "no sessions";
  const sessions = `${count} ${count === 1 ? "session" : "sessions"}`;
  if (count > DAILY_CAPACITY) return `${sessions}, ${count - DAILY_CAPACITY} over your daily limit`;
  return count === DAILY_CAPACITY ? `${sessions}, full` : sessions;
}

/** Room for extra segments past capacity; beyond this the bar stops growing. */
const MAX_OVERFLOW_SEGMENTS = 2;

/**
 * One segment per session of daily capacity, so a free day reads as an empty track.
 * Sessions past capacity extend the bar in yellow after a small gap.
 */
function CapacityBar({ count }: { count: number }) {
  const overflow = Math.min(Math.max(count - DAILY_CAPACITY, 0), MAX_OVERFLOW_SEGMENTS);

  return (
    <View className="mt-sm flex-row items-center">
      <View className="flex-row gap-0.5">
        {Array.from({ length: DAILY_CAPACITY }, (_, i) => (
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

/** The current week, Monday to Sunday. Each day is a pill: the selected day flips to ink, and today is soft grey when another day is selected. */
export function WeekStrip({ days, selectedDate, today, sessionCounts, onSelect }: WeekStripProps) {
  return (
    <View className="flex-row justify-between">
      {days.map((day) => {
        const key = toDateKey(day);
        const isSelected = key === selectedDate;
        const isToday = key === today;
        const count = sessionCounts[key] ?? 0;
        const initial = day.toLocaleDateString("en-GB", { weekday: "short" }).charAt(0);
        const fullDate = day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

        return (
          <Pressable
            key={key}
            onPress={() => onSelect(key)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${isToday ? "Today, " : ""}${fullDate}, ${describeCount(count)}`}
            className="flex-1 items-center"
          >
            <View
              className={`w-11 items-center rounded-pill py-md ${
                isSelected ? "bg-ink" : isToday ? "bg-ink-line" : ""
              }`}
            >
              <Text className={`font-body text-caption ${isSelected ? "text-paper-soft" : "text-ink-faint"}`}>
                {initial}
              </Text>
              <Text className={`mt-xs font-body-bold text-body ${isSelected ? "text-paper" : "text-ink"}`}>
                {day.getDate()}
              </Text>
            </View>
            <CapacityBar count={count} />
          </Pressable>
        );
      })}
    </View>
  );
}
