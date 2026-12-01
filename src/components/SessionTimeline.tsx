import { router } from "expo-router";
import { CalendarDays, Check, MapPin, Send, Video } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { Badge } from "@/components/Badge";
import { staggeredEntering } from "@/components/FadeIn";
import type { ExternalEvent } from "@/data/externalEvents";
import { describeLocation, type Session } from "@/data/sessions";
import { minutesSinceMidnight, toDateKey } from "@/lib/dates";
import { clockTime, type Gap } from "@/lib/dayGaps";
import { PROVIDER_NAMES } from "@/state/calendars";
import { colors, shadows, space } from "@/theme";

type SessionTimelineProps = {
  sessions: Session[];
  /** Events from connected calendars, shown quietly between sessions */
  events?: ExternalEvent[];
  /** The next session to happen, marked with an "Up next" badge */
  nextSessionId?: string;
  /** Free time between sessions (room for one), shown as dashed rows that open "Send a booking link" */
  gaps?: Gap[];
  /** Decides which events are over; sessions carry their own status */
  now?: Date;
};

function TimeColumn({ time, detail, faded }: { time: string; detail: string; faded: boolean }) {
  return (
    // At least 64 wide so the times line up, but free to grow: a fixed width wrapped "09:00" onto two lines
    // on Android and with larger text
    <View className="mr-md min-w-16 pt-lg">
      <Text numberOfLines={1} className={`font-display text-lead ${faded ? "text-ink-faint" : "text-ink"}`}>
        {time}
      </Text>
      <Text className="font-body text-caption text-ink-faint">{detail}</Text>
    </View>
  );
}

function SessionRow({ session, isNext }: { session: Session; isNext: boolean }) {
  // Finished either way: attended (Done) or not ("Did not attend"); both sink into the grey card
  const isCompleted = session.status !== "upcoming";
  const isNoShow = session.status === "no-show";
  const where = describeLocation(session.location);
  const LocationIcon = session.location.kind === "remote" ? Video : MapPin;

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/session/[id]", params: { id: session.id } })}
      accessibilityRole="button"
      accessibilityHint="Opens the session to move, cancel or mark it"
      accessibilityLabel={[
        `${session.clientName} at ${session.startsAt}`,
        `${session.durationMinutes} minutes`,
        where,
        isNoShow ? "did not attend" : isCompleted ? "done" : isNext ? "up next" : undefined,
      ]
        .filter(Boolean)
        .join(", ")}
      className="flex-row active:opacity-70"
    >
      <TimeColumn time={session.startsAt} detail={`${session.durationMinutes} min`} faded={isCompleted} />

      <View
        className={`flex-1 rounded-card p-lg ${isCompleted ? "bg-ink-wash" : "bg-white"}`}
        style={isCompleted ? undefined : shadows.card}
      >
        <View className="flex-row items-center justify-between gap-sm">
          <Text className={`flex-shrink font-body-bold text-body ${isCompleted ? "text-ink-muted" : "text-ink"}`}>
            {session.clientName}
          </Text>
          {isNext && <Badge label="Up next" tone="emphasis" />}
          {isNoShow && <Text className="font-body-bold text-caption text-ink-soft">Did not attend</Text>}
          {isCompleted && !isNoShow && (
            <View className="flex-row items-center gap-xs">
              <Text className="font-body-bold text-caption text-ink-soft">Done</Text>
              <View className="h-6 w-6 items-center justify-center rounded-pill bg-ink">
                <Check color={colors.paper} size={14} strokeWidth={3} />
              </View>
            </View>
          )}
        </View>

        <View className="mt-xs flex-row items-center gap-xs">
          <LocationIcon color={isCompleted ? colors.inkFaint : colors.inkMuted} size={14} strokeWidth={2} />
          <Text className={`font-body text-caption ${isCompleted ? "text-ink-faint" : "text-ink-muted"}`}>{where}</Text>
        </View>
      </View>
    </Pressable>
  );
}

/** Another calendar's event: a quiet dashed outline, so it reads as busy time rather than a session. */
function EventRow({ event }: { event: ExternalEvent }) {
  const source = PROVIDER_NAMES[event.provider].full;

  return (
    <View
      accessible
      accessibilityLabel={`${event.title}, ${event.startsAt} to ${event.endsAt}, from ${source}`}
      className="flex-row"
    >
      <TimeColumn time={event.startsAt} detail={`to ${event.endsAt}`} faded />
      <View className="flex-1 rounded-card border border-dashed border-ink-line px-lg py-md">
        <Text className="font-body text-body text-ink-muted">{event.title}</Text>
        <View className="mt-xs flex-row items-center gap-xs">
          <CalendarDays color={colors.inkFaint} size={14} strokeWidth={2} />
          <Text className="font-body text-caption text-ink-faint">{source}</Text>
        </View>
      </View>
    </View>
  );
}

/** Free time worth filling: a dashed row, like other calendars' busy time, that offers a booking link */
function GapRow({ gap }: { gap: Gap }) {
  const from = clockTime(gap.start);
  const to = clockTime(gap.end);
  return (
    <Pressable
      onPress={() => router.push("/booking-link")}
      accessibilityRole="button"
      accessibilityLabel={`Free from ${from} to ${to}`}
      accessibilityHint="Send a client a booking link"
      className="flex-row active:opacity-70"
    >
      <TimeColumn time={from} detail={`to ${to}`} faded />
      <View className="flex-1 flex-row items-center gap-md rounded-card border border-dashed border-ink-line px-lg py-md">
        <View className="flex-1">
          <Text className="font-body text-body text-ink-muted">
            Free {from}–{to}
          </Text>
          <Text className="mt-xs font-body text-caption text-ink-faint">Room for a session</Text>
        </View>
        <View className="flex-row items-center gap-xs">
          <Send color={colors.ink} size={14} strokeWidth={2} />
          <Text className="font-body-bold text-caption text-ink">Send a link</Text>
        </View>
      </View>
    </Pressable>
  );
}

type Item =
  | { kind: "session"; at: string; done: boolean; session: Session }
  | { kind: "event"; at: string; done: boolean; event: ExternalEvent }
  | { kind: "gap"; at: string; done: boolean; gap: Gap };

function TimelineItem({ item, nextSessionId }: { item: Item; nextSessionId?: string }) {
  if (item.kind === "gap") return <GapRow gap={item.gap} />;
  return item.kind === "session" ? (
    <SessionRow session={item.session} isNext={item.session.id === nextSessionId} />
  ) : (
    <EventRow event={item.event} />
  );
}

/**
 * The day with what's still to come first, in time order, then what's already happened under
 * "Earlier today". Times down the left, a card per item on the right.
 * Upcoming sessions are lifted off the page; completed ones sink into a grey card with an ink tick;
 * other calendars' events sit quietly in a dashed outline.
 */
export function SessionTimeline({ sessions, events = [], nextSessionId, gaps = [], now = new Date() }: SessionTimelineProps) {
  const today = toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const eventIsOver = (event: ExternalEvent) =>
    event.date < today || (event.date === today && minutesSinceMidnight(event.endsAt) <= nowMinutes);

  const items: Item[] = [
    ...sessions.map((session) => ({
      kind: "session" as const,
      at: session.startsAt,
      done: session.status !== "upcoming",
      session,
    })),
    ...events.map((event) => ({ kind: "event" as const, at: event.startsAt, done: eventIsOver(event), event })),
    // Gaps are only ever from now on, so they're never "earlier today"
    ...gaps.map((gap) => ({ kind: "gap" as const, at: clockTime(gap.start), done: false, gap })),
  ].sort((a, b) => minutesSinceMidnight(a.at) - minutesSinceMidnight(b.at));

  const comingUp = items.filter((item) => !item.done);
  const earlier = items.filter((item) => item.done);
  const keyOf = (item: Item) =>
    item.kind === "session" ? item.session.id : item.kind === "event" ? item.event.id : `gap-${item.gap.start}`;

  const hasEarlierLabel = comingUp.length > 0 && earlier.length > 0;
  // Each row rises in a moment after the one before, one beat after the day's summary above
  const enter = (order: number) => staggeredEntering(order, 1);

  return (
    <View className="gap-md">
      {comingUp.map((item, i) => (
        <Animated.View key={keyOf(item)} entering={enter(i)}>
          <TimelineItem item={item} nextSessionId={nextSessionId} />
        </Animated.View>
      ))}

      {/* Only labelled when it follows sessions still to come, i.e. partway through today */}
      {hasEarlierLabel && (
        <Animated.View entering={enter(comingUp.length)} style={{ marginTop: space.lg }}>
          <Text accessibilityRole="header" className="font-body text-caption uppercase tracking-wider text-ink-faint">
            Earlier today
          </Text>
        </Animated.View>
      )}

      {earlier.map((item, i) => (
        <Animated.View key={keyOf(item)} entering={enter(comingUp.length + (hasEarlierLabel ? 1 : 0) + i)}>
          <TimelineItem item={item} />
        </Animated.View>
      ))}
    </View>
  );
}
