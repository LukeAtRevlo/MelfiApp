import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { DayPill } from "@/components/DayPill";
import { addDays, fromDateKey, startOfWeek, toDateKey, weekDays } from "@/lib/dates";

type WeekStripProps = {
  selectedDate: string;
  today: string;
  /** Number of sessions per "YYYY-MM-DD" in the week starting on `monday`, shown as a small capacity bar */
  countsForWeek: (monday: Date) => Record<string, number>;
  /** Daily session limit: one bar segment each */
  capacity: number;
  onSelect: (date: string) => void;
  /** Start at this week and fade the days before today, e.g. when booking */
  futureOnly?: boolean;
};

/** How far the strip can be swiped from this week, in weeks */
const WEEKS_EACH_WAY = 520;
const WEEK_INDEXES = Array.from({ length: WEEKS_EACH_WAY * 2 + 1 }, (_, i) => i);
const FUTURE_WEEK_INDEXES = WEEK_INDEXES.slice(WEEKS_EACH_WAY);
const DAY_MS = 24 * 60 * 60 * 1000;

function describeCount(count: number, capacity: number) {
  if (count === 0) return "no sessions";
  const sessions = `${count} ${count === 1 ? "session" : "sessions"}`;
  if (count > capacity) return `${sessions}, ${count - capacity} over your daily limit`;
  return count === capacity ? `${sessions}, full` : sessions;
}

/** Above this many sessions a day, segments would be too thin to read, so the bar fills smoothly instead */
const MAX_SEGMENTS = 6;

/**
 * A fixed-width bar, so it fits under its day whatever the daily limit.
 * One segment per session of capacity (a free day reads as an empty track), or a smooth fill for
 * larger limits. Sessions past capacity extend the bar in yellow after a small gap.
 */
function CapacityBar({ count, capacity }: { count: number; capacity: number }) {
  const isOver = count > capacity;

  return (
    <View className="mt-sm flex-row items-center">
      {capacity <= MAX_SEGMENTS ? (
        <View className="w-7 flex-row gap-0.5">
          {Array.from({ length: capacity }, (_, i) => (
            <View key={i} className={`h-1 flex-1 rounded-pill ${i < count ? "bg-ink" : "bg-ink-line"}`} />
          ))}
        </View>
      ) : (
        <View className="h-1 w-7 overflow-hidden rounded-pill bg-ink-line">
          <View className="h-1 rounded-pill bg-ink" style={{ width: `${Math.min(count / capacity, 1) * 100}%` }} />
        </View>
      )}
      {isOver && <View className="ml-1 h-1 w-2 rounded-pill bg-yellow" />}
    </View>
  );
}

/** One week, Monday to Sunday, with today soft grey when another day is selected. */
function WeekRow(props: {
  days: Date[];
  selectedDate: string;
  today: string;
  sessionCounts: Record<string, number>;
  capacity: number;
  onSelect: (date: string) => void;
  futureOnly?: boolean;
}) {
  const { days, selectedDate, today, sessionCounts, capacity, onSelect, futureOnly } = props;
  return (
    <View className="flex-row justify-between px-lg">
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
            disabled={futureOnly && key < today}
            accessibilityLabel={`${isToday ? "Today, " : ""}${fullDate}, ${describeCount(count, capacity)}`}
            footer={<CapacityBar count={count} capacity={capacity} />}
          />
        );
      })}
    </View>
  );
}

/**
 * Weeks side by side: swipe left or right to move a week at a time.
 * Swiping keeps the same weekday selected, or today when landing on this week.
 * When the selected date changes elsewhere (the Today button, Go to a date) the strip follows it.
 * Week indexes count from WEEKS_EACH_WAY weeks ago; `futureOnly` drops the weeks before this one.
 */
export function WeekStrip({ selectedDate, today, countsForWeek, capacity, onSelect, futureOnly }: WeekStripProps) {
  const listRef = useRef<FlatList<number>>(null);
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);

  const thisMonday = useMemo(() => startOfWeek(fromDateKey(today)), [today]);
  const mondayAt = (index: number) => addDays(thisMonday, (index - WEEKS_EACH_WAY) * 7);
  const weeksFromNow = Math.round((startOfWeek(fromDateKey(selectedDate)).getTime() - thisMonday.getTime()) / (7 * DAY_MS));
  const firstIndex = futureOnly ? WEEKS_EACH_WAY : 0;
  const weeks = futureOnly ? FUTURE_WEEK_INDEXES : WEEK_INDEXES;
  const selectedIndex = Math.min(WEEK_INDEXES.length - 1, Math.max(firstIndex, weeksFromNow + WEEKS_EACH_WAY));

  // The week the strip is resting on, so its own swipes and outside changes don't chase each other
  const shownIndex = useRef(selectedIndex);

  useEffect(() => {
    if (!width || selectedIndex === shownIndex.current) return;
    shownIndex.current = selectedIndex;
    listRef.current?.scrollToOffset({ offset: (selectedIndex - firstIndex) * width, animated: !reduceMotion });
  }, [selectedIndex, firstIndex, width, reduceMotion]);

  const onSwipeEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = firstIndex + Math.round(event.nativeEvent.contentOffset.x / width);
    if (index === shownIndex.current) return;
    const weeks = index - shownIndex.current;
    shownIndex.current = index;
    onSelect(index === WEEKS_EACH_WAY ? today : toDateKey(addDays(fromDateKey(selectedDate), weeks * 7)));
  };

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && (
        <FlatList
          ref={listRef}
          data={weeks}
          keyExtractor={String}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={selectedIndex - firstIndex}
          getItemLayout={(_, position) => ({ length: width, offset: width * position, index: position })}
          initialNumToRender={1}
          windowSize={3}
          extraData={[selectedDate, capacity, countsForWeek]}
          onMomentumScrollEnd={onSwipeEnd}
          renderItem={({ item: index }) => {
            const monday = mondayAt(index);
            return (
              <View style={{ width }}>
                <WeekRow
                  days={weekDays(monday)}
                  selectedDate={selectedDate}
                  today={today}
                  sessionCounts={countsForWeek(monday)}
                  capacity={capacity}
                  onSelect={onSelect}
                  futureOnly={futureOnly}
                />
              </View>
            );
          }}
        />
      )}
    </View>
  );
}
