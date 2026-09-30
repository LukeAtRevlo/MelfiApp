import { Settings } from "lucide-react-native";
import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Emphasis } from "@/components/Emphasis";
import { useTabBarInset } from "@/components/FloatingTabBar";
import { IconButton } from "@/components/IconButton";
import { InsightCard } from "@/components/InsightCard";
import { SessionTimeline } from "@/components/SessionTimeline";
import { WeekStrip } from "@/components/WeekStrip";
import { getSessionsForWeek, sortByStartTime } from "@/data/sessions";
import { toDateKey, weekDays } from "@/lib/dates";
import { getWeekInsight } from "@/lib/insights";
import { useSchedule } from "@/state/schedule";
import { space } from "@/theme";

export default function TodayScreen() {
  const insets = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();
  const { dailyCapacity } = useSchedule().schedule;
  const now = new Date();
  const today = toDateKey(now);
  const [selectedDate, setSelectedDate] = useState(today);

  const days = useMemo(() => weekDays(new Date()), []);
  const weekSessions = useMemo(() => getSessionsForWeek(new Date()), []);

  const sessionCounts: Record<string, number> = {};
  for (const session of weekSessions) {
    sessionCounts[session.date] = (sessionCounts[session.date] ?? 0) + 1;
  }

  const insight = getWeekInsight(days, sessionCounts, dailyCapacity);
  const insightAction = insight.action;

  const isToday = selectedDate === today;
  const sessions = sortByStartTime(
    weekSessions.filter((s) => s.date === selectedDate),
  );
  const nextSession = isToday ? sessions.find((s) => s.status === "upcoming") : undefined;

  const selectedDay =
    days.find((day) => toDateKey(day) === selectedDate) ?? now;
  const dateLabel = selectedDay.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const todayWeekday = now.toLocaleDateString("en-GB", { weekday: "long" });
  const todayDate = now.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  const when = isToday
    ? "today"
    : `on ${selectedDay.toLocaleDateString("en-GB", { weekday: "long" })}`;

  return (
    <ScrollView
      className="flex-1 bg-paper"
      contentContainerStyle={{
        paddingTop: insets.top + space.lg,
        paddingBottom: tabBarInset,
      }}
    >
      <View className="flex-row items-center justify-between gap-md px-xl">
        <View className="flex-1">
          <Text className="font-body text-caption uppercase tracking-wider text-ink-faint">Today</Text>
          <Text className="mt-xs font-display text-title text-ink">
            {todayWeekday} <Emphasis>{todayDate}</Emphasis>
          </Text>
        </View>
        {/* TODO: open the settings page once it exists */}
        <IconButton icon={Settings} label="Settings" />
      </View>

      <View className="mt-xxl px-lg">
        <WeekStrip
          days={days}
          selectedDate={selectedDate}
          today={today}
          sessionCounts={sessionCounts}
          capacity={dailyCapacity}
          onSelect={setSelectedDate}
        />
      </View>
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

      <View className="mt-xxxl px-xl">
        {/* The header already names today, so only label other days */}
        {!isToday && (
          <Text className="mb-sm font-body text-caption uppercase tracking-wider text-ink-faint">
            {dateLabel}
          </Text>
        )}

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

        <View className="mt-xxxl">
          <SessionTimeline
            sessions={sessions}
            nextSessionId={nextSession?.id}
          />
        </View>
      </View>
    </ScrollView>
  );
}
