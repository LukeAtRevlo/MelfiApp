import { Text, View } from "react-native";

import { maxTextScale } from "@/theme";

type BadgeProps = {
  label: string;
  /** "positive" for mint badges ("Synced"), "emphasis" for ink ones ("Best fit") */
  tone?: "positive" | "emphasis";
};

export function Badge({ label, tone = "positive" }: BadgeProps) {
  const emphasis = tone === "emphasis";

  return (
    <View className={`self-start rounded-pill px-sm py-xs ${emphasis ? "bg-ink" : "bg-mint"}`}>
      <Text maxFontSizeMultiplier={maxTextScale} className={`font-body-bold text-caption ${emphasis ? "text-paper" : "text-ink"}`}>
        {label}
      </Text>
    </View>
  );
}
