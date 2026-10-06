import { router } from "expo-router";
import { CalendarDays, CalendarSearch, ChevronRight, Clock, Settings, X } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Emphasis } from "@/components/Emphasis";
import { FadeIn, directionBetween, type FadeDirection } from "@/components/FadeIn";
import { GettingStarted } from "@/components/GettingStarted";
import { NextSessionCard } from "@/components/NextSessionCard";
import { useTabBarInset } from "@/components/FloatingTabBar";
import { IconButton } from "@/components/IconButton";
import { InsightCard } from "@/components/InsightCard";
import { ScheduleNotice } from "@/components/ScheduleNotice";
import { SessionsGate } from "@/components/SessionsGate";
import { TextLink } from "@/components/TextLink";
import { SessionTimeline } from "@/components/SessionTimeline";
import { WeekStrip } from "@/components/WeekStrip";
import { getExternalEventsForWeek } from "@/data/externalEvents";
import { describeHours, hoursForDate, isChanged } from "@/data/schedule";
import { countByDate, sortByStartTime } from "@/data/sessions";
import { addDays, fromDateKey, relativeDay, startOfWeek, toDateKey, weekDays } from "@/lib/dates";
import { getWeekInsight } from "@/lib/insights";
import { useCalendars } from "@/state/calendars";
import { useProfile } from "@/state/profile";
import { usePullToRefresh } from "@/state/refresh";
import { useSchedule } from "@/state/schedule";
import { useSessions } from "@/state/sessions";
import { useViewDate } from "@/state/viewDate";
import { colors, space } from "@/theme";

const shortDate = (date: Date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const { refreshing, onRefresh } = usePullToRefresh();
  const tabBarInset = useTabBarInset();
  const { schedule, loaded: scheduleLoaded } = useSchedule();
  const { dailyCapacity } = schedule;
  const { connections, promptDismissed, dismissPrompt } = useCalendars();
  const { showInsights } = useProfile();
  const now = new Date();
  const today = toDateKey(now);
  const { viewDate: selectedDate, setViewDate: setSelectedDate } = useViewDate();
  // Which way the date last moved, so the day slides in from that side (later dates from the right)
  const [dateMove, setDateMove] = useState<{ date: string; direction: FadeDirection }>({
    date: selectedDate,
    direction: "none",
  });
  if (dateMove.date !== selectedDate) {
    setDateMove({ date: selectedDate, direction: directionBetween(dateMove.date, selectedDate) });
  }
  const { sessionsForWeek, weekStatus, requestWeeks, upcomingSessions } = useSessions();
  useEffect(() => {
    const day = fromDateKey(selectedDate);
    requestWeeks([addDays(day, -7), day, addDays(day, 7)]);
  }, [selectedDate, requestWeeks]);
  const countsForWeek = useCallback((monday: Date) => countByDate(sessionsForWeek(monday)), [sessionsForWeek]);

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

  // Written from this week's sessions, so only once they've arrived
  const insightReady = weekStatus(now) === "loaded";
  const insight = getWeekInsight(weekDays(now), countByDate(sessionsForWeek(now)), dailyCapacity);

  const weekLabel = isThisWeek ? "This week" : `${shortDate(days[0])} – ${shortDate(days[6])}`;
  const insightAction = insight.action;

  const isToday = selectedDate === today;
  const sessions = sortByStartTime(
    weekSessions.filter((s) => s.date === selectedDate),
  );
  const events = weekEvents.filter((e) => e.date === selectedDate);
  const nextSession = isToday ? sessions.find((s) => s.status === "upcoming") : undefined;
  // The soonest session on a later day than the one showing (loaded up to eight weeks ahead)
  const nextAfter = upcomingSessions.find((s) => s.date > selectedDate);
  const showCalendarPrompt = connections.length === 0 && !promptDismissed;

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
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} />}
      contentContainerStyle={{
        paddingTop: insets.top + space.lg,
        paddingBottom: tabBarInset,
      }}
    >
      <View className="flex-row items-center justify-between gap-md px-xl">
        <View className="flex-1">
          <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">
            {relativeDay(selectedDate, now)}
          </Text>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" className="mt-xs font-display text-title text-ink">
            {shownWeekday} <Emphasis>{shownDate}</Emphasis>
          </Text>
        </View>
        <View className="flex-row gap-sm">
          <IconButton icon={CalendarSearch} label="Go to a date" onPress={() => router.push("/go-to-date")} />
          <IconButton icon={Settings} label="Settings" onPress={() => router.push("/settings")} />
        </View>
      </View>

      <View className="mt-lg px-xl">
        <ScheduleNotice />
      </View>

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
        />
      </View>
      {/* About this week, so only shown while it's on screen. Can be switched off in Settings → Insights */}
      {showInsights && isThisWeek && insightReady && (
        <View className="mt-xxl px-xl">
          <InsightCard
            label={insight.label}
            message={insight.message}
            highlight={insight.highlight}
            actionLabel={insightAction?.label}
            onAction={
              insightAction && (() => setSelectedDate(insightAction.date))
            }
          />
        </View>
      )}

      {/* New accounts: add a client, then book. Hides itself once both are done */}
      <GettingStarted />

      {/* Shown once, until a calendar is connected or the card is dismissed */}
      {showCalendarPrompt && (
        <View className={`mx-xl rounded-card border border-ink-line bg-white p-lg ${showInsights && isThisWeek && insightReady ? "mt-md" : "mt-xxl"}`}>
          <View className="flex-row items-start gap-md">
            <CalendarDays color={colors.ink} size={20} strokeWidth={2} />
            <Text className="flex-1 font-body text-body text-ink">
              Connect Google or Outlook so your busy times are kept free.
            </Text>
            <Pressable
              onPress={dismissPrompt}
              accessibilityRole="button"
              accessibilityLabel="Dismiss"
              hitSlop={12}
              className="-mr-xs -mt-xs h-8 w-8 items-center justify-center rounded-pill active:bg-ink-wash"
            >
              <X color={colors.inkMuted} size={18} strokeWidth={2} />
            </Pressable>
          </View>
          <View className="ml-xxxl mt-md">
            <Button label="Connect calendar" variant="quiet" onPress={() => router.push("/settings/calendars")} />
          </View>
        </View>
      )}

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
    </ScrollView>
  );
}
