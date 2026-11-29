import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { CapacityBar } from "@/components/CapacityBar";
import { Emphasis } from "@/components/Emphasis";
import { staggeredEntering } from "@/components/FadeIn";
import type { WeeklySchedule } from "@/data/schedule";
import { describeLocation, type Session } from "@/data/sessions";
import { formatDuration } from "@/lib/dates";
import { describeDaysOff, describeWeek, describeWeekDay, groupWeek } from "@/lib/weekView";
import { colors, space } from "@/theme";

type WeekAgendaProps = {
  /** Monday to Sunday of the week shown */
  days: Date[];
  /** That week's sessions (cancelled ones are already left out) */
  sessions: Session[];
  schedule: WeeklySchedule;
  /** "this week", "next week"…, for the heading */
  weekWords: string;
  /** "Today", "Tomorrow" or nothing, for a date */
  dayNote: (date: string) => string | undefined;
  /** Opens one day in the day view */
  onOpenDay: (date: string) => void;
};

/** The count beside a day: plain, or a yellow badge when it's over the daily limit */
function DayCount({ count, capacity, working }: { count: number; capacity: number | null; working: boolean }) {
  if (capacity !== null && count > capacity) {
    const over = count - capacity;
    return (
      <View className="rounded-pill bg-yellow px-sm py-xs">
        <Text className="font-body-bold text-caption text-ink">
          {count} sessions · {over} over your limit
        </Text>
      </View>
    );
  }
  const text = count === 0 ? "Nothing booked" : `${count} ${count === 1 ? "session" : "sessions"}`;
  return <Text className="font-body text-caption text-ink-muted">{working ? text : `${text} · day off`}</Text>;
}

function SessionRow({ session, typeName }: { session: Session; typeName?: string }) {
  const done = session.status !== "upcoming";
  const where = describeLocation(session.location);
  const length = formatDuration(session.durationMinutes);
  const detail = typeName ? `${typeName} · ${length}` : length;

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/session/[id]", params: { id: session.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${session.startsAt}, ${session.clientName}, ${detail}, ${where}`}
      className="min-h-16 flex-row items-center gap-md border-b border-ink-line py-md active:bg-ink-wash"
    >
      <Text numberOfLines={1} className={`min-w-14 font-display text-body ${done ? "text-ink-faint" : "text-ink"}`}>
        {session.startsAt}
      </Text>
      <View className="flex-1">
        <Text className={`font-body-bold text-body ${done ? "text-ink-faint" : "text-ink"}`}>{session.clientName}</Text>
        <Text className="font-body text-caption text-ink-muted">{detail}</Text>
      </View>
      <View className={`rounded-pill px-sm py-xs ${session.location.kind === "remote" ? "bg-ink-wash" : "bg-mint"}`}>
        <Text className="font-body text-caption text-ink">{where}</Text>
      </View>
    </Pressable>
  );
}

/**
 * Today's week view (APP-21): every session of one week on one screen, day by day. Days off fold into a
 * quiet line, and a day over the daily limit gets a yellow badge. Tapping a day opens it in the day view.
 */
export function WeekAgenda({ days, sessions, schedule, weekWords, dayNote, onOpenDay }: WeekAgendaProps) {
  const groups = groupWeek(days, sessions, schedule);
  const total = sessions.length;
  const summary = describeWeek(groups);
  const typeName = (id?: string) => schedule.sessionTypes.find((t) => t.id === id)?.name;

  return (
    <View>
      {total === 0 ? (
        <Text className="font-display text-heading text-ink">
          A <Emphasis>clear</Emphasis> week.
        </Text>
      ) : (
        <Text className="font-display text-heading text-ink">
          <Emphasis>{total}</Emphasis> {total === 1 ? "session" : "sessions"} {weekWords}.
        </Text>
      )}
      {summary !== "" && <Text className="mt-sm font-body text-body text-ink-soft">{summary}</Text>}

      {groups.map((group, i) => (
        // Reanimated views ignore className, so the spacing is a style
        <Animated.View
          key={group.kind === "off" ? group.dates[0] : group.date}
          entering={staggeredEntering(i, 1)}
          style={{ marginTop: space.xl }}
        >
          {group.kind === "off" ? (
            <View className="border-b border-ink-line pb-sm">
              <Text className="font-body-bold text-body text-ink">{describeDaysOff(group.dates)}</Text>
              <Text className="mt-xs font-body text-caption text-ink-muted">
                {group.dates.length === 1 ? "Day off" : "Days off"}
              </Text>
            </View>
          ) : (
            <>
              <Pressable
                onPress={() => onOpenDay(group.date)}
                accessibilityRole="button"
                accessibilityHint="Opens this day"
                className="min-h-11 flex-row flex-wrap items-center justify-between gap-sm border-b border-ink-line pb-sm active:opacity-60"
              >
                <View>
                  <View className="flex-row items-center gap-xs">
                    <Text className="font-body-bold text-body text-ink">{describeWeekDay(group.date)}</Text>
                    {dayNote(group.date) && (
                      <Text className="font-body text-body text-ink-muted">{dayNote(group.date)}</Text>
                    )}
                    <ChevronRight color={colors.inkMuted} size={16} strokeWidth={2} />
                  </View>
                  {/* How full the day is, the same bar as in the week strip */}
                  <CapacityBar count={group.sessions.length} capacity={schedule.dailyCapacity} />
                </View>
                <DayCount count={group.sessions.length} capacity={schedule.dailyCapacity} working={group.working} />
              </Pressable>
              {group.sessions.map((session) => (
                <SessionRow key={session.id} session={session} typeName={typeName(session.sessionTypeId)} />
              ))}
            </>
          )}
        </Animated.View>
      ))}
    </View>
  );
}
