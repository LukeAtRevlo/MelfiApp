import { router, useLocalSearchParams } from "expo-router";
import { ChevronRight, Copy, Plus } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { SheetScreen } from "@/components/SheetScreen";
import { Toggle } from "@/components/Toggle";
import { DEFAULT_DAY, WEEKDAY_NAMES, nextSlot, sessionsThatFit, usualSessionLength, withDaySlots, type TimeSlot } from "@/data/schedule";
import { formatDuration, formatTime } from "@/lib/dates";
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Sheet: one day's working hours. Each block opens the hours sheet on top. */
export default function DaySheet() {
  const { day: dayParam } = useLocalSearchParams<{ day: string }>();
  const day = Math.min(6, Math.max(0, Number(dayParam) || 0));
  const { schedule, updateSchedule } = useSchedule();

  const name = WEEKDAY_NAMES[day];
  const slots = schedule.days[day];
  const isWorking = slots.length > 0;
  const fits = sessionsThatFit(slots, usualSessionLength(schedule), schedule.bufferMinutes);

  const setSlots = (next: TimeSlot[]) => updateSchedule((current) => withDaySlots(current, day, next));

  const copyToWeekdays = () =>
    updateSchedule((current) => ({ ...current, days: current.days.map((d, i) => (i < 5 ? slots : d)) }));

  return (
    <SheetScreen title={name} footer={<Button label="Done" variant="dark" fullWidth onPress={() => router.back()} />}>
      <View className="min-h-16 flex-row items-center justify-between rounded-row border border-ink-line bg-white px-lg">
        <Text className="font-body-bold text-body text-ink">Working on {name}</Text>
        <Toggle value={isWorking} onChange={(on) => setSlots(on ? DEFAULT_DAY : [])} label={`Working on ${name}`} />
      </View>

      {isWorking && (
        <>
          <View className="mt-md gap-sm">
            {slots.map((slot, i) => (
              <Pressable
                key={`${slot.start}-${slot.end}`}
                onPress={() => router.push(`/hours?day=${day}&index=${i}`)}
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
                onPress={() => router.push(`/hours?day=${day}&index=new`)}
                accessibilityRole="button"
                className="min-h-14 flex-row items-center justify-center gap-xs rounded-row border border-dashed border-ink-line active:bg-ink-wash"
              >
                <Plus color={colors.ink} size={18} strokeWidth={2.25} />
                <Text className="font-body-bold text-body text-ink">Add hours</Text>
              </Pressable>
            )}
          </View>

          <Text className="mt-lg font-body text-caption text-ink-muted">
            Room for {plural(fits, "session")}
            {fits > schedule.dailyCapacity ? `, kept to your limit of ${schedule.dailyCapacity}.` : "."}
          </Text>

          {day < 5 && (
            <View className="mt-lg">
              <Button label="Use these hours every weekday" variant="quiet" icon={Copy} fullWidth onPress={copyToWeekdays} />
            </View>
          )}
        </>
      )}
    </SheetScreen>
  );
}
