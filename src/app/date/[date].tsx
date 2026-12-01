import { router, useLocalSearchParams } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Badge } from "@/components/Badge";
import { AddRow } from "@/components/AddRow";
import { Button } from "@/components/Button";
import { SheetScreen } from "@/components/SheetScreen";
import { Toggle } from "@/components/Toggle";
import {
  DEFAULT_DAY,
  WEEKDAY_NAMES,
  describeHours,
  hoursForDate,
  isChanged,
  nextSlot,
  weekdayIndex,
  withDateSlots,
  withoutChange,
  type TimeSlot,
} from "@/data/schedule";
import { formatDuration, formatTime, fromDateKey } from "@/lib/dates";
import { useHoursChange } from "@/lib/useHoursChange";
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

/** Sheet: hours for one specific date, leaving the usual weekday alone. */
export default function DateSheet() {
  const { date, from } = useLocalSearchParams<{ date: string; from?: string }>();
  // Opened from "Change a specific day": close that sheet too, back to where it started
  const done = () => (from === "pick-date" ? router.dismiss(2) : router.back());
  const { schedule } = useSchedule();
  // Asks first if booked sessions would fall outside the new hours
  const changeHours = useHoursChange();

  const weekday = WEEKDAY_NAMES[weekdayIndex(date)];
  const title = fromDateKey(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const slots = hoursForDate(schedule, date);
  const usual = schedule.days[weekdayIndex(date)];
  const changed = isChanged(schedule, date);
  const isWorking = slots.length > 0;

  const setSlots = (next: TimeSlot[]) => changeHours((current) => withDateSlots(current, date, next));

  return (
    <SheetScreen
      title={title}
      footer={
        <>
          <Button label="Done" variant="dark" fullWidth onPress={done} />
          {changed && (
            <Button
              label="Go back to usual hours"
              variant="quiet"
              fullWidth
              onPress={() => changeHours((current) => withoutChange(current, date))}
            />
          )}
        </>
      }
    >
      <View className="mb-lg flex-row flex-wrap items-center gap-sm">
        {changed && <Badge label="Changed" tone="emphasis" />}
        <Text className="flex-1 font-body text-caption text-ink-muted">
          Usually {usual.length ? describeHours(usual) : "a day off"} on {weekday}s.
        </Text>
      </View>

      <View className="min-h-16 flex-row items-center justify-between rounded-row border border-ink-line bg-white px-lg">
        <Text className="font-body-bold text-body text-ink">Working this day</Text>
        <Toggle
          value={isWorking}
          onChange={(on) => setSlots(on ? (usual.length ? usual : DEFAULT_DAY) : [])}
          label="Working this day"
        />
      </View>

      {isWorking && (
        <View className="mt-md gap-sm">
          {slots.map((slot, i) => (
            <Pressable
              key={`${slot.start}-${slot.end}`}
              onPress={() => router.push(`/hours?date=${date}&index=${i}`)}
              accessibilityRole="button"
              accessibilityLabel={`${formatTime(slot.start)} to ${formatTime(slot.end)}`}
              accessibilityHint="Change or remove these hours"
              className="min-h-16 flex-row items-center gap-md rounded-row border border-ink-line bg-white px-lg active:bg-ink-wash"
            >
              <Text className="flex-1 font-display text-lead text-ink">
                {formatTime(slot.start)} – {formatTime(slot.end)}
              </Text>
              <Text className="font-body text-caption text-ink-muted">{formatDuration(slot.end - slot.start)}</Text>
              <ChevronRight color={colors.inkFaint} size={18} strokeWidth={2} />
            </Pressable>
          ))}

          {nextSlot(slots) && (
            <AddRow label="Add hours" onPress={() => router.push(`/hours?date=${date}&index=new`)} />
          )}
        </View>
      )}

      <Text className="mt-lg font-body text-caption text-ink-muted">
        Only this date changes. Your usual {weekday}s stay the same.
      </Text>
    </SheetScreen>
  );
}
