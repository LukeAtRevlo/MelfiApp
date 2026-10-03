import { CalendarDays, Check, MapPin, Video } from "lucide-react-native";
import { Text, View } from "react-native";

import { Badge } from "@/components/Badge";
import type { ExternalEvent } from "@/data/externalEvents";
import { describeLocation, type Session } from "@/data/sessions";
import { minutesSinceMidnight, toDateKey } from "@/lib/dates";
import { PROVIDER_NAMES } from "@/state/calendars";
import { colors, shadows } from "@/theme";

type SessionTimelineProps = {
  sessions: Session[];
  /** Events from connected calendars, shown quietly between sessions */
  events?: ExternalEvent[];
  /** The next session to happen, marked with an "Up next" badge */
  nextSessionId?: string;
  /** Decides which events are over; sessions carry their own status */
  now?: Date;
};

function TimeColumn({ time, detail, faded }: { time: string; detail: string; faded: boolean }) {
  return (
    <View className="mr-md w-16 pt-lg">
      <Text className={`font-display text-lead ${faded ? "text-ink-faint" : "text-ink"}`}>{time}</Text>
      <Text className="font-body text-caption text-ink-faint">{detail}</Text>
    </View>
  );
}

function SessionRow({ session, isNext }: { session: Session; isNext: boolean }) {
  const isCompleted = session.status === "completed";
  const where = describeLocation(session.location);
  const LocationIcon = session.location.kind === "remote" ? Video : MapPin;

  return (
    <View
      accessible
      accessibilityLabel={[
        `${session.clientName} at ${session.startsAt}`,
        `${session.durationMinutes} minutes`,
        where,
        isCompleted ? "done" : isNext ? "up next" : undefined,
      ]
        .filter(Boolean)
        .join(", ")}
      className="flex-row"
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
          {isCompleted && (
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
    </View>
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

type Item =
  | { kind: "session"; at: string; done: boolean; session: Session }
  | { kind: "event"; at: string; done: boolean; event: ExternalEvent };

function TimelineItem({ item, nextSessionId }: { item: Item; nextSessionId?: string }) {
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
export function SessionTimeline({ sessions, events = [], nextSessionId, now = new Date() }: SessionTimelineProps) {
  const today = toDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const eventIsOver = (event: ExternalEvent) =>
    event.date < today || (event.date === today && minutesSinceMidnight(event.endsAt) <= nowMinutes);

  const items: Item[] = [
    ...sessions.map((session) => ({
      kind: "session" as const,
      at: session.startsAt,
      done: session.status === "completed",
      session,
    })),
    ...events.map((event) => ({ kind: "event" as const, at: event.startsAt, done: eventIsOver(event), event })),
  ].sort((a, b) => minutesSinceMidnight(a.at) - minutesSinceMidnight(b.at));

  const comingUp = items.filter((item) => !item.done);
  const earlier = items.filter((item) => item.done);
  const keyOf = (item: Item) => (item.kind === "session" ? item.session.id : item.event.id);

  return (
    <View className="gap-md">
      {comingUp.map((item) => (
        <TimelineItem key={keyOf(item)} item={item} nextSessionId={nextSessionId} />
      ))}

      {/* Only labelled when it follows sessions still to come, i.e. partway through today */}
      {comingUp.length > 0 && earlier.length > 0 && (
        <Text
          accessibilityRole="header"
          className="mt-lg font-body text-caption uppercase tracking-wider text-ink-faint"
        >
          Earlier today
        </Text>
      )}

      {earlier.map((item) => (
        <TimelineItem key={keyOf(item)} item={item} />
      ))}
    </View>
  );
}
