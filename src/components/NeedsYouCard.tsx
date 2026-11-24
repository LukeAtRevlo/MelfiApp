import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { InsightsIcon } from "@/components/InsightsIcon";
import { describeNeedsYou, type NeedsYouEntry } from "@/lib/insightsView";
import { colors } from "@/theme";

/** APP-01: "2 things need you", opening the Insights tab. Only shown when something does. */
export function NeedsYouCard({ entries }: { entries: readonly NeedsYouEntry[] }) {
  if (entries.length === 0) return null;
  const title = entries.length === 1 ? "1 thing needs you" : `${entries.length} things need you`;
  const detail = describeNeedsYou(entries);

  return (
    <Pressable
      onPress={() => router.navigate("/insights")}
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${detail}`}
      accessibilityHint="Opens Insights"
      className="min-h-14 flex-row items-center gap-md rounded-row border border-ink-line bg-white px-lg py-md active:bg-ink-wash"
    >
      <View className="h-9 w-9 items-center justify-center rounded-pill bg-yellow">
        <InsightsIcon color={colors.ink} size={18} />
      </View>
      <View className="flex-1">
        <Text className="font-body-bold text-body text-ink">{title}</Text>
        <Text className="font-body text-caption text-ink-soft">{detail}</Text>
      </View>
      <ChevronRight color={colors.ink} size={18} strokeWidth={2.25} />
    </Pressable>
  );
}
