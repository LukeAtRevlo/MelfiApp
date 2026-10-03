import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { SheetScreen } from "@/components/SheetScreen";
import { TimeWheel } from "@/components/TimeWheel";
import {
  DAY_END,
  DAY_START,
  TIME_OPTIONS,
  hoursForDate,
  nextSlot,
  withDateSlots,
  withDaySlots,
  type TimeSlot,
} from "@/data/schedule";
import { formatDuration } from "@/lib/dates";
import { useSchedule } from "@/state/schedule";

/**
 * Sheet: From and To wheels for one block of working hours.
 * Edits a usual weekday (`day`, Monday 0) or one specific date (`date`, "YYYY-MM-DD").
 * `index` is the block to edit, or "new" to add one after the last block.
 * Swipe-to-dismiss is off for this sheet (see the root layout) so dragging a wheel can't close it.
 */
export default function HoursSheet() {
  const params = useLocalSearchParams<{ day?: string; date?: string; index: string }>();
  const date = params.date;
  const day = Math.min(6, Math.max(0, Number(params.day) || 0));
  const { schedule, updateSchedule } = useSchedule();

  const slots = date ? hoursForDate(schedule, date) : schedule.days[day];
  const isNew = params.index === "new";
  const index = isNew ? slots.length : Number(params.index);
  const existing = isNew ? nextSlot(slots) : slots[index];

  // A block may run from the end of the one before it to the start of the one after it
  const after = slots[index - 1]?.end ?? DAY_START;
  const before = isNew ? DAY_END : (slots[index + 1]?.start ?? DAY_END);

  const [start, setStart] = useState(existing?.start ?? after);
  const [end, setEnd] = useState(existing?.end ?? before);

  const startOptions = TIME_OPTIONS.filter((t) => t >= after && t < before);
  const endOptions = TIME_OPTIONS.filter((t) => t > start && t <= before);

  const changeStart = (time: number) => {
    setStart(time);
    // Keep the block at least one step long, nudging the end along if needed
    if (end <= time) {
      const allowed = TIME_OPTIONS.filter((t) => t > time && t <= before);
      setEnd(allowed.find((t) => t >= time + 60) ?? allowed[allowed.length - 1] ?? before);
    }
  };

  const setSlots = (next: TimeSlot[]) =>
    updateSchedule((current) => (date ? withDateSlots(current, date, next) : withDaySlots(current, day, next)));

  const save = () => {
    const slot = { start, end };
    setSlots(isNew ? [...slots, slot] : slots.map((s, i) => (i === index ? slot : s)));
    router.back();
  };

  const remove = () => {
    setSlots(slots.filter((_, i) => i !== index));
    router.back();
  };

  return (
    <SheetScreen
      title={isNew ? "Add hours" : "Edit hours"}
      footer={
        <>
          <Button label="Save" variant="dark" fullWidth onPress={save} />
          {!isNew && <Button label="Remove these hours" variant="quiet" fullWidth onPress={remove} />}
          <Button label="Cancel" variant="quiet" fullWidth onPress={() => router.back()} />
        </>
      }
    >
      <View className="flex-row gap-md">
        <View className="flex-1">
          <Text className="mb-sm text-center font-body text-caption text-ink-faint">From</Text>
          <TimeWheel label="From" options={startOptions} value={start} onChange={changeStart} />
        </View>
        <View className="flex-1">
          <Text className="mb-sm text-center font-body text-caption text-ink-faint">To</Text>
          <TimeWheel label="To" options={endOptions} value={end} onChange={setEnd} />
        </View>
      </View>

      <Text accessibilityLiveRegion="polite" className="mt-lg text-center font-body text-body text-ink-muted">
        {formatDuration(end - start)} of working time
      </Text>
    </SheetScreen>
  );
}
