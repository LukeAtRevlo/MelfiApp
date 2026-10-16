import { router } from "expo-router";
import { CalendarDays, X } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { CALENDAR_SYNC_ENABLED } from "@/lib/features";
import { useCalendars } from "@/state/calendars";
import { colors } from "@/theme";

/**
 * A gentle suggestion to connect Google or Outlook. Shown until a calendar is connected or the card is
 * dismissed; after that, calendars are reached from the "Other calendars" row in Schedule.
 */
export function CalendarPrompt({ className = "" }: { className?: string }) {
  const { connections, promptDismissed, dismissPrompt } = useCalendars();
  if (!CALENDAR_SYNC_ENABLED || connections.length > 0 || promptDismissed) return null;

  return (
    <View className={`rounded-card border border-ink-line bg-white p-lg ${className}`}>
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
  );
}
