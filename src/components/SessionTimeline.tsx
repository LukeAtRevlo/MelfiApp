import { Check, MapPin, Video } from "lucide-react-native";
import { Text, View } from "react-native";

import { Badge } from "@/components/Badge";
import { describeLocation, type Session } from "@/data/sessions";
import { colors, shadows } from "@/theme";

type SessionTimelineProps = {
  sessions: Session[];
  /** The next session to happen, marked with an "Up next" badge */
  nextSessionId?: string;
};

/**
 * The day's sessions: times down the left, a card per session on the right.
 * Upcoming sessions are lifted off the page; completed ones sink into a grey card with an ink tick.
 */
export function SessionTimeline({ sessions, nextSessionId }: SessionTimelineProps) {
  return (
    <View className="gap-md">
      {sessions.map((session) => {
        const isNext = session.id === nextSessionId;
        const isCompleted = session.status === "completed";
        const where = describeLocation(session.location);
        const LocationIcon = session.location.kind === "remote" ? Video : MapPin;

        return (
          <View
            key={session.id}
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
            <View className="mr-md w-16 pt-lg">
              <Text className={`font-display text-lead ${isCompleted ? "text-ink-faint" : "text-ink"}`}>
                {session.startsAt}
              </Text>
              <Text className="font-body text-caption text-ink-faint">{session.durationMinutes} min</Text>
            </View>

            <View
              className={`flex-1 rounded-card p-lg ${isCompleted ? "bg-ink-wash" : "bg-white"}`}
              style={isCompleted ? undefined : shadows.card}
            >
              <View className="flex-row items-center justify-between gap-sm">
                <Text
                  className={`flex-shrink font-body-bold text-body ${isCompleted ? "text-ink-muted" : "text-ink"}`}
                >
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
                <Text className={`font-body text-caption ${isCompleted ? "text-ink-faint" : "text-ink-muted"}`}>
                  {where}
                </Text>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}
