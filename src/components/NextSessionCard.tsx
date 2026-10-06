import { ChevronRight, MapPin, Video } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { describeLocation, type Session } from "@/data/sessions";
import { describeDay } from "@/lib/dates";
import { colors, shadows } from "@/theme";

/**
 * On a clear day, the next session coming up, so the diary never feels like a dead end.
 * Tapping it opens that day.
 */
export function NextSessionCard({ session, onPress }: { session: Session; onPress: () => void }) {
  const LocationIcon = session.location.kind === "remote" ? Video : MapPin;
  const day = describeDay(session.date);
  const where = describeLocation(session.location);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Next session: ${day}, ${session.startsAt}, with ${session.clientName}, ${where}`}
      accessibilityHint="Opens that day"
      className="flex-row items-center gap-md rounded-card bg-white p-lg active:bg-ink-wash"
      style={shadows.card}
    >
      <View className="flex-1">
        <Text className="font-body text-caption text-ink-faint">Next session</Text>
        <Text className="mt-xs font-display text-lead text-ink">
          {day}, {session.startsAt}
        </Text>
        <Text className="mt-xs font-body-bold text-body text-ink">{session.clientName}</Text>
        <View className="mt-xs flex-row items-center gap-xs">
          <LocationIcon color={colors.inkMuted} size={14} strokeWidth={2} />
          <Text className="font-body text-caption text-ink-muted">{where}</Text>
        </View>
      </View>
      <ChevronRight color={colors.inkFaint} size={18} strokeWidth={2} />
    </Pressable>
  );
}
