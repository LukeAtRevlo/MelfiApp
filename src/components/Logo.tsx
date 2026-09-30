import { Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { brandPaths, colors } from "@/theme";

type LogoProps = {
  /** Font size of the wordmark; the brush dot scales with it. */
  size?: number;
};

/** "melfi" in Lora with the yellow brush dot as its full stop. */
export function Logo({ size = 28 }: LogoProps) {
  const dotSize = size * 0.32;

  return (
    <View accessible accessibilityRole="header" accessibilityLabel="melfi" className="flex-row items-end">
      <Text className="font-display text-ink" style={{ fontSize: size, lineHeight: size * 1.2 }}>
        melfi
      </Text>
      <Svg
        width={dotSize}
        height={dotSize}
        viewBox={brandPaths.dot.viewBox}
        style={{ marginLeft: size * 0.04, marginBottom: size * 0.22 }}
      >
        <Path d={brandPaths.dot.d} fill={colors.yellow} />
      </Svg>
    </View>
  );
}
