import { Text, View } from "react-native";

import { BrandDot } from "@/components/BrandDot";

type LogoProps = {
  /** Font size of the wordmark; the brush dot scales with it. */
  size?: number;
};

/** "melfi" in Lora with the yellow brush dot as its full stop. */
export function Logo({ size = 28 }: LogoProps) {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="melfi" className="flex-row items-end">
      <Text className="font-display text-ink" style={{ fontSize: size, lineHeight: size * 1.2 }}>
        melfi
      </Text>
      <BrandDot size={size * 0.32} style={{ marginLeft: size * 0.04, marginBottom: size * 0.22 }} />
    </View>
  );
}
