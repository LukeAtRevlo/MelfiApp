import { useState } from "react";
import { Text, View } from "react-native";

import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { TimeWheel } from "@/components/TimeWheel";
import { TIME_OPTIONS, type TimeSlot } from "@/data/schedule";
import { formatDuration } from "@/lib/dates";

type HoursSheetProps = {
  /** The block being edited or added; null when closed */
  slot: TimeSlot | null;
  /** Earliest start and latest end allowed, so blocks never overlap */
  bounds: { after: number; before: number };
  isNew: boolean;
  onSave: (slot: TimeSlot) => void;
  onRemove?: () => void;
  onClose: () => void;
};

/**
 * From and To wheels side by side, for one block of working hours.
 * Give it a new `key` for each block so it starts from that block's times.
 */
export function HoursSheet({ slot, bounds, isNew, onSave, onRemove, onClose }: HoursSheetProps) {
  const [start, setStart] = useState(slot?.start ?? bounds.after);
  const [end, setEnd] = useState(slot?.end ?? bounds.before);

  const startOptions = TIME_OPTIONS.filter((t) => t >= bounds.after && t < bounds.before);
  const endOptions = TIME_OPTIONS.filter((t) => t > start && t <= bounds.before);

  const changeStart = (time: number) => {
    setStart(time);
    // Keep the block at least one step long, nudging the end along if needed
    if (end <= time) {
      const allowed = TIME_OPTIONS.filter((t) => t > time && t <= bounds.before);
      setEnd(allowed.find((t) => t >= time + 60) ?? allowed[allowed.length - 1] ?? bounds.before);
    }
  };

  return (
    <BottomSheet
      visible={slot !== null}
      title={isNew ? "Add hours" : "Edit hours"}
      onClose={onClose}
      footer={
        <View className="gap-sm">
          {onRemove && <Button label="Remove these hours" variant="quiet" fullWidth onPress={onRemove} />}
          <Button label="Save" variant="dark" fullWidth onPress={() => onSave({ start, end })} />
        </View>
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
    </BottomSheet>
  );
}
