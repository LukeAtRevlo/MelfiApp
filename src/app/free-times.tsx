import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { ChoiceChips } from "@/components/ChoiceChips";
import { addDays, describeDay, formatDuration, formatTime, toDateKey } from "@/lib/dates";
import { useAvailability } from "@/state/availability";
import { useSchedule } from "@/state/schedule";
import { colors, space } from "@/theme";

/** Two weeks from today */
const DAYS = 14;

/**
 * Screen: when the therapist is free over the next two weeks, from the backend's /availability (weekly
 * hours, one-off changes, booked sessions, buffer and daily limit). Handy when a client asks "when are you
 * free?". Tapping a time starts a booking at that time.
 */
export default function FreeTimesScreen() {
  const insets = useSafeAreaInsets();
  const { schedule } = useSchedule();
  const [typeId, setTypeId] = useState<string>();
  const type = schedule.sessionTypes.find((t) => t.id === typeId) ?? schedule.sessionTypes[0];

  const now = new Date();
  const dates = Array.from({ length: DAYS }, (_, i) => toDateKey(addDays(now, i)));
  const free = useAvailability(
    type ? { from: dates[0], to: dates[dates.length - 1], length: { sessionTypeId: type.id } } : undefined,
  );

  const book = (date: string, minutes: number) =>
    router.push({ pathname: "/book", params: { date, time: String(minutes) } });

  const total = Object.values(free.byDate).reduce((sum, times) => sum + times.length, 0);

  return (
    <ScrollView
      className="flex-1 bg-paper"
      contentContainerStyle={{ padding: space.xl, paddingBottom: insets.bottom + space.xxl }}
    >
      {schedule.sessionTypes.length > 1 && type && (
        <View className="mb-xl">
          <Text className="mb-sm font-body text-caption text-ink-faint">Free for</Text>
          <ChoiceChips
            label="Free for"
            options={schedule.sessionTypes.map((t) => ({ value: t.id, label: `${t.name}, ${formatDuration(t.minutes)}` }))}
            selected={[type.id]}
            onPress={setTypeId}
          />
        </View>
      )}

      {free.status === "loading" && (
        <View accessibilityLiveRegion="polite" className="min-h-16 flex-row items-center gap-md">
          <ActivityIndicator color={colors.ink} />
          <Text className="font-body text-body text-ink-muted">Finding your free times…</Text>
        </View>
      )}

      {free.status === "failed" && (
        <View className="rounded-card border border-ink-line bg-white p-lg">
          <Text className="font-body text-body text-ink">{free.problem ?? "We couldn't find your free times."}</Text>
          <View className="mt-md">
            <Button label="Try again" variant="quiet" onPress={free.retry} />
          </View>
        </View>
      )}

      {free.status === "loaded" && (
        <>
          <Text accessibilityLiveRegion="polite" className="font-body text-body text-ink-soft">
            {total > 0
              ? `${total} free ${total === 1 ? "time" : "times"} for a ${formatDuration(type?.minutes ?? 50)} session in the next two weeks. Tap one to book it.`
              : "Nothing free in the next two weeks. Could you open more hours in Schedule?"}
          </Text>

          <View className="mt-xl gap-xl">
            {dates.map((date) => {
              const times = free.byDate[date] ?? [];
              return (
                <View key={date}>
                  <Text accessibilityRole="header" className="font-body-bold text-body text-ink">
                    {describeDay(date)}
                  </Text>
                  {times.length > 0 ? (
                    <View className="mt-sm flex-row flex-wrap gap-sm">
                      {times.map((t) => (
                        <Pressable
                          key={t.minutes}
                          onPress={() => book(date, t.minutes)}
                          accessibilityRole="button"
                          accessibilityLabel={`Book ${describeDay(date)} at ${formatTime(t.minutes)}`}
                          className="min-h-11 justify-center rounded-pill border border-ink-line bg-white px-lg active:bg-ink-wash"
                        >
                          <Text className="font-body-bold text-body text-ink">{formatTime(t.minutes)}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : (
                    <Text className="mt-xs font-body text-caption text-ink-faint">Nothing free</Text>
                  )}
                </View>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}
