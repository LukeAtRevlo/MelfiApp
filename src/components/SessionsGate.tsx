import { CloudOff } from "lucide-react-native";
import { useEffect, type ReactNode } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { Button } from "@/components/Button";
import { fromDateKey } from "@/lib/dates";
import { useSessions } from "@/state/sessions";
import { colors } from "@/theme";

/**
 * Shows its content once the sessions for the week containing `date` have arrived, and asks for them
 * if they haven't. Until then: a quiet loading line, or what went wrong with a way to try again,
 * so a day is never called clear before its sessions are known.
 */
export function SessionsGate({ date, children }: { date: string; children: ReactNode }) {
  const { weekStatus, requestWeeks } = useSessions();
  const status = weekStatus(fromDateKey(date));

  useEffect(() => {
    requestWeeks([fromDateKey(date)]);
  }, [date, requestWeeks]);

  if (status === "loaded") return <>{children}</>;

  if (status === "failed") {
    return (
      <View accessibilityLiveRegion="polite" className="rounded-card border border-ink-line bg-white p-lg">
        <View className="flex-row items-start gap-md">
          <CloudOff color={colors.ink} size={20} strokeWidth={2} />
          <Text className="flex-1 font-body text-body text-ink">
            We couldn&apos;t load your sessions. Check your connection and try again.
          </Text>
        </View>
        <View className="ml-xxxl mt-md">
          <Button label="Try again" variant="quiet" onPress={() => requestWeeks([fromDateKey(date)], true)} />
        </View>
      </View>
    );
  }

  return (
    <View accessibilityLiveRegion="polite" className="min-h-16 flex-row items-center gap-md">
      <ActivityIndicator color={colors.ink} />
      <Text className="font-body text-body text-ink-muted">Loading your sessions…</Text>
    </View>
  );
}
