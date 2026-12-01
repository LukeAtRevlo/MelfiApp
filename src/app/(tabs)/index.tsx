import { router } from "expo-router";
import { Bell, CalendarSearch, ChevronLeft, ChevronRight, Clock, Settings } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge } from "@/components/Badge";
import { Emphasis } from "@/components/Emphasis";
import { FadeIn, directionBetween, type FadeDirection } from "@/components/FadeIn";
import { GettingStarted } from "@/components/GettingStarted";
import { NextSessionCard } from "@/components/NextSessionCard";
import { useTabBarInset } from "@/components/FloatingTabBar";
import { IconButton } from "@/components/IconButton";
import { UpdatesCard } from "@/components/UpdatesCard";
import { ScheduleNotice } from "@/components/ScheduleNotice";
import { SegmentedControl } from "@/components/SegmentedControl";
import { SessionsGate } from "@/components/SessionsGate";
import { TextLink } from "@/components/TextLink";
import { SessionTimeline } from "@/components/SessionTimeline";
import { WeekAgenda } from "@/components/WeekAgenda";
import { WeekStrip } from "@/components/WeekStrip";
import { getExternalEventsForWeek } from "@/data/externalEvents";
import { describeHours, hoursForDate, isChanged } from "@/data/schedule";
import { countByDate, sortByStartTime } from "@/data/sessions";
import { addDays, fromDateKey, relativeDay, startOfWeek, toDateKey, weekDays } from "@/lib/dates";
import { useCalendars } from "@/state/calendars";
import { useAppLock } from "@/state/appLock";
import { useUpdates } from "@/state/updates";
import { usePullToRefresh } from "@/state/refresh";
import { useSchedule } from "@/state/schedule";
import { useSessions } from "@/state/sessions";
import { useViewDate } from "@/state/viewDate";
import { colors, space } from "@/theme";

const shortDate = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

type TodayView = "day" | "week";
const VIEWS = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
] as const;

/** "this week", "next week", "last week" or "that week", for the week view's heading */
function weekWords(monday: Date, now: Date) {
  const weeks = Math.round((monday.getTime() - startOfWeek(now).getTime()) / (7 * 86_400_000));
  return weeks === 0 ? "this week" : weeks === 1 ? "next week" : weeks === -1 ? "last week" : "that week";
}

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const { refreshing, onRefresh } = usePullToRefresh();
  const tabBarInset = useTabBarInset();
  const { schedule, loaded: scheduleLoaded } = useSchedule();
  const { dailyCapacity } = schedule;
  const { connections } = useCalendars();
  const { unread } = useUpdates();

  // SH-25: once, after setting up (or on first opening this version), offer the app lock. Never again
  const appLock = useAppLock();
  const offerLock = appLock.ready && !appLock.asked && !appLock.enabled && appLock.method.available;
  useEffect(() => {
    if (!offerLock) return;
    // A moment after Today appears, so it doesn't arrive mid-transition
    const timer = setTimeout(() => router.push("/app-lock-prompt"), 800);
    return () => clearTimeout(timer);
  }, [offerLock]);
  const now = new Date();
  const today = toDateKey(now);
  const { viewDate: selectedDate, setViewDate: setSelectedDate } = useViewDate();
  // One day in detail, or the whole week on one screen (APP-21)
  const [view, setView] = useState<TodayView>("day");
  // Which way the date last moved, so the day slides in from that side (later dates from the right)
  const [dateMove, setDateMove] = useState<{ date: string; direction: FadeDirection }>({
    date: selectedDate,
    direction: "none",
  });
  if (dateMove.date !== selectedDate) {
    setDateMove({ date: selectedDate, direction: directionBetween(dateMove.date, selectedDate) });
  }
  const { sessionsForWeek, requestWeeks, upcomingSessions } = useSessions();
  useEffect(() => {
    const day = fromDateKey(selectedDate);
    requestWeeks([addDays(day, -7), day, addDays(day, 7)]);
  }, [selectedDate, requestWeeks]);
  const countsForWeek = useCallback((monday: Date) => countByDate(sessionsForWeek(monday)), [sessionsForWeek]);
  // No hours that day (usual week or a one-off change): the strip shows it as "Off"
  const isDayOff = useCallback((date: string) => hoursForDate(schedule, date).length === 0, [schedule]);

  // The week on screen, which can be any week; the insight always looks at this week
  const selectedDay = fromDateKey(selectedDate);
  const weekKey = toDateKey(startOfWeek(selectedDay));
  const isThisWeek = weekKey === toDateKey(startOfWeek(now));
  const days = weekDays(selectedDay);
  const weekSessions = sessionsForWeek(selectedDay);
  const weekEvents = getExternalEventsForWeek(
    selectedDay,
    connections.map((c) => c.provider),
  );

  const weekLabel = isThisWeek ? "This week" : `${shortDate(days[0])} – ${shortDate(days[6])}`;

  const isToday = selectedDate === today;
  const sessions = sortByStartTime(
    weekSessions.filter((s) => s.date === selectedDate),
  );
  const events = weekEvents.filter((e) => e.date === selectedDate);
  const nextSession = isToday ? sessions.find((s) => s.status === "upcoming") : undefined;
  // The soonest session on a later day than the one showing (loaded up to eight weeks ahead)
  const nextAfter = upcomingSessions.find((s) => s.date > selectedDate);

  const dayHours = hoursForDate(schedule, selectedDate);
  const dayChanged = isChanged(schedule, selectedDate);
  const hoursText = dayHours.length ? describeHours(dayHours) : "Day off";
  const canChangeDay = selectedDate >= today;

  // The header follows the day being shown, with how far it is from today above it
  const shownWeekday = selectedDay.toLocaleDateString("en-GB", { weekday: "long" });
  const shownDate = selectedDay.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  const when = isToday
    ? "today"
    : `on ${selectedDay.toLocaleDateString("en-GB", { weekday: "long" })}`;

  return (
    <ScrollView
      className="flex-1 bg-paper"
      // Starts below the status bar, so the pull-to-refresh spinner appears there and not under the notch
      style={{ marginTop: insets.top }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} />}
      contentContainerStyle={{
        paddingTop: space.lg,
        paddingBottom: tabBarInset,
      }}
    >
      <View className="flex-row items-center justify-between gap-md px-xl">
        {/* Tapping the date opens "Go to a date", like the calendar button beside it */}
        <Pressable
          onPress={() => router.push("/go-to-date")}
          accessibilityRole="button"
          accessibilityLabel={`${relativeDay(selectedDate, now)}, ${shownWeekday} ${shownDate}`}
          accessibilityHint="Go to a date"
          className="flex-1 active:opacity-60"
        >
          <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">
            {relativeDay(selectedDate, now)}
          </Text>
          <Text accessibilityLiveRegion="polite" className="mt-xs font-display text-title text-ink">
            {shownWeekday} <Emphasis>{shownDate}</Emphasis>
          </Text>
        </Pressable>
        <View className="flex-row gap-sm">
          <IconButton icon={CalendarSearch} label="Go to a date" onPress={() => router.push("/go-to-date")} />
          <IconButton
            icon={Bell}
            label={unread > 0 ? `Updates, ${unread} new` : "Updates"}
            badge={unread}
            onPress={() => router.push("/updates")}
          />
          <IconButton icon={Settings} label="Settings" onPress={() => router.push("/settings")} />
        </View>
      </View>

      {/* APP-26: "12 updates · 2 need you", opening Updates. Hidden when nothing's new or needs you */}
      <View className="mt-lg px-xl">
        <UpdatesCard />
      </View>

      <View className="mt-lg px-xl">
        <ScheduleNotice />
      </View>

      <View className="mt-lg px-xl">
        <SegmentedControl options={VIEWS} value={view} onChange={setView} />
      </View>

      {view === "week" ? (
        <>
          {/* Week by week with the arrows; "This week" appears once you've moved away */}
          <View className="mt-xl flex-row items-center justify-between gap-sm px-xl">
            <IconButton icon={ChevronLeft} label="Previous week" onPress={() => setSelectedDate(toDateKey(addDays(selectedDay, -7)))} />
            <View className="flex-1 items-center">
              <Text accessibilityLiveRegion="polite" className="font-body-bold text-body text-ink">
                {weekLabel}
              </Text>
              {isThisWeek ? (
                <Text className="font-body text-caption text-ink-muted">
                  {shortDate(days[0])} – {shortDate(days[6])}
                </Text>
              ) : (
                <TextLink label="This week" onPress={() => setSelectedDate(today)} accessibilityHint="Shows this week" />
              )}
            </View>
            <IconButton icon={ChevronRight} label="Next week" onPress={() => setSelectedDate(toDateKey(addDays(selectedDay, 7)))} />
          </View>

          {/* Slides in from the side the week moved towards; the days then follow one by one */}
          <FadeIn trigger={weekKey} direction={dateMove.direction} style={{ marginTop: space.xxl, paddingHorizontal: space.xl }}>
            <SessionsGate date={selectedDate}>
              <WeekAgenda
                days={days}
                sessions={weekSessions}
                schedule={schedule}
                weekWords={weekWords(days[0], now)}
                dayNote={(date) => (date === today ? "Today" : date === toDateKey(addDays(now, 1)) ? "Tomorrow" : undefined)}
                onOpenDay={(date) => {
                  setSelectedDate(date);
                  setView("day");
                }}
              />
            </SessionsGate>
          </FadeIn>
        </>
      ) : (
        <>
          {/* Swipe the strip for other weeks; "Today" appears once you've moved away */}
          <View className="mt-xl min-h-11 flex-row items-center justify-between px-xl">
            <Text accessibilityLiveRegion="polite" className="font-body-bold text-body text-ink">
              {weekLabel}
            </Text>
            {!isToday && (
              <TextLink label="Back to today" onPress={() => setSelectedDate(today)} accessibilityHint="Shows today's sessions" />
            )}
          </View>

          <View className="mt-sm">
            <WeekStrip
              selectedDate={selectedDate}
              today={today}
              countsForWeek={countsForWeek}
              capacity={dailyCapacity}
              onSelect={setSelectedDate}
              isDayOff={scheduleLoaded ? isDayOff : undefined}
            />
          </View>
          {/* New accounts: add a client, then book. Hides itself once both are done */}
          <GettingStarted />

          {/* Slides in again whenever another date is picked; the session cards then follow one by one */}
          <FadeIn
            trigger={selectedDate}
            direction={dateMove.direction}
            style={{ marginTop: space.xxxl, paddingHorizontal: space.xl }}
          >
            <SessionsGate date={selectedDate}>
              {sessions.length === 0 ? (
                <Text className="font-display text-heading text-ink">
                  A <Emphasis>clear</Emphasis> day.
                </Text>
              ) : (
                <Text className="font-display text-heading text-ink">
                  <Emphasis>{sessions.length}</Emphasis>{" "}
                  {sessions.length === 1 ? "session" : "sessions"} {when}.
                </Text>
              )}

              {/* This day's working hours, with a shortcut to change just this date. Hidden until the real hours
                  have loaded; the notice at the top explains if they can't */}
              {scheduleLoaded && (
                <Pressable
                  onPress={() => router.push(`/date/${selectedDate}`)}
                  disabled={!canChangeDay}
                  accessibilityRole="button"
                  accessibilityLabel={`Working hours ${when}: ${hoursText}${dayChanged ? ", changed" : ""}`}
                  accessibilityHint={canChangeDay ? "Change the hours for this day only" : undefined}
                  className="mt-md min-h-11 flex-row flex-wrap items-center gap-sm self-start active:opacity-60"
                >
                  <Clock color={colors.inkMuted} size={16} strokeWidth={2} />
                  <Text className="font-body text-body text-ink-muted">{hoursText}</Text>
                  {dayChanged && <Badge label="Changed" tone="emphasis" />}
                  {canChangeDay && (
                    <View className="flex-row items-center">
                      <Text className="font-body-bold text-body text-ink">Change</Text>
                      <ChevronRight color={colors.ink} size={16} strokeWidth={2.25} />
                    </View>
                  )}
                </Pressable>
              )}

              {/* A clear day: point to the next session after it, so there's always somewhere to go */}
              {sessions.length === 0 && nextAfter && (
                <View className="mt-xl">
                  <NextSessionCard session={nextAfter} onPress={() => setSelectedDate(nextAfter.date)} />
                </View>
              )}

              <View className="mt-xxxl">
                <SessionTimeline
                  sessions={sessions}
                  events={events}
                  nextSessionId={nextSession?.id}
                />
              </View>
            </SessionsGate>
          </FadeIn>
        </>
      )}
    </ScrollView>
  );
}
