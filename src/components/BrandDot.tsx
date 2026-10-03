import type { StyleProp, ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";

import { brandPaths, colors } from "@/theme";

type BrandDotProps = {
  size: number;
  style?: StyleProp<ViewStyle>;
};

/** The hand-painted yellow dot from the logo. Use sparingly: it marks the one thing that matters. */
export function BrandDot({ size, style }: BrandDotProps) {
  return (
    <Svg width={size} height={size} viewBox={brandPaths.dot.viewBox} style={style}>
      <Path d={brandPaths.dot.d} fill={colors.yellow} />
    </Svg>
  );
}

/** The brand dot turned into a heart, for rare moments of delight (first run, first booking). */
export function BrandHeart({ size, style }: BrandDotProps) {
  return (
    <Svg width={size} height={size} viewBox={brandPaths.heart.viewBox} style={style}>
      <Path d={brandPaths.heart.d} fill={colors.yellow} />
    </Svg>
  );
}
