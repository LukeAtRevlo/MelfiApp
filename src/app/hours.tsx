import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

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
import { formatDuration, formatTime } from "@/lib/dates";
import { useHoursChange } from "@/lib/useHoursChange";
import { useSchedule } from "@/state/schedule";

/**
 * Sheet: From and To wheels for one block of working hours.
 * Edits a usual weekday (`day`, Monday 0) or one specific date (`date`, "YYYY-MM-DD").
 * `index` is the block to edit, or "new" to add one after the last block.
 * Swipe-to-dismiss is off for this sheet (see the root layout) so dragging a wheel can't close it.
 */
/** One end of the block: small label and the time in Lora. The one being changed flips to ink. */
function TimeTile(props: { label: string; time: number; selected: boolean; onPress: () => void }) {
  const { label, time, selected, onPress } = props;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label}, ${formatTime(time)}`}
      accessibilityHint={selected ? undefined : `Change the ${label.toLowerCase()} time`}
      // Both states keep a press style: NativeWind loses styles when one is added or removed
      className={`min-h-16 flex-1 rounded-card px-lg py-md ${
        selected ? "bg-ink active:bg-ink-soft" : "border border-ink-line bg-white active:bg-ink-wash"
      }`}
    >
      <Text className={`font-body text-caption ${selected ? "text-paper-soft" : "text-ink-faint"}`}>{label}</Text>
      <Text className={`mt-xs font-display text-heading ${selected ? "text-paper" : "text-ink"}`}>{formatTime(time)}</Text>
    </Pressable>
  );
}

export default function HoursSheet() {
  const params = useLocalSearchParams<{ day?: string; date?: string; index: string }>();
  const date = params.date;
  const day = Math.min(6, Math.max(0, Number(params.day) || 0));
  const { schedule } = useSchedule();
  // Asks first if booked sessions would fall outside the new hours
  const changeHours = useHoursChange();

  const slots = date ? hoursForDate(schedule, date) : schedule.days[day];
  const isNew = params.index === "new";
  const index = isNew ? slots.length : Number(params.index);
  const existing = isNew ? nextSlot(slots) : slots[index];

  // A block may run from the end of the one before it to the start of the one after it
  const after = slots[index - 1]?.end ?? DAY_START;
  const before = isNew ? DAY_END : (slots[index + 1]?.start ?? DAY_END);

  const [start, setStart] = useState(existing?.start ?? after);
  const [end, setEnd] = useState(existing?.end ?? before);
  const [editing, setEditing] = useState<"start" | "end">("start");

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

  // Saves and closes, or stays open if they choose "Go back" at the warning
  const setSlots = (next: TimeSlot[]) =>
    changeHours(
      (current) => (date ? withDateSlots(current, date, next) : withDaySlots(current, day, next)),
      () => router.back(),
    );

  const save = () => {
    const slot = { start, end };
    setSlots(isNew ? [...slots, slot] : slots.map((s, i) => (i === index ? slot : s)));
  };

  const remove = () => setSlots(slots.filter((_, i) => i !== index));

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
      {/* Which end of the block the wheel below is changing */}
      <View accessibilityRole="tablist" className="flex-row gap-md">
        <TimeTile label="From" time={start} selected={editing === "start"} onPress={() => setEditing("start")} />
        <TimeTile label="To" time={end} selected={editing === "end"} onPress={() => setEditing("end")} />
      </View>

      {/* One wheel at a time: a native sheet only lets one scroll view scroll properly (a second one beside
          it didn't respond). Keyed so switching ends starts a fresh wheel at that end's time */}
      <View className="mt-lg">
        {editing === "start" ? (
          <TimeWheel key="start" label="From" options={startOptions} value={start} onChange={changeStart} />
        ) : (
          <TimeWheel key="end" label="To" options={endOptions} value={end} onChange={setEnd} />
        )}
      </View>

      <Text accessibilityLiveRegion="polite" className="mt-lg text-center font-body text-body text-ink-muted">
        {formatDuration(end - start)} of working time
      </Text>
    </SheetScreen>
  );
}
