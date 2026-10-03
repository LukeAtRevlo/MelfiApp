import { router } from "expo-router";
import { CalendarClock, CalendarDays, CalendarPlus, MapPin, Timer } from "lucide-react-native";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Emphasis } from "@/components/Emphasis";
import { useTabBarInset } from "@/components/FloatingTabBar";
import { ListRow } from "@/components/ListRow";
import { ScheduleGate } from "@/components/ScheduleGate";
import { ScheduleNotice } from "@/components/ScheduleNotice";
import { WEEKDAY_NAMES, describeCancellation, describeHours, describePlaces, describeSessionTypes, sessionsThatFit, totalMinutes, usualSessionLength } from "@/data/schedule";
import { formatDuration, fromDateKey, toDateKey } from "@/lib/dates";
import { describeConnected, useCalendars } from "@/state/calendars";
import { useSchedule } from "@/state/schedule";
import { colors, shadows, space } from "@/theme";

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
  const { schedule, loaded } = useSchedule();
  const { connections } = useCalendars();
  const { days, dailyCapacity, bufferMinutes } = schedule;

  const weekMinutes = days.reduce((sum, slots) => sum + totalMinutes(slots), 0);
  const workingDays = days.filter((slots) => slots.length > 0).length;
  const weekSessions = days.reduce(
    (sum, slots) => sum + Math.min(sessionsThatFit(slots, usualSessionLength(schedule), bufferMinutes), dailyCapacity),
    0,
  );
  const blocking = connections.filter((c) => c.blockAvailability);

  // Upcoming one-off changes, soonest first; past ones are kept but no longer listed
  const today = toDateKey(new Date());
  const changes = Object.entries(schedule.overrides)
    .filter(([date]) => date >= today)
    .sort(([a], [b]) => a.localeCompare(b));

  return (
    <ScrollView
      className="flex-1 bg-paper"
      contentContainerStyle={{ paddingTop: insets.top + space.lg, paddingBottom: tabBarInset }}
    >
      <View className="px-xl">
        <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">Schedule</Text>
        <Text className="mt-xs font-display text-title text-ink">
          Your <Emphasis>working week</Emphasis>
        </Text>
      </View>

      {/* Problems saving; a failed load is shown in place of the hours below */}
      {loaded && (
        <View className="mt-xl px-xl">
          <ScheduleNotice />
        </View>
      )}

      <View className="mt-xxl flex-row gap-md px-xl">
        <StatTile label="Daily limit" value={String(dailyCapacity)} unit="a day" onPress={() => router.push("/daily-limit")} />
        <StatTile
          label="Buffer"
          value={bufferMinutes === 0 ? "None" : String(bufferMinutes)}
          unit={bufferMinutes === 0 ? "" : "min"}
          onPress={() => router.push("/buffer")}
        />
      </View>

      <View className="mt-xxxl px-xl">
        <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">Working hours</Text>
        <ScheduleGate>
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
                  onPress={() => router.push(`/day/${i}`)}
                  accessibilityLabel={`${WEEKDAY_NAMES[i]}, ${isOff ? "day off" : describeHours(slots)}`}
                />
              );
            })}
          </View>
          <Text className="mt-md font-body text-caption text-ink-muted">
            {formatDuration(weekMinutes)} across {workingDays} {workingDays === 1 ? "day" : "days"}, room for up to{" "}
            {weekSessions} sessions a week.
          </Text>
  
          <Text className="mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">One-off changes</Text>
          <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
            {changes.map(([date, slots]) => {
              const label = fromDateKey(date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
              return (
                <ListRow
                  key={date}
                  title={label}
                  subtitle={slots.length ? describeHours(slots) : "Day off"}
                  muted={slots.length === 0}
                  onPress={() => router.push(`/date/${date}`)}
                  accessibilityLabel={`${label}, changed to ${slots.length ? describeHours(slots) : "a day off"}`}
                />
              );
            })}
            <ListRow
              leading={<CalendarPlus color={colors.inkMuted} size={20} strokeWidth={2} />}
              title="Change a specific day"
              subtitle="Different hours or a day off, just once"
              onPress={() => router.push("/pick-date")}
              last
            />
          </View>
        </ScheduleGate>

        <Text className="mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">Booking</Text>
        <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
          <ListRow
            leading={<Timer color={colors.inkMuted} size={20} strokeWidth={2} />}
            title="Session types"
            subtitle={describeSessionTypes(schedule.sessionTypes)}
            onPress={() => router.push("/session-types")}
          />
          <ListRow
            leading={<MapPin color={colors.inkMuted} size={20} strokeWidth={2} />}
            title="Places"
            subtitle={loaded ? describePlaces(schedule.places) : "Loading…"}
            onPress={() => router.push("/places")}
          />
          <ListRow
            leading={<CalendarClock color={colors.inkMuted} size={20} strokeWidth={2} />}
            title="Cancellation notice"
            subtitle={describeCancellation(schedule.cancellationHours)}
            onPress={() => router.push("/cancellation")}
            last
          />
        </View>

        <Text className="mt-xxl font-body text-caption uppercase tracking-wider text-ink-faint">Other calendars</Text>
        <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
          <ListRow
            leading={<CalendarDays color={colors.inkMuted} size={20} strokeWidth={2} />}
            title={blocking.length ? `Busy times from ${describeConnected(blocking)}` : "Connect a calendar"}
            subtitle={blocking.length ? "Synced, kept free for booking" : "Keep busy times from Google or Outlook free"}
            onPress={() => router.push("/settings/calendars")}
            last
          />
        </View>
      </View>
    </ScrollView>
  );
}
