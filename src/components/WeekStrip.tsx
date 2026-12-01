import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { CapacityBar } from "@/components/CapacityBar";
import { DayPill } from "@/components/DayPill";
import { addDays, fromDateKey, startOfWeek, toDateKey, weekDays } from "@/lib/dates";
import { maxTextScale } from "@/theme";

type WeekStripProps = {
  selectedDate: string;
  today: string;
  /** Number of sessions per "YYYY-MM-DD" in the week starting on `monday`, shown as a small capacity bar */
  countsForWeek: (monday: Date) => Record<string, number>;
  /** Daily session limit: one bar segment each; null for no limit (no bar) */
  capacity: number | null;
  onSelect: (date: string) => void;
  /** Start at this week and fade the days before today, e.g. when booking */
  futureOnly?: boolean;
  /** Days with no working hours: faded, with "Off" instead of the bar (unless something's booked) */
  isDayOff?: (date: string) => boolean;
};

/** How far the strip can be swiped from this week, in weeks */
const WEEKS_EACH_WAY = 520;
const WEEK_INDEXES = Array.from({ length: WEEKS_EACH_WAY * 2 + 1 }, (_, i) => i);
const FUTURE_WEEK_INDEXES = WEEK_INDEXES.slice(WEEKS_EACH_WAY);
const DAY_MS = 24 * 60 * 60 * 1000;

function describeCount(count: number, capacity: number | null) {
  if (count === 0) return "no sessions";
  const sessions = `${count} ${count === 1 ? "session" : "sessions"}`;
  if (capacity === null) return sessions;
  if (count > capacity) return `${sessions}, ${count - capacity} over your daily limit`;
  return count === capacity ? `${sessions}, full` : sessions;
}

/** One week, Monday to Sunday, with today soft grey when another day is selected. */
function WeekRow(props: {
  days: Date[];
  selectedDate: string;
  today: string;
  sessionCounts: Record<string, number>;
  capacity: number | null;
  onSelect: (date: string) => void;
  futureOnly?: boolean;
  isDayOff?: (date: string) => boolean;
}) {
  const { days, selectedDate, today, sessionCounts, capacity, onSelect, futureOnly, isDayOff } = props;
  return (
    <View className="flex-row justify-between px-lg">
      {days.map((day) => {
        const key = toDateKey(day);
        const isToday = key === today;
        const count = sessionCounts[key] ?? 0;
        const fullDate = day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
        // Not working and nothing booked. A session booked on a day off still shows its bar
        const off = count === 0 && !!isDayOff?.(key);

        return (
          <DayPill
            key={key}
            initial={day.toLocaleDateString("en-GB", { weekday: "short" }).charAt(0)}
            value={String(day.getDate())}
            selected={key === selectedDate}
            highlighted={isToday}
            onPress={() => onSelect(key)}
            disabled={futureOnly && key < today}
            accessibilityLabel={`${isToday ? "Today, " : ""}${fullDate}, ${off ? "day off" : describeCount(count, capacity)}`}
            muted={off}
            footer={
              off ? (
                <Text maxFontSizeMultiplier={maxTextScale} className="mt-xs font-body text-caption text-ink-faint">
                  Off
                </Text>
              ) : (
                <CapacityBar count={count} capacity={capacity} />
              )
            }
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
export function WeekStrip({ selectedDate, today, countsForWeek, capacity, onSelect, futureOnly, isDayOff }: WeekStripProps) {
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
          extraData={[selectedDate, capacity, countsForWeek, isDayOff]}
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
                  isDayOff={isDayOff}
                />
              </View>
            );
          }}
        />
      )}
    </View>
  );
}
