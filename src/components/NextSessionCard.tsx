import { ChevronRight, MapPin, Video } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { describeLocation, type Session } from "@/data/sessions";
import { fromDateKey } from "@/lib/dates";
import { colors } from "@/theme";

/** "today", "tomorrow" or "in 3 days", counted from today in whole calendar days */
function howSoon(dateKey: string, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Rounded, so a clock change in between doesn't make it a day out
  const days = Math.round((fromDateKey(dateKey).getTime() - today.getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

/**
 * On a clear day, the next session coming up, so the diary never feels like a dead end. It leads with
 * the day, not the time, and is quieter than the day's own session cards (grey, no shadow), so a day off
 * never looks as if it has a session on it. Tapping it opens that day.
 */
export function NextSessionCard({ session, onPress }: { session: Session; onPress: () => void }) {
  const LocationIcon = session.location.kind === "remote" ? Video : MapPin;
  const day = fromDateKey(session.date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const soon = howSoon(session.date);
  const where = describeLocation(session.location);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Next session ${soon}: ${day} at ${session.startsAt}, with ${session.clientName}, ${where}`}
      accessibilityHint="Opens that day"
      className="flex-row items-center gap-md rounded-card bg-ink-wash p-lg active:bg-ink-line"
    >
      <View className="flex-1">
        <Text className="font-body text-caption text-ink-muted">Next session · {soon}</Text>
        <Text className="mt-xs font-display text-lead text-ink">{day}</Text>
        <Text className="mt-xs font-body text-body text-ink">
          {session.startsAt} · <Text className="font-body-bold">{session.clientName}</Text>
        </Text>
        <View className="mt-xs flex-row items-center gap-xs">
          <LocationIcon color={colors.inkMuted} size={14} strokeWidth={2} />
          <Text className="font-body text-caption text-ink-muted">{where}</Text>
        </View>
      </View>
      <ChevronRight color={colors.inkMuted} size={18} strokeWidth={2} />
    </Pressable>
  );
}
