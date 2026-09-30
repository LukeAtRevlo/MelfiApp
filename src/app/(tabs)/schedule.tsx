import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Emphasis } from "@/components/Emphasis";
import { useTabBarInset } from "@/components/FloatingTabBar";
import { ListRow } from "@/components/ListRow";
import { BufferSheet } from "@/components/schedule/BufferSheet";
import { DaySheet } from "@/components/schedule/DaySheet";
import { LimitSheet } from "@/components/schedule/LimitSheet";
import { WEEKDAY_NAMES, sessionsThatFit, totalMinutes, type TimeSlot } from "@/data/schedule";
import { SESSION_LENGTH } from "@/data/sessions";
import { formatDuration, formatTime } from "@/lib/dates";
import { useSchedule } from "@/state/schedule";
import { shadows, space } from "@/theme";

type OpenSheet = { kind: "day"; day: number } | { kind: "limit" } | { kind: "buffer" } | null;

const describeHours = (slots: TimeSlot[]) =>
  slots.map((slot) => `${formatTime(slot.start)}–${formatTime(slot.end)}`).join(", ");

/** A tappable summary tile: small label, big Lora number, unit beside it. */
function StatTile(props: { label: string; value: string; unit: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={props.onPress}
      accessibilityRole="button"
      accessibilityLabel={`${props.label}, ${props.value} ${props.unit}`}
      accessibilityHint="Opens a sheet to change it"
      className="flex-1 rounded-card bg-white p-lg active:bg-ink-wash"
      style={shadows.card}
    >
      <Text className="font-body text-caption text-ink-faint">{props.label}</Text>
      <View className="mt-xs flex-row items-baseline gap-xs">
        <Text className="font-display text-heading text-ink">{props.value}</Text>
        <Text className="font-body text-body text-ink-muted">{props.unit}</Text>
      </View>
    </Pressable>
  );
}

export default function ScheduleScreen() {
  const insets = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();
  const { schedule, updateSchedule } = useSchedule();
  const [open, setOpen] = useState<OpenSheet>(null);
  const { days, dailyCapacity, bufferMinutes } = schedule;

  const openDay = open?.kind === "day" ? open.day : null;
  const close = () => setOpen(null);

  const setDaySlots = (day: number, slots: TimeSlot[]) =>
    updateSchedule((current) => ({ ...current, days: current.days.map((d, i) => (i === day ? slots : d)) }));

  const weekMinutes = days.reduce((sum, slots) => sum + totalMinutes(slots), 0);
  const workingDays = days.filter((slots) => slots.length > 0).length;
  const weekSessions = days.reduce(
    (sum, slots) => sum + Math.min(sessionsThatFit(slots, SESSION_LENGTH, bufferMinutes), dailyCapacity),
    0,
  );

  return (
    <View className="flex-1 bg-paper">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.lg, paddingBottom: tabBarInset }}>
        <View className="px-xl">
          <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">Schedule</Text>
          <Text className="mt-xs font-display text-title text-ink">
            Your <Emphasis>working week</Emphasis>
          </Text>
        </View>

        <View className="mt-xxl flex-row gap-md px-xl">
          <StatTile label="Daily limit" value={String(dailyCapacity)} unit="a day" onPress={() => setOpen({ kind: "limit" })} />
          <StatTile
            label="Buffer"
            value={bufferMinutes === 0 ? "None" : String(bufferMinutes)}
            unit={bufferMinutes === 0 ? "" : "min"}
            onPress={() => setOpen({ kind: "buffer" })}
          />
        </View>

        <View className="mt-xxxl px-xl">
          <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">Working hours</Text>
          <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
            {days.map((slots, i) => {
              const isOff = slots.length === 0;
              return (
                <ListRow
                  key={WEEKDAY_NAMES[i]}
                  title={WEEKDAY_NAMES[i]}
                  subtitle={isOff ? "Day off" : describeHours(slots)}
                  value={isOff ? undefined : formatDuration(totalMinutes(slots))}
                  muted={isOff}
                  last={i === days.length - 1}
                  onPress={() => setOpen({ kind: "day", day: i })}
                  accessibilityLabel={`${WEEKDAY_NAMES[i]}, ${isOff ? "day off" : describeHours(slots)}`}
                />
              );
            })}
          </View>
          <Text className="mt-md font-body text-caption text-ink-muted">
            {formatDuration(weekMinutes)} across {workingDays} {workingDays === 1 ? "day" : "days"}, room for up to{" "}
            {weekSessions} sessions a week.
          </Text>
        </View>
      </ScrollView>

      <DaySheet
        day={openDay}
        slots={openDay === null ? [] : days[openDay]}
        capacity={dailyCapacity}
        bufferMinutes={bufferMinutes}
        onChange={(slots) => openDay !== null && setDaySlots(openDay, slots)}
        onCopyToWeekdays={() =>
          openDay !== null &&
          updateSchedule((current) => ({ ...current, days: current.days.map((d, i) => (i < 5 ? days[openDay] : d)) }))
        }
        onClose={close}
      />
      <LimitSheet
        visible={open?.kind === "limit"}
        value={dailyCapacity}
        onChange={(value) => updateSchedule((current) => ({ ...current, dailyCapacity: value }))}
        onClose={close}
      />
      <BufferSheet
        visible={open?.kind === "buffer"}
        value={bufferMinutes}
        onChange={(value) => updateSchedule((current) => ({ ...current, bufferMinutes: value }))}
        onClose={close}
      />
    </View>
  );
}
