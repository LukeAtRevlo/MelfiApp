import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";

import { brandPaths } from "@/theme";

/** The melfi dot's shape, drawn in any colour: the icon for Insights (the tab, and links to it) */
export function InsightsIcon({ color, size }: { color: ColorValue; size: number }) {
  return (
    <Svg width={size} height={size} viewBox={brandPaths.dot.viewBox} accessibilityElementsHidden importantForAccessibility="no">
      <Path d={brandPaths.dot.d} fill={color} transform="translate(2.5 2.5) scale(0.75)" />
    </Svg>
  );
}
