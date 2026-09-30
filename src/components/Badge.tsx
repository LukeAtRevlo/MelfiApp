import { Text, View } from "react-native";

type BadgeProps = {
  label: string;
  /** "positive" for mint badges ("Synced"), "emphasis" for ink ones ("Best fit") */
  tone?: "positive" | "emphasis";
};

export function Badge({ label, tone = "positive" }: BadgeProps) {
  const emphasis = tone === "emphasis";

  return (
    <View className={`self-start rounded-pill px-sm py-xs ${emphasis ? "bg-ink" : "bg-mint"}`}>
      <Text className={`font-body-bold text-caption ${emphasis ? "text-paper" : "text-ink"}`}>
        {label}
      </Text>
    </View>
  );
}
