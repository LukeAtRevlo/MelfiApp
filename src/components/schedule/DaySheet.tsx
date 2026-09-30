import { ChevronRight, Copy, Plus } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { BottomSheet } from "@/components/BottomSheet";
import { Button } from "@/components/Button";
import { HoursSheet } from "@/components/schedule/HoursSheet";
import { Toggle } from "@/components/Toggle";
import {
  DAY_END,
  DAY_START,
  DEFAULT_DAY,
  WEEKDAY_NAMES,
  nextSlot,
  sessionsThatFit,
  type TimeSlot,
} from "@/data/schedule";
import { SESSION_LENGTH } from "@/data/sessions";
import { formatDuration, formatTime } from "@/lib/dates";
import { colors } from "@/theme";

type DaySheetProps = {
  /** Monday (0) to Sunday (6), or null when closed */
  day: number | null;
  slots: TimeSlot[];
  capacity: number;
  bufferMinutes: number;
  onChange: (slots: TimeSlot[]) => void;
  onCopyToWeekdays: () => void;
  onClose: () => void;
};

/** Which block the hours sheet is editing; index null means adding a new one */
type Editing = { index: number | null; slot: TimeSlot };

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** One day's working hours. Each block opens the hours sheet, with From and To wheels. */
export function DaySheet({ day, slots, capacity, bufferMinutes, onChange, onCopyToWeekdays, onClose }: DaySheetProps) {
  const [editing, setEditing] = useState<Editing | null>(null);

  const name = day === null ? "" : WEEKDAY_NAMES[day];
  const isWorking = slots.length > 0;
  const added = nextSlot(slots);
  const fits = sessionsThatFit(slots, SESSION_LENGTH, bufferMinutes);

  // A block may run from the end of the one before it to the start of the one after it
  const bounds = (() => {
    if (!editing) return { after: DAY_START, before: DAY_END };
    if (editing.index === null) return { after: slots.at(-1)?.end ?? DAY_START, before: DAY_END };
    return {
      after: slots[editing.index - 1]?.end ?? DAY_START,
      before: slots[editing.index + 1]?.start ?? DAY_END,
    };
  })();

  const save = (slot: TimeSlot) => {
    if (!editing) return;
    onChange(editing.index === null ? [...slots, slot] : slots.map((s, i) => (i === editing.index ? slot : s)));
    setEditing(null);
  };

  const remove = () => {
    if (editing?.index == null) return;
    onChange(slots.filter((_, i) => i !== editing.index));
    setEditing(null);
  };

  return (
    <BottomSheet
      visible={day !== null}
      title={name}
      onClose={onClose}
      footer={<Button label="Done" variant="dark" fullWidth onPress={onClose} />}
    >
      <View className="min-h-16 flex-row items-center justify-between rounded-row border border-ink-line bg-white px-lg">
        <Text className="font-body-bold text-body text-ink">Working on {name}</Text>
        <Toggle value={isWorking} onChange={(on) => onChange(on ? DEFAULT_DAY : [])} label={`Working on ${name}`} />
      </View>

      {isWorking && (
        <>
          <View className="mt-md gap-sm">
            {slots.map((slot, i) => (
              <Pressable
                key={`${slot.start}-${slot.end}`}
                onPress={() => setEditing({ index: i, slot })}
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

            {added && (
              <Pressable
                onPress={() => setEditing({ index: null, slot: added })}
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
            {fits > capacity ? `, kept to your limit of ${capacity}.` : "."}
          </Text>

          {day !== null && day < 5 && (
            <View className="mt-lg">
              <Button label="Use these hours every weekday" variant="quiet" icon={Copy} fullWidth onPress={onCopyToWeekdays} />
            </View>
          )}
        </>
      )}

      {/* Rendered inside this sheet so it stacks on top (iOS can't present two sibling modals) */}
      <HoursSheet
        key={editing ? `${editing.index ?? "new"}-${editing.slot.start}-${editing.slot.end}` : "closed"}
        slot={editing?.slot ?? null}
        bounds={bounds}
        isNew={editing?.index === null}
        onSave={save}
        onRemove={editing?.index != null ? remove : undefined}
        onClose={() => setEditing(null)}
      />
    </BottomSheet>
  );
}
