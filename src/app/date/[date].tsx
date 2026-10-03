import { router, useLocalSearchParams } from "expo-router";
import { ChevronRight, Plus } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Badge } from "@/components/Badge";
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
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

/** Sheet: hours for one specific date, leaving the usual weekday alone. */
export default function DateSheet() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { schedule, updateSchedule } = useSchedule();

  const weekday = WEEKDAY_NAMES[weekdayIndex(date)];
  const title = fromDateKey(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const slots = hoursForDate(schedule, date);
  const usual = schedule.days[weekdayIndex(date)];
  const changed = isChanged(schedule, date);
  const isWorking = slots.length > 0;

  const setSlots = (next: TimeSlot[]) => updateSchedule((current) => withDateSlots(current, date, next));

  return (
    <SheetScreen
      title={title}
      footer={
        <>
          <Button label="Done" variant="dark" fullWidth onPress={() => router.back()} />
          {changed && (
            <Button
              label="Go back to usual hours"
              variant="quiet"
              fullWidth
              onPress={() => updateSchedule((current) => withoutChange(current, date))}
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
            <Pressable
              onPress={() => router.push(`/hours?date=${date}&index=new`)}
              accessibilityRole="button"
              className="min-h-14 flex-row items-center justify-center gap-xs rounded-row border border-dashed border-ink-line active:bg-ink-wash"
            >
              <Plus color={colors.ink} size={18} strokeWidth={2.25} />
              <Text className="font-body-bold text-body text-ink">Add hours</Text>
            </Pressable>
          )}
        </View>
      )}

      <Text className="mt-lg font-body text-caption text-ink-muted">
        Only this date changes. Your usual {weekday}s stay the same.
      </Text>
    </SheetScreen>
  );
}
