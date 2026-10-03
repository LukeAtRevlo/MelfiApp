import type { ReactNode } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { ScheduleNotice } from "@/components/ScheduleNotice";
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

/**
 * Shows its content once the therapist's real schedule has loaded from the server. Until then:
 * a quiet loading line, or what went wrong with a way to try again. Never placeholder hours.
 */
export function ScheduleGate({ children }: { children: ReactNode }) {
  const { loaded, problem } = useSchedule();

  if (loaded) return <>{children}</>;
  if (problem) {
    return (
      <View className="mt-md">
        <ScheduleNotice />
      </View>
    );
  }

  return (
    <View accessibilityLiveRegion="polite" className="mt-md min-h-16 flex-row items-center gap-md">
      <ActivityIndicator color={colors.ink} />
      <Text className="font-body text-body text-ink-muted">Loading your schedule…</Text>
    </View>
  );
}
