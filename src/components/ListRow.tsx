import { ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { colors } from "@/theme";

type ListRowProps = {
  /** Shown before the text, e.g. an avatar or icon */
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  /** Short value on the right, e.g. "7h" */
  value?: string;
  onPress: () => void;
  /** Fades the title, e.g. for a day off */
  muted?: boolean;
  /** Hides the hairline under the last row of a group */
  last?: boolean;
  accessibilityLabel?: string;
};

/** A tappable row in a grouped list: bold title, caption underneath, value and chevron on the right. */
export function ListRow({ leading, title, subtitle, value, onPress, muted, last, accessibilityLabel }: ListRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      className={`min-h-16 flex-row items-center gap-md px-lg py-md active:bg-ink-wash ${
        last ? "" : "border-b border-ink-line"
      }`}
    >
      {leading}
      <View className="flex-1">
        <Text className={`font-body-bold text-body ${muted ? "text-ink-faint" : "text-ink"}`}>{title}</Text>
        {subtitle && <Text className="mt-0.5 font-body text-caption text-ink-muted">{subtitle}</Text>}
      </View>
      {value && <Text className="font-body text-body text-ink-muted">{value}</Text>}
      <ChevronRight color={colors.inkFaint} size={18} strokeWidth={2} />
    </Pressable>
  );
}
