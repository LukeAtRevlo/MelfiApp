import { router } from "expo-router";
import { CloudOff, MapPin } from "lucide-react-native";
import { Text, View } from "react-native";

import { Button } from "@/components/Button";
import { useSchedule } from "@/state/schedule";
import { colors } from "@/theme";

/** A quiet card when the schedule couldn't load or save, with the one step that fixes it. */
export function ScheduleNotice() {
  const { problem, retry } = useSchedule();
  if (!problem) return null;

  const needsPlace = problem.fix === "add-place";
  const Icon = needsPlace ? MapPin : CloudOff;

  return (
    <View accessibilityLiveRegion="polite" className="rounded-card border border-ink-line bg-white p-lg">
      <View className="flex-row items-start gap-md">
        <Icon color={colors.ink} size={20} strokeWidth={2} />
        <Text className="flex-1 font-body text-body text-ink">{problem.message}</Text>
      </View>
      <View className="ml-xxxl mt-md">
        {needsPlace ? (
          <Button
            label="Add a place"
            variant="quiet"
            onPress={() => router.push({ pathname: "/place/[id]", params: { id: "new" } })}
          />
        ) : (
          <Button label="Try again" variant="quiet" onPress={retry} />
        )}
      </View>
    </View>
  );
}
