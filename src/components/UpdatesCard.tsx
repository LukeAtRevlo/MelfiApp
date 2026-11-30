import { router } from "expo-router";
import { Bell, ChevronRight } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { describeUpdatesCard } from "@/lib/updatesView";
import { useUpdates } from "@/state/updates";
import { colors } from "@/theme";

/**
 * APP-26: "12 updates" with "2 need you", under Today's header, opening Updates. Hidden when nothing
 * is new and nothing needs the therapist. No client names: Today is often glanced at in company.
 */
export function UpdatesCard() {
  const { unread, needsYou } = useUpdates();
  const card = describeUpdatesCard({ unread, needsYou });
  if (!card) return null;

  return (
    <Pressable
      onPress={() => router.push("/updates")}
      accessibilityRole="button"
      accessibilityLabel={[card.title, card.pill].filter(Boolean).join(", ")}
      accessibilityHint="Opens your updates"
      className="min-h-14 flex-row items-center gap-md rounded-row border border-ink-line bg-white px-lg py-sm active:bg-ink-wash"
    >
      <View className="h-9 w-9 items-center justify-center rounded-pill bg-ink-wash">
        <Bell color={colors.ink} size={18} strokeWidth={2} />
      </View>
      <Text className="flex-1 font-body-bold text-body text-ink">{card.title}</Text>
      {card.pill && (
        <View className="rounded-pill bg-yellow px-sm py-xs">
          <Text className="font-body-bold text-caption text-ink">{card.pill}</Text>
        </View>
      )}
      <ChevronRight color={colors.ink} size={18} strokeWidth={2.25} />
    </Pressable>
  );
}
