import { Lightbulb } from "lucide-react-native";
import type { ColorValue } from "react-native";

/** The icon for Insights (the tab, and links to it): a lightbulb, drawn like the other tab icons */
export function InsightsIcon({ color, size }: { color: ColorValue; size: number }) {
  return (
    <Lightbulb
      color={color as string}
      size={size}
      strokeWidth={2}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}
