import { router } from "expo-router";
import { CalendarClock, CalendarDays, CalendarPlus, Clock, Mail, MapPin, Video } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddRow } from "@/components/AddRow";
import { CalendarPrompt } from "@/components/CalendarPrompt";
import { Emphasis } from "@/components/Emphasis";
import { FadeIn, directionBetween, type FadeDirection } from "@/components/FadeIn";
import { useTabBarInset } from "@/components/FloatingTabBar";
import { ListRow } from "@/components/ListRow";
import { ScheduleGate } from "@/components/ScheduleGate";
import { ScheduleNotice } from "@/components/ScheduleNotice";
import { SegmentedControl } from "@/components/SegmentedControl";
import {
  WEEKDAY_NAMES,
  describeCancellation,
  describeMinimumNotice,
  describeHours,
  sessionsThatFit,
  totalMinutes,
  usualSessionLength,
} from "@/data/schedule";
import { formatDuration, fromDateKey, toDateKey } from "@/lib/dates";
import { CALENDAR_SYNC_ENABLED, CLIENT_CANCELLING_ENABLED } from "@/lib/features";
import { describeConnected, useCalendars } from "@/state/calendars";
import { useSchedule } from "@/state/schedule";
import { colors, shadows, space } from "@/theme";

type ScheduleView = "hours" | "booking";

const VIEWS = [
  { value: "hours", label: "Hours" },
  { value: "booking", label: "Booking" },
] as const;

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

function SectionLabel({ children, first }: { children: string; first?: boolean }) {
  return (
    <Text
      accessibilityRole="header"
      className={`${first ? "" : "mt-xxl "}font-body text-caption uppercase tracking-wider text-ink-faint`}
    >
      {children}
    </Text>
  );
}

/** When they work: daily limit and buffer, the usual week, one-off changes, and other calendars' busy times. */
function HoursView() {
  const { schedule } = useSchedule();
  const { connections } = useCalendars();
  const { days, dailyCapacity, bufferMinutes } = schedule;

  const weekMinutes = days.reduce((sum, slots) => sum + totalMinutes(slots), 0);
  const workingDays = days.filter((slots) => slots.length > 0).length;
  const weekSessions = days.reduce(
    // Kept to the daily limit, if there is one
    (sum, slots) =>
      sum + Math.min(sessionsThatFit(slots, usualSessionLength(schedule), bufferMinutes), dailyCapacity ?? Infinity),
    0,
  );
  const blocking = connections.filter((c) => c.blockAvailability);

  // Upcoming one-off changes, soonest first; past ones are kept but no longer listed
  const today = toDateKey(new Date());
  const changes = Object.entries(schedule.overrides)
    .filter(([date]) => date >= today)
    .sort(([a], [b]) => a.localeCompare(b));

  return (
    <>
      {/* Until a calendar is connected or this is dismissed */}
      <CalendarPrompt className="mb-xl" />

      <View className="flex-row gap-md">
        <StatTile
          label="Daily limit"
          value={dailyCapacity === null ? "None" : String(dailyCapacity)}
          unit={dailyCapacity === null ? "" : "a day"}
          onPress={() => router.push("/daily-limit")}
        />
        <StatTile
          label="Buffer"
          value={bufferMinutes === 0 ? "None" : String(bufferMinutes)}
          unit={bufferMinutes === 0 ? "" : "min"}
          onPress={() => router.push("/buffer")}
        />
      </View>

      <View className="mt-xxl">
        <SectionLabel first>Usual week</SectionLabel>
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

          <SectionLabel>One-off changes</SectionLabel>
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
              leading={<CalendarClock color={colors.inkMuted} size={20} strokeWidth={2} />}
              title="See your free times"
              subtitle="The next two weeks, ready to book"
              onPress={() => router.push("/free-times")}
            />
            <ListRow
              leading={<CalendarPlus color={colors.inkMuted} size={20} strokeWidth={2} />}
              title="Change a specific day"
              subtitle="Different hours or a day off, just once"
              onPress={() => router.push("/pick-date")}
              last
            />
          </View>
        </ScheduleGate>
      </View>

      {CALENDAR_SYNC_ENABLED && (
        <>
          <SectionLabel>Other calendars</SectionLabel>
          <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
            <ListRow
              leading={<CalendarDays color={colors.inkMuted} size={20} strokeWidth={2} />}
              title={blocking.length ? `Busy times from ${describeConnected(blocking)}` : "Connect a calendar"}
              subtitle={blocking.length ? "Synced, kept free for booking" : "Keep busy times from Google or Outlook free"}
              onPress={() => router.push("/settings/calendars")}
              last
            />
          </View>
        </>
      )}
    </>
  );
}

/** How clients book: the kinds of session, where they happen, and how late they can cancel. */
function BookingView() {
  const { schedule } = useSchedule();
  const { sessionTypes, places } = schedule;

  return (
    <>
      <SectionLabel first>Session types</SectionLabel>
      <Text className="mt-xs font-body text-caption text-ink-muted">
        Clients choose one when they book. Your usual session plans how many fit in a day.
      </Text>
      <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
        {sessionTypes.map((type, i) => (
          <ListRow
            key={type.id}
            title={type.name}
            subtitle={i === 0 ? "Your usual session" : undefined}
            value={formatDuration(type.minutes)}
            onPress={() => router.push({ pathname: "/session-type/[id]", params: { id: type.id } })}
            accessibilityLabel={`${type.name}, ${formatDuration(type.minutes)}${i === 0 ? ", your usual session" : ""}`}
            last={i === sessionTypes.length - 1}
          />
        ))}
      </View>
      <View className="mt-sm">
        <AddRow
          label="Add a session type"
          onPress={() => router.push({ pathname: "/session-type/[id]", params: { id: "new" } })}
        />
      </View>

      <SectionLabel>Places</SectionLabel>
      <Text className="mt-xs font-body text-caption text-ink-muted">
        Where you see clients. Booking links can offer some or all of them.
      </Text>
      <ScheduleGate>
        {places.length > 0 && (
          <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
            {places.map((place, i) => {
              const Icon = place.kind === "remote" ? Video : MapPin;
              const kind = place.kind === "remote" ? "Video call" : "In person";
              return (
                <ListRow
                  key={place.id}
                  leading={<Icon color={colors.inkMuted} size={20} strokeWidth={2} />}
                  title={place.name}
                  subtitle={place.address ?? kind}
                  onPress={() => router.push({ pathname: "/place/[id]", params: { id: place.id } })}
                  accessibilityLabel={`${place.name}, ${kind}`}
                  last={i === places.length - 1}
                />
              );
            })}
          </View>
        )}
        <View className={places.length > 0 ? "mt-sm" : "mt-md"}>
          <AddRow label="Add a place" onPress={() => router.push({ pathname: "/place/[id]", params: { id: "new" } })} />
        </View>
      </ScheduleGate>

      <SectionLabel>Notice</SectionLabel>
      <View className="mt-md overflow-hidden rounded-card border border-ink-line bg-white">
        <ListRow
          leading={<Clock color={colors.inkMuted} size={20} strokeWidth={2} />}
          title={describeMinimumNotice(schedule.minimumNoticeHours)}
          subtitle="How soon clients can book through a link"
          onPress={() => router.push("/minimum-notice")}
          accessibilityLabel={`Minimum notice, ${describeMinimumNotice(schedule.minimumNoticeHours)}`}
          last={!CLIENT_CANCELLING_ENABLED}
        />
        {/* Hidden until clients can cancel or move their own booking (lib/features) */}
        {CLIENT_CANCELLING_ENABLED && (
          <ListRow
            leading={<CalendarClock color={colors.inkMuted} size={20} strokeWidth={2} />}
            title={describeCancellation(schedule.cancellationHours)}
            subtitle="Clients can cancel or move a session themselves until then"
            onPress={() => router.push("/cancellation")}
            accessibilityLabel={`Cancellation notice, ${describeCancellation(schedule.cancellationHours)}`}
            last
          />
        )}
      </View>
      {/* Sent by the backend; nothing to set */}
      <View className="mt-md flex-row items-start gap-sm px-xs">
        <Mail color={colors.inkMuted} size={16} strokeWidth={2} style={{ marginTop: 2 }} />
        <Text className="flex-1 font-body text-caption text-ink-muted">
          Clients get a reminder email at 9am the day before each session. If they reply, it comes to you.
        </Text>
      </View>
    </>
  );
}

export default function ScheduleScreen() {
  const insets = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();
  const { loaded, problem } = useSchedule();
  const [view, setView] = useState<ScheduleView>("hours");
  // Booking sits right of Hours in the switch, so it slides in from the right (and Hours from the left)
  const [viewMove, setViewMove] = useState<{ view: ScheduleView; direction: FadeDirection }>({
    view,
    direction: "none",
  });
  if (viewMove.view !== view) {
    setViewMove({ view, direction: directionBetween(viewMove.view, view, ["hours", "booking"]) });
  }

  return (
    <ScrollView
      className="flex-1 bg-paper"
      // Starts below the status bar, like the other tabs, so content doesn't scroll under the notch
      style={{ marginTop: insets.top }}
      contentContainerStyle={{ paddingTop: space.lg, paddingBottom: tabBarInset }}
    >
      <View className="px-xl">
        <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">Schedule</Text>
        <Text className="mt-xs font-display text-title text-ink">
          {view === "hours" ? (
            <>
              Your <Emphasis>working week</Emphasis>
            </>
          ) : (
            <>
              How clients <Emphasis>book</Emphasis>
            </>
          )}
        </Text>

        <View className="mt-xl">
          <SegmentedControl options={VIEWS} value={view} onChange={setView} />
        </View>

        {/* Problems saving; a failed load is shown in place of the hours and places below */}
        {loaded && problem && (
          <View className="mt-lg">
            <ScheduleNotice />
          </View>
        )}

        <FadeIn trigger={view} direction={viewMove.direction} style={{ marginTop: space.xxl }}>
          {view === "hours" ? <HoursView /> : <BookingView />}
        </FadeIn>
      </View>
    </ScrollView>
  );
}
