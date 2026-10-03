import { Plus } from "lucide-react-native";
import { Pressable, Text } from "react-native";

import { colors } from "@/theme";

/** A dashed "+ Add …" button under a list, for adding one more item. */
export function AddRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="min-h-14 flex-row items-center justify-center gap-xs rounded-row border border-dashed border-ink-line active:bg-ink-wash"
    >
      <Plus color={colors.ink} size={18} strokeWidth={2.25} />
      <Text className="font-body-bold text-body text-ink">{label}</Text>
    </Pressable>
  );
}
