import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useMemo, useState } from "react";
import { PanResponder, Pressable, Text, View } from "react-native";

import { FadeIn, type FadeDirection } from "@/components/FadeIn";
import { WEEKDAY_NAMES } from "@/data/schedule";
import { fromDateKey, toDateKey } from "@/lib/dates";
import { colors } from "@/theme";

type MonthCalendarProps = {
  /** Earliest date that can be picked, "YYYY-MM-DD"; leave out to allow any date */
  minDate?: string;
  /** The month to open on, as any date in it; defaults to the selected date or today */
  initialDate?: string;
  /** Shown in ink, e.g. the day currently open */
  selected?: string;
  /** Dates to mark with a small dot, e.g. days that already have a one-off change */
  marked?: Set<string>;
  onSelect: (dateKey: string) => void;
};

const monthStart = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), 1);
const addMonths = (date: Date, months: number) =>
  new Date(date.getFullYear(), date.getMonth() + months, 1);

/** How far (points) or how fast a sideways swipe must go to turn the month */
const SWIPE_DISTANCE = 40;
const SWIPE_SPEED = 0.3;

/**
 * A month at a time, Monday first. Today has a soft grey circle; the selected day is ink. Swipe sideways
 * (or use the arrows) for another month; it slides in from that side, or just appears with Reduce Motion.
 */
export function MonthCalendar({
  minDate,
  initialDate,
  selected,
  marked = new Set(),
  onSelect,
}: MonthCalendarProps) {
  const today = toDateKey(new Date());
  const [shown, setShown] = useState<{ month: Date; direction: FadeDirection }>(
    () => ({
      month: monthStart(
        fromDateKey(initialDate ?? selected ?? minDate ?? today),
      ),
      direction: "none",
    }),
  );
  const { month } = shown;

  const leadingBlanks = (month.getDay() + 6) % 7;
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const cells = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from(
      { length: daysInMonth },
      (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1),
    ),
  ];
  const canGoBack = !minDate || month > monthStart(fromDateKey(minDate));

  const turn = (months: number) => {
    if (months < 0 && !canGoBack) return;
    setShown({
      month: addMonths(month, months),
      direction: months > 0 ? "forward" : "back",
    });
  };

  // Only clearly sideways drags are taken, so taps still pick a day and dragging down still closes the sheet
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) =>
          Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderTerminationRequest: () => true,
        onPanResponderRelease: (_, g) => {
          if (g.dx < -SWIPE_DISTANCE || g.vx < -SWIPE_SPEED) turn(1);
          else if (g.dx > SWIPE_DISTANCE || g.vx > SWIPE_SPEED) turn(-1);
        },
      }),
    // turn reads month and canGoBack, which change with the month shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [month, canGoBack],
  );

  return (
    <View {...swipe.panHandlers}>
      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={() => turn(-1)}
          disabled={!canGoBack}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          className={`h-11 w-11 items-center justify-center rounded-pill active:bg-ink-wash ${canGoBack ? "" : "opacity-30"}`}
        >
          <ChevronLeft color={colors.ink} size={22} strokeWidth={2} />
        </Pressable>
        <Text
          accessibilityRole="header"
          className="font-display text-lead text-ink"
        >
          {month.toLocaleDateString("en-GB", {
            month: "long",
            year: "numeric",
          })}
        </Text>
        <Pressable
          onPress={() => turn(1)}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          className="h-11 w-11 items-center justify-center rounded-pill active:bg-ink-wash"
        >
          <ChevronRight color={colors.ink} size={22} strokeWidth={2} />
        </Pressable>
      </View>

      <View
        className="mt-md flex-row"
        importantForAccessibility="no-hide-descendants"
      >
        {WEEKDAY_NAMES.map((name) => (
          <Text
            key={name}
            className="w-[14.2857%] text-center font-body text-caption text-ink-faint"
          >
            {name.charAt(0)}
          </Text>
        ))}
      </View>

      <FadeIn trigger={toDateKey(month)} direction={shown.direction}>
        <View className="mt-sm flex-row flex-wrap">
          {cells.map((date, i) => {
            if (!date)
              return <View key={`blank-${i}`} className="h-12 w-[14.2857%]" />;
            const key = toDateKey(date);
            const isDisabled = minDate !== undefined && key < minDate;
            const isToday = key === today;
            const isSelected = key === selected;
            const isMarked = marked.has(key);
            return (
              <Pressable
                key={key}
                onPress={() => onSelect(key)}
                disabled={isDisabled}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: isDisabled,
                  selected: isSelected,
                }}
                accessibilityLabel={`${isToday ? "Today, " : ""}${date.toLocaleDateString(
                  "en-GB",
                  {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  },
                )}${isMarked ? ", already changed" : ""}`}
                // Pressed feedback lives here (NativeWind ignores press styles on the inner view), the same in
                // every state so selecting a day only changes its colour
                className="h-12 w-[14.2857%] items-center justify-center active:opacity-60"
              >
                {/* A real native view even with no background (see DayPill), so it stays round when selected */}
                <View
                  collapsable={false}
                  className={`h-10 w-10 items-center justify-center rounded-pill ${
                    isSelected ? "bg-ink" : isToday ? "bg-ink-line" : ""
                  }`}
                >
                  <Text
                    className={`font-body-bold text-body ${
                      isSelected
                        ? "text-paper"
                        : isDisabled
                          ? "text-ink-disabled"
                          : "text-ink"
                    }`}
                  >
                    {date.getDate()}
                  </Text>
                </View>
                {isMarked && (
                  <View className="absolute bottom-0.5 h-1 w-1 rounded-pill bg-ink" />
                )}
              </Pressable>
            );
          })}
        </View>
      </FadeIn>
    </View>
  );
}
